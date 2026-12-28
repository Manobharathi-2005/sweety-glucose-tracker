// Require testDb first so NODE_ENV="test" is set before app.js loads db.js.
const testDb = require('./testDb');
const request = require('supertest');
const app = require('../src/app');
const { formatLocalDate, getTodayDateString } = require('../src/utils/dateUtils');

function getTomorrowDateString() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return formatLocalDate(date);
}

async function registerAndGetToken(email, name = 'Test User') {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password123',
  });
  return res.body.token;
}

describe('Readings API', () => {
  const today = getTodayDateString();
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

  test('rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get(`/api/readings?date=${today}`);
    expect(res.status).toBe(401);
  });

  test('creates and fetches readings ordered by slot with camelCase fields', async () => {
    const postRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ readingDate: today, slot: 'after_lunch', valueMgDl: 150 });

    expect(postRes.status).toBe(201);
    expect(postRes.body.reading).toMatchObject({
      readingDate: today,
      slot: 'after_lunch',
      slotLabel: 'After lunch',
      valueMgDl: 150,
    });

    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ readingDate: today, slot: 'morning', valueMgDl: 95 });

    const listRes = await request(app)
      .get(`/api/readings?date=${today}`)
      .set('Authorization', `Bearer ${tokenA}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.date).toBe(today);
    expect(listRes.body.readings.map((r) => r.slot)).toEqual(['morning', 'after_lunch']);
  });

  test('accepts boundary glucose values 40 and 600', async () => {
    const low = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ readingDate: today, slot: 'morning', valueMgDl: 40 });
    expect(low.status).toBe(201);
    expect(low.body.reading.valueMgDl).toBe(40);

    const high = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ readingDate: today, slot: 'after_dinner', valueMgDl: 600 });
    expect(high.status).toBe(201);
    expect(high.body.reading.valueMgDl).toBe(600);
  });

  test('rejects missing, out-of-range, and decimal glucose values', async () => {
    const missing = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ readingDate: today, slot: 'morning' });
    expect(missing.status).toBe(400);
    expect(missing.body.message).toBe('Please enter a glucose value.');

    const tooLow = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ readingDate: today, slot: 'morning', valueMgDl: 39 });
    expect(tooLow.status).toBe(400);
    expect(tooLow.body.message).toBe('Value must be between 40 and 600 mg/dl.');

    const tooHigh = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ readingDate: today, slot: 'morning', valueMgDl: 601 });
    expect(tooHigh.status).toBe(400);
    expect(tooHigh.body.message).toBe('Value must be between 40 and 600 mg/dl.');

    const decimal = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ readingDate: today, slot: 'morning', valueMgDl: 120.5 });
    expect(decimal.status).toBe(400);
    expect(decimal.body.message).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test('rejects future dates, invalid dates, and invalid slots', async () => {
    const tomorrow = getTomorrowDateString();
    const futureRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ readingDate: tomorrow, slot: 'morning', valueMgDl: 100 });
    expect(futureRes.status).toBe(400);
    expect(futureRes.body.message).toBe('Date cannot be in the future.');

    const invalidDate = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ readingDate: '2026-02-30', slot: 'morning', valueMgDl: 100 });
    expect(invalidDate.status).toBe(400);

    const invalidSlot = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ readingDate: today, slot: 'midnight', valueMgDl: 100 });
    expect(invalidSlot.status).toBe(400);

    const badQuery = await request(app)
      .get('/api/readings?date=invalid')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(badQuery.status).toBe(400);
  });

  test('rejects duplicate slot on the same date with exact slot label message', async () => {
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ readingDate: today, slot: 'after_lunch', valueMgDl: 140 });

    const dup = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ readingDate: today, slot: 'after_lunch', valueMgDl: 155 });

    expect(dup.status).toBe(409);
    expect(dup.body.message).toBe('You already have an After lunch reading for this date.');
  });

  test('rejects a 5th reading on the same date with 4-per-day message', async () => {
    const slots = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];
    for (const slot of slots) {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ readingDate: today, slot, valueMgDl: 120 });
      expect(res.status).toBe(201);
    }

    const fifth = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ readingDate: today, slot: 'morning', valueMgDl: 130 });

    expect(fifth.status).toBe(400);
    expect(fifth.body.message).toBe('You can add only 4 readings per day.');
  });

  test('allows updating a reading in its own slot and rejects moving into an occupied slot', async () => {
    const first = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ readingDate: today, slot: 'morning', valueMgDl: 98 });

    const second = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ readingDate: today, slot: 'after_lunch', valueMgDl: 145 });

    // Saving the same reading without changing its slot works.
    const sameSlotUpdate = await request(app)
      .put(`/api/readings/${first.body.reading.id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ readingDate: today, slot: 'morning', valueMgDl: 105 });

    expect(sameSlotUpdate.status).toBe(200);
    expect(sameSlotUpdate.body.reading.valueMgDl).toBe(105);

    // Moving morning reading into occupied after_lunch slot fails with 409.
    const conflictUpdate = await request(app)
      .put(`/api/readings/${first.body.reading.id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ readingDate: today, slot: 'after_lunch', valueMgDl: 110 });

    expect(conflictUpdate.status).toBe(409);
    expect(conflictUpdate.body.message).toBe(
      'You already have an After lunch reading for this date.'
    );
    expect(second.body.reading.id).toBeDefined();
  });

  test('deletes a reading owned by the user', async () => {
    const created = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ readingDate: today, slot: 'morning', valueMgDl: 100 });

    const delRes = await request(app)
      .delete(`/api/readings/${created.body.reading.id}`)
      .set('Authorization', `Bearer ${tokenA}`);

    expect(delRes.status).toBe(200);

    const listRes = await request(app)
      .get(`/api/readings?date=${today}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(listRes.body.readings).toHaveLength(0);
  });

  test('prevents User A from viewing, editing, or deleting User B readings', async () => {
    const bReading = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ readingDate: today, slot: 'morning', valueMgDl: 110 });

    const bId = bReading.body.reading.id;

    // User A's list does not include User B's reading.
    const listA = await request(app)
      .get(`/api/readings?date=${today}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(listA.status).toBe(200);
    expect(listA.body.readings).toHaveLength(0);

    // User A gets 404 when trying to edit User B's reading.
    const editRes = await request(app)
      .put(`/api/readings/${bId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ readingDate: today, slot: 'morning', valueMgDl: 150 });
    expect(editRes.status).toBe(404);

    // User A gets 404 when trying to delete User B's reading.
    const deleteRes = await request(app)
      .delete(`/api/readings/${bId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(deleteRes.status).toBe(404);
  });

  test('rejects invalid reading IDs and accepts integer string values', async () => {
    const stringVal = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ readingDate: today, slot: 'morning', valueMgDl: '150' });
    expect(stringVal.status).toBe(201);
    expect(stringVal.body.reading.valueMgDl).toBe(150);

    const decimalString = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ readingDate: today, slot: 'after_lunch', valueMgDl: '150.5' });
    expect(decimalString.status).toBe(400);
    expect(decimalString.body.message).toBe('Value must be between 40 and 600 mg/dl.');

    const badId = await request(app)
      .delete('/api/readings/not-a-number')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(badId.status).toBe(400);

    const missingId = await request(app)
      .delete('/api/readings/999999')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(missingId.status).toBe(404);
  });
});
