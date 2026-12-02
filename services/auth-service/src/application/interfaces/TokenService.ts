export interface AccessTokenPayload {
  userId: string;
  email: string;
  role: string;
}

export interface TokenService {
  generateAccessToken(payload: AccessTokenPayload): string;

  verifyAccessToken(token: string): AccessTokenPayload;
}
