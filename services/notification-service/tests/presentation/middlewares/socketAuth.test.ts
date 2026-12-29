import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import type { Socket } from 'socket.io';
import { socketAuth } from '../../../src/presentation/middlewares/socketAuth.js';
describe('socketAuth', () => {
  const originalEnv = { ...process.env };

  const secret = 'test-jwt-secret';
  const internalSecret = 'test-internal-secret';

  let socket: Socket;
  let next: (error?: Error) => void;
  let fetchMock: ReturnType<typeof vi.fn>;

  const validUser = {
    userId: 'user-123',
    role: 'WORKER',
  };

  const createToken = (payload = validUser) => jwt.sign(payload, secret, { expiresIn: '5m' });

  const activeResponse = {
    success: true,
    data: {
      userId: 'user-123',
      role: 'WORKER',
      accountStatus: 'ACTIVE',
    },
  };

  beforeEach(() => {
    process.env.JWT_ACCESS_SECRET = secret;
    process.env.INTERNAL_SERVICE_SECRET = internalSecret;
    process.env.AUTH_SERVICE_URL = 'http://localhost:4015';

    socket = {
      handshake: {
        auth: {},
        headers: {},
      },
      data: {},
    } as unknown as Socket;

    next = vi.fn();

    fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: vi.fn().mockResolvedValue(activeResponse),
    });

    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();

    process.env = { ...originalEnv };
  });

  it('should authenticate a valid active user', async () => {
    const token = createToken();
    socket.handshake.auth = { token };

    await socketAuth(socket, next);

    expect(next).toHaveBeenCalledWith();
    expect(socket.data.user).toEqual(validUser);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('should accept token from Authorization header', async () => {
    const token = createToken();
    socket.handshake.headers = {
      authorization: `Bearer ${token}`,
    };

    await socketAuth(socket, next);

    expect(next).toHaveBeenCalledWith();
    expect(socket.data.user).toEqual(validUser);
  });

  it('should prefer handshake auth token over Authorization header', async () => {
    const validToken = createToken();
    const invalidToken = 'invalid-token';

    socket.handshake.auth = { token: validToken };
    socket.handshake.headers = {
      authorization: `Bearer ${invalidToken}`,
    };

    await socketAuth(socket, next);

    expect(next).toHaveBeenCalledWith();
    expect(socket.data.user).toEqual(validUser);
  });

  it('should reject when token is missing', async () => {
    await socketAuth(socket, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Authentication token is required',
      })
    );

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('should reject an invalid JWT', async () => {
    socket.handshake.auth = { token: 'invalid-token' };

    await socketAuth(socket, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Invalid token or authentication service unavailable',
      })
    );
  });

  it('should reject a token with an invalid role', async () => {
    socket.handshake.auth = {
      token: createToken({
        userId: 'user-123',
        role: 'UNKNOWN',
      }),
    };

    await socketAuth(socket, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Invalid access token or role',
      })
    );

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('should reject a token without a valid userId', async () => {
    socket.handshake.auth = {
      token: createToken({
        userId: 123,
        role: 'WORKER',
      } as never),
    };

    await socketAuth(socket, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Invalid access token or role',
      })
    );
  });

  it('should reject when JWT_ACCESS_SECRET is missing', async () => {
    delete process.env.JWT_ACCESS_SECRET;

    socket.handshake.auth = { token: 'some-token' };

    await socketAuth(socket, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Invalid token or authentication service unavailable',
      })
    );

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('should reject when INTERNAL_SERVICE_SECRET is missing', async () => {
    delete process.env.INTERNAL_SERVICE_SECRET;
    socket.handshake.auth = { token: createToken() };

    await socketAuth(socket, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Invalid token or authentication service unavailable',
      })
    );

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('should send the internal service secret to Auth Service', async () => {
    socket.handshake.auth = { token: createToken() };

    await socketAuth(socket, next);

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:4015/internal/users/user-123/status',
      expect.objectContaining({
        method: 'GET',
        headers: {
          'x-internal-service-secret': internalSecret,
        },
      })
    );
  });

  it('should encode userId in the Auth Service URL', async () => {
    socket.handshake.auth = {
      token: createToken({
        userId: 'user/123',
        role: 'WORKER',
      }),
    };

    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: vi.fn().mockResolvedValue({
        success: true,
        data: {
          userId: 'user/123',
          role: 'WORKER',
          accountStatus: 'ACTIVE',
        },
      }),
    });

    await socketAuth(socket, next);

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:4015/internal/users/user%2F123/status',
      expect.any(Object)
    );
  });

  it('should remove trailing slash from Auth Service URL', async () => {
    process.env.AUTH_SERVICE_URL = 'http://localhost:4015/';

    socket.handshake.auth = { token: createToken() };

    await socketAuth(socket, next);

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:4015/internal/users/user-123/status',
      expect.any(Object)
    );
  });

  it('should reject when user does not exist', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 404,
    });

    socket.handshake.auth = { token: createToken() };

    await socketAuth(socket, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'User account not found',
      })
    );
  });

  it('should reject when Auth Service returns an error', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 500,
    });

    socket.handshake.auth = { token: createToken() };

    await socketAuth(socket, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Unable to verify account status',
      })
    );
  });

  it('should reject when Auth Service response is unsuccessful', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: vi.fn().mockResolvedValue({
        success: false,
      }),
    });

    socket.handshake.auth = { token: createToken() };

    await socketAuth(socket, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Unable to verify account status',
      })
    );
  });

  it('should reject when Auth Service returns a different userId', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: vi.fn().mockResolvedValue({
        success: true,
        data: {
          userId: 'another-user',
          role: 'WORKER',
          accountStatus: 'ACTIVE',
        },
      }),
    });

    socket.handshake.auth = { token: createToken() };

    await socketAuth(socket, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Unable to verify account status',
      })
    );
  });

  it('should reject when Auth Service returns a different role', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: vi.fn().mockResolvedValue({
        success: true,
        data: {
          userId: 'user-123',
          role: 'ADMIN',
          accountStatus: 'ACTIVE',
        },
      }),
    });

    socket.handshake.auth = { token: createToken() };

    await socketAuth(socket, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Unable to verify account status',
      })
    );
  });

  it('should reject a suspended account', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: vi.fn().mockResolvedValue({
        success: true,
        data: {
          userId: 'user-123',
          role: 'WORKER',
          accountStatus: 'SUSPENDED',
        },
      }),
    });

    socket.handshake.auth = { token: createToken() };

    await socketAuth(socket, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Your account has been suspended',
      })
    );
  });

  it('should reject an account that is not active', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: vi.fn().mockResolvedValue({
        success: true,
        data: {
          userId: 'user-123',
          role: 'WORKER',
          accountStatus: 'PENDING',
        },
      }),
    });

    socket.handshake.auth = { token: createToken() };

    await socketAuth(socket, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Your account is not active',
      })
    );
  });

  it('should reject when Auth Service request fails', async () => {
    fetchMock.mockRejectedValue(new Error('Network failure'));

    socket.handshake.auth = { token: createToken() };

    await socketAuth(socket, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Invalid token or authentication service unavailable',
      })
    );
  });
});
