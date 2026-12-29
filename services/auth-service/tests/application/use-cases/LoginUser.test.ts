import { describe, it, expect, vi, beforeEach } from 'vitest';

import { LoginUser } from '../../../src/application/use-cases/LoginUser.js';
import type { UserRepository } from '../../../src/domain/repositories/UserRepository.js';
import type { RefreshTokenRepository } from '../../../src/domain/repositories/RefreshTokenRepository.js';
import type { PasswordHasher } from '../../../src/application/interfaces/PasswordHasher.js';
import type { TokenService } from '../../../src/application/interfaces/TokenService.js';
import type { RefreshTokenHasher } from '../../../src/application/interfaces/RefreshTokenHasher.js';
import type { User } from '../../../src/domain/entities/User.js';

describe('LoginUser', () => {
  const user = {
    id: 'user-123',
    name: 'John Doe',
    email: 'john@example.com',
    password: 'hashed-password',
    role: 'WORKER',
    accountStatus: 'ACTIVE',
  };

  let userRepository: UserRepository;
  let passwordHasher: PasswordHasher;
  let tokenService: TokenService;
  let refreshTokenRepository: RefreshTokenRepository;
  let refreshTokenHasher: RefreshTokenHasher;
  let loginUser: LoginUser;

  beforeEach(() => {
    userRepository = {
      findByEmail: vi.fn().mockResolvedValue(user),
    } as unknown as UserRepository;

    passwordHasher = {
      compare: vi.fn().mockResolvedValue(true),
    } as unknown as PasswordHasher;

    tokenService = {
      generateAccessToken: vi.fn().mockReturnValue('access-token'),
      generateRefreshToken: vi.fn().mockReturnValue('refresh-token'),
    } as unknown as TokenService;

    refreshTokenRepository = {
      save: vi.fn().mockResolvedValue(undefined),
    } as unknown as RefreshTokenRepository;

    refreshTokenHasher = {
      hash: vi.fn().mockReturnValue('hashed-refresh-token'),
    } as unknown as RefreshTokenHasher;

    loginUser = new LoginUser(
      userRepository,
      passwordHasher,
      tokenService,
      refreshTokenRepository,
      refreshTokenHasher
    );
  });

  it('should successfully log in a user', async () => {
    const result = await loginUser.execute({
      email: 'john@example.com',
      password: 'password123',
    });

    expect(result).toEqual({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      user: {
        id: 'user-123',
        name: 'John Doe',
        email: 'john@example.com',
        role: 'WORKER',
      },
    });
  });

  it('should normalize email to lowercase', async () => {
    await loginUser.execute({
      email: 'JOHN@EXAMPLE.COM',
      password: 'password123',
    });

    expect(userRepository.findByEmail).toHaveBeenCalledWith('john@example.com');
  });

  it('should reject when user does not exist', async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue(null);

    await expect(
      loginUser.execute({
        email: 'unknown@example.com',
        password: 'password123',
      })
    ).rejects.toThrow('Invalid email or password');

    expect(passwordHasher.compare).not.toHaveBeenCalled();
  });

  it('should reject when password is incorrect', async () => {
    vi.mocked(passwordHasher.compare).mockResolvedValue(false);

    await expect(
      loginUser.execute({
        email: 'john@example.com',
        password: 'wrong-password',
      })
    ).rejects.toThrow('Invalid email or password');
  });

  it('should compare the entered password with the stored hash', async () => {
    await loginUser.execute({
      email: 'john@example.com',
      password: 'password123',
    });

    expect(passwordHasher.compare).toHaveBeenCalledWith('password123', 'hashed-password');
  });

  it('should reject suspended accounts', async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue({
      ...user,
      accountStatus: 'SUSPENDED',
    } as User);

    await expect(
      loginUser.execute({
        email: 'john@example.com',
        password: 'password123',
      })
    ).rejects.toThrow('Your account has been suspended. Please contact the administrator.');

    expect(tokenService.generateAccessToken).not.toHaveBeenCalled();
    expect(refreshTokenRepository.save).not.toHaveBeenCalled();
  });

  it('should generate access token with correct payload', async () => {
    await loginUser.execute({
      email: 'john@example.com',
      password: 'password123',
    });

    expect(tokenService.generateAccessToken).toHaveBeenCalledWith({
      userId: 'user-123',
      email: 'john@example.com',
      role: 'WORKER',
    });
  });

  it('should generate refresh token with correct user ID', async () => {
    await loginUser.execute({
      email: 'john@example.com',
      password: 'password123',
    });

    expect(tokenService.generateRefreshToken).toHaveBeenCalledWith({
      userId: 'user-123',
    });
  });

  it('should hash the generated refresh token', async () => {
    await loginUser.execute({
      email: 'john@example.com',
      password: 'password123',
    });

    expect(refreshTokenHasher.hash).toHaveBeenCalledWith('refresh-token');
  });

  it('should save the hashed refresh token', async () => {
    await loginUser.execute({
      email: 'john@example.com',
      password: 'password123',
    });

    expect(refreshTokenRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-123',
        tokenHash: 'hashed-refresh-token',
        revokedAt: null,
        replacedByTokenHash: null,
      })
    );
  });

  it('should set refresh token expiry to seven days', async () => {
    const beforeLogin = Date.now();

    await loginUser.execute({
      email: 'john@example.com',
      password: 'password123',
    });

    const afterLogin = Date.now();

    const savedToken = vi.mocked(refreshTokenRepository.save).mock.calls[0][0];

    const expectedMinimum = beforeLogin + 7 * 24 * 60 * 60 * 1000;
    const expectedMaximum = afterLogin + 7 * 24 * 60 * 60 * 1000;

    expect(savedToken.expiresAt.getTime()).toBeGreaterThanOrEqual(expectedMinimum);

    expect(savedToken.expiresAt.getTime()).toBeLessThanOrEqual(expectedMaximum);
  });

  it('should propagate password comparison errors', async () => {
    vi.mocked(passwordHasher.compare).mockRejectedValue(new Error('Password comparison failed'));

    await expect(
      loginUser.execute({
        email: 'john@example.com',
        password: 'password123',
      })
    ).rejects.toThrow('Password comparison failed');
  });

  it('should propagate access token generation errors', async () => {
    vi.mocked(tokenService.generateAccessToken).mockImplementation(() => {
      throw new Error('Access token generation failed');
    });

    await expect(
      loginUser.execute({
        email: 'john@example.com',
        password: 'password123',
      })
    ).rejects.toThrow('Access token generation failed');
  });

  it('should propagate refresh token generation errors', async () => {
    vi.mocked(tokenService.generateRefreshToken).mockImplementation(() => {
      throw new Error('Refresh token generation failed');
    });

    await expect(
      loginUser.execute({
        email: 'john@example.com',
        password: 'password123',
      })
    ).rejects.toThrow('Refresh token generation failed');
  });

  it('should propagate refresh token storage errors', async () => {
    vi.mocked(refreshTokenRepository.save).mockRejectedValue(
      new Error('Refresh token storage failed')
    );

    await expect(
      loginUser.execute({
        email: 'john@example.com',
        password: 'password123',
      })
    ).rejects.toThrow('Refresh token storage failed');
  });
});
