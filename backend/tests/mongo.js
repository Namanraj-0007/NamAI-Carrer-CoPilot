// Optional local verification. Requires mongod on PATH. No external database URI accepted.
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const {randomBytes, randomUUID} = require('node:crypto');
const {setTimeout:delay} = require('node:timers/promises');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {MongoClient} = require('mongoose').mongo;
async function run(){
  const socket = require('node:net').createServer().listen(0,'127.0.0.1');
  await once(socket,'listening');
  const host = '127.0.0.1:'+socket.address().port;
  await new Promise(resolve=>socket.close(resolve));
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'namai-replica-'));
  const child = spawn('mongod',['--dbpath',dir,'--port',host.split(':')[1],'--bind_ip','127.0.0.1','--replSet','qa','--wiredTigerCacheSizeGB','0.25'],{windowsHide:true,stdio:'ignore'});
  const closed = new Promise(resolve=>child.once('close',resolve));
  const base = 'mongodb://'+host;
  const client = new MongoClient(base+'/?directConnection=true',{serverSelectionTimeoutMS:10000});
  const admin = client.db('admin');
  let server,db,owned=false;
  try {
    await once(child,'spawn');
    assert.equal((await admin.command({serverStatus:1})).pid,child.pid);
    owned=true;
    await admin.command({replSetInitiate:{_id:'qa',members:[{_id:0,host}]}});
    for(let i=0;i<100 && !(await admin.command({hello:1})).isWritablePrimary;i++) await delay(100);
    const origin='https://namai.invalid';
    Object.assign(process.env,{NODE_ENV:'production',DATABASE_DRIVER:'mongodb',MONGODB_URI:base+'/fixture?replicaSet=qa',
      AUTH_PEPPER:randomBytes(32).toString('hex'),GROQ_API_KEY:'',FRONTEND_URL:origin,AI_MODE:'local',AUTH_LIMIT:'100'});
    const app = require('../server');
    db = require('../db');
    await db.connect();
    await Promise.all(Object.values(require('../models')).map(model=>model.init()));
    server = app.listen(0,'127.0.0.1');
    await once(server,'listening');
    const url='http://127.0.0.1:'+server.address().port+'/api/';
    assert.equal((await fetch(url+'auth/me')).status,403);
    assert.equal((await fetch(url+'health')).status,200);
    let cookie='';
    async function call(method,route,data,status=200) {
      const response=await fetch(url+route,{method,headers:{origin,cookie,'x-forwarded-proto':'https','content-type':'application/json'},body:JSON.stringify(data)});
      assert.equal(response.status,status,route);
      assert(response.headers.has('strict-transport-security'));
      const header = response.headers.get('set-cookie');
      if(header){
        assert(header.startsWith('__Host-namai_session=') && !/Domain=/i.test(header));
        for(const flag of ['Path=/','Secure','HttpOnly','SameSite=Lax']) assert(header.includes(flag));
        cookie=header.split(';')[0];
      }
      return response.json();
    }
    const email=randomUUID()+'@example.test',password=randomUUID(),next=randomUUID();
    const {user}=await call('POST','auth/register',{email,password,fullName:'Test User'},201);
    await call('POST','auth/login',{email,password});
    await call('PUT','auth/data',{state:{applications:[]}});
    await db.saveAnalysis(user.id,'fixture',{skills:[]});
    const {conversation}=await call('POST','copilot/conversations',{},201);
    await call('DELETE','copilot/conversations/'+conversation.id);
    await call('POST','auth/change-password',{currentPassword:password,newPassword:next});
    assert.equal((await call('GET','auth/sessions')).sessions.length,1);
    await call('DELETE','auth/account',{password:next});
    await assert.rejects(db.saveAnalysis(user.id,'late',{}),{status:401});
    assert.equal(await db.getWorkspace(user.id),null);
    assert.equal((await db.listAnalyses(user.id)).length,0);
    console.log('Disposable MongoDB transactions and production cookie checks passed');
  } finally {
    if(server) await new Promise(resolve=>server.close(resolve));
    if(db) await db.close();
    if(owned && child.exitCode===null) await admin.command({shutdown:1,force:true}).catch(()=>{});
    await client.close();
    if(child.exitCode===null) child.kill();
    await closed;
    fs.rmSync(dir,{recursive:true,force:true,maxRetries:3});
  }
}
run().catch(error=>{
  console.error(error.name,error.code,error.stack?.split('\n').filter(x=>x.includes('tests')&&x.includes('mongo.js:')));
  process.exitCode=1;
});
