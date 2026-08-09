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

const PENCIL_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"></path></svg>`;
const TRASH_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"></path><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path></svg>`;

function renderViewContent(content, task) {
  content.innerHTML = '';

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
}

function renderViewActions(actions, content, task) {
  actions.innerHTML = '';

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'icon-btn edit-btn';
  editBtn.setAttribute('aria-label', 'Editar tarea');
  editBtn.innerHTML = PENCIL_ICON;
  editBtn.addEventListener('click', () => renderEditMode(content, actions, task));

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'icon-btn delete-btn';
  deleteBtn.setAttribute('aria-label', 'Eliminar tarea');
  deleteBtn.innerHTML = TRASH_ICON;
  deleteBtn.addEventListener('click', () => deleteTask(task.id));

  actions.appendChild(editBtn);
  actions.appendChild(deleteBtn);
}

function renderEditMode(content, actions, task) {
  content.innerHTML = '';

  const textInput = document.createElement('input');
  textInput.type = 'text';
  textInput.className = 'edit-text-input';
  textInput.value = task.text;
  textInput.setAttribute('aria-label', 'Editar nombre de la tarea');

  const dateEdit = document.createElement('input');
  dateEdit.type = 'date';
  dateEdit.className = 'edit-date-input';
  dateEdit.value = task.date || '';
  dateEdit.setAttribute('aria-label', 'Editar fecha límite');

  content.appendChild(textInput);
  content.appendChild(dateEdit);

  const save = () => {
    const newText = textInput.value.trim();
    if (!newText) return;
    task.text = newText;
    task.date = dateEdit.value || '';
    saveTasks();
    renderViewContent(content, task);
    renderViewActions(actions, content, task);
  };

  textInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      save();
    }
  });

  actions.innerHTML = '';
  const saveBtn = document.createElement('button');
  saveBtn.type = 'button';
  saveBtn.className = 'save-btn';
  saveBtn.textContent = 'Guardar';
  saveBtn.addEventListener('click', save);
  actions.appendChild(saveBtn);

  textInput.focus();
}

function deleteTask(id) {
  const confirmed = confirm('¿Seguro que quieres eliminar esta tarea?');
  if (!confirmed) return;

  tasks = tasks.filter((task) => task.id !== id);
  rowElements.get(id)?.remove();
  rowElements.delete(id);

  saveTasks();
  updateEmptyState();
  updateClearBtnVisibility();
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
  renderViewContent(content, task);

  const actions = document.createElement('div');
  actions.className = 'task-actions';
  renderViewActions(actions, content, task);

  row.appendChild(checkboxWrap);
  row.appendChild(content);
  row.appendChild(actions);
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
