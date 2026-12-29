import { describe, it, expect, vi, beforeEach } from 'vitest';

import { LogoutUser } from '../../../src/application/use-cases/LogoutUser.js';
import type { RefreshTokenRepository } from '../../../src/domain/repositories/RefreshTokenRepository.js';
import type { RefreshTokenHasher } from '../../../src/application/interfaces/RefreshTokenHasher.js';

describe('LogoutUser', () => {
  const refreshToken = 'valid-refresh-token';

  let refreshTokenRepository: RefreshTokenRepository;
  let refreshTokenHasher: RefreshTokenHasher;
  let logoutUser: LogoutUser;

  beforeEach(() => {
    refreshTokenRepository = {
      findByTokenHash: vi.fn().mockResolvedValue({
        id: 'token-123',
        userId: 'user-123',
        tokenHash: 'hashed-refresh-token',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        revokedAt: null,
        replacedByTokenHash: null,
      }),
      revoke: vi.fn().mockResolvedValue(undefined),
    } as unknown as RefreshTokenRepository;

    refreshTokenHasher = {
      hash: vi.fn().mockReturnValue('hashed-refresh-token'),
    } as unknown as RefreshTokenHasher;

    logoutUser = new LogoutUser(refreshTokenRepository, refreshTokenHasher);
  });

  it('should successfully revoke a valid refresh token', async () => {
    await expect(logoutUser.execute(refreshToken)).resolves.toBeUndefined();

    expect(refreshTokenRepository.revoke).toHaveBeenCalledWith('hashed-refresh-token');
  });

  it('should return without error when refresh token is undefined', async () => {
    await expect(logoutUser.execute(undefined)).resolves.toBeUndefined();

    expect(refreshTokenHasher.hash).not.toHaveBeenCalled();
    expect(refreshTokenRepository.findByTokenHash).not.toHaveBeenCalled();
    expect(refreshTokenRepository.revoke).not.toHaveBeenCalled();
  });

  it('should return without error when refresh token is empty', async () => {
    await expect(logoutUser.execute('')).resolves.toBeUndefined();

    expect(refreshTokenHasher.hash).not.toHaveBeenCalled();
    expect(refreshTokenRepository.findByTokenHash).not.toHaveBeenCalled();
  });

  it('should hash the provided refresh token', async () => {
    await logoutUser.execute(refreshToken);

    expect(refreshTokenHasher.hash).toHaveBeenCalledWith(refreshToken);
  });

  it('should return without revoking when token is not found', async () => {
    vi.mocked(refreshTokenRepository.findByTokenHash).mockResolvedValue(null);

    await expect(logoutUser.execute(refreshToken)).resolves.toBeUndefined();

    expect(refreshTokenRepository.revoke).not.toHaveBeenCalled();
  });

  it('should return without revoking when token is already revoked', async () => {
    vi.mocked(refreshTokenRepository.findByTokenHash).mockResolvedValue({
      id: 'token-123',
      userId: 'user-123',
      tokenHash: 'hashed-refresh-token',
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      revokedAt: new Date(),
      replacedByTokenHash: null,
    });

    await expect(logoutUser.execute(refreshToken)).resolves.toBeUndefined();

    expect(refreshTokenRepository.revoke).not.toHaveBeenCalled();
  });

  it('should propagate token hashing errors', async () => {
    vi.mocked(refreshTokenHasher.hash).mockImplementation(() => {
      throw new Error('Token hashing failed');
    });

    await expect(logoutUser.execute(refreshToken)).rejects.toThrow('Token hashing failed');
  });

  it('should propagate token lookup errors', async () => {
    vi.mocked(refreshTokenRepository.findByTokenHash).mockRejectedValue(
      new Error('Database lookup failed')
    );

    await expect(logoutUser.execute(refreshToken)).rejects.toThrow('Database lookup failed');
  });

  it('should propagate token revocation errors', async () => {
    vi.mocked(refreshTokenRepository.revoke).mockRejectedValue(
      new Error('Token revocation failed')
    );

    await expect(logoutUser.execute(refreshToken)).rejects.toThrow('Token revocation failed');
  });
});
