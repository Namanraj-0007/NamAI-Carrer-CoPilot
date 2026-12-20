const { PDFParse } = require('pdf-parse');

async function extractTextFromPDF(input) {
  try {
    const dataBuffer = Buffer.isBuffer(input) ? input : Buffer.from(input || '');
    if (dataBuffer.length < 8 || dataBuffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
      throw new Error('The uploaded file is not a valid PDF.');
    }
    const parser = new PDFParse({ data: new Uint8Array(dataBuffer), isEvalSupported: false });
    let text;
    try {
      const data = await parser.getText({ pageJoiner: '' });
      text = data.text.trim();
    } finally {
      await parser.destroy();
    }
    if (!text) {
      throw new Error('No readable text found. Scanned image-only PDFs are not supported.');
    }
    return text;
  } catch (error) {
    const safeError = new Error(error.name === 'PasswordException' ? 'Unlock the encrypted PDF before uploading.' : error.message.startsWith('The uploaded file') || error.message.startsWith('No readable text')
      ? error.message
      : 'The PDF could not be read. Try exporting it again as a text-based PDF.');
    safeError.code = 'PDF_EXTRACTION_FAILED';
    throw safeError;
  }
}

module.exports = { extractTextFromPDF };
