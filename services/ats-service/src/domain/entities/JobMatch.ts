import type { JobMatchAnalysis } from './JobMatchAnalysis.js';

export interface JobMatchProps {
  id?: string;
  workerId: string;
  jobId: string;
  resumeId: string;
  analysis: JobMatchAnalysis;
  jobFingerprint: string;
  createdAt?: Date;
}

export class JobMatch {
  constructor(private readonly props: JobMatchProps) {}

  get id(): string | undefined {
    return this.props.id;
  }

  get workerId(): string {
    return this.props.workerId;
  }

  get jobId(): string {
    return this.props.jobId;
  }

  get resumeId(): string {
    return this.props.resumeId;
  }

  get analysis(): JobMatchAnalysis {
    return this.props.analysis;
  }

  get jobFingerprint(): string {
    return this.props.jobFingerprint;
  }

  get createdAt(): Date | undefined {
    return this.props.createdAt;
  }

  toObject(): JobMatchProps {
    return { ...this.props };
  }
}
