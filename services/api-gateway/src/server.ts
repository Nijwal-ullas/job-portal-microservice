import express from 'express';
import dotenv from 'dotenv';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { createAuthenticate } from './middlewares/authenticate.js';
import { JwtAccessTokenVerifier } from './infrastructure/security/JwtAccessTokenVerifier.js';
import { createServer } from 'node:http';
import type { Socket } from 'node:net';

dotenv.config();

const tokenVerifier = new JwtAccessTokenVerifier();
const authenticate = createAuthenticate(tokenVerifier);

const app = express();
const httpServer = createServer(app);

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', CLIENT_URL);
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Access-Control-Allow-Credentials', 'true');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }

  next();
});

const PORT = Number(process.env.PORT) || 4010;
const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:4015';
const PROFILE_SERVICE_URL = process.env.PROFILE_SERVICE_URL || 'http://localhost:4020';
const JOB_SERVICE_URL = process.env.JOB_SERVICE_URL || 'http://localhost:4025';
const APPLICATION_URL = process.env.APPLICATION_URL || 'http://localhost:4030';
const ATS_SERVICE_URL = process.env.ATS_SERVICE_URL || 'http://localhost:4040';
const AI_INTERVIEW_SERVICE_URL = process.env.AI_INTERVIEW_SERVICE_URL || 'http://localhost:4045';
const MESSAGE_SERVICE_URL = process.env.MESSAGE_SERVICE_URL || 'http://localhost:4060';
const NOTIFICATION_SERVICE_URL = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:4070';
const INTERNAL_SERVICE_SECRET = process.env.INTERNAL_SERVICE_SECRET;

app.use('/api/auth/me', authenticate);

app.use(
  '/api/auth',
  createProxyMiddleware({
    target: AUTH_SERVICE_URL,
    changeOrigin: true,
    pathRewrite: (path) => `/auth${path}`,
  })
);

app.use(
  '/api/worker-profiles',
  createProxyMiddleware({
    target: `${PROFILE_SERVICE_URL}/worker-profiles`,
    changeOrigin: true,
  })
);

app.use(
  '/api/recruiter-profiles',
  createProxyMiddleware({
    target: `${PROFILE_SERVICE_URL}/recruiter-profiles`,
    changeOrigin: true,
  })
);

app.use(
  '/api/admin',
  createProxyMiddleware({
    target: `${PROFILE_SERVICE_URL}/admin`,
    changeOrigin: true,
  })
);

app.use(
  '/api/jobs',
  createProxyMiddleware({
    target: `${JOB_SERVICE_URL}/jobs`,
    changeOrigin: true,
  })
);

app.use(
  '/api/applications',
  createProxyMiddleware({
    target: `${APPLICATION_URL}/applications`,
    changeOrigin: true,
  })
);

app.use(
  '/api/ats',
  createProxyMiddleware({
    target: ATS_SERVICE_URL,
    changeOrigin: true,
    pathRewrite: (path) => path.replace(/^\/api\/ats/, ''),
  })
);

app.use('/api/ai-interviews', authenticate, (req, res, next) => {
  if (!INTERNAL_SERVICE_SECRET) {
    res.status(500).json({
      success: false,
      message: 'Internal service authentication is not configured',
    });
    return;
  }

  const user = res.locals.user as {
    userId: string;
    email: string;
    role: string;
  };

  req.headers['x-authenticated-user-id'] = user.userId;
  req.headers['x-authenticated-user-email'] = user.email;
  req.headers['x-authenticated-user-role'] = user.role;

  req.headers['x-internal-service-secret'] = INTERNAL_SERVICE_SECRET;

  next();
});

app.use(
  '/api/ai-interviews',
  createProxyMiddleware({
    target: AI_INTERVIEW_SERVICE_URL,
    changeOrigin: true,
    pathRewrite: (path) => `/api/interviews${path}`,
  })
);

app.use(
  '/api/messages',
  createProxyMiddleware({
    target: `${MESSAGE_SERVICE_URL}/messages`,
    changeOrigin: true,
  })
);

app.use(
  '/api/notifications',
  createProxyMiddleware({
    target: `${NOTIFICATION_SERVICE_URL}/notifications`,
    changeOrigin: true,
  })
);

const messageSocketProxy = createProxyMiddleware({
  target: `${MESSAGE_SERVICE_URL}/socket.io`,
  changeOrigin: true,
  ws: true,
});

app.use('/socket.io', messageSocketProxy);

const notificationSocketProxy = createProxyMiddleware({
  target: `${NOTIFICATION_SERVICE_URL}/notification-socket.io`,
  changeOrigin: true,
  ws: true,
});

app.use('/notification-socket.io', notificationSocketProxy);

app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'API Gateway is running',
  });
});

httpServer.on('upgrade', (req, socket, head) => {
  if (req.url?.startsWith('/notification-socket.io')) {
    notificationSocketProxy.upgrade(req, socket as Socket, head);
    return;
  }

  if (req.url?.startsWith('/socket.io')) {
    messageSocketProxy.upgrade(req, socket as Socket, head);
  }
});

httpServer.listen(PORT, () => {
  console.log(`API Gateway running on port ${PORT}`);
});
