import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GetAllJobs } from '../src/application/use-cases/GetAllJobs.js';
import { Job } from '../src/domain/entities/Job.js';
import type { JobRepository } from '../src/domain/repositories/JobRepository.js';

describe('GetAllJobs', () => {
  let jobRepository: JobRepository;
  let getAllJobs: GetAllJobs;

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
      findAll: vi
        .fn()
        .mockResolvedValue([
          createJob('job-123', 'PUBLISHED'),
          createJob('job-456', 'DRAFT'),
          createJob('job-789', 'CLOSED'),
        ]),
    } as unknown as JobRepository;

    getAllJobs = new GetAllJobs(jobRepository);
  });

  it('should return all jobs', async () => {
    const result = await getAllJobs.execute();

    expect(result).toHaveLength(3);
    expect(result.map((job) => job.id)).toEqual(['job-123', 'job-456', 'job-789']);
  });

  it('should call findAll exactly once', async () => {
    await getAllJobs.execute();

    expect(jobRepository.findAll).toHaveBeenCalledOnce();
  });

  it('should return an empty array when no jobs exist', async () => {
    vi.mocked(jobRepository.findAll).mockResolvedValue([]);

    const result = await getAllJobs.execute();

    expect(result).toEqual([]);
  });

  it('should return jobs with different statuses', async () => {
    const result = await getAllJobs.execute();

    expect(result.map((job) => job.status)).toEqual(['PUBLISHED', 'DRAFT', 'CLOSED']);
  });

  it('should include archived jobs', async () => {
    vi.mocked(jobRepository.findAll).mockResolvedValue([createJob('job-123', 'PUBLISHED', true)]);

    const result = await getAllJobs.execute();

    expect(result).toHaveLength(1);
    expect(result[0].isArchived).toBe(true);
  });

  it('should propagate repository errors', async () => {
    vi.mocked(jobRepository.findAll).mockRejectedValue(new Error('Database connection failed'));

    await expect(getAllJobs.execute()).rejects.toThrow('Database connection failed');
  });
});
