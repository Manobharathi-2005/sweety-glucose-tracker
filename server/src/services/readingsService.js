const db = require('../config/db');
const HttpError = require('../utils/httpError');
const { SLOT_LABELS, getDuplicateSlotMessage } = require('../middleware/validateReading');

// Map a PostgreSQL row (snake_case) into the API JSON shape (camelCase).
function mapReadingRow(row) {
  return {
    id: row.id,
    readingDate: row.reading_date,
    slot: row.slot,
    slotLabel: SLOT_LABELS[row.slot] || row.slot,
    valueMgDl: row.value_mg_dl,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function parseReadingId(rawId) {
  if (typeof rawId !== 'string' || !/^\d+$/.test(rawId)) {
    throw new HttpError(400, 'Invalid reading ID.');
  }
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new HttpError(400, 'Invalid reading ID.');
  }
  return id;
}

// Use TO_CHAR so PostgreSQL returns reading_date directly as 'YYYY-MM-DD'
// with no JS Date UTC timezone conversion.
const READING_SELECT_COLUMNS = `
  id,
  TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date,
  slot,
  value_mg_dl,
  created_at,
  updated_at
`;

async function getReadingsByDate(userId, readingDate) {
  const result = await db.query(
    `SELECT ${READING_SELECT_COLUMNS}
     FROM readings
     WHERE user_id = $1 AND reading_date = $2
     ORDER BY CASE slot
       WHEN 'morning' THEN 1
       WHEN 'after_breakfast' THEN 2
       WHEN 'after_lunch' THEN 3
       WHEN 'after_dinner' THEN 4
       ELSE 5
     END`,
    [userId, readingDate]
  );

  return result.rows.map(mapReadingRow);
}

async function createReading(userId, { readingDate, slot, valueMgDl }) {
  // Check existing readings for this user + date first so we return
  // exact, friendly errors for both the 4-per-day cap and duplicate slots.
  const existing = await db.query(
    'SELECT slot FROM readings WHERE user_id = $1 AND reading_date = $2',
    [userId, readingDate]
  );

  if (existing.rows.length >= 4) {
    throw new HttpError(400, 'You can add only 4 readings per day.');
  }

  if (existing.rows.some((row) => row.slot === slot)) {
    throw new HttpError(409, getDuplicateSlotMessage(slot));
  }

  try {
    const result = await db.query(
      `INSERT INTO readings (user_id, reading_date, slot, value_mg_dl)
       VALUES ($1, $2, $3, $4)
       RETURNING ${READING_SELECT_COLUMNS}`,
      [userId, readingDate, slot, valueMgDl]
    );

    return mapReadingRow(result.rows[0]);
  } catch (err) {
    // Safety net if two identical requests arrive at the exact same moment.
    if (err.code === '23505' && err.constraint === 'unique_user_date_slot') {
      throw new HttpError(409, getDuplicateSlotMessage(slot));
    }
    throw err;
  }
}

async function updateReading(userId, rawId, { readingDate, slot, valueMgDl }) {
  const readingId = parseReadingId(rawId);

  // Always scope lookup by user_id so another user's reading returns 404.
  const currentResult = await db.query(
    `SELECT id, TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date, slot
     FROM readings
     WHERE id = $1 AND user_id = $2`,
    [readingId, userId]
  );

  if (currentResult.rows.length === 0) {
    throw new HttpError(404, 'Reading not found.');
  }

  // Check other readings (excluding this reading's own id) on the target date.
  const othersResult = await db.query(
    `SELECT id, slot
     FROM readings
     WHERE user_id = $1 AND reading_date = $2 AND id <> $3`,
    [userId, readingDate, readingId]
  );

  if (othersResult.rows.length >= 4) {
    throw new HttpError(400, 'You can add only 4 readings per day.');
  }

  if (othersResult.rows.some((row) => row.slot === slot)) {
    throw new HttpError(409, getDuplicateSlotMessage(slot));
  }

  try {
    const result = await db.query(
      `UPDATE readings
       SET reading_date = $1,
           slot = $2,
           value_mg_dl = $3,
           updated_at = NOW()
       WHERE id = $4 AND user_id = $5
       RETURNING ${READING_SELECT_COLUMNS}`,
      [readingDate, slot, valueMgDl, readingId, userId]
    );

    if (result.rows.length === 0) {
      throw new HttpError(404, 'Reading not found.');
    }

    return mapReadingRow(result.rows[0]);
  } catch (err) {
    if (err.code === '23505' && err.constraint === 'unique_user_date_slot') {
      throw new HttpError(409, getDuplicateSlotMessage(slot));
    }
    throw err;
  }
}

async function deleteReading(userId, rawId) {
  const readingId = parseReadingId(rawId);

  const result = await db.query(
    `DELETE FROM readings
     WHERE id = $1 AND user_id = $2
     RETURNING id`,
    [readingId, userId]
  );

  if (result.rows.length === 0) {
    throw new HttpError(404, 'Reading not found.');
  }
}

module.exports = {
  getReadingsByDate,
  createReading,
  updateReading,
  deleteReading,
};
