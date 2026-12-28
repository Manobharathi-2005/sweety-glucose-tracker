// Calendar date helpers using local dates (YYYY-MM-DD).
// We avoid .toISOString() here because converting through UTC can shift
// the date backward or forward around midnight (for example in IST UTC+5:30).

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getTodayDateString() {
  return formatLocalDate(new Date());
}

function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);

  // Confirm JavaScript did not roll over an invalid date (e.g., 2026-02-30 -> 2026-03-02).
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

// Because valid YYYY-MM-DD strings are zero-padded, string comparison is exact.
function isFutureDate(dateString) {
  return dateString > getTodayDateString();
}

module.exports = {
  formatLocalDate,
  getTodayDateString,
  isValidDateString,
  isFutureDate,
};
