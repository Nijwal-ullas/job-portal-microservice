import type {
  ResumeDocument,
  ResumeDocumentReader,
} from '../../application/interfaces/ResumeDocumentReader.js';

const MAX_RESUME_SIZE = 10 * 1024 * 1024;
const MAX_REDIRECTS = 5;
const DOWNLOAD_TIMEOUT_MS = 15000;

const PDF_MIME_TYPE = 'application/pdf';
const DOCX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

const isCloudinaryUrl = (url: URL): boolean =>
  url.protocol === 'https:' &&
  (url.hostname === 'cloudinary.com' || url.hostname.endsWith('.cloudinary.com')) &&
  !url.username &&
  !url.password &&
  (!url.port || url.port === '443');

const detectMimeType = (buffer: Buffer, contentType?: string | null): string => {
  if (buffer.subarray(0, 5).toString() === '%PDF-') {
    return PDF_MIME_TYPE;
  }

  if (
    buffer.length >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    ((buffer[2] === 0x03 && buffer[3] === 0x04) ||
      (buffer[2] === 0x05 && buffer[3] === 0x06) ||
      (buffer[2] === 0x07 && buffer[3] === 0x08))
  ) {
    return DOCX_MIME_TYPE;
  }

  const normalizedMimeType = contentType?.split(';')[0].trim().toLowerCase();

  if (normalizedMimeType === PDF_MIME_TYPE || normalizedMimeType === DOCX_MIME_TYPE) {
    return normalizedMimeType;
  }

  throw new Error('Profile resume must be a valid PDF or DOCX document.');
};

const readLimitedBody = async (response: Response): Promise<Buffer> => {
  if (!response.body) {
    throw new Error('Profile resume is empty.');
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalSize = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      totalSize += value.length;

      if (totalSize > MAX_RESUME_SIZE) {
        try {
          await reader.cancel();
        } catch {
          // Ignore cancellation errors while rejecting the oversized file.
        }

        throw new Error('Profile resume must be smaller than 10 MB.');
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  return Buffer.concat(chunks, totalSize);
};

export class CloudinaryResumeDocumentReader implements ResumeDocumentReader {
  async download(resumeUrl: string): Promise<ResumeDocument> {
    let currentUrl: URL;

    try {
      currentUrl = new URL(resumeUrl);
    } catch {
      throw new Error('Your profile resume URL is invalid.');
    }

    if (!isCloudinaryUrl(currentUrl)) {
      throw new Error('Unsupported profile resume storage URL.');
    }

    let response: Response;

    for (let redirectCount = 0; ; redirectCount++) {
      response = await fetch(currentUrl, {
        signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
        redirect: 'manual',
      });

      if (!REDIRECT_STATUSES.has(response.status)) {
        break;
      }

      const location = response.headers.get('location');

      if (!location || redirectCount >= MAX_REDIRECTS) {
        try {
          await response.body?.cancel();
        } catch {
          // Ignore response cleanup errors.
        }

        throw new Error('Invalid profile resume download location.');
      }

      let redirectUrl: URL;

      try {
        redirectUrl = new URL(location, currentUrl);
      } catch {
        throw new Error('Invalid profile resume download location.');
      }

      if (!isCloudinaryUrl(redirectUrl)) {
        try {
          await response.body?.cancel();
        } catch {
          // Ignore response cleanup errors.
        }

        throw new Error('Invalid profile resume download location.');
      }

      try {
        await response.body?.cancel();
      } catch {
        // Ignore response cleanup errors.
      }

      currentUrl = redirectUrl;
    }

    if (!response.ok) {
      throw new Error('Unable to download your profile resume.');
    }

    let finalUrl: URL;

    try {
      finalUrl = new URL(response.url || currentUrl.toString());
    } catch {
      throw new Error('Invalid profile resume download location.');
    }

    if (!isCloudinaryUrl(finalUrl)) {
      throw new Error('Invalid profile resume download location.');
    }

    const contentLengthHeader = response.headers.get('content-length');

    if (contentLengthHeader !== null) {
      const contentLength = Number(contentLengthHeader);

      if (!Number.isFinite(contentLength) || contentLength < 0) {
        throw new Error('Invalid profile resume content length.');
      }

      if (contentLength > MAX_RESUME_SIZE) {
        throw new Error('Profile resume must be smaller than 10 MB.');
      }
    }

    const buffer = await readLimitedBody(response);

    if (buffer.length === 0) {
      throw new Error('Profile resume is empty.');
    }

    return {
      buffer,
      mimeType: detectMimeType(buffer, response.headers.get('content-type')),
    };
  }
}
