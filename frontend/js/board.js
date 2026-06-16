// ── State ──────────────────────────────────────────────────────────────────
let allTasks     = [];
let activeFilter = '';
let searchQuery  = '';
let draggedId    = null;

// ── Init ───────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    loadBoard();
    setupModal();
    setupFilters();
    setupSearch();
});

// ── Load & render ──────────────────────────────────────────────────────────
async function loadBoard() {
    const params = {};
    if (activeFilter) params.priority = activeFilter;
    if (searchQuery)  params.q        = searchQuery;
    const data = await api.getTasks(params);
    allTasks = data.tasks || [];
    renderBoard();
}

function renderBoard() {
    const cols = { todo: [], inprogress: [], done: [] };
    allTasks.forEach(t => { if (cols[t.status]) cols[t.status].push(t); });

    for (const [status, tasks] of Object.entries(cols)) {
        const container = document.getElementById(`cards-${status}`);
        const countEl   = document.getElementById(`count-${status}`);
        countEl.textContent = tasks.length;
        container.innerHTML = tasks.length === 0
            ? `<div class="empty-state"><span class="empty-icon">📭</span>No tasks here</div>`
            : tasks.map(taskCard).join('');

        // Drag & Drop
        container.querySelectorAll('.task-card').forEach(card => {
            card.addEventListener('dragstart', onDragStart);
            card.addEventListener('dragend',   onDragEnd);
            card.addEventListener('click',     onCardClick);
        });
        container.addEventListener('dragover',  onDragOver);
        container.addEventListener('dragleave', onDragLeave);
        container.addEventListener('drop',      onDrop);
    }
}

function taskCard(t) {
    const date = t.created_at ? t.created_at.split('T')[0] : '';
    return `
    <div class="task-card" draggable="true"
         data-id="${t.id}" data-priority="${t.priority}">
        <div class="card-header">
            <div class="card-title">${esc(t.title)}</div>
            <span class="badge badge-${t.priority}">${t.priority}</span>
        </div>
        ${t.description ? `<div class="card-desc">${esc(t.description)}</div>` : ''}
        <div class="card-footer">
            <span class="badge badge-category">${esc(t.category)}</span>
            <span class="card-date">${date}</span>
        </div>
    </div>`;
}

// ── Drag & Drop ────────────────────────────────────────────────────────────
function onDragStart(e) {
    draggedId = e.currentTarget.dataset.id;
    e.currentTarget.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
}
function onDragEnd(e) {
    e.currentTarget.classList.remove('dragging');
    document.querySelectorAll('.cards-container').forEach(c => c.classList.remove('drag-over'));
}
function onDragOver(e) {
    e.preventDefault();
    e.currentTarget.classList.add('drag-over');
}
function onDragLeave(e) {
    e.currentTarget.classList.remove('drag-over');
}
async function onDrop(e) {
    e.preventDefault();
    const container = e.currentTarget;
    container.classList.remove('drag-over');
    const newStatus = container.dataset.status;
    if (!draggedId || !newStatus) return;
    await api.updateTask(draggedId, { status: newStatus });
    showToast(`Task moved to ${labelFor(newStatus)}`);
    loadBoard();
}

// ── Modal ──────────────────────────────────────────────────────────────────
function setupModal() {
    document.getElementById('btn-new').addEventListener('click', () => openModal());
    document.getElementById('modal-close').addEventListener('click', closeModal);
    document.getElementById('btn-cancel').addEventListener('click', closeModal);
    document.getElementById('btn-save').addEventListener('click', saveTask);
    document.getElementById('btn-delete').addEventListener('click', deleteTask);
    document.getElementById('modal-overlay').addEventListener('click', e => {
        if (e.target === document.getElementById('modal-overlay')) closeModal();
    });
}

function openModal(task = null) {
    const overlay = document.getElementById('modal-overlay');
    document.getElementById('modal-title').textContent = task ? 'Edit Task' : 'New Task';
    document.getElementById('task-id').value          = task?.id || '';
    document.getElementById('task-title').value       = task?.title || '';
    document.getElementById('task-desc').value        = task?.description || '';
    document.getElementById('task-status').value      = task?.status || 'todo';
    document.getElementById('task-priority').value    = task?.priority || 'medium';
    document.getElementById('task-category').value    = task?.category || 'General';
    document.getElementById('btn-delete').style.display = task ? 'inline-block' : 'none';
    overlay.classList.add('open');
    document.getElementById('task-title').focus();
}

function closeModal() {
    document.getElementById('modal-overlay').classList.remove('open');
}

async function saveTask() {
    const id    = document.getElementById('task-id').value;
    const title = document.getElementById('task-title').value.trim();
    if (!title) { showToast('Title is required!'); return; }

    const data = {
        title,
        description: document.getElementById('task-desc').value.trim(),
        status:      document.getElementById('task-status').value,
        priority:    document.getElementById('task-priority').value,
        category:    document.getElementById('task-category').value.trim() || 'General',
    };

    if (id) {
        await api.updateTask(id, data);
        showToast('Task updated ✔');
    } else {
        await api.createTask(data);
        showToast('Task created ✔');
    }
    closeModal();
    loadBoard();
}

async function deleteTask() {
    const id = document.getElementById('task-id').value;
    if (!id) return;
    if (!confirm('Delete this task?')) return;
    await api.deleteTask(id);
    showToast('Task deleted');
    closeModal();
    loadBoard();
}

function onCardClick(e) {
    const id   = e.currentTarget.dataset.id;
    const task = allTasks.find(t => String(t.id) === String(id));
    if (task) openModal(task);
}

// ── Filters ────────────────────────────────────────────────────────────────
function setupFilters() {
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeFilter = btn.dataset.priority;
            loadBoard();
        });
    });
}

function setupSearch() {
    let timer;
    document.getElementById('search').addEventListener('input', e => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            searchQuery = e.target.value.trim();
            loadBoard();
        }, 300);
    });
}

// ── Helpers ────────────────────────────────────────────────────────────────
function esc(str) {
    return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
function labelFor(status) {
    return { todo: 'To Do', inprogress: 'In Progress', done: 'Done' }[status] || status;
}

// ── Toast ──────────────────────────────────────────────────────────────────
function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2500);
}
