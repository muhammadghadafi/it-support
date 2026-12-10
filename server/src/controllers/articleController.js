const { Op } = require('sequelize');
const { Article, Category, User } = require('../models');
const { paginate, paginated, toId, pick } = require('../utils/helpers');

const INCLUDE = [
  { model: User, as: 'author', attributes: ['id', 'username', 'role'] },
  { model: Category, attributes: ['id', 'name'] }
];
const FIELDS = ['title', 'content', 'categoryId', 'isPublished'];

async function ensureCategory(categoryId) {
  if (categoryId === undefined || categoryId === null) return;
  const category = toId(categoryId) && (await Category.findByPk(categoryId));
  if (!category) throw { name: 'BadRequest', message: 'Category not found' };
}

class ArticleController {
  static async list(req, res, next) {
    try {
      const { search, categoryId, page, limit } = req.query;
      const { currentPage, pageSize, offset } = paginate(page, limit);
      const where = {};

      // karyawan hanya melihat artikel yang sudah dipublikasikan
      if (req.loginInfo.role === 'user') where.isPublished = true;
      if (search) {
        where[Op.or] = [{ title: { [Op.iLike]: `%${search}%` } }, { content: { [Op.iLike]: `%${search}%` } }];
      }
      if (categoryId) where.categoryId = toId(categoryId) ?? 0;

      const result = await Article.findAndCountAll({
        where,
        include: INCLUDE,
        order: [['updatedAt', 'DESC']],
        limit: pageSize,
        offset
      });
      res.status(200).json(paginated(result, currentPage, pageSize));
    } catch (err) {
      next(err);
    }
  }

  static async detail(req, res, next) {
    try {
      const article = await Article.findByPk(req.resource.id, { include: INCLUDE });
      res.status(200).json({ data: article });
    } catch (err) {
      next(err);
    }
  }

  static async create(req, res, next) {
    try {
      const fields = pick(req.body, FIELDS);
      await ensureCategory(fields.categoryId);
      const created = await Article.create({ ...fields, authorId: req.loginInfo.userId });

      res.status(201).json({ data: await Article.findByPk(created.id, { include: INCLUDE }) });
    } catch (err) {
      next(err);
    }
  }

  static async update(req, res, next) {
    try {
      const fields = pick(req.body, FIELDS);
      await ensureCategory(fields.categoryId);
      await req.resource.update(fields);

      res.status(200).json({ data: await Article.findByPk(req.resource.id, { include: INCLUDE }) });
    } catch (err) {
      next(err);
    }
  }

  static async delete(req, res, next) {
    try {
      await req.resource.destroy();
      res.status(200).json({ message: 'Article deleted' });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = ArticleController;
