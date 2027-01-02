export interface ResumeStorage {
  upload(fileBuffer: Buffer, userId: string, originalFileName: string): Promise<string>;
}
