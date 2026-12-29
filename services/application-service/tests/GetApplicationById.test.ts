import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Application } from '../src/domain/entities/Application.js';
import type { ApplicationRepository } from '../src/domain/repositories/ApplicationRepository.js';
import { GetApplicationById } from '../src/application/use-cases/GetApplicationById.js';

describe('GetApplicationById', () => {
  let applicationRepository: ApplicationRepository;
  let getApplicationById: GetApplicationById;

  const application = Application.create({
    id: 'application-1',
    jobId: 'job-1',
    workerId: 'worker-1',
    recruiterId: 'recruiter-1',
    resumeUrl: 'https://example.com/resume.pdf',
    status: 'PENDING',
  });

  beforeEach(() => {
    applicationRepository = {
      findById: vi.fn(),
    } as unknown as ApplicationRepository;

    getApplicationById = new GetApplicationById(applicationRepository);
  });

  it('should return the application when it exists', async () => {
    vi.mocked(applicationRepository.findById).mockResolvedValue(application);

    const result = await getApplicationById.execute('application-1');

    expect(result).toBe(application);
    expect(applicationRepository.findById).toHaveBeenCalledWith('application-1');
  });

  it('should throw an error when application ID is empty', async () => {
    await expect(getApplicationById.execute('')).rejects.toThrow('Application ID is required');

    expect(applicationRepository.findById).not.toHaveBeenCalled();
  });

  it('should throw an error when application does not exist', async () => {
    vi.mocked(applicationRepository.findById).mockResolvedValue(null);

    await expect(getApplicationById.execute('unknown-id')).rejects.toThrow('Application not found');
  });

  it('should propagate repository errors', async () => {
    vi.mocked(applicationRepository.findById).mockRejectedValue(
      new Error('Database connection failed')
    );

    await expect(getApplicationById.execute('application-1')).rejects.toThrow(
      'Database connection failed'
    );
  });
});
