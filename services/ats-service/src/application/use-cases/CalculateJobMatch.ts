import { createHash } from 'node:crypto';

import type { ResumeRepository } from '../../domain/repositories/ResumeRepository.js';
import type { JobMatchRepository } from '../../domain/repositories/JobMatchRepository.js';
import { JobMatch } from '../../domain/entities/JobMatch.js';

import type { JobMatcher } from '../interfaces/JobMatcher.js';
import type { JobServiceClient } from '../interfaces/JobServiceClient.js';
import type { ProfileServiceClient } from '../interfaces/ProfileServiceClient.js';
import type { JobMatchAnalysis } from '../../domain/entities/JobMatchAnalysis.js';

export class CalculateJobMatch {
  constructor(
    private readonly resumeRepository: ResumeRepository,
    private readonly jobServiceClient: JobServiceClient,
    private readonly jobMatcher: JobMatcher,
    private readonly jobMatchRepository: JobMatchRepository,
    private readonly profileServiceClient: ProfileServiceClient
  ) {}

  async execute(userId: string, jobId: string, accessToken: string): Promise<JobMatchAnalysis> {
    if (!userId.trim() || !jobId.trim()) {
      throw new Error('Worker ID and Job ID are required');
    }

    if (!accessToken.trim()) {
      throw new Error('Access token is required');
    }

    const profile = await this.profileServiceClient.getMyWorkerProfile(accessToken);

    if (profile.userId !== userId) {
      throw new Error('Worker profile does not match authenticated user');
    }

    if (!profile.resumeUrl || !profile.atsResumeId) {
      throw new Error(
        'Please upload your resume in your Worker Profile before checking the job match.'
      );
    }

    const resume = await this.resumeRepository.findById(profile.atsResumeId, userId);

    if (!resume || !resume.id) {
      throw new Error('Your uploaded resume could not be found. Please upload your resume again.');
    }

    const job = await this.jobServiceClient.getJobById(jobId);

    if (job.status !== 'PUBLISHED') {
      throw new Error('Job is not currently available');
    }

    const jobFingerprint = createHash('sha256')
      .update(
        JSON.stringify({
          title: job.title,
          description: job.description,
          skills: [...job.skills].sort(),
          experienceMin: job.experienceMin,
          experienceMax: job.experienceMax,
          employmentType: job.employmentType,
          workMode: job.workMode,
        })
      )
      .digest('hex');

    const existingMatch = await this.jobMatchRepository.find(
      userId,
      jobId,
      resume.id,
      jobFingerprint
    );

    if (existingMatch) {
      return existingMatch.analysis;
    }

    const analysis = await this.jobMatcher.match(resume.extractedText, {
      title: job.title,
      description: job.description,
      skills: job.skills,
      experienceMin: job.experienceMin,
      experienceMax: job.experienceMax,
      employmentType: job.employmentType,
      workMode: job.workMode,
    });

    await this.jobMatchRepository.save(
      new JobMatch({
        workerId: userId,
        jobId,
        resumeId: resume.id,
        analysis,
        jobFingerprint,
      })
    );

    return analysis;
  }

  async getSavedMatches(userId: string, accessToken: string) {
    const profile = await this.profileServiceClient.getMyWorkerProfile(accessToken);

    if (profile.userId !== userId) {
      throw new Error('Worker profile does not match authenticated user');
    }

    if (!profile.resumeUrl || !profile.atsResumeId) {
      return [];
    }

    const resume = await this.resumeRepository.findById(profile.atsResumeId, userId);

    if (!resume || !resume.id) {
      return [];
    }

    return this.jobMatchRepository.findByWorkerAndResume(userId, resume.id);
  }
}
