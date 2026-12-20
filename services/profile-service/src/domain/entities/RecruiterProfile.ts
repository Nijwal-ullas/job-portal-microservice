export type RecruiterApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type RecruiterVerificationStatus =
  'NOT_SUBMITTED' | 'SUBMITTED' | 'UNDER_REVIEW' | 'ADDITIONAL_INFO_REQUIRED' | 'VERIFIED';

export type RecruiterVerificationDocumentType = 'COMPANY_REGISTRATION' | 'RECRUITER_AUTHORIZATION';

export interface RecruiterVerificationDocument {
  documentType: RecruiterVerificationDocumentType;
  storageKey: string;
  originalName: string;
  mimeType: string;
  size: number;
  uploadedAt: Date;
}

export interface RecruiterApprovalReview {
  reviewedBy: string;
  previousStatus: RecruiterApprovalStatus;
  newStatus: RecruiterApprovalStatus;
  reason?: string;
  reviewedAt: Date;
}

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

  // Company verification information
  companyRegistrationNumber?: string;
  verificationStatus?: RecruiterVerificationStatus;
  verificationDocuments?: RecruiterVerificationDocument[];

  // Admin approval history
  approvalReviewHistory?: RecruiterApprovalReview[];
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
      companyRegistrationNumber: props.companyRegistrationNumber?.trim(),
      verificationStatus: props.verificationStatus ?? 'NOT_SUBMITTED',
      verificationDocuments: props.verificationDocuments ?? [],
      approvalReviewHistory: props.approvalReviewHistory ?? [],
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

  get companyRegistrationNumber(): string | undefined {
    return this.props.companyRegistrationNumber;
  }

  get verificationStatus(): RecruiterVerificationStatus {
    return this.props.verificationStatus ?? 'NOT_SUBMITTED';
  }

  get verificationDocuments(): RecruiterVerificationDocument[] {
    return this.props.verificationDocuments ?? [];
  }

  get approvalReviewHistory(): RecruiterApprovalReview[] {
    return this.props.approvalReviewHistory ?? [];
  }
}
