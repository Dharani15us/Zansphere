const AppError = require('../utils/appError');

const notFoundHandler = (req, res, next) => {
  next(AppError.notFound(`Cannot find ${req.originalUrl} on this server`));
};

module.exports = notFoundHandler;
