// server.cjs - Next.js + Socket.IO (CJS, no TS, no bundler)
const { setupSocket } = require('./src/lib/socket');
const { createServer } = require('http');
const { Server } = require('socket.io');
const next = require('next');

const dev = process.env.NODE_ENV !== 'production';
const currentPort = Number(process.env.PORT || 2998);

// Custom server with Socket.IO
async function createCustomServer() {
  try {
    const nextApp = next({
      dev,
      dir: process.cwd(),
      conf: dev ? undefined : { distDir: './.next' },
    });

    await nextApp.prepare();
    const handle = nextApp.getRequestHandler();

    const server = createServer((req, res) => {
      if (req.url && req.url.startsWith('/api/socketio')) return;
      handle(req, res);
    });

    const io = new Server(server, {
      path: '/api/socketio',
      cors: { origin: '*', methods: ['GET', 'POST'] },
    });

    setupSocket(io);

    server.listen(currentPort, () => {
      console.log(`> Ready on port ${currentPort}`);
      console.log(`> Socket.IO at /api/socketio`);
    });
  } catch (err) {
    console.error('Server startup error:', err);
    process.exit(1);
  }
}

createCustomServer();