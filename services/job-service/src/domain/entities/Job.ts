export type EmploymentType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP';

export type WorkMode = 'ONSITE' | 'REMOTE' | 'HYBRID';

export type JobStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED';

interface JobProps {
  id: string;
  recruiterId: string;
  title: string;
  description: string;
  location: string;
  employmentType: EmploymentType;
  workMode: WorkMode;
  experienceMin: number;
  experienceMax: number;
  salaryMin?: number;
  salaryMax?: number;
  skills: string[];
  openings: number;
  status: JobStatus;
  isArchived?: boolean;
  archivedAt?: Date;
  archivedBy?: string;
  archiveReason?: string;
}

export class Job {
  private constructor(private readonly props: JobProps) {}

  static create(props: JobProps): Job {
    if (!props.recruiterId.trim()) {
      throw new Error('Recruiter ID is required');
    }

    if (!props.title.trim()) {
      throw new Error('Job title is required');
    }

    if (!props.description.trim()) {
      throw new Error('Job description is required');
    }

    if (props.experienceMin < 0 || props.experienceMax < props.experienceMin) {
      throw new Error('Invalid experience range');
    }

    if (props.salaryMin !== undefined && props.salaryMin < 0) {
      throw new Error('Minimum salary cannot be negative');
    }

    if (
      props.salaryMin !== undefined &&
      props.salaryMax !== undefined &&
      props.salaryMax < props.salaryMin
    ) {
      throw new Error('Invalid salary range');
    }

    if (props.openings < 1) {
      throw new Error('At least one opening is required');
    }

    return new Job({
      ...props,
      isArchived: props.isArchived ?? false,
      title: props.title.trim(),
      description: props.description.trim(),
      location: props.location.trim(),
      skills: [...props.skills],
      archiveReason: props.archiveReason?.trim(),
    });
  }

  get id(): string {
    return this.props.id;
  }

  get recruiterId(): string {
    return this.props.recruiterId;
  }

  get title(): string {
    return this.props.title;
  }

  get description(): string {
    return this.props.description;
  }

  get location(): string {
    return this.props.location;
  }

  get employmentType(): EmploymentType {
    return this.props.employmentType;
  }

  get workMode(): WorkMode {
    return this.props.workMode;
  }

  get experienceMin(): number {
    return this.props.experienceMin;
  }

  get experienceMax(): number {
    return this.props.experienceMax;
  }

  get salaryMin(): number | undefined {
    return this.props.salaryMin;
  }

  get salaryMax(): number | undefined {
    return this.props.salaryMax;
  }

  get skills(): string[] {
    return [...this.props.skills];
  }

  get openings(): number {
    return this.props.openings;
  }

  get status(): JobStatus {
    return this.props.status;
  }

  get isArchived(): boolean {
    return this.props.isArchived ?? false;
  }

  get archivedAt(): Date | undefined {
    return this.props.archivedAt;
  }

  get archivedBy(): string | undefined {
    return this.props.archivedBy;
  }

  get archiveReason(): string | undefined {
    return this.props.archiveReason;
  }
}
