'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Comment extends Model {
    static associate(models) {
      Comment.belongsTo(models.Ticket, { foreignKey: 'ticketId' });
      Comment.belongsTo(models.User, { foreignKey: 'userId' });
    }
  }

  Comment.init(
    {
      content: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: { notNull: { msg: 'Comment is required' }, notEmpty: { msg: 'Comment is required' } }
      },
      ticketId: { type: DataTypes.INTEGER, allowNull: false },
      userId: { type: DataTypes.INTEGER, allowNull: false }
    },
    { sequelize, modelName: 'Comment' }
  );

  return Comment;
};
