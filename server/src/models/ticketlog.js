'use strict';
const { Model } = require('sequelize');
const { STATUSES, LOG_ACTIONS } = require('../utils/constants');

module.exports = (sequelize, DataTypes) => {
  class TicketLog extends Model {
    static associate(models) {
      TicketLog.belongsTo(models.Ticket, { foreignKey: 'ticketId' });
      TicketLog.belongsTo(models.User, { foreignKey: 'actorId', as: 'actor' });
    }
  }

  TicketLog.init(
    {
      ticketId: { type: DataTypes.INTEGER, allowNull: false },
      actorId: DataTypes.INTEGER,
      action: { type: DataTypes.ENUM(...LOG_ACTIONS), allowNull: false },
      fromStatus: DataTypes.ENUM(...STATUSES),
      toStatus: DataTypes.ENUM(...STATUSES),
      note: DataTypes.TEXT
    },
    { sequelize, modelName: 'TicketLog', updatedAt: false }
  );

  return TicketLog;
};
