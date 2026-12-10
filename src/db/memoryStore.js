class MemoryStore {
  constructor() {
    this.todos = [];
    this.nextId = 1;
  }

  async init() {
    return;
  }

  async checkHealth() {
    return { status: 'ok', storage: 'memory' };
  }

  async list() {
    return [...this.todos].sort((a, b) => b.id - a.id);
  }

  async getById(id) {
    return this.todos.find((todo) => todo.id === id) || null;
  }

  async create(title) {
    const now = new Date().toISOString();
    const todo = {
      id: this.nextId++,
      title,
      completed: false,
      created_at: now,
      updated_at: now,
    };
    this.todos.push(todo);
    return todo;
  }

  async update(id, { title, completed }) {
    const todo = this.todos.find((item) => item.id === id);
    if (!todo) return null;

    if (title !== undefined) {
      todo.title = title;
    }
    if (completed !== undefined) {
      todo.completed = completed;
    }
    todo.updated_at = new Date().toISOString();
    return todo;
  }

  async remove(id) {
    const index = this.todos.findIndex((item) => item.id === id);
    if (index === -1) return false;
    this.todos.splice(index, 1);
    return true;
  }

  async close() {
    return;
  }
}

module.exports = { MemoryStore };

