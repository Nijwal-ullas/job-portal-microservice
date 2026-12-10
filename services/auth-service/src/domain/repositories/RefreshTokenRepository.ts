export interface RefreshToken {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  replacedByTokenHash: string | null;
}

export interface RefreshTokenRepository {
  save(token: Omit<RefreshToken, 'id'>): Promise<void>;

  findByTokenHash(tokenHash: string): Promise<RefreshToken | null>;

  revoke(tokenHash: string, replacedByTokenHash?: string): Promise<void>;

  revokeAllByUserId(userId: string): Promise<void>;
}
