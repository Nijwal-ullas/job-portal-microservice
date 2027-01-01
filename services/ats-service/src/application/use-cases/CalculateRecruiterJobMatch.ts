import { createHash } from 'node:crypto';

import type { JobMatchRepository } from '../../domain/repositories/JobMatchRepository.js';
import { JobMatch } from '../../domain/entities/JobMatch.js';

import type { JobMatcher } from '../interfaces/JobMatcher.js';
import type { JobServiceClient } from '../interfaces/JobServiceClient.js';
import type { ApplicationServiceClient } from '../interfaces/ApplicationServiceClient.js';
import type { ProfileServiceClient } from '../interfaces/ProfileServiceClient.js';
import type { ResumeDocumentReader } from '../interfaces/ResumeDocumentReader.js';
import type { ResumeTextExtractor } from '../interfaces/ResumeTextExtractor.js';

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
    private readonly jobServiceClient: JobServiceClient,
    private readonly jobMatcher: JobMatcher,
    private readonly jobMatchRepository: JobMatchRepository,
    private readonly applicationServiceClient: ApplicationServiceClient,
    private readonly profileServiceClient: ProfileServiceClient,
    private readonly resumeDocumentReader: ResumeDocumentReader,
    private readonly resumeParser: ResumeTextExtractor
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

    const profile = await this.profileServiceClient.getWorkerProfile(
      application.workerId,
      accessToken
    );

    if (profile.userId !== application.workerId) {
      throw new Error('Applicant profile does not match application worker');
    }

    if (!profile.resumeUrl) {
      throw new Error('Applicant has not uploaded a resume to their worker profile');
    }

    const document = await this.resumeDocumentReader.download(profile.resumeUrl);

    const extractedText = await this.resumeParser.extractText(document.buffer, document.mimeType);

    const resumeId = `profile:${createHash('sha256').update(document.buffer).digest('hex')}`;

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
      resumeId,
      jobFingerprint
    );

    const analysis =
      existingMatch?.analysis ??
      (await this.jobMatcher.match(extractedText, {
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
          resumeId,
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
