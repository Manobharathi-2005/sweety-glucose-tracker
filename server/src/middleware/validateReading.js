const HttpError = require('../utils/httpError');
const { isValidDateString, isFutureDate } = require('../utils/dateUtils');

const SLOT_ORDER = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];

const SLOT_LABELS = {
  morning: 'Morning (fasting)',
  after_breakfast: 'After breakfast',
  after_lunch: 'After lunch',
  after_dinner: 'After dinner',
};

function getDuplicateSlotMessage(slot) {
  const label = SLOT_LABELS[slot] || slot;
  const article = /^[aeiou]/i.test(label) ? 'an' : 'a';
  return `You already have ${article} ${label} reading for this date.`;
}

function parseGlucoseValue(rawValue) {
  if (rawValue === undefined || rawValue === null || (typeof rawValue === 'string' && rawValue.trim() === '')) {
    throw new HttpError(400, 'Please enter a glucose value.');
  }

  if (typeof rawValue === 'boolean') {
    throw new HttpError(400, 'Value must be between 40 and 600 mg/dl.');
  }

  let parsedValue;
  if (typeof rawValue === 'number') {
    parsedValue = rawValue;
  } else if (typeof rawValue === 'string') {
    const trimmed = rawValue.trim();
    if (!/^-?\d+$/.test(trimmed)) {
      throw new HttpError(400, 'Value must be between 40 and 600 mg/dl.');
    }
    parsedValue = Number(trimmed);
  } else {
    throw new HttpError(400, 'Value must be between 40 and 600 mg/dl.');
  }

  if (!Number.isInteger(parsedValue) || parsedValue < 40 || parsedValue > 600) {
    throw new HttpError(400, 'Value must be between 40 and 600 mg/dl.');
  }

  return parsedValue;
}

// Validates POST /api/readings and PUT /api/readings/:id request bodies.
function validateReading(req, res, next) {
  try {
    const body = req.body || {};
    const { readingDate, slot, valueMgDl } = body;

    if (!readingDate || typeof readingDate !== 'string') {
      throw new HttpError(400, 'Please provide a valid date in YYYY-MM-DD format.');
    }

    const trimmedDate = readingDate.trim();
    if (!isValidDateString(trimmedDate)) {
      throw new HttpError(400, 'Please provide a valid date in YYYY-MM-DD format.');
    }

    if (isFutureDate(trimmedDate)) {
      throw new HttpError(400, 'Date cannot be in the future.');
    }

    if (!slot || typeof slot !== 'string' || !Object.prototype.hasOwnProperty.call(SLOT_LABELS, slot)) {
      throw new HttpError(
        400,
        'Please select a valid slot: morning, after_breakfast, after_lunch, or after_dinner.'
      );
    }

    const parsedValue = parseGlucoseValue(valueMgDl);

    // Attach normalized values so controllers/services receive clean data.
    req.validatedReading = {
      readingDate: trimmedDate,
      slot,
      valueMgDl: parsedValue,
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

// Validates the required ?date=YYYY-MM-DD query parameter on GET /api/readings.
function validateDateQuery(req, res, next) {
  const { date } = req.query;
  if (!date || typeof date !== 'string' || !isValidDateString(date.trim())) {
    return next(new HttpError(400, 'Please provide a valid date in YYYY-MM-DD format.'));
  }

  req.validatedDate = date.trim();
  return next();
}

module.exports = {
  SLOT_ORDER,
  SLOT_LABELS,
  getDuplicateSlotMessage,
  validateReading,
  validateDateQuery,
};
