# TaskBoard — Full-Stack Task Manager

A Kanban-style task management app built with **Python**, **Java**, **HTML**, **CSS**, and **JavaScript**.

---

## Stack

| Layer     | Technology |
|-----------|-----------|
| Backend   | Python 3 (stdlib HTTP server + SQLite) |
| Seeder    | Java 17 (HTTP client, no dependencies) |
| Frontend  | HTML5 + CSS3 + Vanilla JavaScript |

---

## Features

- **Kanban board** — 3 columns: To Do / In Progress / Done
- **Drag & Drop** — move cards between columns
- **CRUD** — create, edit, delete tasks via modal
- **Priority system** — High / Medium / Low with color coding
- **Category tagging** — custom categories per task
- **Search** — live search by title
- **Filter** — filter by priority
- **Stats page** — completion rate, bar chart, category breakdown
- **Toast notifications** — live feedback on actions
- **Java Seeder** — auto-populate with 20 realistic tasks

---

## Architecture

```
taskboard/
├── backend/
│   └── server.py          # Python REST API (port 8000, SQLite)
├── frontend/
│   ├── index.html         # Kanban board
│   ├── stats.html         # Statistics page
│   ├── css/style.css      # Full CSS (variables, responsive)
│   └── js/
│       ├── api.js         # API client (fetch wrapper)
│       ├── board.js       # Kanban logic + drag & drop
│       └── stats.js       # Stats rendering
├── java/
│   ├── pom.xml
│   └── src/.../Seeder.java   # Java HTTP seeder
└── data/                  # SQLite DB (auto-created)
```

---

## REST API

| Method | Endpoint                    | Description              |
|--------|-----------------------------|--------------------------|
| GET    | `/api/tasks`                | List all tasks (filters) |
| GET    | `/api/tasks/:id`            | Task detail + comments   |
| POST   | `/api/tasks`                | Create task              |
| PUT    | `/api/tasks/:id`            | Update task              |
| DELETE | `/api/tasks/:id`            | Delete task              |
| GET    | `/api/stats`                | Global statistics        |
| POST   | `/api/tasks/:id/comments`   | Add comment              |

**Filters:** `?status=todo|inprogress|done` `?priority=low|medium|high` `?q=search`

---

## Usage

### 1. Start the Python backend

```bash
cd backend/
python3 server.py
# API on http://localhost:8000
```

### 2. Open the frontend

```bash
# Open directly in browser
open frontend/index.html
```

### 3. Seed with Java (optional)

```bash
cd java/
mvn package
java -jar target/seeder.jar
# Inserts 20 sample tasks
```

---

## Skills demonstrated

- Python OOP, stdlib HTTP server, SQLite
- Java 17 (HttpURLConnection, records, streams)
- REST API design (CRUD, filtering, CORS)
- HTML5 Drag & Drop API
- CSS3 (variables, grid, animations, responsive)
- Vanilla JavaScript (fetch, DOM, events)
- Full-stack architecture

---

## Author

Rayan — BUT Réseaux & Télécommunications, IUT de Rouen
