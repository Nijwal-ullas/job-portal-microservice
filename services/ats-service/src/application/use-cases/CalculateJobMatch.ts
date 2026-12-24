import { createHash } from 'node:crypto';

import type { JobMatchRepository } from '../../domain/repositories/JobMatchRepository.js';
import { JobMatch } from '../../domain/entities/JobMatch.js';

import type { JobMatcher } from '../interfaces/JobMatcher.js';
import type { JobServiceClient } from '../interfaces/JobServiceClient.js';
import type { ProfileServiceClient } from '../interfaces/ProfileServiceClient.js';
import type { JobMatchAnalysis } from '../../domain/entities/JobMatchAnalysis.js';

import { ResumeParser } from '../../infrastructure/parsers/ResumeParser.js';

const MAX_RESUME_SIZE = 10 * 1024 * 1024;

const PDF_MIME_TYPE = 'application/pdf';

const DOCX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

const isCloudinaryUrl = (url: URL): boolean => {
  return (
    url.protocol === 'https:' &&
    (url.hostname === 'cloudinary.com' || url.hostname.endsWith('.cloudinary.com'))
  );
};

const detectResumeMimeType = (buffer: Buffer, responseContentType?: string | null): string => {
  if (buffer.subarray(0, 5).toString() === '%PDF-') {
    return PDF_MIME_TYPE;
  }

  if (
    buffer.length >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    ((buffer[2] === 0x03 && buffer[3] === 0x04) ||
      (buffer[2] === 0x05 && buffer[3] === 0x06) ||
      (buffer[2] === 0x07 && buffer[3] === 0x08))
  ) {
    return DOCX_MIME_TYPE;
  }

  const normalizedMimeType = responseContentType?.split(';')[0].trim().toLowerCase();

  if (normalizedMimeType === PDF_MIME_TYPE || normalizedMimeType === DOCX_MIME_TYPE) {
    return normalizedMimeType;
  }

  throw new Error('Profile resume must be a valid PDF or DOCX document.');
};

export class CalculateJobMatch {
  constructor(
    private readonly jobServiceClient: JobServiceClient,
    private readonly jobMatcher: JobMatcher,
    private readonly jobMatchRepository: JobMatchRepository,
    private readonly profileServiceClient: ProfileServiceClient,
    private readonly resumeParser: ResumeParser
  ) {}

  private async getProfileResume(
    resumeUrl: string
  ): Promise<{ extractedText: string; resumeId: string }> {
    let parsedUrl: URL;

    try {
      parsedUrl = new URL(resumeUrl);
    } catch {
      throw new Error('Your profile resume URL is invalid.');
    }

    if (!isCloudinaryUrl(parsedUrl)) {
      throw new Error('Unsupported profile resume storage URL.');
    }

    const response = await fetch(parsedUrl, {
      signal: AbortSignal.timeout(15000),
      redirect: 'follow',
    });

    if (!response.ok) {
      throw new Error('Unable to download your profile resume.');
    }

    let finalUrl: URL;

    try {
      finalUrl = new URL(response.url);
    } catch {
      throw new Error('Invalid profile resume download location.');
    }

    if (!isCloudinaryUrl(finalUrl)) {
      throw new Error('Invalid profile resume download location.');
    }

    const contentLength = Number(response.headers.get('content-length') || 0);

    if (contentLength > MAX_RESUME_SIZE) {
      throw new Error('Profile resume must be smaller than 10 MB.');
    }

    const buffer = Buffer.from(await response.arrayBuffer());

    if (buffer.length === 0) {
      throw new Error('Profile resume is empty.');
    }

    if (buffer.length > MAX_RESUME_SIZE) {
      throw new Error('Profile resume must be smaller than 10 MB.');
    }

    // Identify the document using its actual file contents.
    // Do not depend on the Cloudinary URL extension.
    const mimeType = detectResumeMimeType(buffer, response.headers.get('content-type'));

    const extractedText = await this.resumeParser.extractText(buffer, mimeType);

    const resumeHash = createHash('sha256').update(buffer).digest('hex');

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
