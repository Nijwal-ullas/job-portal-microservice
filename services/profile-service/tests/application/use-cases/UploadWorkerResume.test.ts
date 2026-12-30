import { describe, it, expect, vi, beforeEach } from 'vitest';

import { UploadWorkerResume } from '../../../src/application/use-cases/UploadWorkerResume.js';
import { WorkerProfile } from '../../../src/domain/entities/WorkerProfile.js';

import type { WorkerProfileRepository } from '../../../src/domain/repositories/WorkerProfileRepository.js';
import type { ResumeStorage } from '../../../src/application/services/ResumeStorage.js';

describe('UploadWorkerResume', () => {
  let repository: WorkerProfileRepository;
  let resumeStorage: ResumeStorage;
  let uploadWorkerResume: UploadWorkerResume;

  const existingProfile = WorkerProfile.create({
    id: 'worker-profile-1',
    userId: 'worker-1',
    professionalTitle: 'Full Stack Developer',
    skills: ['React', 'Node.js', 'TypeScript'],
    experience: 2.5,
    education: 'B.Tech Computer Science',
    location: 'Kerala',
    bio: 'Passionate software developer',
    resumeUrl: 'https://storage.example.com/old-resume.pdf',
  });

  const fileBuffer = Buffer.from('Test resume content');
  const newResumeUrl = 'https://storage.example.com/new-resume.pdf';

  beforeEach(() => {
    repository = {
      save: vi.fn(),
      findByUserId: vi.fn(),
      findById: vi.fn(),
      findAll: vi.fn(),
      update: vi.fn(),
    };

    resumeStorage = {
      upload: vi.fn().mockResolvedValue(newResumeUrl),
    };

    uploadWorkerResume = new UploadWorkerResume(repository, resumeStorage);

    vi.mocked(repository.findByUserId).mockResolvedValue(existingProfile);
    vi.mocked(repository.update).mockImplementation(async (profile) => profile);
  });

  it('should upload worker resume successfully', async () => {
    const result = await uploadWorkerResume.execute({
      userId: 'worker-1',
      fileBuffer,
    });

    expect(resumeStorage.upload).toHaveBeenCalledOnce();
    expect(repository.update).toHaveBeenCalledOnce();
    expect(result.resumeUrl).toBe(newResumeUrl);
  });

  it('should throw an error when worker profile does not exist', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(null);

    await expect(
      uploadWorkerResume.execute({
        userId: 'worker-1',
        fileBuffer,
      })
    ).rejects.toThrow('Please create your worker profile first');

    expect(resumeStorage.upload).not.toHaveBeenCalled();
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('should preserve existing worker profile details', async () => {
    const result = await uploadWorkerResume.execute({
      userId: 'worker-1',
      fileBuffer,
    });

    expect(result.id).toBe('worker-profile-1');
    expect(result.userId).toBe('worker-1');
    expect(result.professionalTitle).toBe('Full Stack Developer');
    expect(result.skills).toEqual(['React', 'Node.js', 'TypeScript']);
    expect(result.experience).toBe(2.5);
    expect(result.education).toBe('B.Tech Computer Science');
    expect(result.location).toBe('Kerala');
    expect(result.bio).toBe('Passionate software developer');
  });

  it('should pass the correct file buffer and user ID to storage', async () => {
    await uploadWorkerResume.execute({
      userId: 'worker-1',
      fileBuffer,
    });

    expect(resumeStorage.upload).toHaveBeenCalledWith(fileBuffer, 'worker-1');
  });

  it('should propagate resume storage upload errors', async () => {
    vi.mocked(resumeStorage.upload).mockRejectedValue(new Error('Resume storage upload failed'));

    await expect(
      uploadWorkerResume.execute({
        userId: 'worker-1',
        fileBuffer,
      })
    ).rejects.toThrow('Resume storage upload failed');

    expect(repository.update).not.toHaveBeenCalled();
  });

  it('should propagate repository update errors', async () => {
    vi.mocked(repository.update).mockRejectedValue(new Error('Database update failed'));

    await expect(
      uploadWorkerResume.execute({
        userId: 'worker-1',
        fileBuffer,
      })
    ).rejects.toThrow('Database update failed');

    expect(resumeStorage.upload).toHaveBeenCalledOnce();
  });

  it('should replace the previous resume URL with the new URL', async () => {
    const result = await uploadWorkerResume.execute({
      userId: 'worker-1',
      fileBuffer,
    });

    expect(result.resumeUrl).toBe(newResumeUrl);
    expect(result.resumeUrl).not.toBe('https://storage.example.com/old-resume.pdf');
  });

  it('should pass an empty buffer to storage because this use case has no file validation', async () => {
    const emptyBuffer = Buffer.alloc(0);

    await uploadWorkerResume.execute({
      userId: 'worker-1',
      fileBuffer: emptyBuffer,
    });

    expect(resumeStorage.upload).toHaveBeenCalledWith(emptyBuffer, 'worker-1');
  });
});
