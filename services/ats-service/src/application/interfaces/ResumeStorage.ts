export interface ResumeStorage {
  upload(fileBuffer: Buffer, userId: string, originalName: string): Promise<string>;
}
