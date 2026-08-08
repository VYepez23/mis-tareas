const STORAGE_KEY = 'mis-tareas';

const input = document.getElementById('task-input');
const dateInput = document.getElementById('task-date-input');
const addBtn = document.getElementById('add-btn');
const clearCompletedBtn = document.getElementById('clear-completed-btn');
const taskList = document.getElementById('task-list');
const emptyState = document.getElementById('empty-state');

let tasks = loadTasks();
const rowElements = new Map();

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function makeId() {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function formatDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' });
}

function updateEmptyState() {
  emptyState.hidden = tasks.length > 0;
}

function updateClearBtnVisibility() {
  clearCompletedBtn.hidden = !tasks.some((task) => task.completed);
}

function buildRow(task) {
  const row = document.createElement('li');
  row.className = 'task-row';
  row.classList.toggle('completed', task.completed);

  const checkboxWrap = document.createElement('label');
  checkboxWrap.className = 'checkbox-wrap';

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'task-checkbox';
  checkbox.checked = task.completed;
  checkbox.setAttribute('aria-label', 'Marcar tarea como completada');
  checkbox.addEventListener('change', () => {
    task.completed = checkbox.checked;
    row.classList.toggle('completed', task.completed);
    saveTasks();
    reorderRows();
    updateClearBtnVisibility();
  });
  checkboxWrap.appendChild(checkbox);

  const content = document.createElement('div');
  content.className = 'task-content';

  const span = document.createElement('span');
  span.className = 'task-text';
  span.textContent = task.text;
  content.appendChild(span);

  if (task.date) {
    const dateLabel = document.createElement('span');
    dateLabel.className = 'task-date';
    dateLabel.textContent = formatDate(task.date);
    content.appendChild(dateLabel);
  }

  row.appendChild(checkboxWrap);
  row.appendChild(content);
  return row;
}

function sortedTasks() {
  return [...tasks].sort((a, b) => Number(a.completed) - Number(b.completed));
}

function reorderRows() {
  for (const task of sortedTasks()) {
    taskList.appendChild(rowElements.get(task.id));
  }
}

function renderAll() {
  taskList.innerHTML = '';
  rowElements.clear();
  for (const task of sortedTasks()) {
    const row = buildRow(task);
    rowElements.set(task.id, row);
    taskList.appendChild(row);
  }
  updateEmptyState();
  updateClearBtnVisibility();
}

function addTask() {
  const text = input.value.trim();
  if (!text) return;

  const task = {
    id: makeId(),
    text,
    date: dateInput.value || '',
    completed: false
  };
  tasks.push(task);
  saveTasks();

  rowElements.set(task.id, buildRow(task));
  reorderRows();
  updateEmptyState();

  input.value = '';
  dateInput.value = '';
  input.focus();
}

function clearCompleted() {
  const completedIds = tasks.filter((task) => task.completed).map((task) => task.id);
  if (completedIds.length === 0) return;

  const confirmed = confirm('¿Seguro que quieres eliminar las tareas completadas?');
  if (!confirmed) return;

  tasks = tasks.filter((task) => !task.completed);
  for (const id of completedIds) {
    rowElements.get(id)?.remove();
    rowElements.delete(id);
  }

  saveTasks();
  updateEmptyState();
  updateClearBtnVisibility();
}

addBtn.addEventListener('click', addTask);
clearCompletedBtn.addEventListener('click', clearCompleted);

input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    addTask();
  }
});

renderAll();
