import mongoose from 'mongoose';

import type {
  RefreshToken,
  RefreshTokenRepository,
} from '../../domain/repositories/RefreshTokenRepository.js';

import { RefreshTokenModel } from '../database/RefreshTokenModel.js';

export class MongoRefreshTokenRepository implements RefreshTokenRepository {
  async save(token: Omit<RefreshToken, 'id'>): Promise<void> {
    await RefreshTokenModel.create({
      userId: new mongoose.Types.ObjectId(token.userId),
      tokenHash: token.tokenHash,
      expiresAt: token.expiresAt,
      revokedAt: token.revokedAt,
      replacedByTokenHash: token.replacedByTokenHash,
    });
  }

  async findByTokenHash(tokenHash: string): Promise<RefreshToken | null> {
    const document = await RefreshTokenModel.findOne({ tokenHash });

    if (!document) {
      return null;
    }

    return {
      id: document._id.toString(),
      userId: document.userId.toString(),
      tokenHash: document.tokenHash,
      expiresAt: document.expiresAt,
      revokedAt: document.revokedAt ?? null,
      replacedByTokenHash: document.replacedByTokenHash ?? null,
    };
  }

  async revoke(tokenHash: string, replacedByTokenHash?: string): Promise<void> {
    await RefreshTokenModel.updateOne(
      { tokenHash },
      {
        $set: {
          revokedAt: new Date(),
          replacedByTokenHash: replacedByTokenHash ?? null,
        },
      }
    );
  }

  async revokeAllByUserId(userId: string): Promise<void> {
    await RefreshTokenModel.updateMany(
      {
        userId: new mongoose.Types.ObjectId(userId),
        revokedAt: null,
      },
      {
        $set: {
          revokedAt: new Date(),
        },
      }
    );
  }
}
