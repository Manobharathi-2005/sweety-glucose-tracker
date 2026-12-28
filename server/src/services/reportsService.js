const db = require('../config/db');
const { SLOT_LABELS, SLOT_ORDER } = require('../middleware/validateReading');
const { getReportRanges } = require('../utils/reportRanges');
const { getReadingsByDate } = require('./readingsService');

// Runs aggregate SQL for a single user across an inclusive calendar date range.
async function getSummaryForRange(userId, startDate, endDate) {
  const result = await db.query(
    `SELECT
       COUNT(*)::int AS count,
       MAX(value_mg_dl)::int AS highest,
       MIN(value_mg_dl)::int AS lowest,
       ROUND(AVG(value_mg_dl), 1)::float AS average
     FROM readings
     WHERE user_id = $1
       AND reading_date BETWEEN $2 AND $3`,
    [userId, startDate, endDate]
  );

  const row = result.rows[0];
  return {
    startDate,
    endDate,
    count: Number(row.count) || 0,
    highest: row.highest === null ? null : Number(row.highest),
    lowest: row.lowest === null ? null : Number(row.lowest),
    average: row.average === null ? null : Number(row.average),
  };
}

// Daily average trend points for the line chart (month-to-date range).
async function getDailyTrend(userId, startDate, endDate) {
  const result = await db.query(
    `SELECT
       TO_CHAR(reading_date, 'YYYY-MM-DD') AS date,
       COUNT(*)::int AS count,
       ROUND(AVG(value_mg_dl), 1)::float AS average
     FROM readings
     WHERE user_id = $1
       AND reading_date BETWEEN $2 AND $3
     GROUP BY reading_date
     ORDER BY reading_date ASC`,
    [userId, startDate, endDate]
  );

  return result.rows.map((row) => ({
    date: row.date,
    count: Number(row.count),
    average: Number(row.average),
  }));
}

// Count and average grouped by slot for the donut/pie chart (month-to-date range).
async function getSlotBreakdown(userId, startDate, endDate) {
  const result = await db.query(
    `SELECT
       slot,
       COUNT(*)::int AS count,
       ROUND(AVG(value_mg_dl), 1)::float AS average
     FROM readings
     WHERE user_id = $1
       AND reading_date BETWEEN $2 AND $3
     GROUP BY slot`,
    [userId, startDate, endDate]
  );

  const bySlot = new Map(result.rows.map((row) => [row.slot, row]));

  return SLOT_ORDER.map((slot) => {
    const row = bySlot.get(slot);
    return {
      slot,
      slotLabel: SLOT_LABELS[slot],
      count: row ? Number(row.count) : 0,
      average: row ? Number(row.average) : null,
    };
  });
}

async function getReports(userId, selectedDate) {
  const ranges = getReportRanges(selectedDate);

  const [
    dailySummary,
    dailyReadings,
    monthToDate,
    monthly,
    monthToDateTrend,
    slotBreakdown,
  ] = await Promise.all([
    getSummaryForRange(userId, ranges.daily.startDate, ranges.daily.endDate),
    getReadingsByDate(userId, selectedDate),
    getSummaryForRange(userId, ranges.monthToDate.startDate, ranges.monthToDate.endDate),
    getSummaryForRange(userId, ranges.monthly.startDate, ranges.monthly.endDate),
    getDailyTrend(userId, ranges.monthToDate.startDate, ranges.monthToDate.endDate),
    getSlotBreakdown(userId, ranges.monthToDate.startDate, ranges.monthToDate.endDate),
  ]);

  return {
    date: selectedDate,
    daily: {
      ...dailySummary,
      readings: dailyReadings,
    },
    monthToDate,
    monthly,
    analysis: {
      monthToDateTrend,
      slotBreakdown,
    },
  };
}

module.exports = {
  getSummaryForRange,
  getReports,
};
