# Pathfinder — AI-Powered Education & Career Pathway Navigator

A full-stack application that combines **MongoDB** (document store), **Neo4j** (graph database), **FastAPI**, and **React** to help learners discover career pathways, explore training programs, and receive AI-powered guidance through an **OpenAI RAG pipeline** that pulls real-time context from both databases.

---

## Table of Contents

- [Screenshots](#screenshots)
- [Architecture & Design Decisions](#architecture--design-decisions)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [How It Works](#how-it-works)
- [Graph Schema](#graph-schema)
- [API Reference](#api-reference)
- [Seed Data](#seed-data)
- [Troubleshooting](#troubleshooting)

---

## Screenshots

### Database Seeding
![Seed Output](imgs/01-seed-output.png)
*Async seed script populates both MongoDB and Neo4j with careers, programs, skills, and graph relationships.*

### Neo4j — Cypher Queries
![Neo4j Browser](imgs/02-neo4j-cypher-query.png)
*Direct Cypher queries against the graph: career nodes, skill relationships, shortest-path traversal.*

### Dashboard
![Dashboard](imgs/03-dashboard.png)
*MongoDB aggregation pipelines power the stats — program counts by sector/type, career listings.*

### Pathway Graph — Full View
![Graph Full View](imgs/04-graph-full-view.png)
*Force-directed graph rendering all Neo4j nodes: Careers (blue), Skills (green), Programs (orange), Financial Aid (red).*

### Pathway Graph — Shortest Path with Skill Context
![Shortest Path Details](imgs/05-graph-shortest-path-details.png)
*Neo4j `shortestPath()` between two careers, with per-career skill breakdown and transition analysis (shared vs new skills).*

### Pathway Graph — Highlighted Path
![Shortest Path Highlighted](imgs/06-graph-shortest-path-highlighted.png)
*Graph auto-zooms to the path nodes and their connected skills. Non-path nodes dim to 10% opacity.*

### Program Directory
![Programs](imgs/07-programs-directory.png)
*MongoDB full-text search and filtering by sector, type, and career alignment.*

### AI Career Guide (RAG)
![AI Chat Interface](imgs/08-ai-career-guide-interface.png)
![AI Chat Sample](imgs/09-ai-career-guide-sample-chat.png)
*OpenAI GPT-4o-mini with RAG context injected from both MongoDB and Neo4j. Responses render as formatted markdown.*

### Learner Profile
![Learner Profile](imgs/10-learner-profile.png)
*Full CRUD on learner profiles stored in MongoDB with Pydantic v2 validation.*

### Swagger API Docs
![Swagger Docs](imgs/11-swagger-api-docs.png)
*Auto-generated OpenAPI documentation from FastAPI with all endpoints, schemas, and request/response models.*

---

## Architecture & Design Decisions

```
┌─────────────────────────┐      ┌──────────────────────────────────┐
│  React + TypeScript      │◄────►│  FastAPI (Python) Backend         │
│  (Vite + TailwindCSS)   │      │  ├─ REST API                      │
│  ├─ Dashboard            │      │  ├─ MongoDB (motor — async)       │
│  ├─ Pathway Graph        │      │  ├─ Neo4j (async driver)          │
│  ├─ Program Directory    │      │  ├─ OpenAI RAG Pipeline           │
│  ├─ AI Career Guide      │      │  └─ Security Middleware           │
│  └─ Learner Profile      │      └──────────┬───────────────────────┘
└─────────────────────────┘     ┌─────────────┼─────────────┐
                                │             │             │
                           ┌────▼────┐  ┌─────▼─────┐  ┌───▼───┐
                           │ MongoDB │  │   Neo4j   │  │ OpenAI│
                           │ (Docker)│  │  (Docker) │  │  API  │
                           └─────────┘  └───────────┘  └───────┘
```

### Why Two Databases?

This project deliberately uses a **polyglot persistence** architecture — each database handles what it does best:

| Database | Role | Why This Database |
|----------|------|-------------------|
| **MongoDB** | Stores learner profiles, programs, financial aid, career documents | Document model handles varying schemas (programs have different fields per sector). Aggregation pipelines power dashboard stats. Text search enables program discovery. |
| **Neo4j** | Stores the Career→Skill→Program knowledge graph | Relationships are first-class citizens. `shortestPath()` finds career transitions in milliseconds. Graph traversal powers skill-gap analysis and program recommendations. |

### Security

The backend implements OWASP-aligned security practices:
- **CORS** with explicit origin allowlist
- **Trusted Host** middleware to reject spoofed `Host` headers
- **Security headers** (CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy)
- **Rate limiting** per client IP (configurable via environment variable)
- **Input validation** via Pydantic v2 with strict length limits and regex-validated emails
- **No leaked internals** — global exception handler returns safe error messages

---

## Features

### Dashboard
MongoDB **aggregation pipelines** (`$group`, `$avg`) compute real-time stats: program counts by sector and type, average skills per program, and career listings across 6 sectors.

### Pathway Graph
An interactive **force-directed graph** (d3-force via react-force-graph-2d) renders the full Neo4j knowledge graph. Node types are color-coded (Career, Skill, Program, FinancialAid). Nodes can be dragged and spring back elastically. Click any node to inspect its properties in the side panel.

### Shortest Path & Skill Transition Analysis
Uses Neo4j's `shortestPath()` algorithm to find the optimal route between any two nodes. For career-to-career paths, the backend also fetches the **REQUIRES** skills for each career, and the frontend computes:
- **Shared skills** — skills you already have from the source career
- **New skills needed** — skills you need to acquire for the target career

The graph **auto-zooms** to the path nodes and their connected skills, highlighting them while dimming everything else.

### Skill Gap Analysis
Select a target career and provide your current skills. The backend traverses Neo4j to find required skills, computes a **match percentage**, identifies missing skills, and recommends training programs that teach those missing skills — all via graph relationships.

### Program Directory
**MongoDB full-text search** with filtering by sector, program type, and career alignment. Includes a financial aid directory with eligibility details.

### AI Career Guide (RAG Pipeline)
A conversational AI advisor powered by OpenAI GPT-4o-mini with **Retrieval-Augmented Generation**:
1. The backend detects career/program intent from the user's message
2. **MongoDB** is queried for matching programs and financial aid
3. **Neo4j** is queried for career profiles, required skills, progression paths, and recommendations
4. Context from both databases is injected into the system prompt
5. The LLM generates a grounded response based on real data

Responses render as **formatted markdown** (headings, bold, lists) via react-markdown.

### Learner Profiles
Full **CRUD** on learner profiles stored in MongoDB. All inputs are validated through Pydantic v2 models with strict length limits, email regex validation, and whitespace sanitization.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, TypeScript, Vite, TailwindCSS, react-force-graph-2d, react-markdown, lucide-react, react-router-dom |
| **Backend** | Python 3.11, FastAPI, Pydantic v2, motor (async MongoDB), neo4j (async driver), openai |
| **Databases** | MongoDB 7 (Docker), Neo4j 5 (Docker) |
| **AI** | OpenAI GPT-4o-mini, RAG pipeline (MongoDB + Neo4j context injection) |
| **Infrastructure** | Docker Compose |
| **Security** | CORS, CSP headers, rate limiting, trusted host validation, Pydantic input sanitization |

---

## Getting Started

### Prerequisites

- **Docker Desktop** — [download](https://www.docker.com/products/docker-desktop/)
- **Python 3.11+** — [download](https://www.python.org/downloads/)
- **Node.js 18+** — [download](https://nodejs.org/)
- **OpenAI API key** *(optional — only the AI Chat feature needs it)* — [get one](https://platform.openai.com/api-keys)

### 1. Configure environment variables

```bash
# From the project root
copy .env.example .env
```

Edit `.env`:

```ini
MONGO_USER=admin
MONGO_PASSWORD=secret123
NEO4J_USER=neo4j
NEO4J_PASSWORD=secret123
```

### 2. Start the databases

```bash
docker-compose up -d
```

This launches **MongoDB 7** (`localhost:27017`) and **Neo4j 5** (`localhost:7474` / `localhost:7687`).

```bash
docker ps   # Verify: pathfinder-mongodb and pathfinder-neo4j should be running
```

### 3. Set up the backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # Mac/Linux
pip install -r requirements.txt
```

```bash
copy .env.example .env
```

Edit `backend/.env` — credentials must match the root `.env`:

```ini
MONGODB_URL=mongodb://admin:secret123@localhost:27017
MONGODB_DB_NAME=pathfinder
NEO4J_URI=bolt://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=secret123
OPENAI_API_KEY=sk-your-key-here    # Optional
ALLOWED_ORIGINS=http://localhost:5173
RATE_LIMIT_PER_MINUTE=60
```

### 4. Seed both databases

```bash
python db/seed.py
```

This populates MongoDB with documents and Neo4j with the full knowledge graph (careers, skills, programs, relationships).

### 5. Start the backend

```bash
uvicorn main:app --reload --port 8000
```

Verify: http://localhost:8000/docs should show the Swagger UI.

### 6. Start the frontend

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

### 7. Open the app

Navigate to **http://localhost:5173**

---

## How It Works

### Data Flow

```
User action (frontend)
  → Vite proxy (/api/* → localhost:8000)
    → FastAPI router
      → MongoDB (motor async) for documents/search/aggregation
      → Neo4j (async driver) for graph queries/traversal
      → OpenAI (for RAG chat only)
    → JSON response
  → React renders the result
```

### Key Technical Patterns

- **Async everywhere** — FastAPI with `motor` (async MongoDB) and Neo4j's async driver. No blocking I/O.
- **Polyglot persistence** — MongoDB for documents, Neo4j for relationships. Each query goes to the database that handles it best.
- **Vite proxy** — the frontend calls `/api/*` which Vite proxies to the backend, avoiding CORS issues in development.
- **Pydantic v2 models** — `LearnerCreate`, `LearnerUpdate`, `LearnerResponse` with strict validation, `SecretStr` for sensitive config values.
- **Lifespan management** — FastAPI's `lifespan` context manager opens/closes both database connections cleanly on startup/shutdown.
- **Force-directed graph** — d3-force simulation with custom canvas rendering, node highlighting, and `zoomToFit()` for path visualization.
- **RAG context injection** — the AI chat pulls structured context from both databases and injects it into the system prompt, grounding the LLM's response in real data.

### Example Cypher Queries (Neo4j)

```cypher
-- Full knowledge graph
MATCH (n)-[r]->(m) RETURN n, r, m LIMIT 100

-- Shortest career path
MATCH (a:Career {name: 'Data Analyst'}), (b:Career {name: 'Data Scientist'}),
      path = shortestPath((a)-[*]-(b))
RETURN path

-- Skills required for a career
MATCH (c:Career {name: 'Data Analyst'})-[:REQUIRES]->(s:Skill)
RETURN c.name, collect(s.name) AS skills

-- Programs that teach a specific skill
MATCH (p:Program)-[:TEACHES]->(s:Skill {name: 'Python'})
RETURN p.name, p.type, p.duration

-- Career progression paths
MATCH (a:Career)-[:CAN_PROGRESS_TO]->(b:Career)
RETURN a.name AS from, b.name AS to
```

---

## Graph Schema

```
(:Career)-[:REQUIRES]->(:Skill)
(:Program)-[:TEACHES]->(:Skill)
(:Program)-[:LEADS_TO]->(:Career)
(:Program)-[:HAS_PREREQUISITE]->(:Program)
(:Career)-[:CAN_PROGRESS_TO]->(:Career)
(:Career)-[:CAN_SPECIALIZE_TO]->(:Career)
(:FinancialAid)-[:AVAILABLE_FOR]->(:Program)
```

**4 node types** · **7 relationship types** · **15 careers** across 6 sectors

---

## API Reference

### Learners — MongoDB CRUD
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/learners` | Create learner profile |
| `GET` | `/api/learners` | List all learners |
| `GET` | `/api/learners/{id}` | Get learner by ID |
| `PUT` | `/api/learners/{id}` | Update learner (all fields editable) |
| `DELETE` | `/api/learners/{id}` | Delete learner |

### Programs — MongoDB Search & Aggregation
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/programs?q=&sector=&program_type=&career=` | Full-text search with filters |
| `GET` | `/api/programs/stats` | Aggregation pipeline stats |
| `GET` | `/api/programs/careers` | List all careers |
| `GET` | `/api/programs/financial-aid` | List financial aid resources |
| `GET` | `/api/programs/{id}` | Get program by ID |

### Pathways — Neo4j Graph
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/pathways/graph` | Full graph (nodes + edges) |
| `GET` | `/api/pathways/graph/{name}?depth=2` | Subgraph around a node |
| `POST` | `/api/pathways/shortest-path` | Shortest path with skill context |
| `POST` | `/api/pathways/skill-gap` | Skill gap analysis + program recommendations |
| `POST` | `/api/pathways/recommendations` | Career recommendations from skills |

### AI Chat — RAG Pipeline
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/chat` | Send message to AI Guide (requires OpenAI key) |

---

## Seed Data

The seed script (`backend/db/seed.py`) populates both databases:

- **15 careers** across Tech, Healthcare, Skilled Trades, Business, Creative, and Transportation
- **18 programs** — certificates, bootcamps, associate degrees, apprenticeships, bridge programs
- **55 skills** linked to careers and programs via graph relationships
- **6 financial aid resources** — Pell Grant, WIOA, state scholarships, GI Bill, employer tuition, and workforce grants
- **8 career progression paths** (e.g., Data Analyst → Data Engineer → Data Scientist)
- **3 program prerequisites** (e.g., LPN Diploma → LPN-to-RN Bridge)
- **1 sample learner** — Ezzeddin Abdullah

The script is **idempotent** — it drops and recreates all data on each run.

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| **Databases won't start** | Ensure Docker Desktop is running. Check ports 27017/7474/7687 are free. Run `docker-compose logs` for details. |
| **Backend can't connect** | Verify `backend/.env` credentials match root `.env`. Run `docker ps` to confirm containers are up. |
| **Seed script fails** | Wait 15–30s after first `docker-compose up` (Neo4j needs time to initialize). Re-run `python db/seed.py`. |
| **Frontend network errors** | Ensure backend is running on port 8000. Vite proxies `/api/*` to `localhost:8000` via `vite.config.ts`. |
| **AI Chat returns 503** | `OPENAI_API_KEY` is not set in `backend/.env`. All other features work without it. |
