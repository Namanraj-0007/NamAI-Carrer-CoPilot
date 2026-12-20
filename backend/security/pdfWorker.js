const { extractTextFromPDF } = require('../services/pdfService');
process.once('message',async buffer=>{
  let result;
  try {
    const text = await extractTextFromPDF(buffer);
    result = {text:text.slice(0,16000),originalLength:text.length,truncated:text.length>16000};
  } catch(error) {
    result = {error:error.code==='PDF_EXTRACTION_FAILED' ? error.message : 'Unreadable PDF.'};
  }
  process.send(result,()=>process.exit(0));
});
