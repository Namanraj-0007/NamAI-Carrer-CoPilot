// Run after the frontend build with playwright-core and Chrome available.
const run = require('./isolated');
const { makePdf } = require('../integration-test');
const { randomUUID } = require('node:crypto');
const assert = require('node:assert/strict');

run(async ({origin,calls})=>{
  const browser = await require('playwright-core').chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:1360,height:900}});
    page.setDefaultTimeout(8000);
    await page.route('**/*',route=>new URL(route.request().url()).origin===origin ? route.continue() : route.abort());
    page.on('dialog',dialog=>dialog.accept());
    const email = randomUUID()+'@example.test';
    const password = randomUUID();
    const next = randomUUID();
    const button = name=>page.getByRole('button',{name,exact:true});
    const visit = path=>page.goto(origin+path,{waitUntil:'domcontentloaded'});
    const expectResponse = async (path,status,action)=>{
      const [result] = await Promise.all([page.waitForResponse(r=>r.url()===origin+'/api/'+path),action()]);
      assert.equal(result.status(),status,path);
    };
    const signIn = async (value,signup=false)=>{
      await visit(signup?'/signup':'/login');
      if (signup) await page.fill('[autocomplete=name]','Browser Candidate');
      await page.fill('[type=email]',email);
      await page.fill('[type=password]',value);
      await page.click('button[type=submit]');
      await page.waitForSelector('.workspace-shell');
    };
    const logout = ()=>expectResponse('auth/logout',200,()=>page.click('.sidebar-signout'));
    await signIn(password,true);
    await logout();
    await signIn(password);
    await visit('/dashboard?tab=analyzer');
    const upload = name=>page.locator('input[type=file]').first().setInputFiles({
      name,mimeType:'application/pdf',buffer:makePdf('Software engineer with React experience. Created a dashboard with JavaScript and CSS.')
    });
    await expectResponse('analyzeResume',403,()=>upload('before.pdf'));
    assert.equal(calls.length,0);
    await expectResponse('auth/ai-consent',200,()=>button('Allow external AI processing').click());
    await expectResponse('analyzeResume',200,()=>upload('after.pdf'));
    await page.getByText('Local heuristic',{exact:true}).first().waitFor();
    await button('Ask Copilot').click();
    const input = page.locator('.copilot-composer input:enabled');
    await input.fill('Review the work');
    await expectResponse('chat',200,()=>input.press('Enter'));
    await page.getByText('<b>Review React projects</b>').first().waitFor();
    assert.equal(await page.locator('b').filter({hasText:'Review React projects'}).count(),0);
    const other = await browser.newContext();
    const client = other.request;
    assert.equal((await client.post(origin+'/api/auth/login',{headers:{origin},data:{email,password}})).status(),200);
    await visit('/dashboard?tab=settings');
    await page.getByText('Current session').first().waitFor();
    await button('Revoke session').click();
    await page.getByText('Session revoked.').waitFor();
    assert.equal((await client.get(origin+'/api/auth/me')).status(),401);
    await page.fill('[name=currentPassword]',password);
    await page.fill('[name=newPassword]',next);
    await button('Change password').click();
    await page.getByText('Password changed.').waitFor();
    await logout();
    await signIn(next);
    await visit('/dashboard?tab=settings');
    await page.locator('summary').filter({hasText:'Delete account'}).click();
    await page.fill('[name=password]',next);
    await expectResponse('auth/account',200,()=>button('Delete permanently').click());
    console.log('Browser security flow passed');
  } finally { await browser.close(); }
}).catch(error=>{
  console.error(error.name,error.stack?.split('\n').filter(x=>x.includes('browser.js:')));
  process.exitCode=1;
});
