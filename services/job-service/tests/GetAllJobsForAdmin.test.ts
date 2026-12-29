import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GetAllJobsForAdmin } from '../src/application/use-cases/GetAllJobsForAdmin.js';
import { Job } from '../src/domain/entities/Job.js';
import type { JobRepository } from '../src/domain/repositories/JobRepository.js';

describe('GetAllJobsForAdmin', () => {
  let jobRepository: JobRepository;
  let getAllJobsForAdmin: GetAllJobsForAdmin;

  const createJob = (id: string, status: 'DRAFT' | 'PUBLISHED' | 'CLOSED', isArchived = false) =>
    Job.create({
      id,
      recruiterId: 'recruiter-123',
      title: 'Full Stack Developer',
      description: 'Looking for a skilled developer.',
      location: 'Kochi',
      employmentType: 'FULL_TIME',
      workMode: 'HYBRID',
      experienceMin: 1,
      experienceMax: 5,
      skills: ['React', 'Node.js'],
      openings: 2,
      status,
      isArchived,
    });

  beforeEach(() => {
    jobRepository = {
      findAllForAdmin: vi
        .fn()
        .mockResolvedValue([
          createJob('job-123', 'PUBLISHED'),
          createJob('job-456', 'DRAFT'),
          createJob('job-789', 'CLOSED'),
        ]),
    } as unknown as JobRepository;

    getAllJobsForAdmin = new GetAllJobsForAdmin(jobRepository);
  });

  it('should return all jobs for admin', async () => {
    const result = await getAllJobsForAdmin.execute();

    expect(result).toHaveLength(3);
    expect(result.map((job) => job.id)).toEqual(['job-123', 'job-456', 'job-789']);
  });

  it('should call findAllForAdmin exactly once', async () => {
    await getAllJobsForAdmin.execute();

    expect(jobRepository.findAllForAdmin).toHaveBeenCalledOnce();
  });

  it('should return an empty array when no jobs exist', async () => {
    vi.mocked(jobRepository.findAllForAdmin).mockResolvedValue([]);

    const result = await getAllJobsForAdmin.execute();

    expect(result).toEqual([]);
  });

  it('should return jobs with different statuses', async () => {
    const result = await getAllJobsForAdmin.execute();

    expect(result.map((job) => job.status)).toEqual(['PUBLISHED', 'DRAFT', 'CLOSED']);
  });

  it('should return archived jobs when provided by the repository', async () => {
    vi.mocked(jobRepository.findAllForAdmin).mockResolvedValue([
      createJob('job-123', 'PUBLISHED', true),
    ]);

    const result = await getAllJobsForAdmin.execute();

    expect(result).toHaveLength(1);
    expect(result[0].isArchived).toBe(true);
  });

  it('should propagate repository errors', async () => {
    vi.mocked(jobRepository.findAllForAdmin).mockRejectedValue(
      new Error('Database connection failed')
    );

    await expect(getAllJobsForAdmin.execute()).rejects.toThrow('Database connection failed');
  });
});
