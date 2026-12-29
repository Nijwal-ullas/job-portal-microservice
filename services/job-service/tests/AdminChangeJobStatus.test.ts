import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminChangeJobStatus } from '../src/application/use-cases/AdminChangeJobStatus.js';
import { Job } from '../src/domain/entities/Job.js';
import type { JobRepository } from '../src/domain/repositories/JobRepository.js';

describe('AdminChangeJobStatus', () => {
  let jobRepository: JobRepository;
  let adminChangeJobStatus: AdminChangeJobStatus;

  const createJob = (status: 'DRAFT' | 'PUBLISHED' | 'CLOSED' = 'DRAFT', isArchived = false) =>
    Job.create({
      id: 'job-123',
      recruiterId: 'recruiter-123',
      title: 'Full Stack Developer',
      description: 'Looking for a skilled developer.',
      location: 'Kochi',
      employmentType: 'FULL_TIME',
      workMode: 'HYBRID',
      experienceMin: 1,
      experienceMax: 5,
      salaryMin: 300000,
      salaryMax: 800000,
      skills: ['React', 'Node.js', 'MongoDB'],
      openings: 2,
      status,
      isArchived,
    });

  beforeEach(() => {
    jobRepository = {
      findById: vi.fn().mockResolvedValue(createJob()),
      update: vi.fn(async (job: Job) => job),
    } as unknown as JobRepository;

    adminChangeJobStatus = new AdminChangeJobStatus(jobRepository);
  });

  it('should allow admin to publish a draft job', async () => {
    const result = await adminChangeJobStatus.execute({
      jobId: 'job-123',
      status: 'PUBLISHED',
    });

    expect(result.status).toBe('PUBLISHED');
    expect(jobRepository.update).toHaveBeenCalledOnce();
  });

  it('should allow admin to close a published job', async () => {
    vi.mocked(jobRepository.findById).mockResolvedValue(createJob('PUBLISHED'));

    const result = await adminChangeJobStatus.execute({
      jobId: 'job-123',
      status: 'CLOSED',
    });

    expect(result.status).toBe('CLOSED');
  });

  it('should allow admin to reopen a closed job', async () => {
    vi.mocked(jobRepository.findById).mockResolvedValue(createJob('CLOSED'));

    const result = await adminChangeJobStatus.execute({
      jobId: 'job-123',
      status: 'PUBLISHED',
    });

    expect(result.status).toBe('PUBLISHED');
  });

  it('should reject when the job does not exist', async () => {
    vi.mocked(jobRepository.findById).mockResolvedValue(null);

    await expect(
      adminChangeJobStatus.execute({
        jobId: 'job-123',
        status: 'PUBLISHED',
      })
    ).rejects.toThrow('Job not found');

    expect(jobRepository.update).not.toHaveBeenCalled();
  });

  it('should allow admin to change the status of an archived job', async () => {
    vi.mocked(jobRepository.findById).mockResolvedValue(createJob('CLOSED', true));

    const result = await adminChangeJobStatus.execute({
      jobId: 'job-123',
      status: 'PUBLISHED',
    });

    expect(result.status).toBe('PUBLISHED');
    expect(result.isArchived).toBe(true);
    expect(jobRepository.update).toHaveBeenCalledOnce();
  });

  it('should propagate repository update errors', async () => {
    vi.mocked(jobRepository.update).mockRejectedValue(new Error('Database update failed'));

    await expect(
      adminChangeJobStatus.execute({
        jobId: 'job-123',
        status: 'PUBLISHED',
      })
    ).rejects.toThrow('Database update failed');
  });
});
