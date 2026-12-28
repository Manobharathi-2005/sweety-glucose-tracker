// Ensure tests always run against the separate test database.
// This file must be required BEFORE importing app.js or config/db.js.
process.env.NODE_ENV = 'test';
require('dotenv').config();

// Provide safe test-only defaults if JWT vars are missing in the environment.
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1d';

const fs = require('fs');
const path = require('path');
const { pool, query } = require('../src/config/db');

function assertTestDatabase() {
  const dbName = pool.options.database || '';
  if (!dbName.toLowerCase().includes('test')) {
    throw new Error(
      `Refusing to reset database "${dbName}". Test database name must contain "test".`
    );
  }
}

async function ensureTestSchema() {
  assertTestDatabase();
  const migrationPath = path.join(__dirname, '..', 'migrations', '001_create_tables.sql');
  const sql = fs.readFileSync(migrationPath, 'utf8');
  await query(sql);
}

async function resetDatabase() {
  assertTestDatabase();
  await query('TRUNCATE TABLE readings, users RESTART IDENTITY CASCADE');
}

async function closeDatabase() {
  await pool.end();
}

module.exports = {
  pool,
  query,
  ensureTestSchema,
  resetDatabase,
  closeDatabase,
};
