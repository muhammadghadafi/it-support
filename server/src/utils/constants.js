const ROLES = ['user', 'technician', 'admin'];
const STATUSES = ['open', 'in_progress', 'resolved', 'closed'];
const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
const LOG_ACTIONS = ['created', 'assigned', 'status_changed'];

module.exports = { ROLES, STATUSES, PRIORITIES, LOG_ACTIONS };
