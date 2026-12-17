import { createHash } from 'node:crypto';

import type { ResumeRepository } from '../../domain/repositories/ResumeRepository.js';
import type { JobMatchRepository } from '../../domain/repositories/JobMatchRepository.js';
import { JobMatch } from '../../domain/entities/JobMatch.js';

import type { JobMatcher } from '../interfaces/JobMatcher.js';
import type { JobServiceClient } from '../interfaces/JobServiceClient.js';
import type { ApplicationServiceClient } from '../interfaces/ApplicationServiceClient.js';

export interface RecruiterJobMatchResult {
  matchPercentage: number;
  matchingSkills: string[];
  missingSkills: string[];
  experienceMatch: {
    candidateExperience: string;
    requiredExperience: string;
    isMatch: boolean;
    explanation: string;
  };
  summary: string;
}

export class CalculateRecruiterJobMatch {
  constructor(
    private readonly resumeRepository: ResumeRepository,
    private readonly jobServiceClient: JobServiceClient,
    private readonly jobMatcher: JobMatcher,
    private readonly jobMatchRepository: JobMatchRepository,
    private readonly applicationServiceClient: ApplicationServiceClient
  ) {}

  async execute(
    applicationId: string,
    recruiterId: string,
    accessToken: string
  ): Promise<RecruiterJobMatchResult> {
    if (!applicationId.trim() || !recruiterId.trim()) {
      throw new Error('Application ID and recruiter ID are required');
    }

    if (!accessToken.trim()) {
      throw new Error('Access token is required');
    }

    const application = await this.applicationServiceClient.getApplicationById(
      applicationId,
      accessToken
    );

    if (application.recruiterId !== recruiterId) {
      throw new Error('You are not authorized to view this application');
    }

    if (!application.atsResumeId) {
      throw new Error('Applicant has not uploaded an ATS resume');
    }

    const resume = await this.resumeRepository.findById(
      application.atsResumeId,
      application.workerId
    );

    if (!resume || !resume.id) {
      throw new Error('Applicant resume could not be found');
    }

    const job = await this.jobServiceClient.getJobById(application.jobId);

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
      application.workerId,
      application.jobId,
      resume.id,
      jobFingerprint
    );

    const analysis =
      existingMatch?.analysis ??
      (await this.jobMatcher.match(resume.extractedText, {
        title: job.title,
        description: job.description,
        skills: job.skills,
        experienceMin: job.experienceMin,
        experienceMax: job.experienceMax,
        employmentType: job.employmentType,
        workMode: job.workMode,
      }));

    if (!existingMatch) {
      await this.jobMatchRepository.save(
        new JobMatch({
          workerId: application.workerId,
          jobId: application.jobId,
          resumeId: resume.id,
          analysis,
          jobFingerprint,
        })
      );
    }

    return {
      matchPercentage: analysis.matchPercentage,
      matchingSkills: analysis.matchingSkills,
      missingSkills: analysis.missingSkills,
      experienceMatch: analysis.experienceMatch,
      summary: analysis.summary,
    };
  }
}
