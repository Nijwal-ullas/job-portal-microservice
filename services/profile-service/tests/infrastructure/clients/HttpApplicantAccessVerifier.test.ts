import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { HttpApplicantAccessVerifier } from '../../../src/infrastructure/clients/HttpApplicantAccessVerifier.js';

describe('HttpApplicantAccessVerifier', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let verifier: HttpApplicantAccessVerifier;

  beforeEach(() => {
    vi.stubEnv('APPLICATION_SERVICE_URL', 'http://localhost:4030/');
    vi.stubEnv('INTERNAL_SERVICE_SECRET', 'test-secret');

    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    verifier = new HttpApplicantAccessVerifier();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('should return true when recruiter is authorized', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        data: { authorized: true },
      }),
    });

    const result = await verifier.canAccessWorkerProfile('recruiter-1', 'worker-1');

    expect(result).toBe(true);

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:4030/internal/recruiters/recruiter-1/workers/worker-1/access',
      expect.objectContaining({
        method: 'GET',
        headers: {
          'x-internal-service-secret': 'test-secret',
        },
      })
    );
  });

  it('should return false when recruiter is not authorized', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        data: { authorized: false },
      }),
    });

    const result = await verifier.canAccessWorkerProfile('recruiter-1', 'worker-1');

    expect(result).toBe(false);
  });

  it('should return false when the response indicates failure', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: false,
      }),
    });

    const result = await verifier.canAccessWorkerProfile('recruiter-1', 'worker-1');

    expect(result).toBe(false);
  });

  it('should return false when Application Service returns 404', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 404,
    });

    const result = await verifier.canAccessWorkerProfile('recruiter-1', 'worker-1');

    expect(result).toBe(false);
  });

  it('should throw an error when Application Service returns a server error', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 503,
    });

    await expect(verifier.canAccessWorkerProfile('recruiter-1', 'worker-1')).rejects.toThrow(
      'Applicant access verification failed: 503'
    );
  });

  it('should throw an error when internal service secret is missing', async () => {
    vi.stubEnv('INTERNAL_SERVICE_SECRET', '');

    await expect(verifier.canAccessWorkerProfile('recruiter-1', 'worker-1')).rejects.toThrow(
      'INTERNAL_SERVICE_SECRET is not configured'
    );

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('should propagate network errors', async () => {
    fetchMock.mockRejectedValue(new Error('Network unavailable'));

    await expect(verifier.canAccessWorkerProfile('recruiter-1', 'worker-1')).rejects.toThrow(
      'Network unavailable'
    );
  });
});
