const path = require('path');
const express = require('express');
const { createStore } = require('./db');

function parseId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function createApp(store = createStore()) {
  const app = express();

  app.use(express.json());
  app.use(express.static(path.join(__dirname, 'public')));

  app.get('/health', async (_req, res) => {
    try {
      const dbHealth = await store.checkHealth();
      res.status(200).json({
        status: 'ok',
        version: process.env.APP_VERSION || 'dev',
        uptime: Math.floor(process.uptime()),
        ...dbHealth,
      });
    } catch (err) {
      res.status(503).json({
        status: 'error',
        error: 'Database unavailable',
        details: err.message,
      });
    }
  });

  app.get('/api/todos', async (_req, res, next) => {
    try {
      const todos = await store.list();
      res.json(todos);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/todos', async (req, res, next) => {
    try {
      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      if (!title) {
        return res.status(400).json({ error: 'Title is required' });
      }
      if (title.length > 255) {
        return res.status(400).json({ error: 'Title must be 255 characters or fewer' });
      }

      const todo = await store.create(title);
      return res.status(201).json(todo);
    } catch (err) {
      return next(err);
    }
  });

  app.put('/api/todos/:id', async (req, res, next) => {
    try {
      const id = parseId(req.params.id);
      if (!id) {
        return res.status(400).json({ error: 'Invalid todo ID' });
      }

      const updates = {};
      if (req.body?.title !== undefined) {
        if (typeof req.body.title !== 'string' || !req.body.title.trim()) {
          return res.status(400).json({ error: 'Title must be a non-empty string' });
        }
        updates.title = req.body.title.trim();
      }
      if (req.body?.completed !== undefined) {
        if (typeof req.body.completed !== 'boolean') {
          return res.status(400).json({ error: 'Completed must be a boolean' });
        }
        updates.completed = req.body.completed;
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ error: 'Provide title or completed to update' });
      }

      const updated = await store.update(id, updates);
      if (!updated) {
        return res.status(404).json({ error: 'Todo not found' });
      }

      return res.json(updated);
    } catch (err) {
      return next(err);
    }
  });

  app.delete('/api/todos/:id', async (req, res, next) => {
    try {
      const id = parseId(req.params.id);
      if (!id) {
        return res.status(400).json({ error: 'Invalid todo ID' });
      }

      const removed = await store.remove(id);
      if (!removed) {
        return res.status(404).json({ error: 'Todo not found' });
      }

      return res.status(204).send();
    } catch (err) {
      return next(err);
    }
  });

  app.use((err, _req, res, _next) => {
    console.error('Unhandled request error:', err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

module.exports = { createApp };

