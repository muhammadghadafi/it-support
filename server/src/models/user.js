'use strict';
const { Model } = require('sequelize');
const { hash } = require('../utils/bcrypt');
const { ROLES } = require('../utils/constants');

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      User.hasMany(models.Ticket, { foreignKey: 'userId', as: 'reportedTickets' });
      User.hasMany(models.Ticket, { foreignKey: 'technicianId', as: 'assignedTickets' });
      User.hasMany(models.Comment, { foreignKey: 'userId' });
      User.hasMany(models.Article, { foreignKey: 'authorId', as: 'articles' });
    }

    toJSON() {
      const { password, ...data } = this.get();
      return data;
    }
  }

  User.init(
    {
      username: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
          notNull: { msg: 'Username is required' },
          notEmpty: { msg: 'Username is required' },
          len: { args: [1, 50], msg: 'Username must be at most 50 characters' }
        }
      },
      email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: { msg: 'Email already registered' },
        validate: {
          notNull: { msg: 'Email is required' },
          notEmpty: { msg: 'Email is required' },
          isEmail: { msg: 'Invalid email format' }
        }
      },
      password: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
          notNull: { msg: 'Password is required' },
          len: { args: [6, 255], msg: 'Password must be at least 6 characters' }
        }
      },
      role: {
        type: DataTypes.ENUM(...ROLES),
        allowNull: false,
        defaultValue: 'user',
        validate: { isIn: { args: [ROLES], msg: `Role must be one of: ${ROLES.join(', ')}` } }
      },
      avatarUrl: DataTypes.STRING,
      department: DataTypes.STRING
    },
    {
      sequelize,
      modelName: 'User',
      hooks: {
        beforeCreate: (user) => {
          user.email = user.email.toLowerCase();
          user.password = hash(user.password);
        }
      }
    }
  );

  return User;
};
