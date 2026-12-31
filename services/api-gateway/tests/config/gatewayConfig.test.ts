import { afterEach, describe, expect, it, vi } from 'vitest';

const baseEnv: Record<string, string> = {
  NODE_ENV: 'test',
  PORT: '4010',
  CLIENT_URL: 'http://localhost:5173',
  AUTH_SERVICE_URL: 'http://localhost:4015',
  PROFILE_SERVICE_URL: 'http://localhost:4020',
  JOB_SERVICE_URL: 'http://localhost:4025',
  APPLICATION_URL: 'http://localhost:4030',
  ATS_SERVICE_URL: 'http://localhost:4040',
  AI_INTERVIEW_SERVICE_URL: 'http://localhost:4045',
  MESSAGE_SERVICE_URL: 'http://localhost:4060',
  NOTIFICATION_SERVICE_URL: 'http://localhost:4070',
  JWT_ACCESS_SECRET: 'test-jwt-secret',
  INTERNAL_SERVICE_SECRET: 'test-internal-secret',
};

const loadConfig = async (overrides: Record<string, string> = {}) => {
  vi.resetModules();

  for (const [key, value] of Object.entries({
    ...baseEnv,
    ...overrides,
  })) {
    vi.stubEnv(key, value);
  }

  const module = await import('../../src/config/gatewayConfig.js');

  return module.gatewayConfig;
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('gatewayConfig', () => {
  it('should load valid gateway configuration', async () => {
    const config = await loadConfig();

    expect(config.port).toBe(4010);
    expect(config.clientUrl).toBe('http://localhost:5173');
    expect(config.authServiceUrl).toBe('http://localhost:4015');
    expect(config.jwtAccessSecret).toBe('test-jwt-secret');
    expect(config.internalServiceSecret).toBe('test-internal-secret');
  });

  it('should remove trailing slashes from service URLs', async () => {
    const config = await loadConfig({
      AUTH_SERVICE_URL: 'http://localhost:4015///',
    });

    expect(config.authServiceUrl).toBe('http://localhost:4015');
  });

  it('should use local defaults during development', async () => {
    const config = await loadConfig({
      PORT: '',
      CLIENT_URL: '',
      AUTH_SERVICE_URL: '',
      PROFILE_SERVICE_URL: '',
      JOB_SERVICE_URL: '',
      APPLICATION_URL: '',
      ATS_SERVICE_URL: '',
      AI_INTERVIEW_SERVICE_URL: '',
      MESSAGE_SERVICE_URL: '',
      NOTIFICATION_SERVICE_URL: '',
    });

    expect(config.port).toBe(4010);
    expect(config.clientUrl).toBe('http://localhost:5173');
    expect(config.authServiceUrl).toBe('http://localhost:4015');
    expect(config.profileServiceUrl).toBe('http://localhost:4020');
  });

  it('should reject a missing service URL in production', async () => {
    await expect(
      loadConfig({
        NODE_ENV: 'production',
        AUTH_SERVICE_URL: '',
      })
    ).rejects.toThrow('Missing required environment variable: AUTH_SERVICE_URL');
  });

  it('should reject a missing JWT secret in production', async () => {
    await expect(
      loadConfig({
        NODE_ENV: 'production',
        JWT_ACCESS_SECRET: '',
      })
    ).rejects.toThrow('Missing required environment variable: JWT_ACCESS_SECRET');
  });

  it('should reject a missing internal service secret in production', async () => {
    await expect(
      loadConfig({
        NODE_ENV: 'production',
        INTERNAL_SERVICE_SECRET: '',
      })
    ).rejects.toThrow('Missing required environment variable: INTERNAL_SERVICE_SECRET');
  });

  it('should reject an invalid service URL', async () => {
    await expect(
      loadConfig({
        AUTH_SERVICE_URL: 'not-a-valid-url',
      })
    ).rejects.toThrow('AUTH_SERVICE_URL must be a valid URL.');
  });

  it('should reject an unsupported service URL protocol', async () => {
    await expect(
      loadConfig({
        AUTH_SERVICE_URL: 'ftp://localhost:4015',
      })
    ).rejects.toThrow('AUTH_SERVICE_URL must use HTTP or HTTPS.');
  });

  it('should reject service URLs containing credentials', async () => {
    await expect(
      loadConfig({
        AUTH_SERVICE_URL: 'http://admin:password@localhost:4015',
      })
    ).rejects.toThrow('AUTH_SERVICE_URL must not contain URL credentials.');
  });

  it('should reject an invalid port', async () => {
    await expect(
      loadConfig({
        PORT: '70000',
      })
    ).rejects.toThrow('PORT must be an integer between 1 and 65535.');
  });

  it('should reject a non-numeric port', async () => {
    await expect(
      loadConfig({
        PORT: 'not-a-number',
      })
    ).rejects.toThrow('PORT must be an integer between 1 and 65535.');
  });

  it('should reject a missing frontend URL in production', async () => {
    await expect(
      loadConfig({
        NODE_ENV: 'production',
        CLIENT_URL: '',
      })
    ).rejects.toThrow('Missing required environment variable: CLIENT_URL');
  });

  it('should reject an invalid frontend URL', async () => {
    await expect(
      loadConfig({
        CLIENT_URL: 'invalid-url',
      })
    ).rejects.toThrow('CLIENT_URL must be a valid URL.');
  });

  it('should reject a frontend URL containing a path', async () => {
    await expect(
      loadConfig({
        CLIENT_URL: 'https://example.com/dashboard',
      })
    ).rejects.toThrow('CLIENT_URL must contain only the frontend origin.');
  });

  it('should be immutable', async () => {
    const config = await loadConfig();

    expect(Object.isFrozen(config)).toBe(true);
  });
});
