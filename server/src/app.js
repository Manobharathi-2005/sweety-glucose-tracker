const express = require('express');
const cors = require('cors');
const db = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const readingsRoutes = require('./routes/readingsRoutes');
const reportsRoutes = require('./routes/reportsRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

// Allow requests from the React dev server (configured via .env).
const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
app.use(
  cors({
    origin: clientOrigin,
  })
);

// Parse incoming JSON request bodies.
app.use(express.json());

// Basic health endpoint to confirm the API server is running.
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'Sweety API is running',
  });
});

// Quick database connectivity check (returns 500 safely if DB is unreachable).
app.get('/api/health/db', async (req, res, next) => {
  try {
    await db.query('SELECT 1');
    res.status(200).json({
      status: 'ok',
      message: 'Database connection is healthy',
    });
  } catch (err) {
    next(err);
  }
});

// Feature routes
app.use('/api/auth', authRoutes);
app.use('/api/readings', readingsRoutes);
app.use('/api/reports', reportsRoutes);

// Handle unknown routes with a consistent JSON error shape.
app.use(notFoundHandler);

// Central error handler (maps PostgreSQL errors and HttpError safely).
app.use(errorHandler);

module.exports = app;
