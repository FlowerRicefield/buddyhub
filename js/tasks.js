// --- タスク ---
const PRIORITY_META = {
    high: { label: '高', cls: 'bg-rose-500/15 text-rose-400 border-rose-500/30' },
    medium: { label: '中', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
    low: { label: '低', cls: 'bg-slate-500/15 text-slate-400 border-slate-500/30' }
};
const PRIORITY_STATUS_META = {
    todo: 'bg-slate-700 text-slate-300',
    progress: 'bg-amber-500/10 text-amber-400 border border-amber-500/30',
    review: 'bg-purple-500/10 text-purple-400 border border-purple-500/30',
    done: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
};

function formatDueLabel(due) {
    if (!due) return '';
    const parts = due.split('-');
    return `${parts[1]}/${parts[2]}`;
}
function isOverdue(task) {
    if (!task.due || task.status === 'done') return false;
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    return task.due < today;
}

function renderTasks(tasks) {
    const cols = { todo: 'col-todo', progress: 'col-progress', review: 'col-review', done: 'col-done' };
    Object.values(cols).forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = '';
    });
    let counts = { todo: 0, progress: 0, review: 0, done: 0 };

    const q = taskSearchQuery.toLowerCase();
    const visible = tasks.filter((t) => {
        if (!cols[t.status]) return false;
        if (taskPriorityFilter && t.priority !== taskPriorityFilter) return false;
        if (!q) return true;
        const haystack = [t.title, t.desc, t.assignee, (t.labels || []).join(' ')].join(' ').toLowerCase();
        return haystack.indexOf(q) !== -1;
    });

    visible.forEach((task) => {
        counts[task.status]++;
        const taskEl = document.createElement('div');
        if (taskEditMode) {
            taskEl.className =
                'bg-slate-800/80 p-3 sm:p-4 rounded-lg border border-slate-700 shadow-sm hover:border-slate-500 transition group relative cursor-grab active:cursor-grabbing select-none';
            taskEl.draggable = true;
            taskEl.setAttribute('ondragstart', `handleDragStart(event, ${task.id})`);
            taskEl.setAttribute('ondragend', 'handleDragEnd(event)');
            taskEl.setAttribute('onclick', `openEditTaskModal(${task.id})`);
        } else {
            taskEl.className =
                'bg-slate-800/80 p-3 sm:p-4 rounded-lg border border-slate-700 shadow-sm hover:border-slate-500 transition group relative cursor-pointer select-none';
            taskEl.draggable = false;
            taskEl.setAttribute('onclick', `openTaskPreview(${task.id})`);
        }

        let statusColor = 'bg-slate-500';
        if (task.status === 'progress') statusColor = 'bg-amber-500';
        if (task.status === 'review') statusColor = 'bg-purple-500';
        if (task.status === 'done') statusColor = 'bg-emerald-500';

        const prio = PRIORITY_META[task.priority];
        const overdue = isOverdue(task);
        const labels = (task.labels || [])
            .map(
                (l) =>
                    `<span class="px-1.5 py-0.5 rounded bg-slate-700/60 text-slate-300 text-[10px] font-medium">${escapeHtml(l)}</span>`
            )
            .join('');

        const moveButtons = taskEditMode
            ? `<div class="flex space-x-1 sm:opacity-0 group-hover:opacity-100 transition">
                ${task.status !== 'todo' ? `<button onclick="event.stopPropagation(); moveTask(${task.id}, 'prev')" class="bg-slate-700 hover:bg-indigo-600/80 text-slate-300 rounded p-1 transition"><i data-lucide="arrow-left" class="w-3 h-3"></i></button>` : ''}
                ${task.status !== 'done' ? `<button onclick="event.stopPropagation(); moveTask(${task.id}, 'next')" class="bg-slate-700 hover:bg-indigo-600/80 text-slate-300 rounded p-1 transition"><i data-lucide="arrow-right" class="w-3 h-3"></i></button>` : ''}
                <button onclick="event.stopPropagation(); deleteTask(${task.id})" class="bg-slate-700 hover:bg-rose-600/80 text-slate-300 rounded p-1 ml-1 transition"><i data-lucide="trash-2" class="w-3 h-3"></i></button>
            </div>`
            : '';

        taskEl.innerHTML = `
                    <div class="absolute left-0 top-0 bottom-0 w-1 ${statusColor} rounded-l-lg opacity-50 group-hover:opacity-100 transition"></div>
                    <div class="pl-2">
                        <div class="flex flex-wrap gap-1.5 mb-1.5 items-center">
                            ${prio ? `<span class="px-1.5 py-0.5 rounded border text-[10px] font-bold ${prio.cls}">${prio.label}</span>` : ''}
                            ${task.due ? `<span class="text-[10px] font-medium flex items-center space-x-1 ${overdue ? 'text-rose-400' : 'text-slate-400'}"><i data-lucide="calendar" class="w-3 h-3"></i><span>${formatDueLabel(task.due)}${overdue ? ' 期限切れ' : ''}</span></span>` : ''}
                        </div>
                        <h4 class="text-sm font-bold text-slate-100 mb-1 leading-snug">${escapeHtml(task.title)}</h4>
                        ${task.desc ? `<p class="text-xs text-slate-400 line-clamp-2 mb-2">${escapeHtml(task.desc)}</p>` : ''}
                        ${labels ? `<div class="flex flex-wrap gap-1 mb-2">${labels}</div>` : ''}
                        <div class="flex justify-between items-center mt-3 pt-2 border-t border-slate-700/60">
                            <div class="flex items-center space-x-2 min-w-0">
                                <span class="text-[10px] font-mono text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded shrink-0">#T-${task.id}</span>
                                ${task.assignee ? `<span class="text-[10px] text-slate-400 flex items-center space-x-1 min-w-0"><span class="w-4 h-4 rounded-full bg-slate-600 flex items-center justify-center text-[9px] font-bold text-white shrink-0">${escapeHtml(task.assignee)[0]}</span><span class="truncate">${escapeHtml(task.assignee)}</span></span>` : ''}
                            </div>
                            ${moveButtons}
                        </div>
                    </div>
                `;
        document.getElementById(cols[task.status]).appendChild(taskEl);
    });
    ['todo', 'progress', 'review', 'done'].forEach((s) => {
        const el = document.getElementById(`count-${s}`);
        if (el) el.innerText = counts[s];
    });
    setTimeout(() => {
        lucide.createIcons();
    }, 10);
}

// --- 表示/編集モードのトグル ---
function toggleTaskMode() {
    taskEditMode = !taskEditMode;
    const toggleBtn = document.getElementById('task-mode-toggle'),
        knob = document.getElementById('task-mode-knob');
    if (toggleBtn) toggleBtn.style.background = taskEditMode ? '#4f46e5' : '#334155';
    if (knob) knob.style.left = taskEditMode ? '25px' : '3px';
    renderTasks(appState.projects[appState.currentProjectId].tasks);
}

// --- タスクのプレビューモーダル（表示モード・読み取り専用） ---
function openTaskPreview(id) {
    const task = appState.projects[appState.currentProjectId].tasks.find((t) => t.id === id);
    if (!task) return;
    document.getElementById('task-preview-name').innerText = task.title || '無題のタスク';
    document.getElementById('task-preview-desc').innerText = task.desc || '詳細はありません。';
    const statusText = { todo: '未着手', progress: '進行中', review: '確認中', done: '完了' }[task.status] || task.status;
    document.getElementById('task-preview-status').innerText = statusText;
    document.getElementById('task-preview-status').className =
        `text-[10px] font-bold px-2 py-0.5 rounded-full ${PRIORITY_STATUS_META[task.status] || 'bg-slate-700 text-slate-300'}`;
    const meta = [];
    if (task.priority) meta.push(`優先度: ${PRIORITY_META[task.priority].label}`);
    if (task.due)
        meta.push(
            `期限: ${formatDueLabel(task.due)}${isOverdue(task) ? ' (期限切れ)' : ''}`
        );
    if (task.assignee) meta.push(`担当: ${escapeHtml(task.assignee)}`);
    meta.push(`#T-${task.id}`);
    document.getElementById('task-preview-meta').innerHTML = meta
        .map((m) => `<span class="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">${m}</span>`)
        .join('');
    document.getElementById('task-preview-labels').innerHTML = (task.labels || [])
        .map(
            (l) =>
                `<span class="px-1.5 py-0.5 rounded bg-slate-700/60 text-slate-300 text-[10px] font-medium">${escapeHtml(l)}</span>`
        )
        .join('');
    document.getElementById('modal-task-preview').classList.remove('hidden');
    setTimeout(() => {
        lucide.createIcons();
    }, 10);
}
function closeTaskPreview() {
    document.getElementById('modal-task-preview').classList.add('hidden');
}

// --- タスクの追加 / 編集モーダル ---
function openTaskModal() {
    editingTaskId = null;
    document.getElementById('modal-task-title').innerText = '新規タスク追加';
    document.getElementById('task-submit-label').innerText = '追加';
    ['task-title', 'task-desc', 'task-assignee', 'task-due', 'task-labels'].forEach(
        (id) => (document.getElementById(id).value = '')
    );
    document.getElementById('task-priority').value = '';
    document.getElementById('modal-task').classList.remove('hidden');
    setTimeout(() => {
        document.getElementById('task-title').focus();
    }, 10);
}
function openEditTaskModal(id) {
    const task = appState.projects[appState.currentProjectId].tasks.find((t) => t.id === id);
    if (!task) return;
    editingTaskId = id;
    document.getElementById('modal-task-title').innerText = 'タスクを編集';
    document.getElementById('task-submit-label').innerText = '保存';
    document.getElementById('task-title').value = task.title || '';
    document.getElementById('task-desc').value = task.desc || '';
    document.getElementById('task-assignee').value = task.assignee || '';
    document.getElementById('task-due').value = task.due || '';
    document.getElementById('task-priority').value = task.priority || '';
    document.getElementById('task-labels').value = (task.labels || []).join(', ');
    document.getElementById('modal-task').classList.remove('hidden');
    setTimeout(() => {
        document.getElementById('task-title').focus();
    }, 10);
}
function closeTaskModal() {
    editingTaskId = null;
    document.getElementById('modal-task').classList.add('hidden');
}
function submitTask() {
    const title = document.getElementById('task-title').value.trim();
    if (!title) return;
    const proj = appState.projects[appState.currentProjectId];
    const data = {
        title,
        desc: document.getElementById('task-desc').value.trim(),
        assignee: document.getElementById('task-assignee').value.trim(),
        due: document.getElementById('task-due').value,
        priority: document.getElementById('task-priority').value,
        labels: document
            .getElementById('task-labels')
            .value.split(',')
            .map((s) => s.trim())
            .filter(Boolean)
    };
    if (editingTaskId !== null) {
        const task = proj.tasks.find((t) => t.id === editingTaskId);
        if (task) Object.assign(task, data);
    } else {
        proj.tasks.push(Object.assign({ id: Math.floor(Math.random() * 9000) + 1000, status: 'todo' }, data));
    }
    closeTaskModal();
    commit();
    updateUI();
}
function moveTask(id, direction) {
    const statuses = ['todo', 'progress', 'review', 'done'];
    const tasks = appState.projects[appState.currentProjectId].tasks;
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    let idx = statuses.indexOf(task.status);
    if (direction === 'next' && idx < 3) task.status = statuses[idx + 1];
    if (direction === 'prev' && idx > 0) task.status = statuses[idx - 1];
    commit();
    updateUI();
}
function deleteTask(id) {
    if (!confirm('削除しますか？')) return;
    appState.projects[appState.currentProjectId].tasks = appState.projects[appState.currentProjectId].tasks.filter(
        (t) => t.id !== id
    );
    commit();
    updateUI();
}

// --- 検索 / フィルタ ---
function applyTaskFilter() {
    taskSearchQuery = document.getElementById('task-search-input').value.trim();
    taskPriorityFilter = document.getElementById('task-priority-filter').value;
    renderTasks(appState.projects[appState.currentProjectId].tasks);
}
function resetTaskFilter() {
    document.getElementById('task-search-input').value = '';
    document.getElementById('task-priority-filter').value = '';
    taskSearchQuery = '';
    taskPriorityFilter = '';
    renderTasks(appState.projects[appState.currentProjectId].tasks);
}

// --- ドラッグ＆ドロップ ---
function handleDragStart(e, id) {
    if (!taskEditMode) return;
    dragTaskId = id;
    if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(id));
    }
    const el = e.currentTarget;
    if (el) el.classList.add('opacity-40', 'ring-2', 'ring-indigo-500/60');
}
function handleDragEnd(e) {
    if (!taskEditMode) return;
    dragTaskId = null;
    const el = e.currentTarget;
    if (el) el.classList.remove('opacity-40', 'ring-2', 'ring-indigo-500/60');
    clearColumnHighlights();
}
function handleDragOver(e) {
    if (!taskEditMode) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    e.currentTarget.classList.add('ring-2', 'ring-indigo-500/60', 'bg-slate-700/40');
}
function handleDragLeave(e) {
    if (!taskEditMode) return;
    e.currentTarget.classList.remove('ring-2', 'ring-indigo-500/60', 'bg-slate-700/40');
}
function handleDrop(e, status) {
    if (!taskEditMode) return;
    e.preventDefault();
    let id = dragTaskId;
    if (id === null) id = Number(e.dataTransfer && e.dataTransfer.getData('text/plain'));
    const tasks = appState.projects[appState.currentProjectId].tasks;
    const task = tasks.find((t) => t.id === id);
    if (task && task.status !== status) {
        task.status = status;
        commit();
        updateUI();
    }
    clearColumnHighlights();
}
function clearColumnHighlights() {
    document
        .querySelectorAll('.board-col')
        .forEach((el) => el.classList.remove('ring-2', 'ring-indigo-500/60', 'bg-slate-700/40'));
}
