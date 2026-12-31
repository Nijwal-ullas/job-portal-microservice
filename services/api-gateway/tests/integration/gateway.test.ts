import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import jwt from 'jsonwebtoken';

import { gatewayConfig } from '../../src/config/gatewayConfig.js';
import { createGatewayApp } from '../../src/app.js';

const TEST_SECRET = 'gateway-integration-test-secret';

const testConfig = {
  ...gatewayConfig,
  jwtAccessSecret: TEST_SECRET,
};

const { app } = createGatewayApp(testConfig);

let server: Server;
let baseUrl: string;

const createToken = (role: 'WORKER' | 'RECRUITER' | 'ADMIN') =>
  jwt.sign(
    {
      userId: 'test-user-123',
      email: 'test@example.com',
      role,
    },
    TEST_SECRET,
    { expiresIn: '5m' }
  );

beforeAll(async () => {
  server = createServer(app);

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });

  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
});

describe('API Gateway HTTP integration', () => {
  it('should return 200 for the health endpoint', async () => {
    const response = await fetch(`${baseUrl}/health`);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      success: true,
      message: 'API Gateway is running',
    });
  });

  it('should return 401 for a protected route without a token', async () => {
    const response = await fetch(`${baseUrl}/api/jobs/my-jobs`);

    expect(response.status).toBe(401);
  });

  it('should return 403 when a worker accesses a recruiter route', async () => {
    const token = createToken('WORKER');

    const response = await fetch(`${baseUrl}/api/jobs/my-jobs`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    expect(response.status).toBe(403);
  });

  it('should return 403 when a recruiter accesses an admin route', async () => {
    const token = createToken('RECRUITER');

    const response = await fetch(`${baseUrl}/api/admin/recruiters`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    expect(response.status).toBe(403);
  });

  it('should return 403 when an admin accesses a worker-only route', async () => {
    const token = createToken('ADMIN');

    const response = await fetch(`${baseUrl}/api/worker-profiles/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    expect(response.status).toBe(403);
  });
});
