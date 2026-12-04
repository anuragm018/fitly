// src/services/pdf.service.js
import fs from 'fs/promises';
import { PDFParse } from 'pdf-parse';
import { ApiError } from '../utils/apiError.js';

export const extractPdfText = async (filePath) => {
  let parser;
  try {
    const buffer = await fs.readFile(filePath);

    parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    const text = result.text?.trim();

    if (!text || text.length < 50) {
      throw new ApiError(400, 'Could not extract readable text from PDF');
    }

    // Truncate to ~6k chars to control token cost
    return text.slice(0, 6000);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(400, 'Failed to parse PDF');
  } finally {
    if (parser) await parser.destroy().catch(() => {});
  }
};