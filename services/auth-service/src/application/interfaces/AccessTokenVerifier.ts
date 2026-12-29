import type { AccessTokenPayload } from './TokenService.js';

export interface AccessTokenVerifier {
  verifyAccessToken(token: string): AccessTokenPayload;
}
