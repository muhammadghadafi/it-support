// Aturan perpindahan status tiket: "dari>ke" → siapa yang boleh
const TRANSITIONS = {
  'open>in_progress': ({ isAdmin, isAssignee }) => isAdmin || isAssignee,
  'in_progress>resolved': ({ isAdmin, isAssignee }) => isAdmin || isAssignee,
  'resolved>closed': ({ isAdmin, isReporter }) => isAdmin || isReporter,
  'resolved>in_progress': ({ isAdmin, isReporter }) => isAdmin || isReporter,
  'open>closed': ({ isAdmin }) => isAdmin,
  'in_progress>closed': ({ isAdmin }) => isAdmin
};

function checkTransition(ticket, toStatus, login) {
  const from = ticket.status;
  const allow = TRANSITIONS[`${from}>${toStatus}`];
  if (!allow) throw { name: 'InvalidStatus', message: `Cannot change status from ${from} to ${toStatus}` };

  const actor = {
    isAdmin: login.role === 'admin',
    isReporter: ticket.userId === login.userId,
    isAssignee: ticket.technicianId === login.userId
  };
  if (!allow(actor)) throw { name: 'Forbidden', message: `You are not allowed to change status to ${toStatus}` };

  if (toStatus === 'in_progress' && from === 'open' && !ticket.technicianId) {
    throw { name: 'InvalidStatus', message: 'Ticket must be assigned to a technician first' };
  }
}

// Kolom waktu yang ikut berubah bersama status
function statusTimestamps(from, toStatus) {
  if (toStatus === 'resolved') return { resolvedAt: new Date() };
  if (toStatus === 'closed') return { closedAt: new Date() };
  if (from === 'resolved') return { resolvedAt: null }; // reopen
  return {};
}

module.exports = { TRANSITIONS, checkTransition, statusTimestamps };
