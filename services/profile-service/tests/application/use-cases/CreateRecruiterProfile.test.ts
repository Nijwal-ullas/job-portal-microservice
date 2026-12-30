import { describe, it, expect, vi, beforeEach } from 'vitest';

import { CreateRecruiterProfile } from '../../../src/application/use-cases/CreateRecruiterProfile.js';
import { RecruiterProfile } from '../../../src/domain/entities/RecruiterProfile.js';

import type { RecruiterProfileRepository } from '../../../src/domain/repositories/RecruiterProfileRepository.js';
import type { AdminDirectory } from '../../../src/application/interfaces/AdminDirectory.js';
import type { NotificationPublisher } from '../../../src/application/interfaces/NotificationPublisher.js';

describe('CreateRecruiterProfile', () => {
  let repository: RecruiterProfileRepository;
  let adminDirectory: AdminDirectory;
  let notificationPublisher: NotificationPublisher;
  let createRecruiterProfile: CreateRecruiterProfile;

  const input = {
    userId: 'recruiter-1',
    companyName: 'Tech Solutions',
    recruiterName: 'John',
    companyEmail: 'JOHN@TECHSOLUTIONS.COM',
    phone: '9876543210',
    website: 'https://techsolutions.com',
    industry: 'IT',
    description: 'Technology company',
    location: 'Kerala',
  };

  beforeEach(() => {
    repository = {
      save: vi.fn(),
      findByUserId: vi.fn(),
      findById: vi.fn(),
      findAll: vi.fn(),
      update: vi.fn(),
    };

    adminDirectory = {
      getActiveAdminIds: vi.fn(),
    };

    notificationPublisher = {
      publish: vi.fn(),
    };

    createRecruiterProfile = new CreateRecruiterProfile(
      repository,
      adminDirectory,
      notificationPublisher
    );
  });

  it('should create and save a recruiter profile', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(null);
    vi.mocked(repository.save).mockImplementation(async (profile) => profile);
    vi.mocked(adminDirectory.getActiveAdminIds).mockResolvedValue([]);

    const result = await createRecruiterProfile.execute(input);

    expect(result).toBeInstanceOf(RecruiterProfile);
    expect(result.userId).toBe('recruiter-1');
    expect(result.companyName).toBe('Tech Solutions');
    expect(repository.save).toHaveBeenCalledOnce();
  });

  it('should create recruiter profile with PENDING approval status', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(null);
    vi.mocked(repository.save).mockImplementation(async (profile) => profile);
    vi.mocked(adminDirectory.getActiveAdminIds).mockResolvedValue([]);

    const result = await createRecruiterProfile.execute(input);

    expect(result.approvalStatus).toBe('PENDING');
  });

  it('should reject if recruiter profile already exists', async () => {
    const existingProfile = RecruiterProfile.create({
      id: 'profile-1',
      ...input,
      approvalStatus: 'PENDING',
    });

    vi.mocked(repository.findByUserId).mockResolvedValue(existingProfile);

    await expect(createRecruiterProfile.execute(input)).rejects.toThrow(
      'Recruiter profile already exists'
    );

    expect(repository.save).not.toHaveBeenCalled();
    expect(adminDirectory.getActiveAdminIds).not.toHaveBeenCalled();
  });

  it('should notify all active admins about a new approval request', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(null);
    vi.mocked(repository.save).mockImplementation(async (profile) => profile);
    vi.mocked(adminDirectory.getActiveAdminIds).mockResolvedValue(['admin-1', 'admin-2']);
    vi.mocked(notificationPublisher.publish).mockResolvedValue(undefined);

    const result = await createRecruiterProfile.execute(input);

    expect(notificationPublisher.publish).toHaveBeenCalledOnce();

    const [eventId, notifications] = vi.mocked(notificationPublisher.publish).mock.calls[0];

    expect(eventId).toBeTruthy();
    expect(notifications).toHaveLength(2);

    expect(notifications[0]).toMatchObject({
      userId: 'admin-1',
      senderId: 'recruiter-1',
      title: 'New recruiter approval request',
      type: 'RECRUITER_APPROVAL_REQUESTED',
      referenceType: 'RECRUITER_PROFILE',
      referenceId: result.id,
    });

    expect(notifications[1]).toMatchObject({
      userId: 'admin-2',
      senderId: 'recruiter-1',
      title: 'New recruiter approval request',
      type: 'RECRUITER_APPROVAL_REQUESTED',
      referenceType: 'RECRUITER_PROFILE',
      referenceId: result.id,
    });
  });

  it('should not publish notifications when no active admins exist', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(null);
    vi.mocked(repository.save).mockImplementation(async (profile) => profile);
    vi.mocked(adminDirectory.getActiveAdminIds).mockResolvedValue([]);

    await createRecruiterProfile.execute(input);

    expect(notificationPublisher.publish).not.toHaveBeenCalled();
  });

  it('should propagate repository lookup errors', async () => {
    vi.mocked(repository.findByUserId).mockRejectedValue(new Error('Database connection failed'));

    await expect(createRecruiterProfile.execute(input)).rejects.toThrow(
      'Database connection failed'
    );

    expect(repository.save).not.toHaveBeenCalled();
  });

  it('should propagate repository save errors', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(null);
    vi.mocked(repository.save).mockRejectedValue(new Error('Database save failed'));

    await expect(createRecruiterProfile.execute(input)).rejects.toThrow('Database save failed');

    expect(adminDirectory.getActiveAdminIds).not.toHaveBeenCalled();
  });

  it('should propagate admin directory errors', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(null);
    vi.mocked(repository.save).mockImplementation(async (profile) => profile);
    vi.mocked(adminDirectory.getActiveAdminIds).mockRejectedValue(new Error('Admin lookup failed'));

    await expect(createRecruiterProfile.execute(input)).rejects.toThrow('Admin lookup failed');
  });

  it('should propagate notification publishing errors after saving the profile', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(null);
    vi.mocked(repository.save).mockImplementation(async (profile) => profile);
    vi.mocked(adminDirectory.getActiveAdminIds).mockResolvedValue(['admin-1']);

    vi.mocked(notificationPublisher.publish).mockRejectedValue(
      new Error('Notification service unavailable')
    );

    await expect(createRecruiterProfile.execute(input)).rejects.toThrow(
      'Notification service unavailable'
    );

    expect(repository.save).toHaveBeenCalledOnce();
    expect(notificationPublisher.publish).toHaveBeenCalledOnce();
  });
});
