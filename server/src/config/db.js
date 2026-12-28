const { Pool } = require('pg');

// Use a separate database when NODE_ENV is "test" so tests never touch dev data.
const dbName =
  process.env.NODE_ENV === 'test'
    ? process.env.DB_TEST_NAME || 'sweety_test_db'
    : process.env.DB_NAME || 'sweety_db';

// A connection pool reuses open PostgreSQL connections instead of opening
// a brand-new connection for every single HTTP request.
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: dbName,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
});

// Helper for running parameterized SQL queries (protects against SQL injection).
function query(text, params) {
  return pool.query(text, params);
}

module.exports = {
  pool,
  query,
};
