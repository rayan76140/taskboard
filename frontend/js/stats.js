document.addEventListener('DOMContentLoaded', async () => {
    const data = await api.getStats();
    const t    = data.totals;

    document.getElementById('s-total').textContent      = t.total      || 0;
    document.getElementById('s-todo').textContent       = t.todo       || 0;
    document.getElementById('s-inprogress').textContent = t.inprogress || 0;
    document.getElementById('s-done').textContent       = t.done       || 0;
    document.getElementById('s-high').textContent       = t.high_priority || 0;

    // Completion rate
    const pct = t.total > 0 ? Math.round((t.done / t.total) * 100) : 0;
    document.getElementById('progress-bar').style.width  = pct + '%';
    document.getElementById('progress-label').textContent = pct + '% completed';

    // Bar chart
    const max = Math.max(t.todo, t.inprogress, t.done, 1);
    const chart = document.getElementById('chart-status');
    chart.innerHTML = [
        { label: 'To Do',       val: t.todo,       cls: 'todo' },
        { label: 'In Progress', val: t.inprogress, cls: 'inprogress' },
        { label: 'Done',        val: t.done,       cls: 'done' },
    ].map(({ label, val, cls }) => `
        <div class="bar-row">
            <div class="bar-label">${label}</div>
            <div class="bar-track">
                <div class="bar-fill ${cls}" style="width:${Math.round((val/max)*100)}%">
                    ${val > 0 ? val : ''}
                </div>
            </div>
        </div>
    `).join('');

    // Category list
    const catList = document.getElementById('cat-list');
    if (!data.by_category || data.by_category.length === 0) {
        catList.innerHTML = '<p style="color:var(--muted)">No data yet.</p>';
    } else {
        catList.innerHTML = data.by_category
            .sort((a, b) => b.count - a.count)
            .map(c => `
                <div class="cat-row">
                    <span class="cat-name">${c.category}</span>
                    <span class="cat-count">${c.count} task${c.count > 1 ? 's' : ''}</span>
                </div>
            `).join('');
    }
});
