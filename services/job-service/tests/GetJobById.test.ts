import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GetJobById } from '../src/application/use-cases/GetJobById.js';
import { Job } from '../src/domain/entities/Job.js';
import type { JobRepository } from '../src/domain/repositories/JobRepository.js';

describe('GetJobById', () => {
  let jobRepository: JobRepository;
  let getJobById: GetJobById;

  const createJob = (status: 'DRAFT' | 'PUBLISHED' | 'CLOSED' = 'PUBLISHED', isArchived = false) =>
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
    } as unknown as JobRepository;

    getJobById = new GetJobById(jobRepository);
  });

  it('should return the job when it exists', async () => {
    const result = await getJobById.execute('job-123');

    expect(result).toBeInstanceOf(Job);
    expect(result.id).toBe('job-123');
    expect(result.title).toBe('Full Stack Developer');
  });

  it('should call findById with the supplied job ID', async () => {
    await getJobById.execute('job-123');

    expect(jobRepository.findById).toHaveBeenCalledWith('job-123');
    expect(jobRepository.findById).toHaveBeenCalledOnce();
  });

  it('should throw an error when the job does not exist', async () => {
    vi.mocked(jobRepository.findById).mockResolvedValue(null);

    await expect(getJobById.execute('job-123')).rejects.toThrow('Job not found');
  });

  it('should return a closed job', async () => {
    vi.mocked(jobRepository.findById).mockResolvedValue(createJob('CLOSED'));

    const result = await getJobById.execute('job-123');

    expect(result.status).toBe('CLOSED');
  });

  it('should return an archived job', async () => {
    vi.mocked(jobRepository.findById).mockResolvedValue(createJob('PUBLISHED', true));

    const result = await getJobById.execute('job-123');

    expect(result.isArchived).toBe(true);
  });

  it('should propagate repository errors', async () => {
    vi.mocked(jobRepository.findById).mockRejectedValue(new Error('Database connection failed'));

    await expect(getJobById.execute('job-123')).rejects.toThrow('Database connection failed');
  });
});
