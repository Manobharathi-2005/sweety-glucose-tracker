const jwt = require('jsonwebtoken');
const HttpError = require('../utils/httpError');

// Protects private routes by requiring: Authorization: Bearer <token>
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new HttpError(401, 'Authentication required. Please log in.'));
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return next(new HttpError(401, 'Authentication required. Please log in.'));
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return next(new HttpError(500, 'Server authentication is not configured.'));
  }

  try {
    const payload = jwt.verify(token, secret);
    const userId = Number(payload.sub);

    if (!Number.isInteger(userId) || userId <= 0) {
      return next(new HttpError(401, 'Invalid authentication token.'));
    }

    req.user = {
      id: userId,
      email: payload.email,
    };
    return next();
  } catch (err) {
    return next(new HttpError(401, 'Invalid or expired token. Please log in again.'));
  }
}

module.exports = authMiddleware;
