import type { Application } from '../../domain/entities/Application.js';
import type { ApplicationRepository } from '../../domain/repositories/ApplicationRepository.js';

export class GetWorkerApplications {
  constructor(private readonly applicationRepository: ApplicationRepository) {}

  async execute(workerId: string): Promise<Application[]> {
    if (!workerId) {
      throw new Error('Worker ID is required');
    }

    return await this.applicationRepository.findByWorkerId(workerId);
  }
}
