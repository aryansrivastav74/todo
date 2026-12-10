const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const list = document.getElementById('todo-list');
const emptyState = document.getElementById('empty-state');
const stats = document.getElementById('stats');
const errorBanner = document.getElementById('error-banner');
const healthBadge = document.getElementById('health-badge');

function showError(message) {
  errorBanner.textContent = message;
  errorBanner.classList.remove('hidden');
}

function clearError() {
  errorBanner.textContent = '';
  errorBanner.classList.add('hidden');
}

async function loadHealth() {
  try {
    const res = await fetch('/health');
    const data = await res.json();
    if (res.ok) {
      const versionLabel = data.version ? ` · ${data.version}` : '';
      healthBadge.textContent = `Healthy (${data.storage}${versionLabel})`;
      healthBadge.className = 'badge badge-ok';
    } else {
      healthBadge.textContent = 'Degraded';
      healthBadge.className = 'badge badge-error';
    }
  } catch {
    healthBadge.textContent = 'Offline';
    healthBadge.className = 'badge badge-error';
  }
}

function renderTodos(todos) {
  list.innerHTML = '';
  const completedCount = todos.filter((t) => t.completed).length;
  stats.textContent =
    todos.length > 0 ? `${completedCount} of ${todos.length} completed` : '';

  if (todos.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }
  emptyState.classList.add('hidden');

  for (const todo of todos) {
    const li = document.createElement('li');
    li.className = 'todo-item';

    const label = document.createElement('label');
    label.className = 'todo-label';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = todo.completed;
    checkbox.addEventListener('change', () => toggleTodo(todo.id, checkbox.checked));

    const span = document.createElement('span');
    span.className = `todo-title${todo.completed ? ' completed' : ''}`;
    span.textContent = todo.title;

    label.append(checkbox, span);

    const delBtn = document.createElement('button');
    delBtn.className = 'delete-btn';
    delBtn.type = 'button';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', () => deleteTodo(todo.id));

    li.append(label, delBtn);
    list.append(li);
  }
}

async function loadTodos() {
  try {
    clearError();
    const res = await fetch('/api/todos');
    if (!res.ok) throw new Error('Failed to load todos');
    const todos = await res.json();
    renderTodos(todos);
  } catch (err) {
    showError(err.message);
  }
}

async function addTodo(title) {
  try {
    clearError();
    const res = await fetch('/api/todos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || 'Failed to add todo');
    }
    input.value = '';
    await loadTodos();
  } catch (err) {
    showError(err.message);
  }
}

async function toggleTodo(id, completed) {
  try {
    clearError();
    const res = await fetch(`/api/todos/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed }),
    });
    if (!res.ok) throw new Error('Failed to update todo');
    await loadTodos();
  } catch (err) {
    showError(err.message);
  }
}

async function deleteTodo(id) {
  try {
    clearError();
    const res = await fetch(`/api/todos/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete todo');
    await loadTodos();
  } catch (err) {
    showError(err.message);
  }
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const title = input.value.trim();
  if (title) {
    addTodo(title);
  }
});

loadHealth();
loadTodos();

