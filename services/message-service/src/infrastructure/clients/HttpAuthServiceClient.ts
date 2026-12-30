import type { AuthUserDirectory } from '../../application/interfaces/AuthUserDirectory.js';
export interface AuthUserDetails {
  userId: string;
  name: string;
  email: string;
  role: 'WORKER' | 'RECRUITER' | 'ADMIN';
}

interface AuthUserResponse {
  success: boolean;
  data?: {
    userId: string;
    name: string;
    email: string;
    role: 'WORKER' | 'RECRUITER' | 'ADMIN';
    accountStatus: 'ACTIVE' | 'SUSPENDED';
  };
}

export class HttpAuthServiceClient implements AuthUserDirectory {
  async getUserById(userId: string): Promise<AuthUserDetails | null> {
    const baseUrl = process.env.AUTH_SERVICE_URL;
    const internalSecret = process.env.INTERNAL_SERVICE_SECRET;

    if (!baseUrl || !internalSecret) {
      throw new Error('Auth Service configuration is missing');
    }

    const response = await fetch(
      `${baseUrl.replace(/\/$/, '')}/internal/users/${encodeURIComponent(userId)}/status`,
      {
        method: 'GET',
        headers: {
          'x-internal-service-secret': internalSecret,
        },
        signal: AbortSignal.timeout(5000),
      }
    );

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new Error('Unable to retrieve user details');
    }

    const result = (await response.json()) as AuthUserResponse;

    if (!result.success || !result.data) {
      return null;
    }

    return {
      userId: result.data.userId,
      name: result.data.name,
      email: result.data.email,
      role: result.data.role,
    };
  }
}
