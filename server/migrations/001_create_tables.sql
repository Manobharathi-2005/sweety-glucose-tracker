-- Sweety - Blood Glucose Tracker
-- Migration 001: Create users and readings tables
--
-- Core rule: One user + one calendar date + one slot = one reading.
-- Because only four fixed slots are allowed by the CHECK constraint and
-- (user_id, reading_date, slot) is UNIQUE, PostgreSQL itself guarantees
-- a maximum of 4 readings per user per day. The API still runs friendly
-- validation checks first so users get clear messages.

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  -- Always store emails trimmed and lowercased in the app before inserting.
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS readings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reading_date DATE NOT NULL,
  slot VARCHAR(20) NOT NULL CHECK (
    slot IN ('morning', 'after_breakfast', 'after_lunch', 'after_dinner')
  ),
  value_mg_dl INTEGER NOT NULL CHECK (value_mg_dl BETWEEN 40 AND 600),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_user_date_slot UNIQUE (user_id, reading_date, slot)
);

-- Speeds up queries that fetch a user's readings for a date or date range.
CREATE INDEX IF NOT EXISTS idx_readings_user_date
  ON readings (user_id, reading_date);
