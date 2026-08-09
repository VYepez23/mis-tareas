const STORAGE_KEY = 'mis-tareas';
const PROJECTS_STORAGE_KEY = 'mis-tareas-projects';
const ACTIVE_PROJECT_STORAGE_KEY = 'mis-tareas-active-project';
const DEFAULT_PROJECT = { id: 'general', name: 'General' };
const ALL_FILTER_ID = 'all';
const PRIORITIES = [
  { id: 'high', label: 'Alta' },
  { id: 'medium', label: 'Media' },
  { id: 'low', label: 'Baja' }
];
const DEFAULT_PRIORITY = 'medium';

const input = document.getElementById('task-input');
const dateInput = document.getElementById('task-date-input');
const taskProjectSelect = document.getElementById('task-project-select');
const taskPrioritySelect = document.getElementById('task-priority-select');
const addBtn = document.getElementById('add-btn');
const clearCompletedBtn = document.getElementById('clear-completed-btn');
const taskList = document.getElementById('task-list');
const emptyState = document.getElementById('empty-state');
const projectInput = document.getElementById('project-input');
const addProjectBtn = document.getElementById('add-project-btn');
const projectTabs = document.getElementById('project-tabs');

let tasks = loadTasks();
const rowElements = new Map();

let projects = loadProjects();
saveProjects();
let activeProjectId = loadActiveProjectId();

function loadTasks() {
  let list;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    list = Array.isArray(parsed) ? parsed : [];
  } catch {
    list = [];
  }

  for (const task of list) {
    if (!task.projectId) task.projectId = DEFAULT_PROJECT.id;
    if (!task.priority) task.priority = DEFAULT_PRIORITY;
  }
  return list;
}

function priorityLabel(id) {
  return PRIORITIES.find((priority) => priority.id === id)?.label || '';
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function makeId() {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function loadProjects() {
  let list;
  try {
    const raw = localStorage.getItem(PROJECTS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    list = Array.isArray(parsed) ? parsed : [];
  } catch {
    list = [];
  }

  if (!list.some((project) => project.id === DEFAULT_PROJECT.id)) {
    list.unshift(DEFAULT_PROJECT);
  }

  return list;
}

function saveProjects() {
  localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
}

function loadActiveProjectId() {
  return localStorage.getItem(ACTIVE_PROJECT_STORAGE_KEY) || ALL_FILTER_ID;
}

function saveActiveProjectId() {
  localStorage.setItem(ACTIVE_PROJECT_STORAGE_KEY, activeProjectId);
}

function setActiveProject(id) {
  activeProjectId = id;
  saveActiveProjectId();
  renderProjectTabs();
  applyProjectFilter();
  resetProjectSelectDefault();
}

function renderProjectTabs() {
  projectTabs.innerHTML = '';

  const allTab = document.createElement('button');
  allTab.type = 'button';
  allTab.className = 'project-tab';
  allTab.classList.toggle('active', activeProjectId === ALL_FILTER_ID);
  allTab.textContent = 'Todos';
  allTab.addEventListener('click', () => setActiveProject(ALL_FILTER_ID));
  projectTabs.appendChild(allTab);

  for (const project of projects) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'project-tab';
    tab.classList.toggle('active', project.id === activeProjectId);
    tab.textContent = project.name;
    tab.addEventListener('click', () => setActiveProject(project.id));
    projectTabs.appendChild(tab);
  }
}

function renderProjectOptions() {
  taskProjectSelect.innerHTML = '';
  for (const project of projects) {
    const option = document.createElement('option');
    option.value = project.id;
    option.textContent = project.name;
    taskProjectSelect.appendChild(option);
  }
}

function computeDefaultProjectForAdd() {
  return activeProjectId === ALL_FILTER_ID ? DEFAULT_PROJECT.id : activeProjectId;
}

function resetProjectSelectDefault() {
  taskProjectSelect.value = computeDefaultProjectForAdd();
}

function addProject() {
  const name = projectInput.value.trim();
  if (!name) return;

  const project = { id: makeId(), name };
  projects.push(project);
  saveProjects();
  renderProjectOptions();

  setActiveProject(project.id);

  projectInput.value = '';
  projectInput.focus();
}

function formatDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' });
}

function taskMatchesFilter(task) {
  return activeProjectId === ALL_FILTER_ID || task.projectId === activeProjectId;
}

function applyProjectFilter() {
  for (const task of tasks) {
    const row = rowElements.get(task.id);
    if (row) row.hidden = !taskMatchesFilter(task);
  }
  updateEmptyState();
  updateClearBtnVisibility();
}

function updateEmptyState() {
  const visibleCount = tasks.filter(taskMatchesFilter).length;
  emptyState.hidden = visibleCount > 0;

  const activeProject = projects.find((project) => project.id === activeProjectId);
  emptyState.textContent = activeProject
    ? `No tienes tareas en "${activeProject.name}" todavía.`
    : 'No tienes tareas todavía.';
}

function updateClearBtnVisibility() {
  clearCompletedBtn.hidden = !tasks.some((task) => task.completed && taskMatchesFilter(task));
}

const PENCIL_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"></path></svg>`;
const TRASH_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"></path><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path></svg>`;

function renderViewContent(content, task) {
  content.innerHTML = '';

  const span = document.createElement('span');
  span.className = 'task-text';
  span.textContent = task.text;
  content.appendChild(span);

  const meta = document.createElement('div');
  meta.className = 'task-meta';

  if (task.date) {
    const dateLabel = document.createElement('span');
    dateLabel.className = 'task-date';
    dateLabel.textContent = formatDate(task.date);
    meta.appendChild(dateLabel);
  }

  const priorityBadge = document.createElement('span');
  priorityBadge.className = 'priority-badge';
  const priorityDot = document.createElement('span');
  priorityDot.className = `priority-dot priority-dot-${task.priority}`;
  priorityBadge.appendChild(priorityDot);
  priorityBadge.append(priorityLabel(task.priority));
  meta.appendChild(priorityBadge);

  content.appendChild(meta);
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

  const editRow = document.createElement('div');
  editRow.className = 'edit-row';

  const dateEdit = document.createElement('input');
  dateEdit.type = 'date';
  dateEdit.className = 'edit-date-input';
  dateEdit.value = task.date || '';
  dateEdit.setAttribute('aria-label', 'Editar fecha límite');

  const priorityEdit = document.createElement('select');
  priorityEdit.className = 'edit-priority-select';
  priorityEdit.setAttribute('aria-label', 'Editar prioridad');
  for (const priority of PRIORITIES) {
    const option = document.createElement('option');
    option.value = priority.id;
    option.textContent = priority.label;
    if (priority.id === task.priority) option.selected = true;
    priorityEdit.appendChild(option);
  }

  editRow.appendChild(dateEdit);
  editRow.appendChild(priorityEdit);

  content.appendChild(textInput);
  content.appendChild(editRow);

  const row = content.closest('.task-row');

  const save = () => {
    const newText = textInput.value.trim();
    if (!newText) return;
    task.text = newText;
    task.date = dateEdit.value || '';
    task.priority = priorityEdit.value || DEFAULT_PRIORITY;
    saveTasks();
    if (row) applyPriorityClass(row, task.priority);
    renderViewContent(content, task);
    renderViewActions(actions, content, task);
    reorderRows();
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

function applyPriorityClass(row, priority) {
  for (const p of PRIORITIES) {
    row.classList.remove(`priority-${p.id}`);
  }
  row.classList.add(`priority-${priority}`);
}

function buildRow(task) {
  const row = document.createElement('li');
  row.className = 'task-row';
  row.classList.toggle('completed', task.completed);
  applyPriorityClass(row, task.priority);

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

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 };

function sortedTasks() {
  return [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) return Number(a.completed) - Number(b.completed);

    const aHasDate = Boolean(a.date);
    const bHasDate = Boolean(b.date);
    if (aHasDate !== bHasDate) return aHasDate ? -1 : 1;
    if (aHasDate && a.date !== b.date) return a.date < b.date ? -1 : 1;

    return (PRIORITY_ORDER[a.priority] ?? 1) - (PRIORITY_ORDER[b.priority] ?? 1);
  });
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
  applyProjectFilter();
}

function addTask() {
  const text = input.value.trim();
  if (!text) return;

  const task = {
    id: makeId(),
    text,
    date: dateInput.value || '',
    projectId: taskProjectSelect.value || DEFAULT_PROJECT.id,
    priority: taskPrioritySelect.value || DEFAULT_PRIORITY,
    completed: false
  };
  tasks.push(task);
  saveTasks();

  rowElements.set(task.id, buildRow(task));
  reorderRows();
  applyProjectFilter();

  input.value = '';
  dateInput.value = '';
  resetProjectSelectDefault();
  input.focus();
}

function clearCompleted() {
  const completedIds = tasks.filter((task) => task.completed && taskMatchesFilter(task)).map((task) => task.id);
  if (completedIds.length === 0) return;

  const confirmed = confirm('¿Seguro que quieres eliminar las tareas completadas?');
  if (!confirmed) return;

  const completedIdSet = new Set(completedIds);
  tasks = tasks.filter((task) => !completedIdSet.has(task.id));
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
addProjectBtn.addEventListener('click', addProject);

input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    addTask();
  }
});

projectInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    addProject();
  }
});

renderProjectOptions();
renderProjectTabs();
renderAll();
resetProjectSelectDefault();
