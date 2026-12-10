'use strict';
const { Model } = require('sequelize');
const { STATUSES, PRIORITIES } = require('../utils/constants');

module.exports = (sequelize, DataTypes) => {
  class Ticket extends Model {
    static associate(models) {
      Ticket.belongsTo(models.User, { foreignKey: 'userId', as: 'reporter' });
      Ticket.belongsTo(models.User, { foreignKey: 'technicianId', as: 'technician' });
      Ticket.belongsTo(models.Category, { foreignKey: 'categoryId' });
      Ticket.hasMany(models.Comment, { foreignKey: 'ticketId' });
      Ticket.hasMany(models.TicketLog, { foreignKey: 'ticketId' });
    }
  }

  Ticket.init(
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
      description: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: { notNull: { msg: 'Description is required' }, notEmpty: { msg: 'Description is required' } }
      },
      status: {
        type: DataTypes.ENUM(...STATUSES),
        allowNull: false,
        defaultValue: 'open'
      },
      priority: {
        type: DataTypes.ENUM(...PRIORITIES),
        allowNull: false,
        defaultValue: 'medium',
        validate: { isIn: { args: [PRIORITIES], msg: `Priority must be one of: ${PRIORITIES.join(', ')}` } }
      },
      userId: { type: DataTypes.INTEGER, allowNull: false },
      technicianId: DataTypes.INTEGER,
      categoryId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: { notNull: { msg: 'Category is required' } }
      },
      attachmentUrl: DataTypes.STRING,
      aiSuggestion: DataTypes.JSONB,
      resolvedAt: DataTypes.DATE,
      closedAt: DataTypes.DATE
    },
    { sequelize, modelName: 'Ticket' }
  );

  return Ticket;
};
