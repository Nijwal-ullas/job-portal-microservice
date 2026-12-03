export type RecruiterApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

interface RecruiterProfileProps {
  id: string;
  userId: string;
  companyName: string;
  recruiterName: string;
  companyEmail: string;
  phone: string;
  website?: string;
  industry: string;
  description: string;
  location: string;
  approvalStatus: RecruiterApprovalStatus;
}

export class RecruiterProfile {
  private constructor(private readonly props: RecruiterProfileProps) {}

  static create(props: RecruiterProfileProps): RecruiterProfile {
    if (!props.userId.trim()) {
      throw new Error('User ID is required');
    }
    if (!props.companyName.trim()) {
      throw new Error('Company name is required');
    }
    if (!props.recruiterName.trim()) {
      throw new Error('Recruiter name is required');
    }
    if (!props.companyEmail.trim()) {
      throw new Error('Company email is required');
    }

    return new RecruiterProfile({
      ...props,
      companyName: props.companyName.trim(),
      recruiterName: props.recruiterName.trim(),
      companyEmail: props.companyEmail.trim().toLowerCase(),
      phone: props.phone.trim(),
      industry: props.industry.trim(),
      description: props.description.trim(),
      location: props.location.trim(),
    });
  }
  get id(): string {
    return this.props.id;
  }

  get userId(): string {
    return this.props.userId;
  }

  get companyName(): string {
    return this.props.companyName;
  }

  get recruiterName(): string {
    return this.props.recruiterName;
  }

  get companyEmail(): string {
    return this.props.companyEmail;
  }

  get phone(): string {
    return this.props.phone;
  }

  get website(): string | undefined {
    return this.props.website;
  }

  get industry(): string {
    return this.props.industry;
  }

  get description(): string {
    return this.props.description;
  }

  get location(): string {
    return this.props.location;
  }

  get approvalStatus(): RecruiterApprovalStatus {
    return this.props.approvalStatus;
  }
}
