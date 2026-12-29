import { describe, it, expect, vi, beforeEach } from 'vitest';

import { UpdateRecruiterApprovalStatus } from '../../../src/application/use-cases/UpdateRecruiterApprovalStatus.js';
import { RecruiterProfile } from '../../../src/domain/entities/RecruiterProfile.js';
import type { RecruiterProfileRepository } from '../../../src/domain/repositories/RecruiterProfileRepository.js';
import type { NotificationPublisher } from '../../../src/application/interfaces/NotificationPublisher.js';

describe('UpdateRecruiterApprovalStatus', () => {
  let repository: RecruiterProfileRepository;
  let notificationPublisher: NotificationPublisher;
  let updateRecruiterApprovalStatus: UpdateRecruiterApprovalStatus;

  const existingProfile = RecruiterProfile.create({
    id: 'profile-1',
    userId: 'recruiter-1',
    companyName: 'Tech Solutions',
    recruiterName: 'John',
    companyEmail: 'john@techsolutions.com',
    phone: '9876543210',
    website: 'https://techsolutions.com',
    industry: 'IT',
    description: 'Technology company',
    location: 'Kerala',
    approvalStatus: 'PENDING',
    companyRegistrationNumber: 'REG-123',
    verificationStatus: 'SUBMITTED',
    verificationDocuments: [],
  });

  beforeEach(() => {
    repository = {
      save: vi.fn(),
      findByUserId: vi.fn(),
      findById: vi.fn(),
      findAll: vi.fn(),
      update: vi.fn(),
    };

    notificationPublisher = {
      publish: vi.fn().mockResolvedValue(undefined),
    };

    updateRecruiterApprovalStatus = new UpdateRecruiterApprovalStatus(
      repository,
      notificationPublisher
    );
  });

  it('should approve recruiter profile and send notification', async () => {
    vi.mocked(repository.findById).mockResolvedValue(existingProfile);
    vi.mocked(repository.update).mockImplementation(async (profile) => profile);

    const result = await updateRecruiterApprovalStatus.execute({
      profileId: 'profile-1',
      approvalStatus: 'APPROVED',
    });

    expect(result.approvalStatus).toBe('APPROVED');
    expect(repository.update).toHaveBeenCalledOnce();
    expect(notificationPublisher.publish).toHaveBeenCalledOnce();

    const [, notifications] = vi.mocked(notificationPublisher.publish).mock.calls[0];

    expect(notifications[0]).toMatchObject({
      userId: 'recruiter-1',
      title: 'Recruiter account approved',
      message: 'Your recruiter account has been approved. You can now access recruiter features.',
      type: 'RECRUITER_APPROVED',
      referenceType: 'RECRUITER_PROFILE',
      referenceId: 'profile-1',
    });
  });

  it('should reject recruiter profile and send notification', async () => {
    vi.mocked(repository.findById).mockResolvedValue(existingProfile);
    vi.mocked(repository.update).mockImplementation(async (profile) => profile);

    const result = await updateRecruiterApprovalStatus.execute({
      profileId: 'profile-1',
      approvalStatus: 'REJECTED',
    });

    expect(result.approvalStatus).toBe('REJECTED');
    expect(notificationPublisher.publish).toHaveBeenCalledOnce();

    const [, notifications] = vi.mocked(notificationPublisher.publish).mock.calls[0];

    expect(notifications[0]).toMatchObject({
      userId: 'recruiter-1',
      title: 'Recruiter account rejected',
      message:
        'Your recruiter account approval was rejected. Please contact support for further information.',
      type: 'RECRUITER_REJECTED',
      referenceType: 'RECRUITER_PROFILE',
      referenceId: 'profile-1',
    });
  });

  it('should throw an error when recruiter profile does not exist', async () => {
    vi.mocked(repository.findById).mockResolvedValue(null);

    await expect(
      updateRecruiterApprovalStatus.execute({
        profileId: 'profile-1',
        approvalStatus: 'APPROVED',
      })
    ).rejects.toThrow('Recruiter profile not found');

    expect(repository.update).not.toHaveBeenCalled();
    expect(notificationPublisher.publish).not.toHaveBeenCalled();
  });

  it('should not send notification when status remains PENDING', async () => {
    vi.mocked(repository.findById).mockResolvedValue(existingProfile);
    vi.mocked(repository.update).mockImplementation(async (profile) => profile);

    const result = await updateRecruiterApprovalStatus.execute({
      profileId: 'profile-1',
      approvalStatus: 'PENDING',
    });

    expect(result.approvalStatus).toBe('PENDING');
    expect(notificationPublisher.publish).not.toHaveBeenCalled();
  });

  it('should not send duplicate notification when status remains APPROVED', async () => {
    const approvedProfile = RecruiterProfile.create({
      id: existingProfile.id,
      userId: existingProfile.userId,
      companyName: existingProfile.companyName,
      recruiterName: existingProfile.recruiterName,
      companyEmail: existingProfile.companyEmail,
      phone: existingProfile.phone,
      website: existingProfile.website,
      industry: existingProfile.industry,
      description: existingProfile.description,
      location: existingProfile.location,
      approvalStatus: 'APPROVED',
      companyRegistrationNumber: existingProfile.companyRegistrationNumber,
      verificationStatus: existingProfile.verificationStatus,
      verificationDocuments: existingProfile.verificationDocuments,
    });

    vi.mocked(repository.findById).mockResolvedValue(approvedProfile);
    vi.mocked(repository.update).mockImplementation(async (profile) => profile);

    const result = await updateRecruiterApprovalStatus.execute({
      profileId: 'profile-1',
      approvalStatus: 'APPROVED',
    });

    expect(result.approvalStatus).toBe('APPROVED');
    expect(notificationPublisher.publish).not.toHaveBeenCalled();
  });

  it('should not send duplicate notification when status remains REJECTED', async () => {
    const rejectedProfile = RecruiterProfile.create({
      id: existingProfile.id,
      userId: existingProfile.userId,
      companyName: existingProfile.companyName,
      recruiterName: existingProfile.recruiterName,
      companyEmail: existingProfile.companyEmail,
      phone: existingProfile.phone,
      website: existingProfile.website,
      industry: existingProfile.industry,
      description: existingProfile.description,
      location: existingProfile.location,
      approvalStatus: 'REJECTED',
      companyRegistrationNumber: existingProfile.companyRegistrationNumber,
      verificationStatus: existingProfile.verificationStatus,
      verificationDocuments: existingProfile.verificationDocuments,
    });

    vi.mocked(repository.findById).mockResolvedValue(rejectedProfile);
    vi.mocked(repository.update).mockImplementation(async (profile) => profile);

    const result = await updateRecruiterApprovalStatus.execute({
      profileId: 'profile-1',
      approvalStatus: 'REJECTED',
    });

    expect(result.approvalStatus).toBe('REJECTED');
    expect(notificationPublisher.publish).not.toHaveBeenCalled();
  });

  it('should propagate repository update errors', async () => {
    vi.mocked(repository.findById).mockResolvedValue(existingProfile);
    vi.mocked(repository.update).mockRejectedValue(new Error('Database update failed'));

    await expect(
      updateRecruiterApprovalStatus.execute({
        profileId: 'profile-1',
        approvalStatus: 'APPROVED',
      })
    ).rejects.toThrow('Database update failed');

    expect(notificationPublisher.publish).not.toHaveBeenCalled();
  });

  it('should propagate notification publishing errors', async () => {
    vi.mocked(repository.findById).mockResolvedValue(existingProfile);
    vi.mocked(repository.update).mockImplementation(async (profile) => profile);
    vi.mocked(notificationPublisher.publish).mockRejectedValue(
      new Error('Notification service unavailable')
    );

    await expect(
      updateRecruiterApprovalStatus.execute({
        profileId: 'profile-1',
        approvalStatus: 'APPROVED',
      })
    ).rejects.toThrow('Notification service unavailable');

    expect(repository.update).toHaveBeenCalledOnce();
  });
});
