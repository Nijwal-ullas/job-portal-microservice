export interface AccessTokenPayload {
  userId: string;
  email: string;
  role: string;
}

export interface RefreshTokenPayload {
  userId: string;
}

export interface TokenService {
  generateAccessToken(payload: AccessTokenPayload): string;

  verifyAccessToken(token: string): AccessTokenPayload;

  generateRefreshToken(payload: RefreshTokenPayload): string;

  verifyRefreshToken(token: string): RefreshTokenPayload;
}
