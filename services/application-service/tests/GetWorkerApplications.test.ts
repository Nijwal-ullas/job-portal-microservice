import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Application } from '../src/domain/entities/Application.js';
import type { ApplicationRepository } from '../src/domain/repositories/ApplicationRepository.js';
import { GetWorkerApplications } from '../src/application/use-cases/GetWorkerApplications.js';

describe('GetWorkerApplications', () => {
  let applicationRepository: ApplicationRepository;
  let getWorkerApplications: GetWorkerApplications;

  const application1 = Application.create({
    id: 'application-1',
    jobId: 'job-1',
    workerId: 'worker-1',
    recruiterId: 'recruiter-1',
    resumeUrl: 'https://example.com/resume1.pdf',
    status: 'PENDING',
  });

  const application2 = Application.create({
    id: 'application-2',
    jobId: 'job-2',
    workerId: 'worker-1',
    recruiterId: 'recruiter-2',
    resumeUrl: 'https://example.com/resume2.pdf',
    status: 'SHORTLISTED',
  });

  beforeEach(() => {
    applicationRepository = {
      findByWorkerId: vi.fn(),
    } as unknown as ApplicationRepository;

    getWorkerApplications = new GetWorkerApplications(applicationRepository);
  });

  it('should return all applications belonging to the worker', async () => {
    vi.mocked(applicationRepository.findByWorkerId).mockResolvedValue([application1, application2]);

    const result = await getWorkerApplications.execute('worker-1');

    expect(result).toEqual([application1, application2]);
    expect(applicationRepository.findByWorkerId).toHaveBeenCalledWith('worker-1');
  });

  it('should return an empty array when the worker has no applications', async () => {
    vi.mocked(applicationRepository.findByWorkerId).mockResolvedValue([]);

    const result = await getWorkerApplications.execute('worker-1');

    expect(result).toEqual([]);
  });

  it('should throw an error when worker ID is empty', async () => {
    await expect(getWorkerApplications.execute('')).rejects.toThrow('Worker ID is required');

    expect(applicationRepository.findByWorkerId).not.toHaveBeenCalled();
  });

  it('should propagate repository errors', async () => {
    vi.mocked(applicationRepository.findByWorkerId).mockRejectedValue(
      new Error('Database connection failed')
    );

    await expect(getWorkerApplications.execute('worker-1')).rejects.toThrow(
      'Database connection failed'
    );
  });
});
