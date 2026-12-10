export interface ResumeStorage {
  upload(fileBuffer: Buffer, userId: string): Promise<string>;
}
