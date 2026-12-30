import { createServer } from 'http';
import app from './app.js';
import { config } from './config/environment.js';
import { connectDatabase } from './config/database.js';
import { SocketService } from './services/socket.service.js';

async function startServer() {
  await connectDatabase();

  const httpServer = createServer(app);
  SocketService.initialize(httpServer);

  httpServer.listen(config.port, () => {
    console.log(`✓ Server running on http://localhost:${config.port}`);
    console.log(`✓ Environment: ${config.nodeEnv}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
