import { describe, it, expect } from 'vitest';
import { WorkerProfile } from '../../../src/domain/entities/WorkerProfile.js';

const validProfile = {
  id: 'profile-1',
  userId: 'worker-1',
  professionalTitle: 'Full Stack Developer',
  skills: ['React', 'Node.js', 'TypeScript'],
  experience: 2,
  education: 'B.Tech',
  location: 'Kerala',
  bio: 'Software developer',
};

describe('WorkerProfile', () => {
  describe('create', () => {
    it('should create a profile with valid details', () => {
      const profile = WorkerProfile.create(validProfile);

      expect(profile.userId).toBe('worker-1');
      expect(profile.professionalTitle).toBe('Full Stack Developer');
      expect(profile.experience).toBe(2);
    });

    it('should accept zero years of experience for freshers', () => {
      const profile = WorkerProfile.create({
        ...validProfile,
        experience: 0,
      });

      expect(profile.experience).toBe(0);
    });

    it('should accept decimal experience', () => {
      const profile = WorkerProfile.create({
        ...validProfile,
        experience: 2.5,
      });

      expect(profile.experience).toBe(2.5);
    });

    it('should accept exactly 20 years of experience', () => {
      const profile = WorkerProfile.create({
        ...validProfile,
        experience: 20,
      });

      expect(profile.experience).toBe(20);
    });

    it('should reject experience greater than 20 years', () => {
      expect(() =>
        WorkerProfile.create({
          ...validProfile,
          experience: 20.5,
        })
      ).toThrow('Experience cannot exceed 20 years');
    });

    it('should reject negative experience', () => {
      expect(() =>
        WorkerProfile.create({
          ...validProfile,
          experience: -1,
        })
      ).toThrow('Experience cannot be negative');
    });

    it('should reject NaN experience', () => {
      expect(() =>
        WorkerProfile.create({
          ...validProfile,
          experience: Number.NaN,
        })
      ).toThrow('Experience must be a valid number');
    });

    it('should reject Infinity experience', () => {
      expect(() =>
        WorkerProfile.create({
          ...validProfile,
          experience: Number.POSITIVE_INFINITY,
        })
      ).toThrow('Experience must be a valid number');
    });

    it('should reject an empty user ID', () => {
      expect(() =>
        WorkerProfile.create({
          ...validProfile,
          userId: ' ',
        })
      ).toThrow('User ID is required');
    });

    it('should reject an empty professional title', () => {
      expect(() =>
        WorkerProfile.create({
          ...validProfile,
          professionalTitle: ' ',
        })
      ).toThrow('Professional title is required');
    });

    it('should trim the professional title, location and bio', () => {
      const profile = WorkerProfile.create({
        ...validProfile,
        professionalTitle: '  Developer  ',
        location: '  Kerala  ',
        bio: '  Hello  ',
      });

      expect(profile.professionalTitle).toBe('Developer');
      expect(profile.location).toBe('Kerala');
      expect(profile.bio).toBe('Hello');
    });

    it('should return a copy of the skills array', () => {
      const profile = WorkerProfile.create(validProfile);
      const skills = profile.skills;

      skills.push('Python');

      expect(profile.skills).toEqual(['React', 'Node.js', 'TypeScript']);
    });
  });
});
