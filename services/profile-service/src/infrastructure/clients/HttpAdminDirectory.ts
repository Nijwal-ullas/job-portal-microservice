import type { AdminDirectory } from '../../application/interfaces/AdminDirectory.js';

interface AdminLookupResponse {
  success: boolean;
  data: {
    userId: string;
  }[];
}

export class HttpAdminDirectory implements AdminDirectory {
  async getActiveAdminIds(): Promise<string[]> {
    const authServiceUrl = process.env.AUTH_SERVICE_URL || 'http://localhost:4015';

    const internalSecret = process.env.INTERNAL_SERVICE_SECRET;

    if (!internalSecret) {
      throw new Error('INTERNAL_SERVICE_SECRET is not configured');
    }

    const response = await fetch(`${authServiceUrl}/internal/users/admins`, {
      method: 'GET',
      headers: {
        'x-internal-service-secret': internalSecret,
      },
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      throw new Error(`Auth Service admin lookup failed: ${response.status}`);
    }

    const result = (await response.json()) as AdminLookupResponse;

    if (!result.success || !Array.isArray(result.data)) {
      throw new Error('Invalid admin lookup response');
    }

    return result.data.map((admin) => admin.userId);
  }
}
