export interface AuthUserDetails {
  name: string;
}

export interface AuthUserDirectory {
  getUserById(userId: string): Promise<AuthUserDetails | null>;
}
