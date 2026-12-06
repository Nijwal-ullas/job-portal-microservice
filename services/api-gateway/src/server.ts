import express from 'express';
import dotenv from 'dotenv';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { authenticate } from './middlewares/authenticate.js';

dotenv.config();

const app = express();

const PORT = Number(process.env.PORT) || 4010;
const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:4015';
const PROFILE_SERVICE_URL = process.env.PROFILE_SERVICE_URL || 'http://localhost:4020';
const JOB_SERVICE_URL = process.env.JOB_SERVICE_URL || 'http://localhost:4025';
const APPLICATION_URL = process.env.APPLICATION_URL || 'http://localhost:4030';

app.use('/api/auth/me', authenticate);

app.use(
  '/api/auth',
  createProxyMiddleware({
    target: AUTH_SERVICE_URL,
    changeOrigin: true,
    pathRewrite: {
      '^/': '/auth/',
    },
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

app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'API Gateway is running',
  });
});

app.listen(PORT, () => {
  console.log(`API Gateway running on port ${PORT}`);
});
