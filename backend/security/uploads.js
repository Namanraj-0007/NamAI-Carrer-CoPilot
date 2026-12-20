const { fork } = require('node:child_process');
let active = 0;
function slot(req,res,next) {
  if (active >= 1) return res.set('Retry-After','5').status(429).json({error:'PDF processing is busy.'});
  active++;
  let released = false;
  req.releaseUpload = () => { if (!released) { released=true; active--; } };
  res.once('close',()=>{ if (!req.parsing) req.releaseUpload(); });
  next();
}
function parse(buffer) {
  return new Promise((resolve,reject)=>{
    const worker = fork(require.resolve('./pdfWorker'),[],{
      env:{}, stdio:['ignore','ignore','ignore','ipc'], windowsHide:true,
      serialization:'advanced', execArgv:['--max-old-space-size=96','--max-semi-space-size=8']
    });
    const fail = () => reject(Object.assign(new Error('Cannot process this PDF. Try a smaller text PDF.'),{code:'PDF_EXTRACTION_FAILED'}));
    const timer = setTimeout(()=>{fail(); worker.kill('SIGKILL');},10000);
    worker.once('message',result=>{
      if (result.error) reject(Object.assign(new Error(result.error),{code:'PDF_EXTRACTION_FAILED'}));
      else resolve(result);
      clearTimeout(timer);
    });
    worker.once('error',fail);
    worker.once('close',()=>{clearTimeout(timer);fail();});
    worker.send(buffer,error=>{ if(error) fail(); });
  });
}
module.exports = {slot,parse};
