const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const HttpError = require('../utils/httpError');

const SALT_ROUNDS = 10;
const MIN_PASSWORD_LENGTH = 6;
const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 255;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(email) {
  return String(email).trim().toLowerCase();
}

// Convert a database row (snake_case) to an API user object (camelCase).
// Notice password_hash is intentionally never included here.
function mapUserRow(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt: row.created_at,
  };
}

function getJwtConfig() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new HttpError(500, 'Server authentication is not configured.');
  }
  return {
    secret,
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  };
}

function signToken(user) {
  const { secret, expiresIn } = getJwtConfig();
  return jwt.sign({ sub: user.id, email: user.email }, secret, { expiresIn });
}

async function registerUser({ name, email, password }) {
  const trimmedName = typeof name === 'string' ? name.trim() : '';
  if (!trimmedName) {
    throw new HttpError(400, 'Please enter your name.');
  }
  if (trimmedName.length > MAX_NAME_LENGTH) {
    throw new HttpError(400, `Name must be ${MAX_NAME_LENGTH} characters or fewer.`);
  }

  const normalizedEmail = typeof email === 'string' ? normalizeEmail(email) : '';
  if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail) || normalizedEmail.length > MAX_EMAIL_LENGTH) {
    throw new HttpError(400, 'Please enter a valid email address.');
  }

  if (typeof password !== 'string' || password.length === 0) {
    throw new HttpError(400, 'Please enter a password.');
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new HttpError(400, `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
  }

  // Check early for a friendly 409 response (the UNIQUE constraint also protects against races).
  const existing = await db.query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
  if (existing.rows.length > 0) {
    throw new HttpError(409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const result = await db.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, name, email, created_at`,
    [trimmedName, normalizedEmail, passwordHash]
  );

  const user = mapUserRow(result.rows[0]);
  const token = signToken(user);

  return { token, user };
}

async function loginUser({ email, password }) {
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    throw new HttpError(400, 'Please enter your email and password.');
  }

  const normalizedEmail = normalizeEmail(email);

  const result = await db.query(
    `SELECT id, name, email, password_hash, created_at
     FROM users
     WHERE email = $1`,
    [normalizedEmail]
  );

  // Use the same generic message whether email or password is wrong
  // so attackers cannot guess which emails are registered.
  if (result.rows.length === 0) {
    throw new HttpError(401, 'Invalid email or password.');
  }

  const userRow = result.rows[0];
  const isPasswordValid = await bcrypt.compare(password, userRow.password_hash);
  if (!isPasswordValid) {
    throw new HttpError(401, 'Invalid email or password.');
  }

  const user = mapUserRow(userRow);
  const token = signToken(user);

  return { token, user };
}

async function getUserById(userId) {
  const result = await db.query(
    `SELECT id, name, email, created_at
     FROM users
     WHERE id = $1`,
    [userId]
  );

  if (result.rows.length === 0) {
    throw new HttpError(401, 'User account not found. Please log in again.');
  }

  return mapUserRow(result.rows[0]);
}

module.exports = {
  registerUser,
  loginUser,
  getUserById,
};
