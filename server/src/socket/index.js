const { Server } = require('socket.io');
const { verifyToken } = require('../utils/jwt');
const { toId } = require('../utils/helpers');
const { userRoom, ticketRoom } = require('../utils/realtime');
const { canViewTicket } = require('../middlewares/authorization');
const { User, Ticket } = require('../models');

module.exports = function initSocket(server, allowedOrigins) {
  const io = new Server(server, { cors: { origin: allowedOrigins } });

  // Hanya user login yang boleh konek
  io.use(async (socket, next) => {
    try {
      const { id } = verifyToken(socket.handshake.auth?.token);
      const user = await User.findByPk(id, { attributes: ['id', 'username', 'role'] });
      if (!user) throw new Error('User not found');
      socket.data.user = user.toJSON();
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const { id, role } = socket.data.user;
    socket.join(userRoom(id));
    if (role === 'admin') socket.join('role:admin');

    socket.on('ticket:join', async (ticketId, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      try {
        const ticket = toId(ticketId) && (await Ticket.findByPk(ticketId));
        if (!ticket || !canViewTicket(ticket, { userId: id, role })) {
          return reply({ ok: false, message: 'Ticket not found' });
        }
        socket.join(ticketRoom(ticket.id));
        reply({ ok: true });
      } catch {
        reply({ ok: false, message: 'Failed to join ticket' });
      }
    });

    socket.on('ticket:leave', (ticketId) => socket.leave(ticketRoom(ticketId)));
  });

  return io;
};
