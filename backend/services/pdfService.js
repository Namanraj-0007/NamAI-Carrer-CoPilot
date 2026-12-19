const pdf = require('pdf-parse');

async function extractTextFromPDF(input) {
  try {
    const dataBuffer = Buffer.isBuffer(input) ? input : Buffer.from(input || '');
    if (dataBuffer.length < 8 || dataBuffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
      throw new Error('The uploaded file is not a valid PDF.');
    }
    const data = await pdf(new Uint8Array(dataBuffer), { version: 'v2.0.550' });
    const text = data && data.text ? data.text.trim() : '';
    if (!text) {
      throw new Error('No readable text found. Scanned image-only PDFs are not supported.');
    }
    return text;
  } catch (error) {
    const safeError = new Error(error.message.startsWith('The uploaded file') || error.message.startsWith('No readable text')
      ? error.message
      : 'The PDF could not be read. Try exporting it again as a text-based PDF.');
    safeError.code = 'PDF_EXTRACTION_FAILED';
    throw safeError;
  }
}

module.exports = { extractTextFromPDF };
