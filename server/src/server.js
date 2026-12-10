const { createServer } = require('node:http');
const app = require('./app');
const initSocket = require('./socket');

const server = createServer(app);
const io = initSocket(server, app.get('allowedOrigins'));
app.set('io', io); // controller: req.app.get('io')

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
