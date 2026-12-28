// Return a consistent JSON 404 error for unknown API routes.
function notFoundHandler(req, res) {
  res.status(404).json({
    message: 'Route not found.',
  });
}

// Convert known PostgreSQL errors into safe, user-friendly HTTP responses
// so raw SQL details are never leaked to the client.
function mapPostgresError(err) {
  if (!err || !err.code) {
    return null;
  }

  switch (err.code) {
    case '23505': // unique_violation
      if (err.constraint === 'unique_user_date_slot') {
        return { statusCode: 409, message: 'A reading already exists for this date and slot.' };
      }
      if (err.constraint && err.constraint.includes('email')) {
        return { statusCode: 409, message: 'An account with this email already exists.' };
      }
      return { statusCode: 409, message: 'A record with these details already exists.' };

    case '23514': // check_violation
      return { statusCode: 400, message: 'One or more values violate database rules.' };

    case '22P02': // invalid_text_representation (e.g., invalid ID or date syntax)
      return { statusCode: 400, message: 'Invalid input format.' };

    case '23503': // foreign_key_violation
      return { statusCode: 400, message: 'Referenced record does not exist.' };

    default:
      return null;
  }
}

// Central Express error-handling middleware (must have 4 parameters).
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Handle malformed JSON request bodies sent by the client.
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ message: 'Invalid JSON request body.' });
  }

  // Handle known PostgreSQL constraint/input errors safely.
  const pgError = mapPostgresError(err);
  if (pgError) {
    return res.status(pgError.statusCode).json({ message: pgError.message });
  }

  // Handle intentional HTTP errors thrown via HttpError.
  if (err.statusCode) {
    return res.status(err.statusCode).json({ message: err.message });
  }

  // Log unexpected server errors for debugging, but return a generic message.
  console.error(err);
  return res.status(500).json({ message: 'Internal server error.' });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
