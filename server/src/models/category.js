'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Category extends Model {
    static associate(models) {
      Category.hasMany(models.Ticket, { foreignKey: 'categoryId' });
      Category.hasMany(models.Article, { foreignKey: 'categoryId' });
    }
  }

  Category.init(
    {
      name: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: { msg: 'Category name already exists' },
        validate: {
          notNull: { msg: 'Name is required' },
          notEmpty: { msg: 'Name is required' },
          len: { args: [1, 50], msg: 'Name must be at most 50 characters' }
        }
      },
      description: DataTypes.TEXT
    },
    { sequelize, modelName: 'Category' }
  );

  return Category;
};
