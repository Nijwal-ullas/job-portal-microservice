import { createHash } from 'node:crypto';

import type { JobMatchRepository } from '../../domain/repositories/JobMatchRepository.js';
import { JobMatch } from '../../domain/entities/JobMatch.js';
import type { JobMatchAnalysis } from '../../domain/entities/JobMatchAnalysis.js';

import type { JobMatcher } from '../interfaces/JobMatcher.js';
import type { JobServiceClient } from '../interfaces/JobServiceClient.js';
import type { ProfileServiceClient } from '../interfaces/ProfileServiceClient.js';
import type { ResumeTextExtractor } from '../interfaces/ResumeTextExtractor.js';
import type { ResumeDocumentReader } from '../interfaces/ResumeDocumentReader.js';

export class CalculateJobMatch {
  constructor(
    private readonly jobServiceClient: JobServiceClient,
    private readonly jobMatcher: JobMatcher,
    private readonly jobMatchRepository: JobMatchRepository,
    private readonly profileServiceClient: ProfileServiceClient,
    private readonly resumeDocumentReader: ResumeDocumentReader,
    private readonly resumeParser: ResumeTextExtractor
  ) {}

  private async getProfileResume(
    resumeUrl: string
  ): Promise<{ extractedText: string; resumeId: string }> {
    const document = await this.resumeDocumentReader.download(resumeUrl);

    const extractedText = await this.resumeParser.extractText(document.buffer, document.mimeType);

    const resumeHash = createHash('sha256').update(document.buffer).digest('hex');

    return {
      extractedText,
      resumeId: `profile:${resumeHash}`,
    };
  }

  async execute(userId: string, jobId: string, accessToken: string): Promise<JobMatchAnalysis> {
    if (!userId.trim() || !jobId.trim()) {
      throw new Error('Worker ID and Job ID are required.');
    }

    if (!accessToken.trim()) {
      throw new Error('Access token is required.');
    }

    const profile = await this.profileServiceClient.getMyWorkerProfile(accessToken);

    if (profile.userId !== userId) {
      throw new Error('Worker profile does not match authenticated user.');
    }

    if (!profile.resumeUrl) {
      throw new Error(
        'Please upload your resume in your Worker Profile before checking the job match.'
      );
    }

    const { extractedText, resumeId } = await this.getProfileResume(profile.resumeUrl);

    const job = await this.jobServiceClient.getJobById(jobId);

    if (job.status !== 'PUBLISHED') {
      throw new Error('Job is not currently available.');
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
      resumeId,
      jobFingerprint
    );

    if (existingMatch) {
      return existingMatch.analysis;
    }

    const analysis = await this.jobMatcher.match(extractedText, {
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
        resumeId,
        analysis,
        jobFingerprint,
      })
    );

    return analysis;
  }

  async getSavedMatches(userId: string, accessToken: string) {
    const profile = await this.profileServiceClient.getMyWorkerProfile(accessToken);

    if (profile.userId !== userId) {
      throw new Error('Worker profile does not match authenticated user.');
    }

    if (!profile.resumeUrl) {
      return [];
    }

    const { resumeId } = await this.getProfileResume(profile.resumeUrl);

    return this.jobMatchRepository.findByWorkerAndResume(userId, resumeId);
  }
}
