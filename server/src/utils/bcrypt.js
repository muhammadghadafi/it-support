const bcrypt = require('bcryptjs');

const hash = (password) => bcrypt.hashSync(password, bcrypt.genSaltSync(10));
const compare = (password, hashed) => bcrypt.compareSync(password, hashed);

module.exports = { hash, compare };
