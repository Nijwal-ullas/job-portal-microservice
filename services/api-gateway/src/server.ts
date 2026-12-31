import { createServer } from 'node:http';
import type { Socket } from 'node:net';

import { gatewayConfig } from './config/gatewayConfig.js';
import { createGatewayApp } from './app.js';

const { app, messageSocketProxy, notificationSocketProxy } = createGatewayApp();

const httpServer = createServer(app);

httpServer.on('upgrade', (req, socket, head) => {
  if (req.url?.startsWith('/notification-socket.io')) {
    notificationSocketProxy.upgrade(req, socket as Socket, head);
    return;
  }

  if (req.url?.startsWith('/socket.io')) {
    messageSocketProxy.upgrade(req, socket as Socket, head);
  }
});

httpServer.listen(gatewayConfig.port, () => {
  console.log(`API Gateway running on port ${gatewayConfig.port}`);
});
