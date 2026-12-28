// Load environment variables from server/.env
require('dotenv').config();

const bcrypt = require('bcrypt');
const { pool } = require('../src/config/db');
const { formatLocalDate } = require('../src/utils/dateUtils');

const DEMO_USER = {
  name: 'Demo Patient',
  email: 'demo@sweety.local',
  password: 'Demo@123',
};

const SALT_ROUNDS = 10;

// Build fictional sample readings relative to the current local calendar date.
// Never generates future readings.
function buildSampleReadings() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-indexed
  const todayDay = now.getDate();
  const todayStr = formatLocalDate(now);

  const readings = [];

  // 1. Complete 4-reading day for today (so daily report is immediately rich).
  readings.push(
    { date: todayStr, slot: 'morning', value: 102 },
    { date: todayStr, slot: 'after_breakfast', value: 148 },
    { date: todayStr, slot: 'after_lunch', value: 156 },
    { date: todayStr, slot: 'after_dinner', value: 134 }
  );

  // 2. Earlier readings in the current month (only for days strictly before today).
  const currentMonthTemplates = [
    { day: 1, entries: [['morning', 98], ['after_lunch', 142]] },
    { day: 5, entries: [['morning', 105], ['after_breakfast', 152], ['after_dinner', 138]] },
    { day: 12, entries: [['morning', 94], ['after_lunch', 165], ['after_dinner', 129]] },
    { day: 18, entries: [['morning', 110], ['after_breakfast', 146], ['after_lunch', 158]] },
    { day: todayDay - 1, entries: [['morning', 96], ['after_breakfast', 139], ['after_dinner', 126]] },
  ];

  const addedDates = new Set([todayStr]);
  for (const item of currentMonthTemplates) {
    if (item.day >= 1 && item.day < todayDay) {
      const dateStr = formatLocalDate(new Date(year, month, item.day));
      if (addedDates.has(dateStr)) {
        continue;
      }
      addedDates.add(dateStr);
      for (const [slot, value] of item.entries) {
        readings.push({ date: dateStr, slot, value });
      }
    }
  }

  // 3. Readings across the complete previous calendar month (for monthly report).
  const prevMonthLast = new Date(year, month, 0);
  const prevYear = prevMonthLast.getFullYear();
  const prevMonth = prevMonthLast.getMonth();
  const prevDaysCount = prevMonthLast.getDate();

  const prevMonthTemplates = [
    { day: 1, entries: [['morning', 101], ['after_lunch', 149]] },
    { day: 7, entries: [['morning', 108], ['after_breakfast', 160], ['after_dinner', 144]] },
    { day: 15, entries: [['morning', 95], ['after_lunch', 137], ['after_dinner', 128]] },
    { day: 22, entries: [['morning', 112], ['after_breakfast', 155], ['after_lunch', 171]] },
    { day: prevDaysCount, entries: [['morning', 99], ['after_dinner', 132]] },
  ];

  for (const item of prevMonthTemplates) {
    if (item.day >= 1 && item.day <= prevDaysCount) {
      const dateStr = formatLocalDate(new Date(prevYear, prevMonth, item.day));
      for (const [slot, value] of item.entries) {
        readings.push({ date: dateStr, slot, value });
      }
    }
  }

  return readings;
}

async function seedDatabase() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Find or create the demo user safely (idempotent).
    const existingUser = await client.query(
      'SELECT id FROM users WHERE email = $1',
      [DEMO_USER.email]
    );

    let userId;
    if (existingUser.rows.length > 0) {
      userId = existingUser.rows[0].id;
      console.log(`Demo user already exists (${DEMO_USER.email}).`);
    } else {
      const passwordHash = await bcrypt.hash(DEMO_USER.password, SALT_ROUNDS);
      const insertedUser = await client.query(
        `INSERT INTO users (name, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [DEMO_USER.name, DEMO_USER.email, passwordHash]
      );
      userId = insertedUser.rows[0].id;
      console.log(`Created demo user (${DEMO_USER.email}).`);
    }

    const sampleReadings = buildSampleReadings();
    let insertedCount = 0;

    for (const item of sampleReadings) {
      const res = await client.query(
        `INSERT INTO readings (user_id, reading_date, slot, value_mg_dl)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, reading_date, slot) DO NOTHING`,
        [userId, item.date, item.slot, item.value]
      );
      insertedCount += res.rowCount;
    }

    await client.query('COMMIT');
    console.log(
      `Seed complete. Inserted ${insertedCount} new reading(s) (${sampleReadings.length - insertedCount} already existed).`
    );
    console.log(`Demo login -> Email: ${DEMO_USER.email} | Password: ${DEMO_USER.password}`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed and was rolled back:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seedDatabase();
