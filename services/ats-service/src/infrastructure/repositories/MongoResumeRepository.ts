import { Resume } from '../../domain/entities/Resume.js';
import type { ResumeRepository } from '../../domain/repositories/ResumeRepository.js';
import { ResumeModel } from '../database/ResumeModel.js';

export class MongoResumeRepository implements ResumeRepository {
  async create(resume: Resume): Promise<Resume> {
    const data = resume.toObject();

    const document = await ResumeModel.create({
      userId: data.userId,
      originalName: data.originalName,
      mimeType: data.mimeType,
      size: data.size,
      fileUrl: data.fileUrl,
      extractedText: data.extractedText,
      analysis: data.analysis,
      atsScore: data.atsScore,
    });

    return this.toEntity(document);
  }

  async findById(id: string, userId: string): Promise<Resume | null> {
    const document = await ResumeModel.findOne({ _id: id, userId });

    return document ? this.toEntity(document) : null;
  }

  async findByUserId(userId: string): Promise<Resume[]> {
    const documents = await ResumeModel.find({ userId }).sort({
      createdAt: -1,
    });

    return documents.map((document) => this.toEntity(document));
  }

  private toEntity(document: {
    _id: unknown;
    userId: string;
    originalName: string;
    mimeType: string;
    size: number;
    fileUrl?: string;
    extractedText: string;
    analysis?: Resume['analysis'];
    atsScore?: Resume['atsScore'];
    createdAt?: Date;
  }): Resume {
    return new Resume({
      id: String(document._id),
      userId: document.userId,
      originalName: document.originalName,
      mimeType: document.mimeType,
      size: document.size,
      fileUrl: document.fileUrl,
      extractedText: document.extractedText,
      analysis: document.analysis,
      atsScore: document.atsScore,
      createdAt: document.createdAt,
    });
  }
}
