const readingsService = require('../services/readingsService');

async function listByDate(req, res, next) {
  try {
    const readings = await readingsService.getReadingsByDate(req.user.id, req.validatedDate);
    res.status(200).json({
      date: req.validatedDate,
      readings,
    });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const reading = await readingsService.createReading(req.user.id, req.validatedReading);
    res.status(201).json({ reading });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const reading = await readingsService.updateReading(
      req.user.id,
      req.params.id,
      req.validatedReading
    );
    res.status(200).json({ reading });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    await readingsService.deleteReading(req.user.id, req.params.id);
    res.status(200).json({ message: 'Reading deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listByDate,
  create,
  update,
  remove,
};
