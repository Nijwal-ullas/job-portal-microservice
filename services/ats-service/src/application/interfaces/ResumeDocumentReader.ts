export interface ResumeDocument {
  buffer: Buffer;
  mimeType: string;
}

export interface ResumeDocumentReader {
  download(resumeUrl: string): Promise<ResumeDocument>;
}
