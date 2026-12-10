'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('TicketLogs', {
      id: { allowNull: false, autoIncrement: true, primaryKey: true, type: Sequelize.INTEGER },
      ticketId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'Tickets', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      actorId: {
        type: Sequelize.INTEGER,
        references: { model: 'Users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      action: { type: Sequelize.ENUM('created', 'assigned', 'status_changed'), allowNull: false },
      fromStatus: { type: Sequelize.ENUM('open', 'in_progress', 'resolved', 'closed') },
      toStatus: { type: Sequelize.ENUM('open', 'in_progress', 'resolved', 'closed') },
      note: { type: Sequelize.TEXT },
      createdAt: { allowNull: false, type: Sequelize.DATE }
    });
    await queryInterface.addIndex('TicketLogs', ['ticketId']);
  },
  async down(queryInterface) {
    await queryInterface.dropTable('TicketLogs');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_TicketLogs_action";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_TicketLogs_fromStatus";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_TicketLogs_toStatus";');
  }
};
