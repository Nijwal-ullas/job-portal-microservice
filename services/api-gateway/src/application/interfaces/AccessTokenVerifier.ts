export interface AccessTokenPayload {
  userId: string;
  email: string;
  role: string;
}

export interface AccessTokenVerifier {
  verify(token: string): AccessTokenPayload;
}
