const jwt = require('jsonwebtoken');
const { getUserWithRelations } = require('./db');

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-ai-interview-prep-token-key-2026';

function generateToken(user) {
  return jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '30d' });
}

async function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (!token) {
    return res.status(401).json({ message: 'Unauthenticated.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await getUserWithRelations(decoded.id);
    if (!user) {
      return res.status(401).json({ message: 'User not found or unauthenticated.' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired authentication token.' });
  }
}

module.exports = {
  generateToken,
  authenticateToken,
};
