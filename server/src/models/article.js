'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Article extends Model {
    static associate(models) {
      Article.belongsTo(models.User, { foreignKey: 'authorId', as: 'author' });
      Article.belongsTo(models.Category, { foreignKey: 'categoryId' });
    }
  }

  Article.init(
    {
      title: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
          notNull: { msg: 'Title is required' },
          notEmpty: { msg: 'Title is required' },
          len: { args: [1, 150], msg: 'Title must be at most 150 characters' }
        }
      },
      content: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: { notNull: { msg: 'Content is required' }, notEmpty: { msg: 'Content is required' } }
      },
      categoryId: DataTypes.INTEGER,
      authorId: { type: DataTypes.INTEGER, allowNull: false },
      isPublished: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
    },
    { sequelize, modelName: 'Article' }
  );

  return Article;
};
