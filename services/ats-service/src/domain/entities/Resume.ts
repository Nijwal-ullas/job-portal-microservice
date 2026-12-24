import type { ResumeAnalysis, AtsScore } from './ResumeAnalysis.js';

export interface ResumeProps {
  id?: string;
  userId: string;
  originalName: string;
  mimeType: string;
  size: number;
  fileUrl?: string;
  extractedText: string;
  analysis?: ResumeAnalysis;
  atsScore?: AtsScore;
  createdAt?: Date;
}

export class Resume {
  constructor(private readonly props: ResumeProps) {}

  get id(): string | undefined {
    return this.props.id;
  }

  get userId(): string {
    return this.props.userId;
  }

  get originalName(): string {
    return this.props.originalName;
  }

  get mimeType(): string {
    return this.props.mimeType;
  }

  get size(): number {
    return this.props.size;
  }

  get fileUrl(): string | undefined {
    return this.props.fileUrl;
  }

  get extractedText(): string {
    return this.props.extractedText;
  }

  get analysis(): ResumeAnalysis | undefined {
    return this.props.analysis;
  }

  get atsScore(): AtsScore | undefined {
    return this.props.atsScore;
  }

  get createdAt(): Date | undefined {
    return this.props.createdAt;
  }

  toObject(): ResumeProps {
    return { ...this.props };
  }
}
