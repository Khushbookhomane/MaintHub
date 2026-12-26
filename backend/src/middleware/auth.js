const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'mainthub_dev_only_secret_change_in_prod';

const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    const allowDemoUnauth =
      process.env.NODE_ENV !== 'production' && process.env.ALLOW_DEMO_AUTH !== 'false';
    if (allowDemoUnauth) {
      req.user = {
        id: 'usr_002',
        email: 'admin@mainthub.com',
        role: 'Administrator',
        name: 'Aarav Mehta'
      };
      return next();
    }
    return res.status(401).json({ success: false, message: 'Authorization token required' });
  }

  const token = authHeader.startsWith('Bearer ') ? authHeader.substring(7).trim() : authHeader.trim();
  if (!token) {
    return res.status(401).json({ success: false, message: 'Authorization token missing' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    return next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired authorization token' });
  }
};

module.exports = { verifyToken, JWT_SECRET };
