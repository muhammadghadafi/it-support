const ERRORS = {
  BadRequest: [400, 'Invalid input'],
  InvalidStatus: [400, 'Invalid status transition'],
  Unauthorized: [401, 'Please login first'],
  InvalidLogin: [401, 'Invalid email or password'],
  JsonWebTokenError: [401, 'Please login first'],
  TokenExpiredError: [401, 'Session expired, please login again'],
  Forbidden: [403, 'You do not have access'],
  NotFound: [404, 'Data not found'],
  ServiceUnavailable: [503, 'Service is temporarily unavailable']
};

// eslint-disable-next-line no-unused-vars
module.exports = (err, req, res, next) => {
  if (err.name === 'SequelizeValidationError' || err.name === 'SequelizeUniqueConstraintError') {
    const errors = err.errors.map((e) => ({ field: e.path, message: e.message }));
    return res.status(400).json({ message: errors[0].message, errors });
  }
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return res.status(400).json({ message: 'Related data not found' });
  }
  if (err.name === 'MulterError') {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Attachment must be at most 2MB' : 'Invalid file upload';
    return res.status(400).json({ message });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON body' });
  }
  if (ERRORS[err.name]) {
    const [status, fallback] = ERRORS[err.name];
    return res.status(status).json({ message: err.message || fallback });
  }
  if (process.env.NODE_ENV !== 'test') console.error(err);
  res.status(500).json({ message: 'Internal Server Error' });
};
