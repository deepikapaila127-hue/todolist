/* =============================================
   TASKFLOW — script.js
   Features: Add, Complete, Delete, Filter,
             LocalStorage, Dark Mode
   ============================================= */

// ─── State ───────────────────────────────────
let tasks = JSON.parse(localStorage.getItem('taskflow-tasks')) || [];
let currentFilter = 'all';

// ─── DOM References ──────────────────────────
const taskInput   = document.getElementById('taskInput');
const addBtn      = document.getElementById('addBtn');
const taskList    = document.getElementById('taskList');
const emptyState  = document.getElementById('emptyState');
const cardFooter  = document.getElementById('cardFooter');
const pendingCount   = document.getElementById('pendingCount');
const completedCount = document.getElementById('completedCount');
const clearBtn    = document.getElementById('clearCompleted');
const darkToggle  = document.getElementById('darkToggle');
const themeIcon   = document.getElementById('themeIcon');
const filterBtns  = document.querySelectorAll('.filter-btn');

// ─── Persistence ─────────────────────────────
function saveTasks() {
  localStorage.setItem('taskflow-tasks', JSON.stringify(tasks));
}

// ─── Add Task ────────────────────────────────
function addTask() {
  const text = taskInput.value.trim();
  if (!text) {
    taskInput.classList.add('shake');
    taskInput.addEventListener('animationend', () => taskInput.classList.remove('shake'), { once: true });
    taskInput.focus();
    return;
  }

  const task = {
    id: Date.now().toString(),
    text,
    completed: false,
    createdAt: new Date().toISOString()
  };

  tasks.unshift(task);
  saveTasks();
  taskInput.value = '';
  taskInput.focus();
  renderTasks();
}

// ─── Toggle Completion ───────────────────────
function toggleTask(id) {
  tasks = tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
  saveTasks();
  renderTasks();
}

// ─── Delete Task ─────────────────────────────
function deleteTask(id) {
  const item = document.querySelector(`[data-id="${id}"]`);
  if (item) {
    item.style.animation = 'slideOut 0.25s ease forwards';
    item.addEventListener('animationend', () => {
      tasks = tasks.filter(t => t.id !== id);
      saveTasks();
      renderTasks();
    }, { once: true });
  }
}

// ─── Clear Completed ─────────────────────────
function clearCompleted() {
  tasks = tasks.filter(t => !t.completed);
  saveTasks();
  renderTasks();
}

// ─── Filtered Tasks ──────────────────────────
function getFilteredTasks() {
  if (currentFilter === 'active')    return tasks.filter(t => !t.completed);
  if (currentFilter === 'completed') return tasks.filter(t => t.completed);
  return tasks;
}

// ─── Render ──────────────────────────────────
function renderTasks() {
  const filtered = getFilteredTasks();
  const pending   = tasks.filter(t => !t.completed).length;
  const completed = tasks.filter(t =>  t.completed).length;

  // Counter
  pendingCount.textContent = pending;
  completedCount.textContent = `${completed} completed`;

  // Footer visibility
  cardFooter.style.display = tasks.length > 0 ? 'flex' : 'none';

  // Empty state
  emptyState.style.display = filtered.length === 0 ? 'flex' : 'none';

  // Build list
  taskList.innerHTML = '';
  filtered.forEach(task => {
    const li = document.createElement('li');
    li.className = `task-item${task.completed ? ' completed' : ''}`;
    li.dataset.id = task.id;

    li.innerHTML = `
      <input
        type="checkbox"
        class="task-checkbox"
        ${task.completed ? 'checked' : ''}
        aria-label="Mark task as ${task.completed ? 'incomplete' : 'complete'}"
      />
      <span class="task-text" tabindex="0" role="button">${escapeHTML(task.text)}</span>
      <button class="delete-btn" aria-label="Delete task">
        <i class="fa-solid fa-xmark"></i>
      </button>
    `;

    // Events
    li.querySelector('.task-checkbox').addEventListener('change', () => toggleTask(task.id));
    li.querySelector('.delete-btn').addEventListener('click', () => deleteTask(task.id));

    // Inline edit (double-click or Enter)
    const textEl = li.querySelector('.task-text');
    textEl.addEventListener('dblclick', () => enableEdit(li, task));
    textEl.addEventListener('keydown', e => { if (e.key === 'Enter') enableEdit(li, task); });

    taskList.appendChild(li);
  });
}

// ─── XSS Guard ───────────────────────────────
function escapeHTML(str) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

// ─── Edit Task (inline) ───────────────────────
function enableEdit(li, task) {
  const span = li.querySelector('.task-text');
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'task-edit';
  input.value = task.text;
  input.setAttribute('aria-label', 'Edit task');

  span.replaceWith(input);
  input.focus();
  input.selectionStart = input.value.length;

  function cancel() {
    renderTasks();
  }

  function save() {
    const v = input.value.trim();
    if (!v) {
      input.classList.add('shake');
      input.addEventListener('animationend', () => input.classList.remove('shake'), { once: true });
      input.focus();
      return;
    }
    tasks = tasks.map(t => t.id === task.id ? { ...t, text: v } : t);
    saveTasks();
    renderTasks();
  }

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') save();
    if (e.key === 'Escape') cancel();
  });

  input.addEventListener('blur', save);
}

// ─── Filter Tabs ─────────────────────────────
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderTasks();
  });
});

// ─── Dark Mode ───────────────────────────────
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeIcon.className = theme === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
  localStorage.setItem('taskflow-theme', theme);
}

darkToggle.addEventListener('click', () => {
  const current = document.documentElement.dataset.theme;
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

// ─── Events ──────────────────────────────────
addBtn.addEventListener('click', addTask);

taskInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') addTask();
});

clearBtn.addEventListener('click', clearCompleted);

// ─── Shake animation style (injected) ────────
const shakeStyle = document.createElement('style');
shakeStyle.textContent = `
  @keyframes shake {
    0%,100% { transform: translateX(0); }
    20%     { transform: translateX(-6px); }
    40%     { transform: translateX(6px); }
    60%     { transform: translateX(-4px); }
    80%     { transform: translateX(4px); }
  }
  .shake { animation: shake 0.35s ease; border-color: #ff5c7a !important; }

  @keyframes slideOut {
    to { opacity: 0; transform: translateX(24px) scale(0.95); }
  }
`;
document.head.appendChild(shakeStyle);

// ─── Init ─────────────────────────────────────
const savedTheme = localStorage.getItem('taskflow-theme') || 'light';
applyTheme(savedTheme);
renderTasks();
taskInput.focus();
