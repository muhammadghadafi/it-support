const { Category, Ticket } = require('../models');
const { toId, pick } = require('../utils/helpers');

async function findCategory(id) {
  const category = toId(id) && (await Category.findByPk(id));
  if (!category) throw { name: 'NotFound', message: 'Category not found' };
  return category;
}

class CategoryController {
  static async list(req, res, next) {
    try {
      const categories = await Category.findAll({ order: [['name', 'ASC']] });
      res.status(200).json({ data: categories });
    } catch (err) {
      next(err);
    }
  }

  static async create(req, res, next) {
    try {
      const { name, description } = req.body ?? {};
      const category = await Category.create({ name, description });
      res.status(201).json({ data: category });
    } catch (err) {
      next(err);
    }
  }

  static async update(req, res, next) {
    try {
      const category = await findCategory(req.params.id);
      await category.update(pick(req.body, ['name', 'description']));
      res.status(200).json({ data: category });
    } catch (err) {
      next(err);
    }
  }

  static async delete(req, res, next) {
    try {
      const category = await findCategory(req.params.id);
      const used = await Ticket.count({ where: { categoryId: category.id } });
      if (used) throw { name: 'BadRequest', message: `Category is still used by ${used} ticket(s)` };

      await category.destroy();
      res.status(200).json({ message: `Category ${category.name} deleted` });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = CategoryController;
