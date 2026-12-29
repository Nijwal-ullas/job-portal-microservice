import { describe, it, expect, vi, beforeEach } from 'vitest';

import { RefreshAccessToken } from '../../../src/application/use-cases/RefreshAccessToken.js';
import type { UserRepository } from '../../../src/domain/repositories/UserRepository.js';
import type { RefreshTokenRepository } from '../../../src/domain/repositories/RefreshTokenRepository.js';
import type { TokenService } from '../../../src/application/interfaces/TokenService.js';
import type { RefreshTokenHasher } from '../../../src/application/interfaces/RefreshTokenHasher.js';
import type { User } from '../../../src/domain/entities/User.js';

describe('RefreshAccessToken', () => {
  const user = {
    id: 'user-123',
    name: 'John Doe',
    email: 'john@example.com',
    password: 'hashed-password',
    role: 'WORKER',
    accountStatus: 'ACTIVE',
  };

  const refreshToken = 'old-refresh-token';
  const newRefreshToken = 'new-refresh-token';

  let userRepository: UserRepository;
  let refreshTokenRepository: RefreshTokenRepository;
  let tokenService: TokenService;
  let refreshTokenHasher: RefreshTokenHasher;
  let refreshAccessToken: RefreshAccessToken;

  beforeEach(() => {
    userRepository = {
      findById: vi.fn().mockResolvedValue(user),
    } as unknown as UserRepository;

    refreshTokenRepository = {
      findByTokenHash: vi.fn().mockResolvedValue({
        id: 'token-123',
        userId: 'user-123',
        tokenHash: 'hashed-old-token',
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        revokedAt: null,
        replacedByTokenHash: null,
      }),
      revoke: vi.fn().mockResolvedValue(undefined),
      revokeAllByUserId: vi.fn().mockResolvedValue(undefined),
      save: vi.fn().mockResolvedValue(undefined),
    } as unknown as RefreshTokenRepository;

    tokenService = {
      verifyRefreshToken: vi.fn().mockReturnValue({
        userId: 'user-123',
      }),
      generateAccessToken: vi.fn().mockReturnValue('new-access-token'),
      generateRefreshToken: vi.fn().mockReturnValue(newRefreshToken),
    } as unknown as TokenService;

    refreshTokenHasher = {
      hash: vi.fn().mockReturnValueOnce('hashed-old-token').mockReturnValueOnce('hashed-new-token'),
    } as unknown as RefreshTokenHasher;

    refreshAccessToken = new RefreshAccessToken(
      userRepository,
      refreshTokenRepository,
      tokenService,
      refreshTokenHasher
    );
  });

  it('should successfully refresh access and refresh tokens', async () => {
    const result = await refreshAccessToken.execute(refreshToken);

    expect(result).toEqual({
      accessToken: 'new-access-token',
      refreshToken: newRefreshToken,
    });
  });

  it('should reject when refresh token is empty', async () => {
    await expect(refreshAccessToken.execute('')).rejects.toThrow('Refresh token is required');

    expect(tokenService.verifyRefreshToken).not.toHaveBeenCalled();
  });

  it('should verify the provided refresh token', async () => {
    await refreshAccessToken.execute(refreshToken);

    expect(tokenService.verifyRefreshToken).toHaveBeenCalledWith(refreshToken);
  });

  it('should hash the provided refresh token', async () => {
    await refreshAccessToken.execute(refreshToken);

    expect(refreshTokenHasher.hash).toHaveBeenNthCalledWith(1, refreshToken);
  });

  it('should reject when the token is not found', async () => {
    vi.mocked(refreshTokenRepository.findByTokenHash).mockResolvedValue(null);

    await expect(refreshAccessToken.execute(refreshToken)).rejects.toThrow('Invalid refresh token');

    expect(userRepository.findById).not.toHaveBeenCalled();
  });

  it('should detect revoked token reuse and revoke all user tokens', async () => {
    vi.mocked(refreshTokenRepository.findByTokenHash).mockResolvedValue({
      id: 'token-123',
      userId: 'user-123',
      tokenHash: 'hashed-old-token',
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      revokedAt: new Date(),
      replacedByTokenHash: 'previous-replacement',
    });

    await expect(refreshAccessToken.execute(refreshToken)).rejects.toThrow(
      'Refresh token reuse detected. Please log in again'
    );

    expect(refreshTokenRepository.revokeAllByUserId).toHaveBeenCalledWith('user-123');
  });

  it('should reject an expired refresh token', async () => {
    vi.mocked(refreshTokenRepository.findByTokenHash).mockResolvedValue({
      id: 'token-123',
      userId: 'user-123',
      tokenHash: 'hashed-old-token',
      expiresAt: new Date(Date.now() - 1000),
      revokedAt: null,
      replacedByTokenHash: null,
    });

    await expect(refreshAccessToken.execute(refreshToken)).rejects.toThrow(
      'Refresh token has expired'
    );
  });

  it('should reject when token belongs to another user', async () => {
    vi.mocked(refreshTokenRepository.findByTokenHash).mockResolvedValue({
      id: 'token-123',
      userId: 'another-user',
      tokenHash: 'hashed-old-token',
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      revokedAt: null,
      replacedByTokenHash: null,
    });

    await expect(refreshAccessToken.execute(refreshToken)).rejects.toThrow('Invalid refresh token');

    expect(userRepository.findById).not.toHaveBeenCalled();
  });

  it('should reject when user does not exist', async () => {
    vi.mocked(userRepository.findById).mockResolvedValue(null);

    await expect(refreshAccessToken.execute(refreshToken)).rejects.toThrow('User not found');
  });

  it('should revoke all tokens when user is suspended', async () => {
    vi.mocked(userRepository.findById).mockResolvedValue({
      ...user,
      accountStatus: 'SUSPENDED',
    } as User);

    await expect(refreshAccessToken.execute(refreshToken)).rejects.toThrow(
      'Your account has been suspended. Please contact the administrator.'
    );

    expect(refreshTokenRepository.revokeAllByUserId).toHaveBeenCalledWith('user-123');

    expect(tokenService.generateAccessToken).not.toHaveBeenCalled();
  });
  it('should generate access token with correct user details', async () => {
    await refreshAccessToken.execute(refreshToken);

    expect(tokenService.generateAccessToken).toHaveBeenCalledWith({
      userId: 'user-123',
      email: 'john@example.com',
      role: 'WORKER',
    });
  });

  it('should generate refresh token with correct user ID', async () => {
    await refreshAccessToken.execute(refreshToken);

    expect(tokenService.generateRefreshToken).toHaveBeenCalledWith({
      userId: 'user-123',
    });
  });

  it('should hash the newly generated refresh token', async () => {
    await refreshAccessToken.execute(refreshToken);

    expect(refreshTokenHasher.hash).toHaveBeenNthCalledWith(2, newRefreshToken);
  });

  it('should revoke old token and link it to the new token hash', async () => {
    await refreshAccessToken.execute(refreshToken);

    expect(refreshTokenRepository.revoke).toHaveBeenCalledWith(
      'hashed-old-token',
      'hashed-new-token'
    );
  });

  it('should save the new refresh token', async () => {
    await refreshAccessToken.execute(refreshToken);

    expect(refreshTokenRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-123',
        tokenHash: 'hashed-new-token',
        revokedAt: null,
        replacedByTokenHash: null,
      })
    );
  });

  it('should set new refresh token expiry to seven days', async () => {
    const beforeRefresh = Date.now();

    await refreshAccessToken.execute(refreshToken);

    const afterRefresh = Date.now();

    const savedToken = vi.mocked(refreshTokenRepository.save).mock.calls[0][0];

    const expectedMinimum = beforeRefresh + 7 * 24 * 60 * 60 * 1000;
    const expectedMaximum = afterRefresh + 7 * 24 * 60 * 60 * 1000;

    expect(savedToken.expiresAt.getTime()).toBeGreaterThanOrEqual(expectedMinimum);

    expect(savedToken.expiresAt.getTime()).toBeLessThanOrEqual(expectedMaximum);
  });

  it('should propagate refresh token verification errors', async () => {
    vi.mocked(tokenService.verifyRefreshToken).mockImplementation(() => {
      throw new Error('Invalid JWT');
    });

    await expect(refreshAccessToken.execute(refreshToken)).rejects.toThrow('Invalid JWT');
  });

  it('should propagate token lookup errors', async () => {
    vi.mocked(refreshTokenRepository.findByTokenHash).mockRejectedValue(
      new Error('Database lookup failed')
    );

    await expect(refreshAccessToken.execute(refreshToken)).rejects.toThrow(
      'Database lookup failed'
    );
  });

  it('should propagate revoke errors', async () => {
    vi.mocked(refreshTokenRepository.revoke).mockRejectedValue(
      new Error('Token revocation failed')
    );

    await expect(refreshAccessToken.execute(refreshToken)).rejects.toThrow(
      'Token revocation failed'
    );
  });

  it('should propagate new token storage errors', async () => {
    vi.mocked(refreshTokenRepository.save).mockRejectedValue(new Error('Token storage failed'));

    await expect(refreshAccessToken.execute(refreshToken)).rejects.toThrow('Token storage failed');
  });

  it('should propagate revoke-all errors during token reuse detection', async () => {
    vi.mocked(refreshTokenRepository.findByTokenHash).mockResolvedValue({
      id: 'token-123',
      userId: 'user-123',
      tokenHash: 'hashed-old-token',
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      revokedAt: new Date(),
      replacedByTokenHash: null,
    });

    vi.mocked(refreshTokenRepository.revokeAllByUserId).mockRejectedValue(
      new Error('Bulk revocation failed')
    );

    await expect(refreshAccessToken.execute(refreshToken)).rejects.toThrow(
      'Bulk revocation failed'
    );
  });
});
