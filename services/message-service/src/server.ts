import express from 'express';
import dotenv from 'dotenv';
import { createServer } from 'node:http';
import { Server } from 'socket.io';

import { connectDatabase } from './infrastructure/database/connection.js';

import { MongoMessageRepository } from './infrastructure/repositories/MongoMessageRepository.js';
import { MongoConversationRepository } from './infrastructure/repositories/MongoConversationRepository.js';

import { HttpApplicationServiceClient } from './infrastructure/clients/HttpApplicationServiceClient.js';
import { HttpAuthServiceClient } from './infrastructure/clients/HttpAuthServiceClient.js';
import { HttpProfileServiceClient } from './infrastructure/clients/HttpProfileServiceClient.js';
import { RabbitMQNotificationPublisher } from './infrastructure/clients/RabbitMQNotificationPublisher.js';
import { HttpJobServiceClient } from './infrastructure/clients/HttpJobServiceClient.js';

import { GetOrCreateConversation } from './application/use-cases/GetOrCreateConversation.js';
import { GetUserConversations } from './application/use-cases/GetUserConversations.js';
import { SendMessage } from './application/use-cases/SendMessage.js';
import { GetMessageHistory } from './application/use-cases/GetMessageHistory.js';
import { MarkMessagesAsRead } from './application/use-cases/MarkMessagesAsRead.js';

import { MessageController } from './presentation/controllers/MessageController.js';

import { authenticate } from './presentation/middlewares/authMiddleware.js';
import { socketAuth } from './presentation/middlewares/socketAuth.js';
import { errorHandler } from './presentation/middlewares/errorHandler.js';

import { createMessageRoutes } from './presentation/routes/MessageRoutes.js';

import { MessageSocket } from './infrastructure/messaging/MessageSocket.js';

dotenv.config();

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

app.use(express.json({ limit: '1mb' }));

const messageRepository = new MongoMessageRepository();
const conversationRepository = new MongoConversationRepository();
const applicationServiceClient = new HttpApplicationServiceClient();
const authServiceClient = new HttpAuthServiceClient();
const profileServiceClient = new HttpProfileServiceClient();
const notificationPublisher = new RabbitMQNotificationPublisher();
const jobServiceClient = new HttpJobServiceClient();

const getOrCreateConversation = new GetOrCreateConversation(
  conversationRepository,
  applicationServiceClient
);

const getUserConversations = new GetUserConversations(
  conversationRepository,
  authServiceClient,
  profileServiceClient,
  jobServiceClient,
  messageRepository
);

const sendMessage = new SendMessage(
  messageRepository,
  conversationRepository,
  notificationPublisher
);
const getMessageHistory = new GetMessageHistory(messageRepository, conversationRepository);

const markMessagesAsRead = new MarkMessagesAsRead(messageRepository, conversationRepository);

const messageController = new MessageController(
  getOrCreateConversation,
  getUserConversations,
  sendMessage,
  getMessageHistory,
  markMessagesAsRead
);

const messageRoutes = createMessageRoutes(messageController, authenticate);

app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Message Service is running',
  });
});

app.use('/messages', messageRoutes);

app.use(errorHandler);

io.use(socketAuth);

const messageSocket = new MessageSocket(
  io,
  conversationRepository,
  sendMessage,
  getMessageHistory,
  markMessagesAsRead
);

messageSocket.initialize();

const PORT = Number(process.env.PORT) || 4060;

const startServer = async (): Promise<void> => {
  await connectDatabase();
  await notificationPublisher.connect();

  httpServer.listen(PORT, () => {
    console.log(`Message Service running on port ${PORT}`);
    console.log('Socket.IO server initialized');
  });
};

startServer();
