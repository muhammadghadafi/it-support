const paginate = (page = 1, limit = 10) => {
  const currentPage = Math.max(1, parseInt(page) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(limit) || 10));
  return { currentPage, pageSize, offset: (currentPage - 1) * pageSize };
};

const paginated = ({ count, rows }, currentPage, pageSize) => ({
  data: rows,
  page: currentPage,
  totalPages: Math.ceil(count / pageSize),
  totalItems: count
});

// Nilai query filter harus salah satu dari daftar yang diizinkan
const checkEnum = (value, allowed, field) => {
  if (value === undefined || value === '') return undefined;
  if (!allowed.includes(value)) {
    throw { name: 'BadRequest', message: `${field} must be one of: ${allowed.join(', ')}` };
  }
  return value;
};

const toId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

module.exports = { paginate, paginated, checkEnum, toId };

// Ambil hanya field yang dikirim (partial update), buang yang undefined
const pick = (source = {}, keys) =>
  Object.fromEntries(keys.filter((key) => source[key] !== undefined).map((key) => [key, source[key]]));

module.exports.pick = pick;
