import { describe, it, expect, vi, beforeEach } from 'vitest';

import { UploadResume } from '../../../src/application/use-cases/UploadResume.js';
import { Resume } from '../../../src/domain/entities/Resume.js';
import type { ResumeAnalysis, AtsScore } from '../../../src/domain/entities/ResumeAnalysis.js';
import type { ResumeRepository } from '../../../src/domain/repositories/ResumeRepository.js';
import type { ResumeAnalyzer } from '../../../src/application/interfaces/ResumeAnalyzer.js';
import type { ResumeStorage } from '../../../src/application/interfaces/ResumeStorage.js';
import type { ResumeTextExtractor } from '../../../src/application/interfaces/ResumeTextExtractor.js';
import type { CalculateAtsScore } from '../../../src/application/use-cases/CalculateAtsScore.js';

describe('UploadResume', () => {
  let resumeRepository: {
    create: ReturnType<typeof vi.fn>;
  };

  let resumeParser: {
    extractText: ReturnType<typeof vi.fn>;
  };

  let resumeAnalyzer: {
    analyze: ReturnType<typeof vi.fn>;
  };

  let calculateAtsScore: {
    execute: ReturnType<typeof vi.fn>;
  };

  let resumeStorage: {
    upload: ReturnType<typeof vi.fn>;
  };

  let uploadResume: UploadResume;

  const input = {
    userId: 'worker-123',
    originalName: 'resume.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('sample resume content'),
  };

  const extractedText = 'John Doe - Full Stack Developer';

  const analysis: ResumeAnalysis = {
    candidateName: 'John Doe',
    email: 'john@example.com',
    phone: '9876543210',
    professionalSummary: 'Full Stack Developer',
    skills: ['React', 'Node.js', 'TypeScript'],
    education: ['Bachelor of Computer Science'],
    experience: ['2 years Full Stack Development'],
    projects: ['Job Portal'],
    certifications: ['AWS Certified'],
    strengths: ['Problem solving'],
    weaknesses: ['Limited cloud experience'],
    missingInformation: [],
    improvementSuggestions: ['Improve cloud skills'],
  };

  const atsScore: AtsScore = {
    totalScore: 85,
    breakdown: {
      contactInformation: 100,
      professionalSummary: 90,
      skills: 85,
      experience: 80,
      education: 80,
      projects: 85,
      certifications: 75,
    },
  };

  const savedResume = new Resume({
    id: 'resume-123',
    ...input,
    size: input.buffer.length,
    extractedText,
    analysis,
    atsScore,
    fileUrl: 'https://storage.example.com/resume.pdf',
  });

  beforeEach(() => {
    vi.clearAllMocks();

    resumeRepository = {
      create: vi.fn().mockResolvedValue(savedResume),
    };

    resumeParser = {
      extractText: vi.fn().mockResolvedValue(extractedText),
    };

    resumeAnalyzer = {
      analyze: vi.fn().mockResolvedValue(analysis),
    };

    calculateAtsScore = {
      execute: vi.fn().mockReturnValue(atsScore),
    };

    resumeStorage = {
      upload: vi.fn().mockResolvedValue('https://storage.example.com/resume.pdf'),
    };

    uploadResume = new UploadResume(
      resumeRepository as unknown as ResumeRepository,
      resumeParser as unknown as ResumeTextExtractor,
      resumeAnalyzer as unknown as ResumeAnalyzer,
      calculateAtsScore as unknown as CalculateAtsScore,
      resumeStorage as unknown as ResumeStorage
    );
  });

  it('should successfully upload and save a resume', async () => {
    const result = await uploadResume.execute(input);

    expect(result).toEqual(savedResume);
    expect(resumeRepository.create).toHaveBeenCalledTimes(1);
  });

  it('should upload the resume to storage with correct details', async () => {
    await uploadResume.execute(input);

    expect(resumeStorage.upload).toHaveBeenCalledWith(
      input.buffer,
      input.userId,
      input.originalName
    );
  });

  it('should extract text using the uploaded buffer and MIME type', async () => {
    await uploadResume.execute(input);

    expect(resumeParser.extractText).toHaveBeenCalledWith(input.buffer, input.mimeType);
  });

  it('should analyze the extracted resume text', async () => {
    await uploadResume.execute(input);

    expect(resumeAnalyzer.analyze).toHaveBeenCalledWith(extractedText);
  });

  it('should calculate ATS score using the resume analysis', async () => {
    await uploadResume.execute(input);

    expect(calculateAtsScore.execute).toHaveBeenCalledWith(analysis);
  });

  it('should save a Resume entity with the correct data', async () => {
    await uploadResume.execute(input);

    const savedEntity = resumeRepository.create.mock.calls[0][0] as Resume;

    expect(savedEntity).toBeInstanceOf(Resume);
    expect(savedEntity.userId).toBe(input.userId);
    expect(savedEntity.originalName).toBe(input.originalName);
    expect(savedEntity.mimeType).toBe(input.mimeType);
    expect(savedEntity.size).toBe(input.buffer.length);
    expect(savedEntity.extractedText).toBe(extractedText);
    expect(savedEntity.analysis).toEqual(analysis);
    expect(savedEntity.atsScore).toEqual(atsScore);
    expect(savedEntity.fileUrl).toBe('https://storage.example.com/resume.pdf');
  });

  it('should propagate storage errors', async () => {
    resumeStorage.upload.mockRejectedValue(new Error('Storage upload failed'));

    await expect(uploadResume.execute(input)).rejects.toThrow('Storage upload failed');

    expect(resumeParser.extractText).not.toHaveBeenCalled();
    expect(resumeRepository.create).not.toHaveBeenCalled();
  });

  it('should propagate parser errors', async () => {
    resumeParser.extractText.mockRejectedValue(new Error('Resume parsing failed'));

    await expect(uploadResume.execute(input)).rejects.toThrow('Resume parsing failed');

    expect(resumeAnalyzer.analyze).not.toHaveBeenCalled();
    expect(resumeRepository.create).not.toHaveBeenCalled();
  });

  it('should propagate analyzer errors', async () => {
    resumeAnalyzer.analyze.mockRejectedValue(new Error('Resume analysis failed'));

    await expect(uploadResume.execute(input)).rejects.toThrow('Resume analysis failed');

    expect(calculateAtsScore.execute).not.toHaveBeenCalled();
    expect(resumeRepository.create).not.toHaveBeenCalled();
  });

  it('should propagate repository errors', async () => {
    resumeRepository.create.mockRejectedValue(new Error('Database save failed'));

    await expect(uploadResume.execute(input)).rejects.toThrow('Database save failed');
  });
});
