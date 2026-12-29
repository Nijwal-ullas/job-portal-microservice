import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminDeleteJob } from '../src/application/use-cases/AdminDeleteJob.js';
import { Job } from '../src/domain/entities/Job.js';
import type { JobRepository } from '../src/domain/repositories/JobRepository.js';

describe('AdminDeleteJob', () => {
  let jobRepository: JobRepository;
  let adminDeleteJob: AdminDeleteJob;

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
      skills: ['React', 'Node.js'],
      openings: 2,
      status,
      isArchived,
    });

  beforeEach(() => {
    jobRepository = {
      findById: vi.fn().mockResolvedValue(createJob()),
      delete: vi.fn().mockResolvedValue(undefined),
    } as unknown as JobRepository;

    adminDeleteJob = new AdminDeleteJob(jobRepository);
  });

  it('should successfully delete an existing job', async () => {
    await expect(adminDeleteJob.execute({ jobId: 'job-123' })).resolves.toBeUndefined();

    expect(jobRepository.delete).toHaveBeenCalledWith('job-123');
    expect(jobRepository.delete).toHaveBeenCalledOnce();
  });

  it('should throw an error when the job does not exist', async () => {
    vi.mocked(jobRepository.findById).mockResolvedValue(null);

    await expect(adminDeleteJob.execute({ jobId: 'job-123' })).rejects.toThrow('Job not found');

    expect(jobRepository.delete).not.toHaveBeenCalled();
  });

  it('should allow deleting an archived job', async () => {
    vi.mocked(jobRepository.findById).mockResolvedValue(createJob('PUBLISHED', true));

    await adminDeleteJob.execute({ jobId: 'job-123' });

    expect(jobRepository.delete).toHaveBeenCalledWith('job-123');
  });

  it('should allow deleting a closed job', async () => {
    vi.mocked(jobRepository.findById).mockResolvedValue(createJob('CLOSED'));

    await adminDeleteJob.execute({ jobId: 'job-123' });

    expect(jobRepository.delete).toHaveBeenCalledWith('job-123');
  });

  it('should propagate repository delete errors', async () => {
    vi.mocked(jobRepository.delete).mockRejectedValue(new Error('Database delete failed'));

    await expect(adminDeleteJob.execute({ jobId: 'job-123' })).rejects.toThrow(
      'Database delete failed'
    );
  });

  it('should propagate repository lookup errors', async () => {
    vi.mocked(jobRepository.findById).mockRejectedValue(new Error('Database connection failed'));

    await expect(adminDeleteJob.execute({ jobId: 'job-123' })).rejects.toThrow(
      'Database connection failed'
    );

    expect(jobRepository.delete).not.toHaveBeenCalled();
  });
});
