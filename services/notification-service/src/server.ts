import express from 'express';
import dotenv from 'dotenv';
import { createServer } from 'node:http';
import { Server } from 'socket.io';

import { connectDatabase } from './infrastructure/database/connection.js';

import { MongoNotificationRepository } from './infrastructure/repositories/MongoNotificationRepository.js';

import { RabbitMQConnection } from './infrastructure/clients/RabbitMQConnection.js';
import { NotificationConsumer } from './infrastructure/clients/NotificationConsumer.js';
import { NotificationSocket } from './infrastructure/clients/NotificationSocket.js';

import { GetNotifications } from './application/use-cases/GetNotifications.js';
import { GetUnreadCount } from './application/use-cases/GetUnreadCount.js';
import { MarkNotificationAsRead } from './application/use-cases/MarkNotificationAsRead.js';
import { MarkAllNotificationsAsRead } from './application/use-cases/MarkAllNotificationsAsRead.js';
import { DeleteNotification } from './application/use-cases/DeleteNotification.js';
import { CreateNotification } from './application/use-cases/CreateNotification.js';
import { MarkConversationMessagesAsRead } from './application/use-cases/MarkConversationMessagesAsRead.js';

import { NotificationController } from './presentation/controllers/NotificationController.js';

import { authenticate } from './presentation/middlewares/authMiddleware.js';
import { socketAuth } from './presentation/middlewares/socketAuth.js';
import { errorHandler } from './presentation/middlewares/errorHandler.js';

import { createNotificationRoutes } from './presentation/routes/NotificationRoutes.js';

dotenv.config();

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  path: '/notification-socket.io',
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

app.use(express.json({ limit: '1mb' }));

const notificationRepository = new MongoNotificationRepository();

const createNotification = new CreateNotification(notificationRepository);
const getNotifications = new GetNotifications(notificationRepository);
const getUnreadCount = new GetUnreadCount(notificationRepository);

const markNotificationAsRead = new MarkNotificationAsRead(notificationRepository);
const markConversationMessagesAsRead = new MarkConversationMessagesAsRead(notificationRepository);
const markAllNotificationsAsRead = new MarkAllNotificationsAsRead(notificationRepository);
const deleteNotification = new DeleteNotification(notificationRepository);

const notificationController = new NotificationController(
  getNotifications,
  getUnreadCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  markConversationMessagesAsRead
);

const notificationRoutes = createNotificationRoutes(notificationController, authenticate);

app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Notification Service is running',
  });
});

app.use('/notifications', notificationRoutes);

app.use(errorHandler);

const notificationSocket = new NotificationSocket(io);

io.use(socketAuth);

notificationSocket.initialize();

const rabbitMQConnection = new RabbitMQConnection();

const PORT = Number(process.env.PORT) || 4070;

const startServer = async (): Promise<void> => {
  await connectDatabase();

  const channel = await rabbitMQConnection.connect();

  const notificationConsumer = new NotificationConsumer(
    channel,
    createNotification,
    notificationSocket
  );

  await notificationConsumer.initialize();

  httpServer.listen(PORT, () => {
    console.log(`Notification Service running on port ${PORT}`);
    console.log('Notification Socket.IO server initialized');
    console.log('RabbitMQ consumer initialized');
  });
};

startServer().catch((error: unknown) => {
  console.error('Notification Service failed to start:', error);
  process.exit(1);
});
