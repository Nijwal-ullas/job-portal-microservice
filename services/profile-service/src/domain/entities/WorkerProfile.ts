interface WorkerProfileProps {
  id: string;
  userId: string;
  professionalTitle: string;
  skills: string[];
  experience: number;
  education: string;
  location: string;
  bio: string;
  resumeUrl?: string;
  atsResumeId?: string;
}

export class WorkerProfile {
  private constructor(private readonly props: WorkerProfileProps) {}

  static create(props: WorkerProfileProps): WorkerProfile {
    if (!props.userId.trim()) {
      throw new Error('User ID is required');
    }

    if (!props.professionalTitle.trim()) {
      throw new Error('Professional title is required');
    }

    if (!Number.isFinite(props.experience)) {
      throw new Error('Experience must be a valid number');
    }

    if (props.experience < 0) {
      throw new Error('Experience cannot be negative');
    }

    if (props.experience > 20) {
      throw new Error('Experience cannot exceed 20 years');
    }

    return new WorkerProfile({
      ...props,
      professionalTitle: props.professionalTitle.trim(),
      location: props.location.trim(),
      bio: props.bio.trim(),
    });
  }

  get id(): string {
    return this.props.id;
  }

  get userId(): string {
    return this.props.userId;
  }

  get professionalTitle(): string {
    return this.props.professionalTitle;
  }

  get skills(): string[] {
    return [...this.props.skills];
  }

  get experience(): number {
    return this.props.experience;
  }

  get education(): string {
    return this.props.education;
  }

  get location(): string {
    return this.props.location;
  }

  get bio(): string {
    return this.props.bio;
  }

  get resumeUrl(): string | undefined {
    return this.props.resumeUrl;
  }

  get atsResumeId(): string | undefined {
    return this.props.atsResumeId;
  }
}
