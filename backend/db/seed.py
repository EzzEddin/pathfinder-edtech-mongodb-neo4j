"""
Seed script: populates MongoDB with program/financial-aid documents
and Neo4j with the career-pathway graph.

Run:  python seed.py
"""

import asyncio
import copy
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from motor.motor_asyncio import AsyncIOMotorClient
from neo4j import AsyncGraphDatabase
from config import settings
from datetime import datetime

# ---------------------------------------------------------------------------
# MongoDB seed data
# ---------------------------------------------------------------------------

CAREERS_MONGO = [
    {"name": "Data Analyst", "sector": "Tech", "avg_salary": "$65,000",
     "description": "Analyze datasets to help organizations make data-driven decisions."},
    {"name": "Data Engineer", "sector": "Tech", "avg_salary": "$100,000",
     "description": "Design and maintain data pipelines and warehousing infrastructure."},
    {"name": "Data Scientist", "sector": "Tech", "avg_salary": "$110,000",
     "description": "Apply machine learning and statistics to extract insights from complex data."},
    {"name": "Software Developer", "sector": "Tech", "avg_salary": "$85,000",
     "description": "Build and maintain software applications across platforms."},
    {"name": "Backend Developer", "sector": "Tech", "avg_salary": "$90,000",
     "description": "Design server-side logic, APIs, and database architectures."},
    {"name": "Full Stack Developer", "sector": "Tech", "avg_salary": "$95,000",
     "description": "Build end-to-end web applications spanning frontend and backend."},
    {"name": "Cybersecurity Analyst", "sector": "Tech", "avg_salary": "$95,000",
     "description": "Protect organizations from cyber threats and security breaches."},
    {"name": "Registered Nurse (RN)", "sector": "Healthcare", "avg_salary": "$77,000",
     "description": "Provide patient care, administer treatments, and coordinate with healthcare teams."},
    {"name": "Licensed Practical Nurse (LPN)", "sector": "Healthcare", "avg_salary": "$48,000",
     "description": "Provide basic nursing care under supervision of RNs and doctors."},
    {"name": "Medical Assistant", "sector": "Healthcare", "avg_salary": "$38,000",
     "description": "Perform clinical and administrative tasks in medical offices."},
    {"name": "Electrician", "sector": "Skilled Trades", "avg_salary": "$60,000",
     "description": "Install, maintain, and repair electrical systems in buildings."},
    {"name": "HVAC Technician", "sector": "Skilled Trades", "avg_salary": "$50,000",
     "description": "Install and service heating, ventilation, and air conditioning systems."},
    {"name": "Bookkeeper", "sector": "Business", "avg_salary": "$42,000",
     "description": "Maintain financial records, process transactions, and manage accounts."},
    {"name": "Graphic Designer", "sector": "Creative", "avg_salary": "$52,000",
     "description": "Create visual content for branding, marketing, and digital media."},
    {"name": "CDL Truck Driver", "sector": "Transportation", "avg_salary": "$50,000",
     "description": "Transport goods over long distances with a commercial driver's license."},
]

PROGRAMS_MONGO = [
    # --- Tech ---
    {"name": "Data Analytics Certificate", "type": "Certificate", "duration": "6 months",
     "sector": "Tech", "cost_estimate": "$3,500", "state": "National",
     "description": "Learn SQL, Python, Excel, and data visualization to become job-ready as a Data Analyst.",
     "skills_taught": ["SQL", "Python", "Excel", "Data Visualization", "Statistics"],
     "leads_to_careers": ["Data Analyst"]},
    {"name": "Data Engineering Certificate", "type": "Certificate", "duration": "6 months",
     "sector": "Tech", "cost_estimate": "$4,000", "state": "National",
     "description": "Master ETL pipelines, data modeling, and cloud data platforms.",
     "skills_taught": ["Python", "SQL", "ETL Pipelines", "Data Modeling", "Cloud (AWS/GCP)"],
     "leads_to_careers": ["Data Engineer"]},
    {"name": "Cloud & Data Engineering Professional Certificate", "type": "Professional Certificate",
     "duration": "9 months", "sector": "Tech", "cost_estimate": "$6,000", "state": "National",
     "description": "Comprehensive program covering Apache Spark, cloud infrastructure, and production data pipelines.",
     "skills_taught": ["Apache Spark", "Cloud (AWS/GCP)", "ETL Pipelines", "Docker", "Data Modeling"],
     "leads_to_careers": ["Data Engineer"]},
    {"name": "Data Science Bootcamp", "type": "Bootcamp", "duration": "14 weeks",
     "sector": "Tech", "cost_estimate": "$12,000", "state": "National",
     "description": "Intensive program in machine learning, statistics, and Python for aspiring data scientists.",
     "skills_taught": ["Python", "Machine Learning", "Statistics", "SQL", "Deep Learning"],
     "leads_to_careers": ["Data Scientist"]},
    {"name": "Associate in Computer Science", "type": "Associate Degree", "duration": "2 years",
     "sector": "Tech", "cost_estimate": "$8,000", "state": "National",
     "description": "Foundational degree covering programming, algorithms, databases, and systems design.",
     "skills_taught": ["Python", "JavaScript", "SQL", "Databases", "Git", "Problem Solving"],
     "leads_to_careers": ["Software Developer", "Backend Developer", "Full Stack Developer", "Data Engineer"]},
    {"name": "Coding Bootcamp", "type": "Bootcamp", "duration": "12 weeks",
     "sector": "Tech", "cost_estimate": "$10,000", "state": "National",
     "description": "Accelerated program teaching full-stack web development fundamentals.",
     "skills_taught": ["JavaScript", "React", "Node.js", "Git", "Databases"],
     "leads_to_careers": ["Software Developer", "Full Stack Developer"]},
    {"name": "Backend Development Bootcamp", "type": "Bootcamp", "duration": "12 weeks",
     "sector": "Tech", "cost_estimate": "$9,500", "state": "National",
     "description": "Focused training in server-side programming, APIs, and database design.",
     "skills_taught": ["Python", "Node.js", "REST APIs", "Databases", "Docker"],
     "leads_to_careers": ["Backend Developer"]},
    {"name": "Full Stack Development Bootcamp", "type": "Bootcamp", "duration": "16 weeks",
     "sector": "Tech", "cost_estimate": "$14,000", "state": "National",
     "description": "End-to-end web development covering React, TypeScript, backend, and DevOps basics.",
     "skills_taught": ["React", "TypeScript", "Node.js", "Databases", "Git", "DevOps Basics"],
     "leads_to_careers": ["Full Stack Developer"]},
    {"name": "CompTIA Security+ Prep", "type": "Certificate", "duration": "4 months",
     "sector": "Tech", "cost_estimate": "$2,500", "state": "National",
     "description": "Prepare for the CompTIA Security+ certification covering network security fundamentals.",
     "skills_taught": ["Networking", "Security Frameworks", "Incident Response", "Linux"],
     "leads_to_careers": ["Cybersecurity Analyst"]},
    # --- Healthcare ---
    {"name": "Associate Degree in Nursing (ADN)", "type": "Associate Degree", "duration": "2 years",
     "sector": "Healthcare", "cost_estimate": "$10,000", "state": "National",
     "description": "Comprehensive nursing program preparing graduates for the NCLEX-RN exam.",
     "skills_taught": ["Patient Care", "Medical Terminology", "Pharmacology", "CPR", "Clinical Rotations"],
     "leads_to_careers": ["Registered Nurse (RN)"]},
    {"name": "LPN Diploma", "type": "Diploma", "duration": "12 months",
     "sector": "Healthcare", "cost_estimate": "$6,000", "state": "National",
     "description": "Practical nursing program covering basic patient care and clinical skills.",
     "skills_taught": ["Patient Care", "Vital Signs", "Medical Terminology", "CPR"],
     "leads_to_careers": ["Licensed Practical Nurse (LPN)"]},
    {"name": "LPN-to-RN Bridge", "type": "Bridge Program", "duration": "12 months",
     "sector": "Healthcare", "cost_estimate": "$8,000", "state": "National",
     "description": "Accelerated pathway for LPNs to earn RN credentials.",
     "skills_taught": ["Pharmacology", "Advanced Patient Care", "Clinical Rotations"],
     "leads_to_careers": ["Registered Nurse (RN)"]},
    {"name": "Medical Assisting Diploma", "type": "Diploma", "duration": "10 months",
     "sector": "Healthcare", "cost_estimate": "$5,000", "state": "National",
     "description": "Train in clinical procedures, EHR systems, and patient intake.",
     "skills_taught": ["Patient Intake", "EHR", "Vital Signs", "Phlebotomy"],
     "leads_to_careers": ["Medical Assistant"]},
    # --- Skilled Trades ---
    {"name": "Electrical Apprenticeship", "type": "Apprenticeship", "duration": "4 years",
     "sector": "Skilled Trades", "cost_estimate": "$2,000", "state": "National",
     "description": "Paid on-the-job training combined with classroom instruction in electrical systems.",
     "skills_taught": ["Electrical Systems", "Blueprint Reading", "NEC Code", "Safety"],
     "leads_to_careers": ["Electrician"]},
    {"name": "HVAC Certificate", "type": "Certificate", "duration": "9 months",
     "sector": "Skilled Trades", "cost_estimate": "$4,500", "state": "National",
     "description": "Hands-on training in heating, cooling, and refrigeration systems.",
     "skills_taught": ["Refrigeration", "Electrical Basics", "Troubleshooting", "Safety"],
     "leads_to_careers": ["HVAC Technician"]},
    # --- Business ---
    {"name": "Bookkeeping Certificate", "type": "Certificate", "duration": "6 months",
     "sector": "Business", "cost_estimate": "$2,000", "state": "National",
     "description": "Learn accounting fundamentals, QuickBooks, and payroll management.",
     "skills_taught": ["QuickBooks", "Spreadsheets", "Accounts Payable", "Payroll"],
     "leads_to_careers": ["Bookkeeper"]},
    # --- Creative ---
    {"name": "Graphic Design Associate", "type": "Associate Degree", "duration": "2 years",
     "sector": "Creative", "cost_estimate": "$9,000", "state": "National",
     "description": "Study visual communication, typography, and digital design tools.",
     "skills_taught": ["Adobe Suite", "Typography", "Layout Design", "Branding"],
     "leads_to_careers": ["Graphic Designer"]},
    # --- Transportation ---
    {"name": "CDL Training Program", "type": "Certificate", "duration": "4 weeks",
     "sector": "Transportation", "cost_estimate": "$3,000", "state": "National",
     "description": "Fast-track commercial driver's license training with road practice.",
     "skills_taught": ["CDL License", "Route Planning", "Safety Compliance"],
     "leads_to_careers": ["CDL Truck Driver"]},
]

FINANCIAL_AID_MONGO = [
    {"name": "Federal Pell Grant", "type": "Grant",
     "eligibility": "Low-income students", "amount": "Up to $7,395/year",
     "description": "Federal need-based grant for undergraduate students."},
    {"name": "WIOA Training Voucher", "type": "Workforce Grant",
     "eligibility": "Unemployed/underemployed adults",  "amount": "Up to $10,000",
     "description": "Workforce Innovation and Opportunity Act funding for approved training programs."},
    {"name": "State Workforce Scholarship", "type": "Scholarship",
     "eligibility": "State residents in high-demand fields", "amount": "Varies by state",
     "description": "State-funded scholarships targeting high-demand career pathways."},
    {"name": "Employer Tuition Reimbursement", "type": "Employer Benefit",
     "eligibility": "Employed adults", "amount": "Varies",
     "description": "Employer-sponsored education benefit for career-relevant training."},
    {"name": "GI Bill", "type": "Veteran Benefit",
     "eligibility": "Veterans / active military", "amount": "Full tuition + stipend",
     "description": "Federal education benefit for veterans and service members."},
    {"name": "Trade Adjustment Assistance (TAA)", "type": "Federal Program",
     "eligibility": "Workers displaced by foreign trade", "amount": "Up to $10,000",
     "description": "Federal program providing retraining support for trade-affected workers."},
]

# ---------------------------------------------------------------------------
# Neo4j graph data  (Cypher statements)
# ---------------------------------------------------------------------------

SKILLS = [
    # Tech
    "SQL", "Python", "Excel", "Data Visualization", "Statistics",
    "ETL Pipelines", "Apache Spark", "Cloud (AWS/GCP)", "Data Modeling",
    "Machine Learning", "Deep Learning", "NLP",
    "JavaScript", "Git", "Databases", "Problem Solving",
    "Node.js", "REST APIs", "Docker", "System Design",
    "React", "TypeScript", "DevOps Basics",
    "Networking", "Linux", "Security Frameworks", "Incident Response",
    # Healthcare
    "Patient Care", "Medical Terminology", "Pharmacology", "CPR",
    "Vital Signs", "Clinical Rotations", "Advanced Patient Care",
    "Patient Intake", "EHR", "Phlebotomy",
    # Trades
    "Electrical Systems", "Blueprint Reading", "NEC Code", "Safety",
    "Refrigeration", "Electrical Basics", "Troubleshooting",
    # Business
    "QuickBooks", "Spreadsheets", "Accounts Payable", "Payroll",
    # Creative
    "Adobe Suite", "Typography", "Layout Design", "Branding",
    # Transportation
    "CDL License", "Route Planning", "Safety Compliance",
]

CAREER_SKILLS = {
    "Data Analyst": ["SQL", "Python", "Excel", "Data Visualization", "Statistics"],
    "Data Engineer": ["Python", "SQL", "ETL Pipelines", "Apache Spark", "Cloud (AWS/GCP)", "Data Modeling"],
    "Data Scientist": ["Python", "Machine Learning", "Statistics", "SQL", "Deep Learning", "NLP"],
    "Software Developer": ["Python", "JavaScript", "Git", "Databases", "Problem Solving"],
    "Backend Developer": ["Python", "Node.js", "REST APIs", "Databases", "Docker", "System Design"],
    "Full Stack Developer": ["React", "TypeScript", "Node.js", "Databases", "Git", "DevOps Basics"],
    "Cybersecurity Analyst": ["Networking", "Linux", "Security Frameworks", "Incident Response"],
    "Registered Nurse (RN)": ["Patient Care", "Medical Terminology", "Pharmacology", "CPR"],
    "Licensed Practical Nurse (LPN)": ["Patient Care", "Vital Signs", "Medical Terminology"],
    "Medical Assistant": ["Patient Intake", "EHR", "Vital Signs", "Phlebotomy"],
    "Electrician": ["Electrical Systems", "Blueprint Reading", "NEC Code", "Safety"],
    "HVAC Technician": ["Refrigeration", "Electrical Basics", "Troubleshooting"],
    "Bookkeeper": ["QuickBooks", "Spreadsheets", "Accounts Payable", "Payroll"],
    "Graphic Designer": ["Adobe Suite", "Typography", "Layout Design", "Branding"],
    "CDL Truck Driver": ["CDL License", "Route Planning", "Safety Compliance"],
}

# Career progression edges: (from_career, to_career, relationship_label)
CAREER_PROGRESSIONS = [
    ("Data Analyst", "Data Engineer", "CAN_PROGRESS_TO"),
    ("Data Analyst", "Data Scientist", "CAN_PROGRESS_TO"),
    ("Data Engineer", "Data Scientist", "CAN_PROGRESS_TO"),
    ("Software Developer", "Backend Developer", "CAN_SPECIALIZE_TO"),
    ("Software Developer", "Full Stack Developer", "CAN_SPECIALIZE_TO"),
    ("Backend Developer", "Full Stack Developer", "CAN_PROGRESS_TO"),
    ("Licensed Practical Nurse (LPN)", "Registered Nurse (RN)", "CAN_PROGRESS_TO"),
    ("Medical Assistant", "Licensed Practical Nurse (LPN)", "CAN_PROGRESS_TO"),
]

# Program prerequisites: (program_name, prerequisite_program_name)
PROGRAM_PREREQUISITES = [
    ("LPN-to-RN Bridge", "LPN Diploma"),
    ("Data Science Bootcamp", "Data Analytics Certificate"),
    ("Cloud & Data Engineering Professional Certificate", "Data Engineering Certificate"),
]


async def seed_mongodb():
    print("Seeding MongoDB...")
    client = AsyncIOMotorClient(settings.MONGODB_URL.get_secret_value())
    db = client[settings.MONGODB_DB_NAME]

    # Drop existing data
    await db.careers.drop()
    await db.programs.drop()
    await db.financial_aid.drop()
    await db.learners.drop()

    # Insert careers (deep copy to avoid mutating module-level data)
    careers = copy.deepcopy(CAREERS_MONGO)
    for career in careers:
        career["created_at"] = datetime.utcnow()
    await db.careers.insert_many(careers)
    print(f"  ✓ Inserted {len(careers)} careers")

    # Insert programs
    programs = copy.deepcopy(PROGRAMS_MONGO)
    for program in programs:
        program["created_at"] = datetime.utcnow()
    await db.programs.insert_many(programs)
    print(f"  ✓ Inserted {len(programs)} programs")

    # Create text index on programs
    await db.programs.create_index([("name", "text"), ("description", "text")])

    # Insert financial aid
    aids = copy.deepcopy(FINANCIAL_AID_MONGO)
    for aid in aids:
        aid["created_at"] = datetime.utcnow()
    await db.financial_aid.insert_many(aids)
    print(f"  ✓ Inserted {len(FINANCIAL_AID_MONGO)} financial aid resources")

    # Insert sample learner
    sample_learner = {
        "name": "Alex Rivera",
        "email": "alex.rivera@example.com",
        "current_education": "High School Diploma",
        "skills": ["Excel", "Python"],
        "career_goal": "Data Analyst",
        "state": "California",
        "created_at": datetime.utcnow(),
    }
    await db.learners.insert_one(sample_learner)
    print("  ✓ Inserted sample learner")

    client.close()
    print("MongoDB seeding complete!\n")


async def seed_neo4j():
    print("Seeding Neo4j...")
    driver = AsyncGraphDatabase.driver(
        settings.NEO4J_URI,
        auth=(settings.NEO4J_USER, settings.NEO4J_PASSWORD.get_secret_value()),
    )

    async with driver.session() as session:
        # Clear existing data
        await session.run("MATCH (n) DETACH DELETE n")
        print("  ✓ Cleared existing graph data")

        # Create constraints
        await session.run(
            "CREATE CONSTRAINT career_name IF NOT EXISTS FOR (c:Career) REQUIRE c.name IS UNIQUE"
        )
        await session.run(
            "CREATE CONSTRAINT skill_name IF NOT EXISTS FOR (s:Skill) REQUIRE s.name IS UNIQUE"
        )
        await session.run(
            "CREATE CONSTRAINT program_name IF NOT EXISTS FOR (p:Program) REQUIRE p.name IS UNIQUE"
        )
        await session.run(
            "CREATE CONSTRAINT financial_aid_name IF NOT EXISTS FOR (f:FinancialAid) REQUIRE f.name IS UNIQUE"
        )
        print("  ✓ Created uniqueness constraints")

        # Create Skill nodes
        for skill in SKILLS:
            await session.run("MERGE (s:Skill {name: $name})", name=skill)
        print(f"  ✓ Created {len(SKILLS)} skill nodes")

        # Create Career nodes and REQUIRES relationships
        for career_data in CAREERS_MONGO:
            await session.run(
                """
                MERGE (c:Career {name: $name})
                SET c.sector = $sector, c.avg_salary = $avg_salary, c.description = $description
                """,
                name=career_data["name"],
                sector=career_data["sector"],
                avg_salary=career_data["avg_salary"],
                description=career_data["description"],
            )
            # Link career -> skills
            for skill in CAREER_SKILLS.get(career_data["name"], []):
                await session.run(
                    """
                    MATCH (c:Career {name: $career})
                    MATCH (s:Skill {name: $skill})
                    MERGE (c)-[:REQUIRES]->(s)
                    """,
                    career=career_data["name"],
                    skill=skill,
                )
        print(f"  ✓ Created {len(CAREERS_MONGO)} career nodes with REQUIRES edges")

        # Create Program nodes, TEACHES and LEADS_TO relationships
        for prog in PROGRAMS_MONGO:
            await session.run(
                """
                MERGE (p:Program {name: $name})
                SET p.type = $type, p.duration = $duration, p.sector = $sector,
                    p.cost_estimate = $cost_estimate, p.description = $description
                """,
                name=prog["name"],
                type=prog["type"],
                duration=prog["duration"],
                sector=prog["sector"],
                cost_estimate=prog["cost_estimate"],
                description=prog["description"],
            )
            # TEACHES
            for skill in prog.get("skills_taught", []):
                await session.run(
                    """
                    MATCH (p:Program {name: $program})
                    MATCH (s:Skill {name: $skill})
                    MERGE (p)-[:TEACHES]->(s)
                    """,
                    program=prog["name"],
                    skill=skill,
                )
            # LEADS_TO
            for career in prog.get("leads_to_careers", []):
                await session.run(
                    """
                    MATCH (p:Program {name: $program})
                    MATCH (c:Career {name: $career})
                    MERGE (p)-[:LEADS_TO]->(c)
                    """,
                    program=prog["name"],
                    career=career,
                )
        print(f"  ✓ Created {len(PROGRAMS_MONGO)} program nodes with TEACHES/LEADS_TO edges")

        # Career progression edges
        for from_c, to_c, rel in CAREER_PROGRESSIONS:
            await session.run(
                f"""
                MATCH (a:Career {{name: $from_c}})
                MATCH (b:Career {{name: $to_c}})
                MERGE (a)-[:{rel}]->(b)
                """,
                from_c=from_c,
                to_c=to_c,
            )
        print(f"  ✓ Created {len(CAREER_PROGRESSIONS)} career progression edges")

        # Program prerequisites
        for prog, prereq in PROGRAM_PREREQUISITES:
            await session.run(
                """
                MATCH (p:Program {name: $prog})
                MATCH (prereq:Program {name: $prereq})
                MERGE (p)-[:HAS_PREREQUISITE]->(prereq)
                """,
                prog=prog,
                prereq=prereq,
            )
        print(f"  ✓ Created {len(PROGRAM_PREREQUISITES)} prerequisite edges")

        # Financial Aid nodes and AVAILABLE_FOR edges
        for aid in FINANCIAL_AID_MONGO:
            await session.run(
                """
                MERGE (f:FinancialAid {name: $name})
                SET f.type = $type, f.eligibility = $eligibility,
                    f.amount = $amount, f.description = $description
                """,
                name=aid["name"],
                type=aid["type"],
                eligibility=aid["eligibility"],
                amount=aid["amount"],
                description=aid["description"],
            )
        # Link WIOA to all certificate/bootcamp programs
        await session.run(
            """
            MATCH (f:FinancialAid {name: 'WIOA Training Voucher'})
            MATCH (p:Program) WHERE p.type IN ['Certificate', 'Bootcamp', 'Professional Certificate']
            MERGE (f)-[:AVAILABLE_FOR]->(p)
            """
        )
        # Link Pell Grant to all associate degrees
        await session.run(
            """
            MATCH (f:FinancialAid {name: 'Federal Pell Grant'})
            MATCH (p:Program) WHERE p.type IN ['Associate Degree', 'Diploma']
            MERGE (f)-[:AVAILABLE_FOR]->(p)
            """
        )
        # Link State Workforce Scholarship to high-demand programs
        await session.run(
            """
            MATCH (f:FinancialAid {name: 'State Workforce Scholarship'})
            MATCH (p:Program) WHERE p.sector IN ['Tech', 'Healthcare', 'Skilled Trades']
            MERGE (f)-[:AVAILABLE_FOR]->(p)
            """
        )
        print("  ✓ Created financial aid nodes and AVAILABLE_FOR edges")

    await driver.close()
    print("Neo4j seeding complete!\n")


async def main():
    print("=" * 60)
    print("  PATHFINDER — Seed Data Script")
    print("=" * 60 + "\n")
    await seed_mongodb()
    await seed_neo4j()
    print("=" * 60)
    print("  All done! Databases are ready.")
    print("=" * 60)


if __name__ == "__main__":
    asyncio.run(main())
