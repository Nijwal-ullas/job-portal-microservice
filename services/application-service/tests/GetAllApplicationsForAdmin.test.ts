import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Application } from '../src/domain/entities/Application.js';
import type { ApplicationRepository } from '../src/domain/repositories/ApplicationRepository.js';
import { GetAllApplicationsForAdmin } from '../src/application/use-cases/GetAllApplicationsForAdmin.js';

describe('GetAllApplicationsForAdmin', () => {
  let applicationRepository: ApplicationRepository;
  let getAllApplicationsForAdmin: GetAllApplicationsForAdmin;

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
    workerId: 'worker-2',
    recruiterId: 'recruiter-2',
    resumeUrl: 'https://example.com/resume2.pdf',
    status: 'SHORTLISTED',
  });

  beforeEach(() => {
    applicationRepository = {
      findAll: vi.fn(),
    } as unknown as ApplicationRepository;

    getAllApplicationsForAdmin = new GetAllApplicationsForAdmin(applicationRepository);
  });

  it('should return all applications', async () => {
    vi.mocked(applicationRepository.findAll).mockResolvedValue([application1, application2]);

    const result = await getAllApplicationsForAdmin.execute();

    expect(result).toEqual([application1, application2]);
    expect(applicationRepository.findAll).toHaveBeenCalledOnce();
  });

  it('should return an empty array when no applications exist', async () => {
    vi.mocked(applicationRepository.findAll).mockResolvedValue([]);

    const result = await getAllApplicationsForAdmin.execute();

    expect(result).toEqual([]);
  });

  it('should propagate repository errors', async () => {
    vi.mocked(applicationRepository.findAll).mockRejectedValue(
      new Error('Database connection failed')
    );

    await expect(getAllApplicationsForAdmin.execute()).rejects.toThrow(
      'Database connection failed'
    );
  });
});
