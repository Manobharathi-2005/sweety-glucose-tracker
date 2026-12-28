const reportsService = require('../services/reportsService');

async function getReports(req, res, next) {
  try {
    const reports = await reportsService.getReports(req.user.id, req.validatedDate);
    res.status(200).json(reports);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getReports,
};
