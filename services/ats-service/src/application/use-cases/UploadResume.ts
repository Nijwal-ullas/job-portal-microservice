import { Resume } from '../../domain/entities/Resume.js';
import type { ResumeRepository } from '../../domain/repositories/ResumeRepository.js';
import type { ResumeAnalyzer } from '../interfaces/ResumeAnalyzer.js';
import type { ResumeStorage } from '../interfaces/ResumeStorage.js';
import type { ResumeTextExtractor } from '../interfaces/ResumeTextExtractor.js';
import { CalculateAtsScore } from './CalculateAtsScore.js';

interface UploadResumeInput {
  userId: string;
  originalName: string;
  mimeType: string;
  buffer: Buffer;
}

export class UploadResume {
  constructor(
    private readonly resumeRepository: ResumeRepository,
    private readonly resumeParser: ResumeTextExtractor,
    private readonly resumeAnalyzer: ResumeAnalyzer,
    private readonly calculateAtsScore: CalculateAtsScore,
    private readonly resumeStorage: ResumeStorage
  ) {}

  async execute(input: UploadResumeInput): Promise<Resume> {
    const fileUrl = await this.resumeStorage.upload(input.buffer, input.userId, input.originalName);

    const extractedText = await this.resumeParser.extractText(input.buffer, input.mimeType);

    const analysis = await this.resumeAnalyzer.analyze(extractedText);
    const atsScore = this.calculateAtsScore.execute(analysis);

    const resume = new Resume({
      userId: input.userId,
      originalName: input.originalName,
      mimeType: input.mimeType,
      size: input.buffer.length,
      extractedText,
      analysis,
      atsScore,
      fileUrl,
    });

    return this.resumeRepository.create(resume);
  }
}
