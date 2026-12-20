import type { RecruiterProfileRepository } from '../../domain/repositories/RecruiterProfileRepository.js';
import type { RecruiterVerificationDocumentType } from '../../domain/entities/RecruiterProfile.js';
import type { RecruiterDocumentStorage } from '../services/RecruiterDocumentStorage.js';

export class GetRecruiterVerificationDocumentUrl {
  constructor(
    private readonly recruiterProfileRepository: RecruiterProfileRepository,
    private readonly documentStorage: RecruiterDocumentStorage
  ) {}

  async execute(
    profileId: string,
    documentType: RecruiterVerificationDocumentType
  ): Promise<string> {
    const profile = await this.recruiterProfileRepository.findById(profileId);

    if (!profile) {
      throw new Error('Recruiter profile not found');
    }

    const document = profile.verificationDocuments.find(
      (item) => item.documentType === documentType
    );

    if (!document) {
      throw new Error('Verification document not found');
    }

    return this.documentStorage.generateDownloadUrl(document.storageKey);
  }
}
