const pdf = require('pdf-parse');
const fs = require('fs');

async function extractTextFromPDF(pdfPath) {
  try {
    const dataBuffer = fs.readFileSync(pdfPath);
    const data = await pdf(dataBuffer);
    const text = data && data.text ? data.text.trim() : '';
    if (!text) {
      throw new Error('No readable text found in PDF. Please ensure your PDF is text-based rather than a scanned image.');
    }
    return text;
  } catch (error) {
    throw new Error(`PDF extraction failed: ${error.message}`);
  }
}

module.exports = { extractTextFromPDF };
