import express, { type Express } from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';

import { gatewayConfig } from './config/gatewayConfig.js';
import { createAuthenticate } from './middlewares/authenticate.js';
import { authorize } from './middlewares/authorize.js';
import { JwtAccessTokenVerifier } from './infrastructure/security/JwtAccessTokenVerifier.js';
import type { AccessTokenPayload } from './application/interfaces/AccessTokenVerifier.js';

export const createGatewayApp = (
  config: typeof gatewayConfig = gatewayConfig
): {
  app: Express;
  messageSocketProxy: ReturnType<typeof createProxyMiddleware>;
  notificationSocketProxy: ReturnType<typeof createProxyMiddleware>;
} => {
  const app = express();

  const tokenVerifier = new JwtAccessTokenVerifier(config.jwtAccessSecret);
  const authenticate = createAuthenticate(tokenVerifier);

  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', config.clientUrl);
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.header('Access-Control-Allow-Credentials', 'true');

    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }

    next();
  });

  app.use('/api/auth/me', authenticate);

  app.post('/api/worker-profiles', authenticate, authorize('WORKER'));
  app.get('/api/worker-profiles/me', authenticate, authorize('WORKER'));
  app.patch('/api/worker-profiles/me', authenticate, authorize('WORKER'));
  app.post('/api/worker-profiles/me/resume', authenticate, authorize('WORKER'));
  app.get('/api/worker-profiles/:userId', authenticate, (req, res, next) => {
    if (req.params.userId === 'me') {
      next();
      return;
    }

    authorize('RECRUITER')(req, res, next);
  });

  app.post('/api/recruiter-profiles', authenticate, authorize('RECRUITER'));
  app.get('/api/recruiter-profiles/me', authenticate, authorize('RECRUITER'));
  app.patch('/api/recruiter-profiles/me', authenticate, authorize('RECRUITER'));
  app.get('/api/recruiter-profiles/public/:userId', authenticate);
  app.post('/api/recruiter-profiles/verification-documents', authenticate, authorize('RECRUITER'));

  app.use('/api/admin', authenticate, authorize('ADMIN'));

  app.post('/api/jobs', authenticate, authorize('RECRUITER'));
  app.get('/api/jobs/my-jobs', authenticate, authorize('RECRUITER'));
  app.put('/api/jobs/:id', authenticate, authorize('RECRUITER'));
  app.patch('/api/jobs/:id/status', authenticate, authorize('RECRUITER'));
  app.delete('/api/jobs/:id', authenticate, authorize('RECRUITER'));

  app.get('/api/jobs/admin/all', authenticate, authorize('ADMIN'));
  app.patch('/api/jobs/admin/:id/status', authenticate, authorize('ADMIN'));
  app.delete('/api/jobs/admin/:id', authenticate, authorize('ADMIN'));
  app.patch('/api/jobs/admin/:id/restore', authenticate, authorize('ADMIN'));

  app.post('/api/applications', authenticate, authorize('WORKER'));
  app.get('/api/applications/my-applications', authenticate, authorize('WORKER'));
  app.patch('/api/applications/:id/withdraw', authenticate, authorize('WORKER'));

  app.get('/api/applications/recruiter', authenticate, authorize('RECRUITER'));
  app.get('/api/applications/job/:id', authenticate, authorize('RECRUITER'));
  app.patch('/api/applications/:id/status', authenticate, authorize('RECRUITER'));

  app.get('/api/applications/:id', authenticate);

  app.get(
    '/api/applications/admin/workers/:workerId/applications',
    authenticate,
    authorize('ADMIN')
  );
  app.get('/api/applications/admin/all', authenticate, authorize('ADMIN'));

  app.get('/api/ats/job-match/recruiter/:applicationId', authenticate, authorize('RECRUITER'));
  app.get('/api/ats/job-match/saved', authenticate, authorize('WORKER'));
  app.get('/api/ats/job-match/:jobId', authenticate, authorize('WORKER'));

  app.get(
    '/api/ats/resume/recruiter/:applicationId/:resumeId',
    authenticate,
    authorize('RECRUITER')
  );
  app.post('/api/ats/resume/upload', authenticate, authorize('WORKER'));
  app.get('/api/ats/resume/history', authenticate, authorize('WORKER'));
  app.get('/api/ats/resume/:id', authenticate, authorize('WORKER'));

  app.use('/api/ai-interviews', authenticate, (req, res, next) => {
    const user = res.locals.user as AccessTokenPayload;

    req.headers['x-authenticated-user-id'] = user.userId;
    req.headers['x-authenticated-user-email'] = user.email;
    req.headers['x-authenticated-user-role'] = user.role;
    req.headers['x-internal-service-secret'] = config.internalServiceSecret;

    next();
  });

  app.use('/api/messages', authenticate, authorize('WORKER', 'RECRUITER'));

  app.use('/api/notifications', authenticate, authorize('WORKER', 'RECRUITER', 'ADMIN'));

  app.use(
    '/api/auth',
    createProxyMiddleware({
      target: config.authServiceUrl,
      changeOrigin: true,
      pathRewrite: (path) => `/auth${path}`,
    })
  );

  app.use(
    '/api/worker-profiles',
    createProxyMiddleware({
      target: `${config.profileServiceUrl}/worker-profiles`,
      changeOrigin: true,
    })
  );

  app.use(
    '/api/recruiter-profiles',
    createProxyMiddleware({
      target: `${config.profileServiceUrl}/recruiter-profiles`,
      changeOrigin: true,
    })
  );

  app.use(
    '/api/admin',
    createProxyMiddleware({
      target: `${config.profileServiceUrl}/admin`,
      changeOrigin: true,
    })
  );

  app.use(
    '/api/jobs',
    createProxyMiddleware({
      target: `${config.jobServiceUrl}/jobs`,
      changeOrigin: true,
    })
  );

  app.use(
    '/api/applications',
    createProxyMiddleware({
      target: `${config.applicationServiceUrl}/applications`,
      changeOrigin: true,
    })
  );

  app.use(
    '/api/ats',
    createProxyMiddleware({
      target: config.atsServiceUrl,
      changeOrigin: true,
      pathRewrite: (path) => path.replace(/^\/api\/ats/, ''),
    })
  );

  app.use(
    '/api/ai-interviews',
    createProxyMiddleware({
      target: config.aiInterviewServiceUrl,
      changeOrigin: true,
      pathRewrite: (path) => `/api/interviews${path}`,
    })
  );

  app.use(
    '/api/messages',
    createProxyMiddleware({
      target: `${config.messageServiceUrl}/messages`,
      changeOrigin: true,
    })
  );

  app.use(
    '/api/notifications',
    createProxyMiddleware({
      target: `${config.notificationServiceUrl}/notifications`,
      changeOrigin: true,
    })
  );

  const messageSocketProxy = createProxyMiddleware({
    target: `${config.messageServiceUrl}/socket.io`,
    changeOrigin: true,
    ws: true,
  });

  app.use('/socket.io', messageSocketProxy);

  const notificationSocketProxy = createProxyMiddleware({
    target: `${config.notificationServiceUrl}/notification-socket.io`,
    changeOrigin: true,
    ws: true,
  });

  app.use('/notification-socket.io', notificationSocketProxy);

  app.get('/health', (_req, res) => {
    res.status(200).json({
      success: true,
      message: 'API Gateway is running',
    });
  });

  return {
    app,
    messageSocketProxy,
    notificationSocketProxy,
  };
};
