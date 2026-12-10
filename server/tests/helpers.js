const { sequelize, User, Category } = require('../src/models');
const { signToken } = require('../src/utils/jwt');

// Reset DB lalu buat akun untuk setiap role + kategori dasar
async function seedBase() {
  await sequelize.sync({ force: true });

  const [admin, tech, tech2, user, user2] = await Promise.all([
    User.create({ username: 'Admin', email: 'admin@mail.com', password: 'secret123', role: 'admin' }),
    User.create({ username: 'Tech', email: 'tech@mail.com', password: 'secret123', role: 'technician' }),
    User.create({ username: 'Tech2', email: 'tech2@mail.com', password: 'secret123', role: 'technician' }),
    User.create({ username: 'User', email: 'user@mail.com', password: 'secret123' }),
    User.create({ username: 'User2', email: 'user2@mail.com', password: 'secret123' })
  ]);
  const [hardware, software] = await Category.bulkCreate([{ name: 'Hardware' }, { name: 'Software' }]);

  const users = { admin, tech, tech2, user, user2 };
  const tokens = Object.fromEntries(Object.entries(users).map(([key, u]) => [key, signToken({ id: u.id })]));

  return { users, tokens, categories: { hardware, software } };
}

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

module.exports = { seedBase, bearer, sequelize };
