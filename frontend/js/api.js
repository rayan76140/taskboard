const API = "http://localhost:8000";

const api = {
    async getTasks(params = {}) {
        const q = new URLSearchParams(params).toString();
        const r = await fetch(`${API}/api/tasks${q ? '?' + q : ''}`);
        return r.json();
    },
    async getTask(id) {
        const r = await fetch(`${API}/api/tasks/${id}`);
        return r.json();
    },
    async createTask(data) {
        const r = await fetch(`${API}/api/tasks`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        return r.json();
    },
    async updateTask(id, data) {
        const r = await fetch(`${API}/api/tasks/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        return r.json();
    },
    async deleteTask(id) {
        const r = await fetch(`${API}/api/tasks/${id}`, { method: 'DELETE' });
        return r.json();
    },
    async getStats() {
        const r = await fetch(`${API}/api/stats`);
        return r.json();
    }
};
