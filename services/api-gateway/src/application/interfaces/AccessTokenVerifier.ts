export const USER_ROLES = ['WORKER', 'RECRUITER', 'ADMIN'] as const;

export type UserRole = (typeof USER_ROLES)[number];

export interface AccessTokenPayload {
  userId: string;
  email: string;
  role: UserRole;
}

export interface AccessTokenVerifier {
  verify(token: string): AccessTokenPayload;
}
