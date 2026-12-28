// Require testDb first so NODE_ENV="test" is set before app.js loads db.js.
const testDb = require('./testDb');
const request = require('supertest');
const bcrypt = require('bcrypt');
const app = require('../src/app');

describe('Authentication API', () => {
  beforeAll(async () => {
    await testDb.ensureTestSchema();
  });

  beforeEach(async () => {
    await testDb.resetDatabase();
  });

  afterAll(async () => {
    await testDb.closeDatabase();
  });

  test('POST /api/auth/register hashes password, normalizes email, and hides password_hash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: '  Asha Rao  ',
      email: '  Asha@Example.COM ',
      password: 'Password123',
    });

    expect(res.status).toBe(201);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.user).toMatchObject({
      name: 'Asha Rao',
      email: 'asha@example.com',
    });
    expect(res.body.user.id).toBeDefined();
    expect(res.body.user.createdAt).toBeDefined();
    expect(res.body.user.password_hash).toBeUndefined();
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.user.password).toBeUndefined();

    // Verify password is stored hashed in PostgreSQL.
    const dbRes = await testDb.query('SELECT password_hash FROM users WHERE email = $1', [
      'asha@example.com',
    ]);
    expect(dbRes.rows).toHaveLength(1);
    const storedHash = dbRes.rows[0].password_hash;
    expect(storedHash).not.toBe('Password123');
    expect(await bcrypt.compare('Password123', storedHash)).toBe(true);
  });

  test('POST /api/auth/register rejects duplicate email (case-insensitive) with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Asha Rao',
      email: 'asha@example.com',
      password: 'Password123',
    });

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Another User',
      email: 'ASHA@example.com',
      password: 'Password456',
    });

    expect(dupRes.status).toBe(409);
    expect(dupRes.body.message).toBe('An account with this email already exists.');
  });

  test('POST /api/auth/register validates required fields', async () => {
    const missingName = await request(app).post('/api/auth/register').send({
      name: '   ',
      email: 'asha@example.com',
      password: 'Password123',
    });
    expect(missingName.status).toBe(400);

    const invalidEmail = await request(app).post('/api/auth/register').send({
      name: 'Asha',
      email: 'not-an-email',
      password: 'Password123',
    });
    expect(invalidEmail.status).toBe(400);

    const shortPassword = await request(app).post('/api/auth/register').send({
      name: 'Asha',
      email: 'asha@example.com',
      password: '123',
    });
    expect(shortPassword.status).toBe(400);
  });

  test('POST /api/auth/login succeeds with valid credentials and hides password_hash', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Asha Rao',
      email: 'asha@example.com',
      password: 'Password123',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'ASHA@EXAMPLE.COM',
      password: 'Password123',
    });

    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.user.email).toBe('asha@example.com');
    expect(res.body.user.password_hash).toBeUndefined();
    expect(res.body.user.password).toBeUndefined();
  });

  test('POST /api/auth/login returns 401 with generic message for wrong credentials', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Asha Rao',
      email: 'asha@example.com',
      password: 'Password123',
    });

    const wrongPassword = await request(app).post('/api/auth/login').send({
      email: 'asha@example.com',
      password: 'WrongPassword',
    });
    expect(wrongPassword.status).toBe(401);
    expect(wrongPassword.body.message).toBe('Invalid email or password.');

    const unknownEmail = await request(app).post('/api/auth/login').send({
      email: 'missing@example.com',
      password: 'Password123',
    });
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body.message).toBe('Invalid email or password.');
  });

  test('GET /api/auth/me returns the logged-in user for a valid Bearer token', async () => {
    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Asha Rao',
      email: 'asha@example.com',
      password: 'Password123',
    });

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${registerRes.body.token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.user).toMatchObject({
      id: registerRes.body.user.id,
      name: 'Asha Rao',
      email: 'asha@example.com',
    });
    expect(meRes.body.user.password_hash).toBeUndefined();
  });

  test('GET /api/auth/me rejects missing or invalid tokens with 401', async () => {
    const missing = await request(app).get('/api/auth/me');
    expect(missing.status).toBe(401);

    const badFormat = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Token abc');
    expect(badFormat.status).toBe(401);

    const invalid = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not-a-real-jwt');
    expect(invalid.status).toBe(401);
  });
});
