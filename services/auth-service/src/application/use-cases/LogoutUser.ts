import type { RefreshTokenRepository } from '../../domain/repositories/RefreshTokenRepository.js';
import type { RefreshTokenHasher } from '../interfaces/RefreshTokenHasher.js';

export class LogoutUser {
  constructor(
    private readonly refreshTokenRepository: RefreshTokenRepository,
    private readonly refreshTokenHasher: RefreshTokenHasher
  ) {}

  async execute(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) {
      return;
    }

    const tokenHash = this.refreshTokenHasher.hash(refreshToken);

    const storedToken = await this.refreshTokenRepository.findByTokenHash(tokenHash);

    if (!storedToken || storedToken.revokedAt) {
      return;
    }

    await this.refreshTokenRepository.revoke(tokenHash);
  }
}
