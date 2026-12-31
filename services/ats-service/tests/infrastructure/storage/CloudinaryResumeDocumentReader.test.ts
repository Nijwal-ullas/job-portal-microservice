import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CloudinaryResumeDocumentReader } from '../../../src/infrastructure/storage/CloudinaryResumeDocumentReader.js';

describe('CloudinaryResumeDocumentReader', () => {
  let reader: CloudinaryResumeDocumentReader;
  let fetchMock: ReturnType<typeof vi.fn>;

  const resumeUrl = 'https://res.cloudinary.com/demo/raw/upload/resume.pdf';
  const validPdf = Buffer.from('%PDF-1.7 test resume content');
  const docxMimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  const mockDownload = (
    buffer: Buffer = validPdf,
    options: {
      status?: number;
      contentType?: string;
      contentLength?: string;
      responseUrl?: string;
      location?: string;
    } = {}
  ) => {
    const response = new Response(new Uint8Array(buffer), {
      status: options.status ?? 200,
      headers: {
        'content-type': options.contentType ?? 'application/pdf',
        ...(options.contentLength ? { 'content-length': options.contentLength } : {}),
        ...(options.location ? { location: options.location } : {}),
      },
    });

    Object.defineProperty(response, 'url', {
      value: options.responseUrl ?? resumeUrl,
    });

    fetchMock.mockResolvedValue(response);
  };

  beforeEach(() => {
    reader = new CloudinaryResumeDocumentReader();
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('should download a valid PDF resume', async () => {
    mockDownload();

    const result = await reader.download(resumeUrl);

    expect(result.buffer).toEqual(validPdf);
    expect(result.mimeType).toBe('application/pdf');
  });

  it('should identify a PDF using its file signature', async () => {
    mockDownload(validPdf, {
      contentType: 'application/octet-stream',
    });

    const result = await reader.download(resumeUrl);

    expect(result.mimeType).toBe('application/pdf');
  });

  it('should download and identify a valid DOCX resume', async () => {
    const docx = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x01, 0x02]);

    mockDownload(docx, {
      contentType: 'application/octet-stream',
    });

    const result = await reader.download(resumeUrl);

    expect(result.buffer).toEqual(docx);
    expect(result.mimeType).toBe(docxMimeType);
  });

  it('should accept a valid PDF MIME type when the signature is unavailable', async () => {
    const buffer = Buffer.from('PDF document content');

    mockDownload(buffer, {
      contentType: 'application/pdf',
    });

    const result = await reader.download(resumeUrl);

    expect(result.mimeType).toBe('application/pdf');
  });

  it('should accept a valid DOCX MIME type when the signature is unavailable', async () => {
    const buffer = Buffer.from('DOCX document content');

    mockDownload(buffer, {
      contentType: docxMimeType,
    });

    const result = await reader.download(resumeUrl);

    expect(result.mimeType).toBe(docxMimeType);
  });

  it('should reject an invalid resume URL', async () => {
    await expect(reader.download('not-a-valid-url')).rejects.toThrow(
      'Your profile resume URL is invalid.'
    );

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('should reject a non-HTTPS resume URL', async () => {
    await expect(reader.download('http://res.cloudinary.com/demo/resume.pdf')).rejects.toThrow(
      'Unsupported profile resume storage URL.'
    );

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('should reject a non-Cloudinary resume URL', async () => {
    await expect(reader.download('https://example.com/resume.pdf')).rejects.toThrow(
      'Unsupported profile resume storage URL.'
    );

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('should reject an unsuccessful resume download', async () => {
    mockDownload(validPdf, { status: 404 });

    await expect(reader.download(resumeUrl)).rejects.toThrow(
      'Unable to download your profile resume.'
    );
  });

  it('should reject an external redirect before making another request', async () => {
    mockDownload(validPdf, {
      status: 302,
      location: 'https://evil.example.com/resume.pdf',
    });

    await expect(reader.download(resumeUrl)).rejects.toThrow(
      'Invalid profile resume download location.'
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('should reject a download exceeding the declared size limit', async () => {
    mockDownload(validPdf, {
      contentLength: String(10 * 1024 * 1024 + 1),
    });

    await expect(reader.download(resumeUrl)).rejects.toThrow(
      'Profile resume must be smaller than 10 MB.'
    );
  });

  it('should reject a downloaded buffer exceeding the size limit', async () => {
    const oversizedBuffer = Buffer.alloc(10 * 1024 * 1024 + 1);

    mockDownload(oversizedBuffer);

    await expect(reader.download(resumeUrl)).rejects.toThrow(
      'Profile resume must be smaller than 10 MB.'
    );
  });

  it('should reject an empty downloaded resume', async () => {
    mockDownload(Buffer.alloc(0));

    await expect(reader.download(resumeUrl)).rejects.toThrow('Profile resume is empty.');
  });

  it('should reject an unsupported file format', async () => {
    mockDownload(Buffer.from('This is not a PDF or DOCX file'), {
      contentType: 'text/plain',
    });

    await expect(reader.download(resumeUrl)).rejects.toThrow(
      'Profile resume must be a valid PDF or DOCX document.'
    );
  });

  it('should use a timeout and manually validate redirects', async () => {
    mockDownload();

    await reader.download(resumeUrl);

    expect(fetchMock).toHaveBeenCalledWith(
      expect.any(URL),
      expect.objectContaining({
        redirect: 'manual',
        signal: expect.any(AbortSignal),
      })
    );
  });
});
