const { verifyToken } = require('../utils/jwt');
const { User } = require('../models');

module.exports = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) throw { name: 'Unauthorized' };

    const { id } = verifyToken(header.split(' ')[1]);
    const user = await User.findByPk(id);
    if (!user) throw { name: 'Unauthorized' };

    req.loginInfo = { userId: user.id, email: user.email, username: user.username, role: user.role };
    next();
  } catch (err) {
    next(err);
  }
};
