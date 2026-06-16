#!/usr/bin/env python3
"""
TaskBoard - Python REST Backend
Pure stdlib HTTP server exposing a task management API backed by SQLite.
"""

import json
import sqlite3
import os
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlparse, parse_qs
from datetime import datetime

DB_PATH  = "../data/taskboard.db"
API_HOST = "0.0.0.0"
API_PORT = 8000

db_lock = threading.Lock()
conn: sqlite3.Connection = None


# ─── Database ──────────────────────────────────────────────────────────────────

def init_db(path: str) -> sqlite3.Connection:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    c = sqlite3.connect(path, check_same_thread=False)
    c.row_factory = sqlite3.Row
    c.executescript("""
        CREATE TABLE IF NOT EXISTS tasks (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            title       TEXT NOT NULL,
            description TEXT DEFAULT '',
            status      TEXT DEFAULT 'todo'
                        CHECK(status IN ('todo','inprogress','done')),
            priority    TEXT DEFAULT 'medium'
                        CHECK(priority IN ('low','medium','high')),
            category    TEXT DEFAULT 'General',
            created_at  TEXT DEFAULT (datetime('now')),
            updated_at  TEXT DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS comments (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            task_id    INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
            author     TEXT NOT NULL,
            body       TEXT NOT NULL,
            created_at TEXT DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
    """)
    c.commit()
    return c


def row_to_dict(row) -> dict:
    return dict(row) if row else None


# ─── JSON helpers ──────────────────────────────────────────────────────────────

def send_json(handler, data, status=200):
    body = json.dumps(data, default=str).encode()
    handler.send_response(status)
    handler.send_header("Content-Type", "application/json")
    handler.send_header("Content-Length", len(body))
    handler.send_header("Access-Control-Allow-Origin", "*")
    handler.send_header("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS")
    handler.send_header("Access-Control-Allow-Headers", "Content-Type")
    handler.end_headers()
    handler.wfile.write(body)


def read_body(handler) -> dict:
    length = int(handler.headers.get("Content-Length", 0))
    raw = handler.rfile.read(length)
    return json.loads(raw) if raw else {}


# ─── Request Handler ──────────────────────────────────────────────────────────

class TaskHandler(BaseHTTPRequestHandler):

    def log_message(self, fmt, *args):
        print(f"[{datetime.now().strftime('%H:%M:%S')}] {self.address_string()} {fmt % args}")

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        path   = parsed.path.rstrip("/")
        params = parse_qs(parsed.query)

        # GET /api/tasks
        if path == "/api/tasks":
            status   = params.get("status", [None])[0]
            priority = params.get("priority", [None])[0]
            search   = params.get("q", [None])[0]

            sql = "SELECT * FROM tasks WHERE 1=1"
            args = []
            if status:   sql += " AND status=?";    args.append(status)
            if priority: sql += " AND priority=?";  args.append(priority)
            if search:   sql += " AND title LIKE ?"; args.append(f"%{search}%")
            sql += " ORDER BY CASE priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END, created_at DESC"

            with db_lock:
                rows = [row_to_dict(r) for r in conn.execute(sql, args).fetchall()]
            send_json(self, {"count": len(rows), "tasks": rows})

        # GET /api/tasks/<id>
        elif path.startswith("/api/tasks/"):
            tid = path.split("/")[-1]
            with db_lock:
                task = row_to_dict(conn.execute("SELECT * FROM tasks WHERE id=?", (tid,)).fetchone())
                if not task:
                    send_json(self, {"error": "Not found"}, 404); return
                comments = [row_to_dict(r) for r in conn.execute(
                    "SELECT * FROM comments WHERE task_id=? ORDER BY created_at", (tid,)).fetchall()]
            task["comments"] = comments
            send_json(self, task)

        # GET /api/stats
        elif path == "/api/stats":
            with db_lock:
                totals = row_to_dict(conn.execute("""
                    SELECT
                        COUNT(*) as total,
                        SUM(status='todo') as todo,
                        SUM(status='inprogress') as inprogress,
                        SUM(status='done') as done,
                        SUM(priority='high') as high_priority
                    FROM tasks""").fetchone())
                cats = [row_to_dict(r) for r in conn.execute(
                    "SELECT category, COUNT(*) as count FROM tasks GROUP BY category").fetchall()]
            send_json(self, {"totals": totals, "by_category": cats})

        else:
            send_json(self, {"error": "Not found"}, 404)

    def do_POST(self):
        parsed = urlparse(self.path)
        path   = parsed.path.rstrip("/")
        body   = read_body(self)

        # POST /api/tasks
        if path == "/api/tasks":
            title = body.get("title", "").strip()
            if not title:
                send_json(self, {"error": "title is required"}, 400); return
            with db_lock:
                cur = conn.execute("""
                    INSERT INTO tasks (title, description, status, priority, category)
                    VALUES (?,?,?,?,?)""",
                    (title,
                     body.get("description", ""),
                     body.get("status", "todo"),
                     body.get("priority", "medium"),
                     body.get("category", "General")))
                conn.commit()
                task = row_to_dict(conn.execute("SELECT * FROM tasks WHERE id=?", (cur.lastrowid,)).fetchone())
            send_json(self, task, 201)

        # POST /api/tasks/<id>/comments
        elif "/comments" in path:
            tid    = path.split("/")[-2]
            author = body.get("author", "Anonymous")
            text   = body.get("body", "").strip()
            if not text:
                send_json(self, {"error": "body is required"}, 400); return
            with db_lock:
                conn.execute("INSERT INTO comments (task_id, author, body) VALUES (?,?,?)",
                             (tid, author, text))
                conn.commit()
            send_json(self, {"message": "Comment added"}, 201)

        else:
            send_json(self, {"error": "Not found"}, 404)

    def do_PUT(self):
        parsed = urlparse(self.path)
        path   = parsed.path.rstrip("/")
        body   = read_body(self)

        if path.startswith("/api/tasks/"):
            tid = path.split("/")[-1]
            fields = {k: v for k, v in body.items()
                      if k in ("title","description","status","priority","category")}
            if not fields:
                send_json(self, {"error": "Nothing to update"}, 400); return
            fields["updated_at"] = datetime.now().isoformat()
            set_clause = ", ".join(f"{k}=?" for k in fields)
            with db_lock:
                conn.execute(f"UPDATE tasks SET {set_clause} WHERE id=?",
                             (*fields.values(), tid))
                conn.commit()
                task = row_to_dict(conn.execute("SELECT * FROM tasks WHERE id=?", (tid,)).fetchone())
            send_json(self, task)
        else:
            send_json(self, {"error": "Not found"}, 404)

    def do_DELETE(self):
        parsed = urlparse(self.path)
        path   = parsed.path.rstrip("/")

        if path.startswith("/api/tasks/"):
            tid = path.split("/")[-1]
            with db_lock:
                conn.execute("DELETE FROM tasks WHERE id=?", (tid,))
                conn.commit()
            send_json(self, {"message": f"Task {tid} deleted"})
        else:
            send_json(self, {"error": "Not found"}, 404)


# ─── Entry point ──────────────────────────────────────────────────────────────

if __name__ == "__main__":
    conn = init_db(DB_PATH)
    server = HTTPServer((API_HOST, API_PORT), TaskHandler)
    print(f"[*] TaskBoard API running on http://{API_HOST}:{API_PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[!] Server stopped.")
