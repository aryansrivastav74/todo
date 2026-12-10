const request = require('supertest');
const { createApp } = require('../src/app');
const { MemoryStore } = require('../src/db');

describe('Todo API', () => {
  let app;

  beforeEach(() => {
    app = createApp(new MemoryStore());
  });

  test('GET /health returns ok status', async () => {
    const res = await request(app).get('/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.storage).toBe('memory');
  });

  test('GET /api/todos returns empty list initially', async () => {
    const res = await request(app).get('/api/todos');
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('POST /api/todos creates a todo and validates empty titles', async () => {
    const badRes = await request(app).post('/api/todos').send({ title: '   ' });
    expect(badRes.statusCode).toBe(400);

    const createdRes = await request(app)
      .post('/api/todos')
      .send({ title: 'Prepare Docker KT' });
    expect(createdRes.statusCode).toBe(201);
    expect(createdRes.body.id).toBe(1);
    expect(createdRes.body.title).toBe('Prepare Docker KT');
    expect(createdRes.body.completed).toBe(false);
  });

  test('PUT /api/todos/:id updates completion state and title', async () => {
    const created = await request(app)
      .post('/api/todos')
      .send({ title: 'Write Dockerfile' });

    const updated = await request(app)
      .put(`/api/todos/${created.body.id}`)
      .send({ completed: true, title: 'Write multi-stage Dockerfile' });

    expect(updated.statusCode).toBe(200);
    expect(updated.body.completed).toBe(true);
    expect(updated.body.title).toBe('Write multi-stage Dockerfile');
  });

  test('DELETE /api/todos/:id removes a todo and returns 404 for missing ID', async () => {
    const created = await request(app)
      .post('/api/todos')
      .send({ title: 'Temporary task' });

    const deleted = await request(app).delete(`/api/todos/${created.body.id}`);
    expect(deleted.statusCode).toBe(204);

    const missing = await request(app).delete(`/api/todos/${created.body.id}`);
    expect(missing.statusCode).toBe(404);
  });
});

