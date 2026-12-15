import type { OtpPurpose, OtpChallengeDocument } from '../database/OtpChallengeModel.js';
import { OtpChallengeModel } from '../database/OtpChallengeModel.js';

export interface SaveOtpChallengeInput {
  email: string;
  purpose: OtpPurpose;
  otpHash: string;
  expiresAt: Date;
  attempts?: number;
  lastSentAt: Date;
  pendingRegistration?: {
    name: string;
    password: string;
    role: 'WORKER' | 'RECRUITER';
  } | null;
}

export class MongoOtpChallengeRepository {
  async save(input: SaveOtpChallengeInput): Promise<OtpChallengeDocument> {
    const challenge = await OtpChallengeModel.findOneAndUpdate(
      {
        email: input.email.toLowerCase(),
        purpose: input.purpose,
      },
      {
        $set: {
          ...input,
          email: input.email.toLowerCase(),
          attempts: input.attempts ?? 0,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    return challenge;
  }

  async findByEmailAndPurpose(
    email: string,
    purpose: OtpPurpose
  ): Promise<OtpChallengeDocument | null> {
    return OtpChallengeModel.findOne({
      email: email.toLowerCase(),
      purpose,
    });
  }

  async incrementAttempts(email: string, purpose: OtpPurpose): Promise<void> {
    await OtpChallengeModel.updateOne(
      {
        email: email.toLowerCase(),
        purpose,
      },
      {
        $inc: { attempts: 1 },
      }
    );
  }

  async deleteByEmailAndPurpose(email: string, purpose: OtpPurpose): Promise<void> {
    await OtpChallengeModel.deleteOne({
      email: email.toLowerCase(),
      purpose,
    });
  }

  async consume(email: string, purpose: OtpPurpose): Promise<OtpChallengeDocument | null> {
    return OtpChallengeModel.findOneAndDelete({
      email: email.toLowerCase(),
      purpose,
    });
  }
}
