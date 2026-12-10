const { createApp } = require('./app');
const { createStore } = require('./db');

const PORT = Number(process.env.PORT) || 3000;

async function start() {
  const store = createStore();
  await store.init();

  const app = createApp(store);
  const server = app.listen(PORT, '0.0.0.0', () => {
    const mode = process.env.DATABASE_URL ? 'PostgreSQL' : 'in-memory';
    console.log(`Todo app listening on http://0.0.0.0:${PORT} (storage: ${mode})`);
  });

  const shutdown = async (signal) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      try {
        await store.close();
        process.exit(0);
      } catch (err) {
        console.error('Error closing store:', err);
        process.exit(1);
      }
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

