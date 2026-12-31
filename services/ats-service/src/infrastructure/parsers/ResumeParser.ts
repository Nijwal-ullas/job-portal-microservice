import mammoth from 'mammoth';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { ResumeTextExtractor } from '../../application/interfaces/ResumeTextExtractor.js';

export class ResumeParser implements ResumeTextExtractor {
  async extractText(buffer: Buffer, mimeType: string): Promise<string> {
    let extractedText: string;

    if (mimeType === 'application/pdf') {
      if (buffer.subarray(0, 5).toString() !== '%PDF-') {
        throw new Error('Invalid PDF file');
      }

      const pdfDocument = await getDocument({
        data: new Uint8Array(buffer),
        useSystemFonts: true,
      }).promise;

      const pages: string[] = [];

      for (let pageNumber = 1; pageNumber <= pdfDocument.numPages; pageNumber++) {
        const page = await pdfDocument.getPage(pageNumber);
        const content = await page.getTextContent();

        const pageItems = content.items
          .filter((item) => 'str' in item)
          .map((item) => ({
            text: item.str.trim(),
            x: item.transform[4],
            y: item.transform[5],
          }))
          .filter((item) => item.text.length > 0);

        const lines: string[] = [];
        let currentLine = '';
        let previousY: number | null = null;

        for (const item of pageItems) {
          if (previousY !== null && Math.abs(item.y - previousY) > 3) {
            if (currentLine.trim()) {
              lines.push(currentLine.trim());
            }

            currentLine = item.text;
          } else {
            currentLine += `${currentLine ? ' ' : ''}${item.text}`;
          }

          previousY = item.y;
        }

        if (currentLine.trim()) {
          lines.push(currentLine.trim());
        }

        pages.push(lines.join('\n'));
      }

      extractedText = pages.join('\n\n');
    } else if (
      mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ) {
      if (buffer.subarray(0, 2).toString() !== 'PK') {
        throw new Error('Invalid DOCX file');
      }

      const result = await mammoth.extractRawText({ buffer });
      extractedText = result.value;
    } else {
      throw new Error('Only PDF and DOCX files are supported');
    }

    const cleanedText = extractedText
      .replace(/\r\n/g, '\n')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    if (cleanedText.length < 50) {
      throw new Error('Unable to extract enough text. Please upload a readable resume.');
    }

    if (cleanedText.length > 100_000) {
      throw new Error('Resume text is too large to process');
    }

    return cleanedText;
  }
}
