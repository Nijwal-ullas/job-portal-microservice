import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CreateJob } from '../src/application/use-cases/CreateJob.js';
import { Job } from '../src/domain/entities/Job.js';
import type { JobRepository } from '../src/domain/repositories/JobRepository.js';

describe('CreateJob', () => {
  let jobRepository: JobRepository;
  let createJob: CreateJob;

  const validInput = {
    recruiterId: 'recruiter-123',
    title: 'Full Stack Developer',
    description: 'Looking for a skilled full stack developer.',
    location: 'Kochi',
    employmentType: 'FULL_TIME' as const,
    workMode: 'HYBRID' as const,
    experienceMin: 1,
    experienceMax: 5,
    salaryMin: 300000,
    salaryMax: 800000,
    skills: ['React', 'Node.js', 'MongoDB'],
    openings: 2,
  };

  beforeEach(() => {
    jobRepository = {
      save: vi.fn(async (job: Job) => job),
    } as unknown as JobRepository;

    createJob = new CreateJob(jobRepository);
  });

  it('should successfully create and save a job', async () => {
    const result = await createJob.execute(validInput);

    expect(result).toBeInstanceOf(Job);
    expect(result.recruiterId).toBe('recruiter-123');
    expect(result.title).toBe('Full Stack Developer');
    expect(result.description).toBe('Looking for a skilled full stack developer.');
    expect(result.location).toBe('Kochi');
    expect(result.employmentType).toBe('FULL_TIME');
    expect(result.workMode).toBe('HYBRID');
    expect(result.experienceMin).toBe(1);
    expect(result.experienceMax).toBe(5);
    expect(result.salaryMin).toBe(300000);
    expect(result.salaryMax).toBe(800000);
    expect(result.skills).toEqual(['React', 'Node.js', 'MongoDB']);
    expect(result.openings).toBe(2);

    expect(jobRepository.save).toHaveBeenCalledOnce();
  });

  it('should generate a UUID for the new job', async () => {
    const result = await createJob.execute(validInput);

    expect(result.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
  });

  it('should create the job with PUBLISHED status', async () => {
    const result = await createJob.execute(validInput);

    expect(result.status).toBe('PUBLISHED');
  });

  it('should reject an empty recruiter ID', async () => {
    await expect(createJob.execute({ ...validInput, recruiterId: '' })).rejects.toThrow(
      'Recruiter ID is required'
    );

    expect(jobRepository.save).not.toHaveBeenCalled();
  });

  it('should reject an empty job title', async () => {
    await expect(createJob.execute({ ...validInput, title: '   ' })).rejects.toThrow(
      'Job title is required'
    );

    expect(jobRepository.save).not.toHaveBeenCalled();
  });

  it('should reject an empty job description', async () => {
    await expect(createJob.execute({ ...validInput, description: '' })).rejects.toThrow(
      'Job description is required'
    );

    expect(jobRepository.save).not.toHaveBeenCalled();
  });

  it('should reject an invalid experience range', async () => {
    await expect(
      createJob.execute({
        ...validInput,
        experienceMin: 5,
        experienceMax: 2,
      })
    ).rejects.toThrow('Invalid experience range');

    expect(jobRepository.save).not.toHaveBeenCalled();
  });

  it('should reject negative minimum salary', async () => {
    await expect(createJob.execute({ ...validInput, salaryMin: -1000 })).rejects.toThrow(
      'Minimum salary cannot be negative'
    );

    expect(jobRepository.save).not.toHaveBeenCalled();
  });

  it('should reject an invalid salary range', async () => {
    await expect(
      createJob.execute({
        ...validInput,
        salaryMin: 800000,
        salaryMax: 300000,
      })
    ).rejects.toThrow('Invalid salary range');

    expect(jobRepository.save).not.toHaveBeenCalled();
  });

  it('should reject zero openings', async () => {
    await expect(createJob.execute({ ...validInput, openings: 0 })).rejects.toThrow(
      'At least one opening is required'
    );

    expect(jobRepository.save).not.toHaveBeenCalled();
  });

  it('should propagate repository errors', async () => {
    vi.mocked(jobRepository.save).mockRejectedValue(new Error('Database connection failed'));

    await expect(createJob.execute(validInput)).rejects.toThrow('Database connection failed');
  });
});
