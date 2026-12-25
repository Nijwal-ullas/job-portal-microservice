export type ApplicationStatus =
  'PENDING' | 'SHORTLISTED' | 'REJECTED' | 'INTERVIEW' | 'SELECTED' | 'WITHDRAWN';

interface ApplicationProps {
  id: string;
  jobId: string;
  recruiterId: string;
  workerId: string;
  resumeUrl: string;
  atsResumeId?: string;
  coverLetter?: string;
  status: ApplicationStatus;
  createdAt?: Date;
  updatedAt?: Date;
}

export class Application {
  private constructor(private readonly props: ApplicationProps) {}

  static create(props: ApplicationProps) {
    if (!props.id.trim()) {
      throw new Error('Application ID is required');
    }

    const validStatuses: ApplicationStatus[] = [
      'PENDING',
      'SHORTLISTED',
      'REJECTED',
      'INTERVIEW',
      'SELECTED',
      'WITHDRAWN',
    ];

    if (!validStatuses.includes(props.status)) {
      throw new Error('Invalid application status');
    }

    if (!props.jobId.trim()) {
      throw new Error('Job ID is required');
    }

    if (!props.workerId.trim()) {
      throw new Error('Worker ID is required');
    }

    if (!props.recruiterId.trim()) {
      throw new Error('Recruiter ID is required');
    }

    if (!props.resumeUrl.trim()) {
      throw new Error('Resume URL is required');
    }

    return new Application({
      ...props,
      resumeUrl: props.resumeUrl.trim(),
      atsResumeId: props.atsResumeId?.trim(),
      coverLetter: props.coverLetter?.trim(),
    });
  }

  get id(): string {
    return this.props.id;
  }

  get jobId(): string {
    return this.props.jobId;
  }

  get workerId(): string {
    return this.props.workerId;
  }

  get recruiterId(): string {
    return this.props.recruiterId;
  }

  get resumeUrl(): string {
    return this.props.resumeUrl;
  }

  get atsResumeId(): string | undefined {
    return this.props.atsResumeId;
  }

  get coverLetter(): string | undefined {
    return this.props.coverLetter;
  }

  get status(): ApplicationStatus {
    return this.props.status;
  }

  get createdAt(): Date | undefined {
    return this.props.createdAt;
  }

  get updatedAt(): Date | undefined {
    return this.props.updatedAt;
  }
}
