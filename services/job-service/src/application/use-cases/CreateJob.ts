import { randomUUID } from 'node:crypto';
import { Job } from '../../domain/entities/Job.js';
import type { JobRepository } from '../../domain/repositories/JobRepository.js';

interface CreateJobInput {
  recruiterId: string;
  title: string;
  description: string;
  location: string;
  employmentType: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP';
  workMode: 'ONSITE' | 'REMOTE' | 'HYBRID';
  experienceMin: number;
  experienceMax: number;
  salaryMin?: number;
  salaryMax?: number;
  skills: string[];
  openings: number;
}

export class CreateJob {
  constructor(private readonly jobRepository: JobRepository) {}

  async execute(input: CreateJobInput): Promise<Job> {
    const job = Job.create({
      id: randomUUID(),
      recruiterId: input.recruiterId,
      title: input.title,
      description: input.description,
      location: input.location,
      employmentType: input.employmentType,
      workMode: input.workMode,
      experienceMin: input.experienceMin,
      experienceMax: input.experienceMax,
      salaryMin: input.salaryMin,
      salaryMax: input.salaryMax,
      skills: input.skills,
      openings: input.openings,
      status: 'PUBLISHED',
    });

    return this.jobRepository.save(job);
  }
}
