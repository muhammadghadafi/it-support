// Kirim event socket dari controller. Aman dipanggil walau socket tidak aktif (misal saat test).
const userRoom = (id) => `user:${id}`;
const ticketRoom = (id) => `ticket:${id}`;

function emitToTicket(req, ticketId, event, payload) {
  req.app.get('io')?.to(ticketRoom(ticketId)).emit(event, payload);
}

// Notifikasi ke beberapa room (user:<id> / role:admin), kecuali ke pelaku aksinya sendiri
function notify(req, rooms, { type, ticket, message }) {
  const io = req.app.get('io');
  const targets = rooms.filter(Boolean);
  if (!io || !targets.length) return;

  io.to(targets)
    .except(userRoom(req.loginInfo.userId))
    .emit('notification:new', { type, ticketId: ticket.id, title: ticket.title, message, createdAt: new Date() });
}

module.exports = { userRoom, ticketRoom, emitToTicket, notify };
