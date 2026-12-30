export interface RecruiterDocumentUrlGenerator {
  generateDownloadUrl(storageKey: string): Promise<string>;
}
