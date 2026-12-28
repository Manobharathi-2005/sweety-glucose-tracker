// Load environment variables from server/.env
require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { pool } = require('../src/config/db');

async function runMigrations() {
  const migrationsDir = path.join(__dirname, '..', 'migrations');

  // Read all .sql files in alphabetical order (001_..., 002_..., etc.).
  const files = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  if (files.length === 0) {
    console.log('No migration files found.');
    return;
  }

  const targetDb =
    process.env.NODE_ENV === 'test'
      ? process.env.DB_TEST_NAME || 'sweety_test_db'
      : process.env.DB_NAME || 'sweety_db';

  console.log(`Running ${files.length} migration(s) on database "${targetDb}"...`);

  const client = await pool.connect();

  try {
    // Run migrations inside a transaction so either all succeed or all roll back.
    await client.query('BEGIN');

    for (const file of files) {
      const filePath = path.join(migrationsDir, file);
      const sql = fs.readFileSync(filePath, 'utf8');
      console.log(`Applying ${file}...`);
      await client.query(sql);
    }

    await client.query('COMMIT');
    console.log('Migrations completed successfully.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Migration failed and was rolled back:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

runMigrations();
