import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChangeJobStatus } from '../src/application/use-cases/ChangeJobStatus.js';
import { Job } from '../src/domain/entities/Job.js';
import type { JobRepository } from '../src/domain/repositories/JobRepository.js';

describe('ChangeJobStatus', () => {
  let jobRepository: JobRepository;
  let changeJobStatus: ChangeJobStatus;

  const validInput = {
    jobId: 'job-123',
    recruiterId: 'recruiter-123',
    status: 'CLOSED' as const,
  };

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
      update: vi.fn(async (job: Job) => job),
    } as unknown as JobRepository;

    changeJobStatus = new ChangeJobStatus(jobRepository);
  });

  it('should successfully close a published job', async () => {
    const result = await changeJobStatus.execute(validInput);

    expect(result.status).toBe('CLOSED');
    expect(jobRepository.update).toHaveBeenCalledOnce();
  });

  it('should allow a recruiter to reopen a closed job', async () => {
    vi.mocked(jobRepository.findById).mockResolvedValue(createJob('CLOSED'));

    const result = await changeJobStatus.execute({
      ...validInput,
      status: 'PUBLISHED',
    });

    expect(result.status).toBe('PUBLISHED');
    expect(jobRepository.update).toHaveBeenCalledOnce();
  });

  it('should allow changing a published job to draft', async () => {
    const result = await changeJobStatus.execute({
      ...validInput,
      status: 'DRAFT',
    });

    expect(result.status).toBe('DRAFT');
    expect(jobRepository.update).toHaveBeenCalledOnce();
  });

  it('should return the existing job when the status is unchanged', async () => {
    const existingJob = createJob('PUBLISHED');
    vi.mocked(jobRepository.findById).mockResolvedValue(existingJob);

    const result = await changeJobStatus.execute({
      ...validInput,
      status: 'PUBLISHED',
    });

    expect(result).toBe(existingJob);
    expect(jobRepository.update).not.toHaveBeenCalled();
  });

  it('should reject when the job does not exist', async () => {
    vi.mocked(jobRepository.findById).mockResolvedValue(null);

    await expect(changeJobStatus.execute(validInput)).rejects.toThrow('Job not found');

    expect(jobRepository.update).not.toHaveBeenCalled();
  });

  it('should reject when another recruiter tries to change the job status', async () => {
    await expect(
      changeJobStatus.execute({
        ...validInput,
        recruiterId: 'different-recruiter',
      })
    ).rejects.toThrow('You are not allowed to change this job');

    expect(jobRepository.update).not.toHaveBeenCalled();
  });

  it('should reject changing the status of an archived job', async () => {
    vi.mocked(jobRepository.findById).mockResolvedValue(createJob('PUBLISHED', true));

    await expect(changeJobStatus.execute(validInput)).rejects.toThrow(
      'This job is archived and its status cannot be changed'
    );

    expect(jobRepository.update).not.toHaveBeenCalled();
  });

  it('should propagate repository update errors', async () => {
    vi.mocked(jobRepository.update).mockRejectedValue(new Error('Database update failed'));

    await expect(changeJobStatus.execute(validInput)).rejects.toThrow('Database update failed');
  });
});
