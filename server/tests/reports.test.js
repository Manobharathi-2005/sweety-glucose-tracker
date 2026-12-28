// Require testDb first so NODE_ENV="test" is set before app.js loads db.js.
const testDb = require('./testDb');
const request = require('supertest');
const app = require('../src/app');

async function registerAndGetToken(email, name = 'Test User') {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password123',
  });
  return res.body.token;
}

async function addReading(token, readingDate, slot, valueMgDl) {
  const res = await request(app)
    .post('/api/readings')
    .set('Authorization', `Bearer ${token}`)
    .send({ readingDate, slot, valueMgDl });
  expect(res.status).toBe(201);
  return res.body.reading;
}

describe('Reports API', () => {
  let tokenA;
  let tokenB;

  beforeAll(async () => {
    await testDb.ensureTestSchema();
  });

  beforeEach(async () => {
    await testDb.resetDatabase();
    tokenA = await registerAndGetToken('usera@example.com', 'User A');
    tokenB = await registerAndGetToken('userb@example.com', 'User B');
  });

  afterAll(async () => {
    await testDb.closeDatabase();
  });

  test('rejects unauthenticated requests and invalid date queries', async () => {
    const unauth = await request(app).get('/api/reports?date=2026-10-15');
    expect(unauth.status).toBe(401);

    const missingDate = await request(app)
      .get('/api/reports')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(missingDate.status).toBe(400);

    const invalidDate = await request(app)
      .get('/api/reports?date=2026-02-30')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(invalidDate.status).toBe(400);
  });

  test('returns count 0 and null summary values when no readings exist', async () => {
    const res = await request(app)
      .get('/api/reports?date=2026-10-15')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.status).toBe(200);
    expect(res.body.daily).toEqual({
      startDate: '2026-10-15',
      endDate: '2026-10-15',
      count: 0,
      highest: null,
      lowest: null,
      average: null,
      readings: [],
    });
    expect(res.body.monthToDate).toEqual({
      startDate: '2026-10-01',
      endDate: '2026-10-15',
      count: 0,
      highest: null,
      lowest: null,
      average: null,
    });
    expect(res.body.monthly).toEqual({
      startDate: '2026-09-01',
      endDate: '2026-09-30',
      count: 0,
      highest: null,
      lowest: null,
      average: null,
    });
  });

  test('calculates daily, month-to-date, and previous-month summaries accurately', async () => {
    // Previous month (September 2026) readings: 100, 101, 101 -> avg 100.7
    await addReading(tokenA, '2026-09-01', 'morning', 100);
    await addReading(tokenA, '2026-09-15', 'after_lunch', 101);
    await addReading(tokenA, '2026-09-30', 'after_dinner', 101);

    // Earlier in October 2026 (included in month-to-date, not daily)
    await addReading(tokenA, '2026-10-01', 'morning', 90);
    await addReading(tokenA, '2026-10-10', 'after_breakfast', 140);

    // Selected date (2026-10-15)
    await addReading(tokenA, '2026-10-15', 'after_lunch', 160);
    await addReading(tokenA, '2026-10-15', 'morning', 110);

    // After selected date (must NOT be included in Oct 15 daily or month-to-date)
    await addReading(tokenA, '2026-10-20', 'morning', 300);

    // Another user's reading (must NOT be included in User A's report)
    await addReading(tokenB, '2026-10-15', 'after_dinner', 500);

    const res = await request(app)
      .get('/api/reports?date=2026-10-15')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.status).toBe(200);

    expect(res.body.daily).toMatchObject({
      startDate: '2026-10-15',
      endDate: '2026-10-15',
      count: 2,
      highest: 160,
      lowest: 110,
      average: 135,
    });
    expect(res.body.daily.readings.map((r) => ({ slot: r.slot, slotLabel: r.slotLabel, valueMgDl: r.valueMgDl }))).toEqual([
      { slot: 'morning', slotLabel: 'Morning (fasting)', valueMgDl: 110 },
      { slot: 'after_lunch', slotLabel: 'After lunch', valueMgDl: 160 },
    ]);

    // Month-to-date: 90, 140, 110, 160 -> avg 125
    expect(res.body.monthToDate).toEqual({
      startDate: '2026-10-01',
      endDate: '2026-10-15',
      count: 4,
      highest: 160,
      lowest: 90,
      average: 125,
    });

    // Previous month (Sept 2026): 100, 101, 101 -> avg 100.7
    expect(res.body.monthly).toEqual({
      startDate: '2026-09-01',
      endDate: '2026-09-30',
      count: 3,
      highest: 101,
      lowest: 100,
      average: 100.7,
    });
  });

  test('handles January to December of previous year correctly', async () => {
    // Insert directly into DB so this test works regardless of today's date (even in Dec 2026).
    const userRes = await testDb.query('SELECT id FROM users WHERE email = $1', [
      'usera@example.com',
    ]);
    const userId = userRes.rows[0].id;

    await testDb.query(
      `INSERT INTO readings (user_id, reading_date, slot, value_mg_dl)
       VALUES
         ($1, '2026-12-01', 'morning', 95),
         ($1, '2026-12-31', 'after_dinner', 145),
         ($1, '2026-11-30', 'morning', 250)`,
      [userId]
    );

    const res = await request(app)
      .get('/api/reports?date=2027-01-15')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.status).toBe(200);
    expect(res.body.monthly).toEqual({
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      count: 2,
      highest: 145,
      lowest: 95,
      average: 120,
    });
  });

  test('handles leap-year February previous month range', async () => {
    const res = await request(app)
      .get('/api/reports?date=2024-03-10')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.status).toBe(200);
    expect(res.body.monthly.startDate).toBe('2024-02-01');
    expect(res.body.monthly.endDate).toBe('2024-02-29');
  });
});
