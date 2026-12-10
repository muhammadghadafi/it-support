const jwt = require('jsonwebtoken');

// Dibaca saat dipanggil supaya test bisa mengatur SECRET_KEY lebih dulu
const signToken = (payload) =>
  jwt.sign(payload, process.env.SECRET_KEY, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
const verifyToken = (token) => jwt.verify(token, process.env.SECRET_KEY);

module.exports = { signToken, verifyToken };
