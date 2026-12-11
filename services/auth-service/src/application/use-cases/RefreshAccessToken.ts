import type { UserRepository } from '../../domain/repositories/UserRepository.js';
import type { RefreshTokenRepository } from '../../domain/repositories/RefreshTokenRepository.js';
import type { TokenService } from '../interfaces/TokenService.js';
import type { RefreshTokenHasher } from '../interfaces/RefreshTokenHasher.js';

export class RefreshAccessToken {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly refreshTokenRepository: RefreshTokenRepository,
    private readonly tokenService: TokenService,
    private readonly refreshTokenHasher: RefreshTokenHasher
  ) {}

  async execute(refreshToken: string) {
    if (!refreshToken) {
      throw new Error('Refresh token is required');
    }

    const payload = this.tokenService.verifyRefreshToken(refreshToken);

    const tokenHash = this.refreshTokenHasher.hash(refreshToken);

    const storedToken = await this.refreshTokenRepository.findByTokenHash(tokenHash);

    if (!storedToken) {
      throw new Error('Invalid refresh token');
    }

    if (storedToken.revokedAt) {
      await this.refreshTokenRepository.revokeAllByUserId(payload.userId);
      throw new Error('Refresh token reuse detected. Please log in again');
    }

    if (storedToken.expiresAt.getTime() <= Date.now()) {
      throw new Error('Refresh token has expired');
    }

    if (storedToken.userId !== payload.userId) {
      throw new Error('Invalid refresh token');
    }

    const user = await this.userRepository.findById(payload.userId);

    if (!user) {
      throw new Error('User not found');
    }

    if (user.accountStatus === 'SUSPENDED') {
      await this.refreshTokenRepository.revokeAllByUserId(user.id);

      throw new Error('Your account has been suspended. Please contact the administrator.');
    }

    const newAccessToken = this.tokenService.generateAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    const newRefreshToken = this.tokenService.generateRefreshToken({
      userId: user.id,
    });

    const newTokenHash = this.refreshTokenHasher.hash(newRefreshToken);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await this.refreshTokenRepository.revoke(tokenHash, newTokenHash);

    await this.refreshTokenRepository.save({
      userId: user.id,
      tokenHash: newTokenHash,
      expiresAt,
      revokedAt: null,
      replacedByTokenHash: null,
    });

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  }
}
