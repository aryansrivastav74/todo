const { MemoryStore } = require('./memoryStore');
const { PostgresStore } = require('./postgresStore');

function createStore(databaseUrl = process.env.DATABASE_URL) {
  if (databaseUrl) {
    return new PostgresStore(databaseUrl);
  }
  return new MemoryStore();
}

module.exports = { createStore, MemoryStore, PostgresStore };

