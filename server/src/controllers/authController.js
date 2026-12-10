const crypto = require('node:crypto');
const { User } = require('../models');
const { verifyGoogleToken } = require('../services/googleService');
const { compare } = require('../utils/bcrypt');
const { signToken } = require('../utils/jwt');

class AuthController {
  static async register(req, res, next) {
    try {
      const { username, email, password, department } = req.body ?? {};
      // role tidak diambil dari body: semua yang daftar sendiri adalah user biasa
      const user = await User.create({ username, email, password, department });
      res.status(201).json({ user });
    } catch (err) {
      next(err);
    }
  }

  static async login(req, res, next) {
    try {
      const { email, password } = req.body ?? {};
      if (!email) throw { name: 'BadRequest', message: 'Email is required' };
      if (!password) throw { name: 'BadRequest', message: 'Password is required' };

      const user = await User.findOne({ where: { email: String(email).toLowerCase() } });
      if (!user || !compare(password, user.password)) throw { name: 'InvalidLogin' };

      res.status(200).json({ access_token: signToken({ id: user.id }), user });
    } catch (err) {
      next(err);
    }
  }

  static async google(req, res, next) {
    try {
      const { googleToken } = req.body ?? {};
      if (!googleToken) throw { name: 'BadRequest', message: 'Google token is required' };

      let payload;
      try {
        payload = await verifyGoogleToken(googleToken);
      } catch {
        throw { name: 'Unauthorized', message: 'Invalid Google token' };
      }
      if (!payload.email_verified) throw { name: 'Unauthorized', message: 'Google email is not verified' };

      const email = payload.email.toLowerCase();
      const [user] = await User.findOrCreate({
        where: { email },
        defaults: {
          email,
          username: payload.name || email.split('@')[0],
          // password acak: akun Google tidak login pakai password
          password: crypto.randomBytes(24).toString('hex'),
          avatarUrl: payload.picture
        }
      });

      res.status(200).json({ access_token: signToken({ id: user.id }), user });
    } catch (err) {
      next(err);
    }
  }

  static async me(req, res, next) {
    try {
      const user = await User.findByPk(req.loginInfo.userId);
      res.status(200).json({ user });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AuthController;
