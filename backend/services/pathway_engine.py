from db.neo4j_db import get_driver


async def get_full_graph():
    """Return all nodes and relationships for visualization."""
    driver = get_driver()
    async with driver.session() as session:
        result = await session.run(
            """
            MATCH (n)
            OPTIONAL MATCH (n)-[r]->(m)
            RETURN collect(DISTINCT {
                id: elementId(n),
                labels: labels(n),
                name: n.name,
                sector: n.sector,
                avg_salary: n.avg_salary,
                type: n.type,
                duration: n.duration,
                description: n.description
            }) AS nodes,
            collect(DISTINCT {
                source: elementId(n),
                target: elementId(m),
                type: type(r)
            }) AS edges
            """
        )
        record = await result.single()

        # Deduplicate nodes by id
        seen_ids = set()
        nodes = []
        for node in record["nodes"]:
            if node["id"] not in seen_ids:
                seen_ids.add(node["id"])
                nodes.append(node)

        # Filter out edges with null targets
        edges = [e for e in record["edges"] if e["target"] is not None]

        return {"nodes": nodes, "edges": edges}


async def get_subgraph(node_name: str, depth: int = 2):
    """Return a subgraph around a specific node."""
    driver = get_driver()
    async with driver.session() as session:
        result = await session.run(
            f"""
            MATCH path = (start {{name: $name}})-[*1..{depth}]-(connected)
            WITH nodes(path) AS ns, relationships(path) AS rs
            UNWIND ns AS n
            UNWIND rs AS r
            RETURN collect(DISTINCT {{
                id: elementId(n),
                labels: labels(n),
                name: n.name,
                sector: n.sector,
                avg_salary: n.avg_salary,
                type: n.type,
                duration: n.duration,
                description: n.description
            }}) AS nodes,
            collect(DISTINCT {{
                source: elementId(startNode(r)),
                target: elementId(endNode(r)),
                type: type(r)
            }}) AS edges
            """,
            name=node_name,
        )
        record = await result.single()
        if not record:
            return {"nodes": [], "edges": []}

        seen_ids = set()
        nodes = []
        for node in record["nodes"]:
            if node["id"] not in seen_ids:
                seen_ids.add(node["id"])
                nodes.append(node)

        return {"nodes": nodes, "edges": record["edges"]}


async def find_shortest_path(from_name: str, to_name: str):
    """Find shortest path between two nodes (any type)."""
    driver = get_driver()
    async with driver.session() as session:
        result = await session.run(
            """
            MATCH (start {name: $from_name}), (end {name: $to_name}),
                  path = shortestPath((start)-[*]-(end))
            RETURN [n IN nodes(path) | {
                id: elementId(n),
                labels: labels(n),
                name: n.name,
                description: n.description
            }] AS path_nodes,
            [r IN relationships(path) | {
                source: elementId(startNode(r)),
                target: elementId(endNode(r)),
                type: type(r)
            }] AS path_edges,
            length(path) AS path_length
            """,
            from_name=from_name,
            to_name=to_name,
        )
        record = await result.single()
        if not record:
            return {"path_nodes": [], "path_edges": [], "path_length": 0, "node_skills": {}}

        # Fetch skills for each Career node in the path
        career_names = [
            n["name"] for n in record["path_nodes"] if "Career" in n["labels"]
        ]
        node_skills = {}
        if career_names:
            skills_result = await session.run(
                """
                MATCH (c:Career)-[:REQUIRES]->(s:Skill)
                WHERE c.name IN $names
                RETURN c.name AS career, collect(s.name) AS skills
                """,
                names=career_names,
            )
            async for r in skills_result:
                node_skills[r["career"]] = r["skills"]

        return {
            "path_nodes": record["path_nodes"],
            "path_edges": record["path_edges"],
            "path_length": record["path_length"],
            "node_skills": node_skills,
        }


async def get_skill_gap(learner_skills: list[str], target_career: str):
    """Compare learner skills vs career requirements and suggest programs."""
    driver = get_driver()
    async with driver.session() as session:
        result = await session.run(
            """
            MATCH (c:Career {name: $career})-[:REQUIRES]->(s:Skill)
            WITH collect(s.name) AS required_skills
            WITH required_skills,
                 [s IN required_skills WHERE NOT s IN $learner_skills] AS missing_skills,
                 [s IN required_skills WHERE s IN $learner_skills] AS matched_skills
            RETURN required_skills, missing_skills, matched_skills
            """,
            career=target_career,
            learner_skills=learner_skills,
        )
        record = await result.single()
        if not record:
            return {"error": f"Career '{target_career}' not found"}

        missing = record["missing_skills"]

        # Find programs that teach missing skills
        prog_result = await session.run(
            """
            MATCH (p:Program)-[:TEACHES]->(s:Skill)
            WHERE s.name IN $missing_skills
            RETURN p.name AS program, collect(s.name) AS teaches_missing,
                   p.duration AS duration, p.type AS type, p.cost_estimate AS cost
            ORDER BY size(teaches_missing) DESC
            """,
            missing_skills=missing,
        )
        programs = [dict(r) async for r in prog_result]

        return {
            "target_career": target_career,
            "required_skills": record["required_skills"],
            "matched_skills": record["matched_skills"],
            "missing_skills": missing,
            "match_percentage": round(
                len(record["matched_skills"]) / len(record["required_skills"]) * 100
            )
            if record["required_skills"]
            else 0,
            "recommended_programs": programs,
        }


async def get_career_recommendations(skills: list[str]):
    """Given a set of skills, recommend matching careers."""
    driver = get_driver()
    async with driver.session() as session:
        result = await session.run(
            """
            MATCH (c:Career)-[:REQUIRES]->(s:Skill)
            WITH c, collect(s.name) AS required_skills
            WITH c, required_skills,
                 size([s IN required_skills WHERE s IN $skills]) AS matched_count,
                 size(required_skills) AS total_required
            WHERE matched_count > 0
            RETURN c.name AS career, c.sector AS sector, c.avg_salary AS avg_salary,
                   required_skills, matched_count, total_required,
                   round(toFloat(matched_count) / total_required * 100) AS match_pct
            ORDER BY match_pct DESC
            LIMIT 10
            """,
            skills=skills,
        )
        return [dict(r) async for r in result]
