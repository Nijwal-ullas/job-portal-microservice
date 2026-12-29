import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UpdateJob } from '../src/application/use-cases/UpdateJob.js';
import { Job } from '../src/domain/entities/Job.js';
import type { JobRepository } from '../src/domain/repositories/JobRepository.js';

describe('UpdateJob', () => {
  let jobRepository: JobRepository;
  let updateJob: UpdateJob;

  const validInput = {
    id: 'job-123',
    recruiterId: 'recruiter-123',
    title: 'Senior Full Stack Developer',
    description: 'Looking for an experienced developer.',
    location: 'Kochi',
    employmentType: 'FULL_TIME' as const,
    workMode: 'HYBRID' as const,
    experienceMin: 2,
    experienceMax: 6,
    salaryMin: 400000,
    salaryMax: 1000000,
    skills: ['React', 'Node.js', 'MongoDB'],
    openings: 2,
  };

  const existingJob = Job.create({
    ...validInput,
    status: 'PUBLISHED',
    isArchived: false,
  });

  beforeEach(() => {
    jobRepository = {
      findById: vi.fn().mockResolvedValue(existingJob),
      update: vi.fn(async (job: Job) => job),
    } as unknown as JobRepository;

    updateJob = new UpdateJob(jobRepository);
  });

  it('should successfully update a job', async () => {
    const result = await updateJob.execute(validInput);

    expect(result).toBeInstanceOf(Job);
    expect(result.title).toBe('Senior Full Stack Developer');
    expect(result.description).toBe('Looking for an experienced developer.');
    expect(result.location).toBe('Kochi');
    expect(result.experienceMin).toBe(2);
    expect(result.experienceMax).toBe(6);
    expect(jobRepository.findById).toHaveBeenCalledWith('job-123');
    expect(jobRepository.update).toHaveBeenCalledOnce();
  });

  it('should preserve the existing job status', async () => {
    const result = await updateJob.execute(validInput);

    expect(result.status).toBe('PUBLISHED');
  });

  it('should reject when the job does not exist', async () => {
    vi.mocked(jobRepository.findById).mockResolvedValue(null);

    await expect(updateJob.execute(validInput)).rejects.toThrow('Job not found');

    expect(jobRepository.update).not.toHaveBeenCalled();
  });

  it('should reject when another recruiter tries to update the job', async () => {
    await expect(
      updateJob.execute({
        ...validInput,
        recruiterId: 'different-recruiter',
      })
    ).rejects.toThrow('You are not allowed to update this job');

    expect(jobRepository.update).not.toHaveBeenCalled();
  });

  it('should reject updating an archived job', async () => {
    const archivedJob = Job.create({
      ...validInput,
      status: 'PUBLISHED',
      isArchived: true,
    });

    vi.mocked(jobRepository.findById).mockResolvedValue(archivedJob);

    await expect(updateJob.execute(validInput)).rejects.toThrow(
      'This job is archived and cannot be edited'
    );

    expect(jobRepository.update).not.toHaveBeenCalled();
  });

  it('should reject updating a closed job', async () => {
    const closedJob = Job.create({
      ...validInput,
      status: 'CLOSED',
      isArchived: false,
    });

    vi.mocked(jobRepository.findById).mockResolvedValue(closedJob);

    await expect(updateJob.execute(validInput)).rejects.toThrow('A closed job cannot be edited');

    expect(jobRepository.update).not.toHaveBeenCalled();
  });

  it('should reject an empty job title', async () => {
    await expect(updateJob.execute({ ...validInput, title: '   ' })).rejects.toThrow(
      'Job title is required'
    );

    expect(jobRepository.update).not.toHaveBeenCalled();
  });

  it('should reject an invalid experience range', async () => {
    await expect(
      updateJob.execute({
        ...validInput,
        experienceMin: 6,
        experienceMax: 2,
      })
    ).rejects.toThrow('Invalid experience range');

    expect(jobRepository.update).not.toHaveBeenCalled();
  });

  it('should reject an invalid salary range', async () => {
    await expect(
      updateJob.execute({
        ...validInput,
        salaryMin: 1000000,
        salaryMax: 400000,
      })
    ).rejects.toThrow('Invalid salary range');

    expect(jobRepository.update).not.toHaveBeenCalled();
  });

  it('should propagate repository update errors', async () => {
    vi.mocked(jobRepository.update).mockRejectedValue(new Error('Database update failed'));

    await expect(updateJob.execute(validInput)).rejects.toThrow('Database update failed');
  });
});
