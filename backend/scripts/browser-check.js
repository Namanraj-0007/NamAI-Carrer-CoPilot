const { chromium } = require('playwright-core');
const { makePdf } = require('../integration-test');
const { randomUUID } = require('node:crypto');
const assert = require('node:assert/strict');

module.exports = async function browserCheck() {
  const browser = await chromium.launch({channel:'chrome', headless:true});
  const page = await browser.newPage({baseURL:process.env.FRONTEND_URL, reducedMotion:'reduce'});
  page.setDefaultTimeout(12000);
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  const email = randomUUID()+'@example.test';
  const password = randomUUID();
  const button = name => page.getByRole('button',{name,exact:true});
  let step = 'signup';
  page.on('pageerror',error => console.log('UI exception',error.name));
  const login = async signup => {
    await page.goto(signup ? '/signup' : '/login',{waitUntil:'domcontentloaded'});
    if (signup) await page.locator('[autocomplete=name]').fill('QA Candidate');
    await page.locator('[type=email]').fill(email);
    await page.locator('[type=password]').fill(password);
    await page.locator('button[type=submit]').click();
    step = signup ? 'signup redirect' : 'login redirect';
    await page.waitForURL(url => url.pathname === '/dashboard',{waitUntil:'domcontentloaded'});
    await page.locator('.workspace-shell').waitFor();
  };
  const nav = async tab => {
    await page.goto('/dashboard?tab='+tab,{waitUntil:'domcontentloaded'});
    await page.locator('.workspace-content').waitFor();
  };
  try {
    await login(true);
    const cookie = (await page.context().cookies()).find(c=>c.name==='__Host-namai_session');
    assert(cookie?.secure && cookie.httpOnly && cookie.sameSite === 'Lax');
    step = 'consent';
    await Promise.all([page.waitForResponse(r=>r.url().endsWith('/ai-consent') && r.ok()), button('Allow external AI processing').click()]);
    await button('Allow external AI processing').waitFor({state:'hidden'});
    step = 'upload';
    await nav('analyzer');
    await page.locator('input[type=file]').first().setInputFiles({name:'synthetic.pdf',mimeType:'application/pdf',buffer:makePdf('QA Candidate - Skills React TypeScript JavaScript. Education Computer Science. Projects Built a React dashboard using REST APIs.')});
    await page.getByText('Local heuristic',{exact:true}).first().waitFor({timeout:25000});
    step = 'match';
    await nav('matcher');
    await page.locator('textarea').first().fill('Frontend developer building React applications using TypeScript, tests and REST APIs.');
    await button('Run Job Comparison').click();
    await page.locator('[title="Save this comparison"]').waitFor({timeout:45000});
    page.on('dialog', dialog=>dialog.accept());
    await page.locator('[title="Save this comparison"]').click();
    await page.waitForResponse(r=>r.url().endsWith('/auth/data') && r.request().method()==='PUT' && r.request().postDataJSON()?.state?.savedJobMatches?.length === 1 && r.ok());
    step = 'chat';
    await button('Copilot').click();
    await page.locator('.copilot-composer input:enabled').waitFor();
    const input = page.locator('.copilot-composer input');
    await input.fill('Which skill from my resume should I practice?');
    const reply = page.waitForResponse(r=>r.url().endsWith('/chat'),{timeout:45000});
    await input.press('Enter');
    assert.equal((await reply).status(),200);
    step = 'roadmap';
    await nav('roadmap');
    await page.getByRole('tab',{name:'Roadmap',selected:true}).waitFor();
    step = 'responsive';
    await nav('overview');
    await page.locator('.overview-score').waitFor();
    for (const width of [360,390,768,1024,1440,1920]) {
      await page.setViewportSize({width,height:900});
      const overflow = await page.locator('.workspace-content').evaluate(el=>el.scrollWidth-el.clientWidth);
      console.log('overview',width,overflow);
      assert(overflow<=1);
    }
    const issues = [];
    for (const tab of ['analyzer','matcher','tracker','development','settings','builder','cover-letter','interview']) {
      step = 'responsive ' + tab;
      await nav(tab);
      await page.locator('.workspace-content > div:not([role=status])').first().waitFor();
      for (const width of [360,390,768,1024,1440,1920]) {
        await page.setViewportSize({width,height:900});
        const overflow = await page.locator('.workspace-content').evaluate(el=>el.scrollWidth-el.clientWidth);
        if (overflow > 1) issues.push([tab,width,overflow]);
      }
    }
    console.log('Additional overflow', JSON.stringify(issues));
    assert.equal(issues.length,0);
    step = 'logout';
    await button('Sign out').click();
    await page.locator('.workspace-shell').waitFor({state:'detached'});
    await page.evaluate(()=>localStorage.clear());
    step = 'login restore';
    await login(false);
    step = 'server saved comparison';
    const stored = await page.request.get('/api/auth/data');
    assert.equal((await stored.json()).state?.savedJobMatches?.length, 1);
    step = 'display saved comparison';
    await nav('matcher');
    await page.getByText('1 Saved',{exact:true}).waitFor();
    console.log('Chrome journey passed');
  } catch (error) {
    console.error('Browser step failed',step,error.name);
    throw error;
  } finally {
    try {
    const api = page.context().request;
    const me = await api.get('/api/auth/me',{timeout:5000});
    if (me.ok() && (await me.json()).user?.email === email) {
      const deleted = await api.delete('/api/auth/account',{data:{password},headers:{origin:process.env.FRONTEND_URL},timeout:10000});
      console.log('Synthetic cleanup',deleted.status());
    }
    } finally { await browser.close(); }
  }
};
