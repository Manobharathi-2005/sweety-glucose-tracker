// Custom error class so services/controllers can throw an error
// with an explicit HTTP status code (400, 401, 404, 409, etc.).
class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
  }
}

module.exports = HttpError;
