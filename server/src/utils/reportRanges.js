const { formatLocalDate } = require('./dateUtils');

// Computes the exact calendar date ranges for the three required reports:
// - daily: selectedDate only
// - monthToDate: 1st of selected month through selectedDate
// - monthly: the complete previous calendar month (not last 30 days)
function getReportRanges(selectedDate) {
  const [year, month] = selectedDate.split('-').map(Number);

  const monthStart = formatLocalDate(new Date(year, month - 1, 1));

  // Passing day = 0 gives the last day of the previous month.
  // Example: year=2027, month=1 -> new Date(2027, 0, 0) -> 2026-12-31.
  const prevMonthLastDate = new Date(year, month - 1, 0);
  const prevMonthStart = formatLocalDate(
    new Date(prevMonthLastDate.getFullYear(), prevMonthLastDate.getMonth(), 1)
  );
  const prevMonthEnd = formatLocalDate(prevMonthLastDate);

  return {
    daily: {
      startDate: selectedDate,
      endDate: selectedDate,
    },
    monthToDate: {
      startDate: monthStart,
      endDate: selectedDate,
    },
    monthly: {
      startDate: prevMonthStart,
      endDate: prevMonthEnd,
    },
  };
}

module.exports = {
  getReportRanges,
};
