import type { ApplicationRepository } from '../../domain/repositories/ApplicationRepository.js';
import type { Application } from '../../domain/entities/Application.js';

export class GetAllApplicationsForAdmin {
  constructor(private readonly applicationRepository: ApplicationRepository) {}

  async execute(): Promise<Application[]> {
    return this.applicationRepository.findAll();
  }
}
