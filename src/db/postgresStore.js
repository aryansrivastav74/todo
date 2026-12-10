const { Pool } = require('pg');

class PostgresStore {
  constructor(connectionString) {
    this.pool = new Pool({ connectionString });
  }

  async init() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS todos (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        completed BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
  }

  async checkHealth() {
    await this.pool.query('SELECT 1');
    return { status: 'ok', storage: 'postgres' };
  }

  async list() {
    const { rows } = await this.pool.query(
      'SELECT id, title, completed, created_at, updated_at FROM todos ORDER BY id DESC'
    );
    return rows;
  }

  async getById(id) {
    const { rows } = await this.pool.query(
      'SELECT id, title, completed, created_at, updated_at FROM todos WHERE id = $1',
      [id]
    );
    return rows[0] || null;
  }

  async create(title) {
    const { rows } = await this.pool.query(
      'INSERT INTO todos (title) VALUES ($1) RETURNING id, title, completed, created_at, updated_at',
      [title]
    );
    return rows[0];
  }

  async update(id, { title, completed }) {
    const existing = await this.getById(id);
    if (!existing) return null;

    const nextTitle = title !== undefined ? title : existing.title;
    const nextCompleted = completed !== undefined ? completed : existing.completed;

    const { rows } = await this.pool.query(
      `UPDATE todos
       SET title = $1, completed = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING id, title, completed, created_at, updated_at`,
      [nextTitle, nextCompleted, id]
    );
    return rows[0];
  }

  async remove(id) {
    const { rowCount } = await this.pool.query('DELETE FROM todos WHERE id = $1', [id]);
    return rowCount > 0;
  }

  async close() {
    await this.pool.end();
  }
}

module.exports = { PostgresStore };

