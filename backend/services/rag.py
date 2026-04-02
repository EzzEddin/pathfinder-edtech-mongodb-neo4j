"""
RAG pipeline: fetches context from MongoDB + Neo4j, builds a prompt, and calls OpenAI.
"""

from openai import AsyncOpenAI
from db.mongodb import get_db
from db.neo4j_db import get_driver
from config import settings


def _get_openai_client():
    return AsyncOpenAI(api_key=settings.OPENAI_API_KEY.get_secret_value())


async def _fetch_mongo_context(query: str, career_goal: str = "") -> str:
    """Search MongoDB for relevant programs and financial aid."""
    db = get_db()
    chunks = []

    # Text-search programs
    if query:
        cursor = db.programs.find(
            {"$text": {"$search": query}},
            {"score": {"$meta": "textScore"}},
        ).sort([("score", {"$meta": "textScore"})]).limit(5)
        programs = [doc async for doc in cursor]

        if programs:
            chunks.append("=== Relevant Programs (from MongoDB) ===")
            for p in programs:
                chunks.append(
                    f"- {p['name']} ({p['type']}, {p['duration']}, ~{p['cost_estimate']}): "
                    f"{p['description']} | Skills: {', '.join(p.get('skills_taught', []))} "
                    f"| Leads to: {', '.join(p.get('leads_to_careers', []))}"
                )

    # If career goal specified, also look up programs for that career
    if career_goal:
        cursor = db.programs.find({"leads_to_careers": career_goal}).limit(5)
        career_programs = [doc async for doc in cursor]
        if career_programs:
            chunks.append(f"\n=== Programs Leading to {career_goal} ===")
            for p in career_programs:
                chunks.append(
                    f"- {p['name']} ({p['type']}, {p['duration']}, ~{p['cost_estimate']}): "
                    f"{p['description']}"
                )

    # Financial aid
    aid_cursor = db.financial_aid.find().limit(6)
    aids = [doc async for doc in aid_cursor]
    if aids:
        chunks.append("\n=== Available Financial Aid ===")
        for a in aids:
            chunks.append(f"- {a['name']} ({a['type']}): {a['description']} | Eligibility: {a['eligibility']}")

    return "\n".join(chunks)


async def _fetch_neo4j_context(query: str, career_goal: str = "", learner_skills: list[str] = None) -> str:
    """Query Neo4j for pathway and skill-gap context."""
    driver = get_driver()
    chunks = []

    async with driver.session() as session:
        # Career info + required skills
        if career_goal:
            result = await session.run(
                """
                MATCH (c:Career {name: $career})-[:REQUIRES]->(s:Skill)
                RETURN c.name AS career, c.sector AS sector, c.avg_salary AS salary,
                       c.description AS description, collect(s.name) AS required_skills
                """,
                career=career_goal,
            )
            record = await result.single()
            if record:
                chunks.append(f"=== Career Profile: {record['career']} (from Neo4j graph) ===")
                chunks.append(f"Sector: {record['sector']} | Avg Salary: {record['salary']}")
                chunks.append(f"Description: {record['description']}")
                chunks.append(f"Required Skills: {', '.join(record['required_skills'])}")

                # Skill gap if learner skills provided
                if learner_skills:
                    required = set(record["required_skills"])
                    has = set(learner_skills)
                    missing = required - has
                    matched = required & has
                    pct = round(len(matched) / len(required) * 100) if required else 0
                    chunks.append(f"\nSkill Match: {pct}%")
                    chunks.append(f"Skills You Have: {', '.join(matched) if matched else 'None'}")
                    none_msg = "None - you are ready!"
                    chunks.append(f"Skills You Need: {', '.join(missing) if missing else none_msg}")

                # Career progressions
                prog_result = await session.run(
                    """
                    MATCH (c:Career {name: $career})-[:CAN_PROGRESS_TO|CAN_SPECIALIZE_TO]->(next:Career)
                    RETURN collect(next.name) AS next_careers
                    """,
                    career=career_goal,
                )
                prog_record = await prog_result.single()
                if prog_record and prog_record["next_careers"]:
                    chunks.append(f"Future Growth: Can progress to {', '.join(prog_record['next_careers'])}")

        # Programs that teach missing skills
        if learner_skills and career_goal:
            result = await session.run(
                """
                MATCH (c:Career {name: $career})-[:REQUIRES]->(s:Skill)
                WHERE NOT s.name IN $skills
                WITH collect(s.name) AS missing
                MATCH (p:Program)-[:TEACHES]->(s:Skill)
                WHERE s.name IN missing
                RETURN p.name AS program, p.type AS type, p.duration AS duration,
                       collect(s.name) AS teaches_missing
                ORDER BY size(teaches_missing) DESC
                LIMIT 5
                """,
                career=career_goal,
                skills=learner_skills,
            )
            records = [dict(r) async for r in result]
            if records:
                chunks.append("\n=== Recommended Programs (from Neo4j pathway analysis) ===")
                for r in records:
                    chunks.append(
                        f"- {r['program']} ({r['type']}, {r['duration']}): "
                        f"teaches {', '.join(r['teaches_missing'])}"
                    )

    return "\n".join(chunks)


SYSTEM_PROMPT = """You are the Pathfinder AI Guide — a warm, knowledgeable career and education advisor.
Your mission is to help learners navigate education and career pathways toward economic mobility.

You have access to real data about:
- Educational programs (certificates, bootcamps, associate degrees, apprenticeships)
- Career requirements and salary information
- Skill-gap analysis
- Financial aid resources
- Career progression paths

Guidelines:
- Be encouraging but honest. Ground your advice in the data provided.
- When recommending programs, cite specific program names, durations, and costs.
- Mention financial aid options that may apply.
- If the learner's skills partially match a career, highlight what they already have and what they need.
- Suggest concrete next steps.
- Keep responses conversational but structured. Use short paragraphs.
- If you don't have enough information, ask clarifying questions about the learner's background, skills, or goals.
"""


async def chat(
    message: str,
    conversation_history: list[dict] = None,
    learner_skills: list[str] = None,
    career_goal: str = "",
) -> str:
    """
    Main RAG chat function:
    1. Extract career intent from message
    2. Fetch context from MongoDB + Neo4j
    3. Build prompt with context
    4. Call OpenAI
    """
    if conversation_history is None:
        conversation_history = []
    if learner_skills is None:
        learner_skills = []

    # Infer career goal from message if not provided
    effective_career = career_goal
    if not effective_career:
        # Simple keyword extraction — check if any known career is mentioned
        career_names = [
            "Data Analyst", "Data Engineer", "Data Scientist",
            "Software Developer", "Backend Developer", "Full Stack Developer",
            "Cybersecurity Analyst", "Registered Nurse (RN)", "Licensed Practical Nurse (LPN)",
            "Medical Assistant", "Electrician", "HVAC Technician",
            "Bookkeeper", "Graphic Designer", "CDL Truck Driver",
        ]
        msg_lower = message.lower()
        for c in career_names:
            if c.lower() in msg_lower:
                effective_career = c
                break

    # Fetch context from both databases
    mongo_ctx = await _fetch_mongo_context(message, effective_career)
    neo4j_ctx = await _fetch_neo4j_context(message, effective_career, learner_skills)

    context_block = ""
    if mongo_ctx or neo4j_ctx:
        context_block = (
            "\n\n--- RETRIEVED CONTEXT (use this to ground your response) ---\n"
            f"{mongo_ctx}\n\n{neo4j_ctx}\n"
            "--- END CONTEXT ---\n"
        )

    # Build messages
    messages = [{"role": "system", "content": SYSTEM_PROMPT + context_block}]
    for msg in conversation_history[-10:]:  # Keep last 10 turns
        messages.append(msg)
    messages.append({"role": "user", "content": message})

    # Call OpenAI
    client = _get_openai_client()
    response = await client.chat.completions.create(
        model="gpt-4o-mini",
        messages=messages,
        temperature=0.7,
        max_tokens=1000,
    )

    return response.choices[0].message.content
