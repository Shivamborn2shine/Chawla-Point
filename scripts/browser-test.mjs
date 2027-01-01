/**
 * Walks the built site in real Chrome: npm run test:browser
 * Builds the site twice into qa/ (with and without a Google link) and uses a stand-in for the AI provider.
 * Add part of a test name to run only those: npm run test:browser -- layout
 * Set CHROME_PATH if Chrome is not at /usr/bin/google-chrome.
 */
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import axe from '@axe-core/playwright';
import { mockAi } from './mock-ai.mjs';

const AxeBuilder = axe.default ?? axe;
const LINK = 'https://g.page/r/TEST/review';
const vite = 'node_modules/vite/bin/vite.js';
mkdirSync('qa', { recursive: true });
const env = { ...process.env, GROQ_API_KEY: 'test', AI_BASE_URL: 'http://127.0.0.1:4399', AI_MODEL: 'mock' };
execFileSync('node', [vite, 'build', '--outDir', 'qa/plain'], { env: { ...env, VITE_GOOGLE_REVIEW_URL: '' }, stdio: 'ignore' });
execFileSync('node', [vite, 'build', '--outDir', 'qa/linked'], { env: { ...env, VITE_GOOGLE_REVIEW_URL: LINK }, stdio: 'ignore' });

/* Tests run side by side, so a failing or slow AI gets its own server instead of a shared switch. */
const ai = mockAi(4399), aiFail = mockAi(4398, 'fail'), aiSlow = mockAi(4397, 'slow');
const at = (port) => ({ ...env, AI_BASE_URL: `http://127.0.0.1:${port}` });
const kids = [['qa/plain', 4401, env], ['qa/linked', 4402, env], ['qa/plain', 4403, { ...env, GROQ_API_KEY: '' }], ['qa/plain', 4404, at(4398)], ['qa/plain', 4405, at(4397)]]
  .map(([dir, port, e]) => spawn('node', [vite, 'preview', '--outDir', dir, '--port', String(port), '--strictPort', '--bypass-lock'], { env: e, stdio: 'ignore' }));
const [PLAIN, LINKED, NOKEY, FAIL, SLOW] = [4401, 4402, 4403, 4404, 4405].map((p) => `http://localhost:${p}`);
for (const u of [PLAIN, LINKED, NOKEY, FAIL, SLOW]) for (let i = 0; i < 50; i++) { try { await fetch(u); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' });
let passed = 0;
const failed = [];
let ip = 0;
const queue = [];
const test = (name, fn, opt = {}) => { if (name.includes(process.argv[2] ?? '')) queue.push(() => run(name, fn, opt)); };
async function run(name, fn, opt) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-IN', extraHTTPHeaders: { 'x-forwarded-for': `10.1.0.${++ip}` }, ...opt });
  /* Every test but those about motion starts as a returning visitor, past the opening scene. */
  if (!/^(motion|opening)/.test(name)) await ctx.addInitScript(() => sessionStorage.setItem('dmp-intro', '1'));
  /* And past the pop-up, except where it is the subject. */
  if (!/^pop-up/.test(name)) await ctx.addInitScript(() => sessionStorage.setItem('dmp-ask', '1'));
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/status of (5|429)/.test(m.text())) errors.push(m.text()); });
  try {
    await fn(page, ctx);
    if (errors.length) throw new Error(`console: ${errors.join(' | ')}`);
    passed++;
    console.log('ok   ', name);
  } catch (e) {
    failed.push(name);
    console.log('FAIL ', name, '\n      ', String(e.message).split('\n').slice(0, 4).join('\n       '));
    await page.screenshot({ path: `qa/fail-${failed.length}.png` });
  }
  await ctx.close();
}
const must = (c, m) => { if (!c) throw new Error(m); };
const btn = (p, name) => p.getByRole('button', { name, exact: true });
const draft = (p) => p.getByLabel('Your review');
const noSideScroll = async (p, w) => must(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `sideways scroll ${w}`);
const head = (p, name) => p.getByRole('heading', { level: 1, name }).waitFor();
/** One tap on each step, from the first question to the draft. */
const toDraft = async (p, base = PLAIN, id = 'repair', mood = 'Mixed') => {
  await p.goto(`${base}/review?for=${id}`);
  await btn(p, mood).click();
  await p.locator('.chips').waitFor(); await btn(p, 'Skip').click();
  await p.locator('.answers').waitFor(); await btn(p, 'Yes').click();
  await p.locator('.aspects').waitFor(); await btn(p, 'Skip').click();
  await btn(p, 'Write my draft').click();
};
const skipTo = async (p, last) => { for (const sel of ['.moods', '.chips', '.answers', '.aspects']) { await p.locator(`.sheet ${sel}`).waitFor(); await btn(p, 'Skip').click(); } await p.locator(last).waitFor(); };

const kinds = [
  ['Bought a phone', 'Smartphone', 'Was it the phone you wanted?', 'Setup and billing'],
  ['Bought an accessory', 'Screen guard', 'Does it fit or work as it should?', 'Product quality'],
  ['Customized my phone', 'Printed cover', 'Did it match what you asked for?', 'Print and finish'],
  ['Got a repair', 'Battery', 'Is it working properly now?', 'Repair work'],
  ['Asked about something', 'Customization', 'Did you get the answer you needed?', 'Price information'],
  ['Just visited', 'Looking around', 'Did you find what you came for?', 'Cleanliness'],
];
for (const [i, [label, option, outcome, aspect]] of kinds.entries()) {
  test(`journey: ${label}`, async (p) => {
    await p.goto(`${PLAIN}/review`);
    await btn(p, ['Good', 'Mixed', 'Not good'][i % 3]).click();
    await btn(p, label).click();
    await btn(p, option).click();
    await btn(p, 'Next').click();
    await head(p, outcome);
    await btn(p, 'Yes').click();
    await p.getByRole('group', { name: aspect }).getByRole('button', { name: 'Could be better' }).click();
    await btn(p, 'Next').click();
    await btn(p, 'Write my draft').click();
    await draft(p).waitFor();
    const text = await draft(p).inputValue();
    must(/could be better/.test(text), `criticism missing: ${text}`);
    must((i % 3 === 2) === /overall was not good/.test(text), `overall wrong: ${text}`);
  });
}

test('empty answers ask for a detail, with no AI call', async (p) => {
  let calls = 0;
  p.on('request', (r) => { if (r.url().endsWith('/api/review')) calls++; });
  await p.goto(`${PLAIN}/review?for=visit`);
  await skipTo(p, '#note');
  await btn(p, 'Write my draft').click();
  await p.getByRole('alert').getByText('One small detail is missing').waitFor();
  must(calls === 0, 'the AI was called');
  await p.locator('#note').fill('Staff showed me three covers');
  must(!(await p.getByRole('alert').count()), 'the warning stayed');
  await btn(p, 'Write my draft').click();
  await draft(p).waitFor();
});

test('languages, length, regenerate, undo, edit', async (p) => {
  await toDraft(p);
  const first = await draft(p).inputValue();
  await btn(p, 'Try another version').click(); await draft(p).waitFor();
  must((await draft(p).inputValue()) !== first, 'same draft again');
  await btn(p, 'Bring back the last one').click();
  must((await draft(p).inputValue()) === first, 'undo lost the draft');
  await btn(p, 'हिन्दी').last().click(); await draft(p).waitFor();
  must(/[\u0900-\u097F]/.test(await draft(p).inputValue()), 'not Hindi');
  await btn(p, 'Hinglish').last().click(); await draft(p).waitFor();
  must(/^Yeh/.test(await draft(p).inputValue()), 'not Hinglish');
  await btn(p, 'Short').click(); await draft(p).waitFor();
  await draft(p).fill('My own words now');
  await p.reload();
  must((await draft(p).inputValue()) === 'My own words now', 'refresh lost the edit');
});

test('copy really copies the edited text', async (p) => {
  await toDraft(p);
  await draft(p).fill('Edited: screen fixed, a bit slow.');
  await btn(p, 'Copy review').click();
  await btn(p, 'Copied').waitFor();
  must((await p.evaluate(() => navigator.clipboard.readText())) === 'Edited: screen fixed, a bit slow.', 'clipboard differs');
  await draft(p).fill('Changed again');
  await btn(p, 'Copy review').waitFor();
}, { permissions: ['clipboard-read', 'clipboard-write'] });

test('blocked clipboard is reported, not hidden', async (p) => {
  await p.addInitScript(() => { document.execCommand = () => false; Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) } }); });
  await toDraft(p);
  await btn(p, 'Copy review').click();
  await p.getByText('Your browser blocked copying').waitFor();
  must(!(await btn(p, 'Copied').count()), 'claimed success');
});

test('Google link opens for good and bad reviews alike', async (p, ctx) => {
  await ctx.route('https://g.page/**', (r) => r.fulfill({ body: 'google' }));
  for (const mood of ['Good', 'Not good']) {
    await p.goto(`${LINKED}/review`);
    must((await p.getByRole('link', { name: 'Write directly on Google' }).getAttribute('href')) === LINK, 'direct link missing');
    await toDraft(p, LINKED, 'phone', mood);
    await btn(p, 'Copy and go to Google').click();
    await p.getByRole('dialog').getByText('Choose your own star rating').waitFor();
    must((await p.evaluate(() => navigator.clipboard.readText())).startsWith('Test draft'), 'not copied before opening');
    const [tab] = await Promise.all([ctx.waitForEvent('page'), p.getByRole('dialog').getByRole('link', { name: 'Open Google' }).click()]);
    must(tab.url() === LINK, tab.url());
    await tab.close();
    await p.evaluate(() => sessionStorage.clear());
  }
}, { permissions: ['clipboard-read', 'clipboard-write'] });

test('no Google link: says so, offers no fake link', async (p) => {
  await p.goto(`${PLAIN}/review`);
  await btn(p, 'Write directly on Google').click();
  await p.getByText('Google link not added yet').waitFor();
  await toDraft(p);
  await p.getByText('Google link not added yet').waitFor();
  must(!(await p.locator('a[href*="google"], a[href*="g.page"]').count()), 'found a Google link');
});

test('AI failure keeps the customer’s words and recovers', async (p) => {
  await p.goto(`${FAIL}/review?for=repair`);
  await skipTo(p, '#note');
  await p.locator('#note').fill('Battery changed, phone still heats up');
  await btn(p, 'Write my draft').click();
  await p.getByRole('alert').getByText('The assistant did not answer').waitFor();
  must((await draft(p).inputValue()) === 'Battery changed, phone still heats up', 'words lost');
  await p.getByRole('heading', { name: 'Write your review' }).waitFor();
  aiFail.state.mode = 'ok';
  await btn(p, 'Try the assistant again').click();
  await p.getByRole('heading', { name: 'Check it, change it' }).waitFor();
  must(!(await p.getByRole('alert').count()), 'the error stayed');
});

test('AI not set up: writing by hand still works', async (p) => {
  await toDraft(p, NOKEY);
  await p.getByText('The writing assistant is not available right now').waitFor();
  must(await btn(p, 'Copy review').isDisabled(), 'copy enabled with no text');
  await btn(p, 'Add these to my review').click();
  must(/Is it working properly now\? Yes/.test(await draft(p).inputValue()), 'answers not added');
  await draft(p).fill('Written by hand');
  must(await btn(p, 'Copy review').isEnabled(), 'copy still disabled');
});

test('slow AI: explains, and lets the customer leave', async (p) => {
  await toDraft(p, SLOW);
  await p.getByText('Taking longer than usual').waitFor({ timeout: 7000 });
  await btn(p, 'Write it myself').click();
  await draft(p).waitFor();
  await draft(p).fill('Mine');
  await p.waitForTimeout(2000);
  must((await draft(p).inputValue()) === 'Mine', 'a late draft replaced the customer’s text');
});

test('phone Back button walks back with answers kept', async (p) => {
  await p.goto(`${PLAIN}/review`);
  await btn(p, 'Mixed').click();
  await btn(p, 'Got a repair').click();
  await btn(p, 'Screen').click(); await btn(p, 'Next').click();
  await head(p, 'Is it working properly now?');
  await p.goBack();
  await head(p, 'What needed fixing?');
  must((await btn(p, 'Screen').getAttribute('aria-pressed')) === 'true', 'answer lost');
  await btn(p, 'Back').click();
  await head(p, 'What did you come in for?');
  await btn(p, 'Back').click();
  must((await btn(p, 'Mixed').getAttribute('aria-pressed')) === 'true', 'mood lost');
  /* Leaving and coming back offers to carry on. */
  await btn(p, 'Mixed').click(); await head(p, 'What needed fixing?');
  await p.goto(PLAIN);
  await p.getByRole('link', { name: 'Continue your review' }).click();
  await head(p, 'What needed fixing?');
});

test('pop-up: one question, same path for every answer, easy to close, once per visit', async (p) => {
  const pop = p.getByRole('dialog', { name: 'How was your visit?' });
  await p.goto(`${PLAIN}/review`);
  await p.waitForTimeout(2300);
  must(!(await pop.count()), 'it covers the review page');
  for (const [i, mood] of ['Good', 'Mixed', 'Not good'].entries()) {
    await p.evaluate(() => sessionStorage.clear());
    await p.goto(PLAIN);
    await pop.waitFor();
    if (!i) {
      const { violations } = await new AxeBuilder({ page: p }).analyze();
      must(!violations.length, violations.map((v) => `${v.id} ${v.nodes[0].target}`).join('; '));
      const sizes = await pop.locator('.moods button').evaluateAll((b) => b.map((x) => { const c = getComputedStyle(x); return [Math.round(x.offsetWidth), x.offsetHeight, c.backgroundColor, c.color].join(); }));
      must(new Set(sizes).size === 1, `answers look different: ${sizes.join(' | ')}`);
    }
    await pop.getByRole('button', { name: mood, exact: true }).click();
    await head(p, 'What did you come in for?');
    await p.getByText('Step 2 of 7').waitFor();
    await btn(p, 'Back').click();
    must((await btn(p, mood).getAttribute('aria-pressed')) === 'true', `${mood} not carried over`);
  }
  for (const close of [() => pop.getByRole('button', { name: 'Not now' }).click(), () => p.keyboard.press('Escape'), () => p.mouse.click(190, 60)]) {
    await p.evaluate(() => sessionStorage.clear());
    await p.goto(PLAIN);
    await pop.waitFor(); await p.waitForTimeout(600);
    await close();
    await pop.waitFor({ state: 'detached' });
  }
  await p.reload(); await p.waitForTimeout(2300);
  must(!(await pop.count()), 'it asks twice');
});

test('coming soon modules, every link, unknown page', async (p) => {
  await p.goto(`${PLAIN}/next`);
  must((await p.locator('.tape').count()) === 7, 'not seven');
  must(!(await p.locator('.trays a, .trays button').count()), 'a coming soon module is clickable');
  const hrefs = new Set();
  for (const from of ['/', '/next', '/shop', '/privacy']) { await p.goto(PLAIN + from); for (const h of await p.locator('a[href^="/"]').evaluateAll((a) => a.map((x) => x.getAttribute('href')))) hrefs.add(h); }
  must(hrefs.size >= 11, `only ${hrefs.size} links`);
  for (const h of hrefs) {
    await p.goto(PLAIN + h);
    must(!(await p.getByText('This page does not exist').count()), `dead link ${h}`);
  }
  await p.goto(`${PLAIN}/nope`);
  await p.getByText('This page does not exist').waitFor();
});

test('opening scene: skippable, once per visit, never on the review page', async (p) => {
  await p.goto(`${PLAIN}/review`);
  must(!(await p.locator('.intro').count()), 'it delays a QR scan');
  await p.goto(PLAIN);
  await p.locator('.intro').getByRole('button', { name: 'Skip' }).click();
  await p.locator('.intro').waitFor({ state: 'detached' });
  await p.getByRole('link', { name: 'Got a repair' }).click();
  await head(p, 'How was your visit?');
  await btn(p, 'Good').click();
  await head(p, 'What needed fixing?');
  await p.goto(PLAIN);
  must(!(await p.locator('.intro').count()), 'it plays twice');
});

test('motion: the phone opens, and reduced motion shows everything at once', async (p, ctx) => {
  const gap = () => p.evaluate(() => { const y = (i) => document.querySelectorAll('.hero-art .layer')[i].getBoundingClientRect().top; return y(0) - y(3); });
  await p.goto(PLAIN);
  await p.locator('.intro').waitFor();
  await p.locator('.intro').waitFor({ state: 'detached' });
  await p.waitForTimeout(1800);
  const opened = await gap();
  await p.locator('.hero-art .stack').click({ position: { x: 90, y: 90 } }); await p.waitForTimeout(1200);
  must((await gap()) < opened * 0.5, 'a tap did not close the phone');
  const calm = await ctx.newPage();
  await calm.emulateMedia({ reducedMotion: 'reduce' });
  await calm.goto(PLAIN);
  await calm.locator('.layer').first().waitFor();
  must(!(await calm.evaluate(() => document.getAnimations().length)), 'something still moves');
  must(await calm.evaluate(() => [...document.querySelectorAll('.tiles li, .layer')].every((e) => getComputedStyle(e).opacity === '1')), 'something is hidden');
});

/* Layout: smallest Android, common Android, iPhone, tablet, laptop. Every screen, in all three languages at the narrowest. */
for (const [name, width, height] of [['android-s', 320, 640], ['android', 360, 800], ['iphone', 393, 852], ['tablet', 820, 1180], ['desktop', 1440, 900]]) {
  test(`layout and accessibility: ${name}`, async (p) => {
    const check = async (screen) => {
      if (screen.startsWith('next')) for (const tray of await p.locator('.tray').all()) await tray.scrollIntoViewIfNeeded();
      await p.waitForTimeout(1300);
      await p.evaluate(() => scrollTo(0, 0));
      await noSideScroll(p, `${screen} ${width}`);
      const small = await p.locator('button:visible, a.btn:visible').evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().height < 44).map((e) => e.textContent));
      must(!small.length, `small targets on ${screen}: ${small}`);
      const { violations } = await new AxeBuilder({ page: p }).analyze();
      must(!violations.length, `${screen}: ${violations.map((v) => `${v.id} ${v.nodes[0].target}`).join('; ')}`);
      await p.screenshot({ path: `qa/${name}-${screen}.png`, fullPage: true });
    };
    for (const [short, code] of width === 320 ? [['English', 'en'], ['Hinglish', 'hl'], ['हिन्दी', 'hi']] : [['English', 'en']]) {
      await p.goto(PLAIN);
      await p.locator('.langs').getByRole('button', { name: short }).click();
      await check(`home-${code}`);
      for (const x of ['next', 'shop', 'privacy']) { await p.goto(`${PLAIN}/${x}`); await check(`${x}-${code}`); }
      await p.evaluate(() => sessionStorage.removeItem('dmp-review'));
      await p.goto(`${LINKED}/review`);
      await p.evaluate(() => sessionStorage.removeItem('dmp-review'));
      await p.goto(`${LINKED}/review`);
      await p.locator('.langs').getByRole('button', { name: short }).click();
      await check(`mood-${code}`);
      await p.locator('.moods button').nth(1).click(); await p.locator('.tiles').waitFor(); await check(`pick-${code}`);
      await p.locator('.tiles button').nth(3).click(); await p.locator('.chips').waitFor(); await check(`what-${code}`);
      await p.locator('.actions .btn').click(); await p.locator('.answers').waitFor(); await check(`outcome-${code}`);
      await p.locator('.answers button').first().click(); await p.locator('.aspects').waitFor();
      await p.locator('.aspects .bad').nth(2).click(); await check(`points-${code}`);
      await p.locator('.actions .btn').click(); await p.locator('#note').waitFor(); await check(`words-${code}`);
      await p.locator('.actions .btn').click(); await p.locator('#review').waitFor(); await check(`draft-${code}`);
      await p.locator('.actions .btn').click(); await p.getByRole('dialog').waitFor(); await check(`copied-${code}`);
    }
  }, { viewport: { width, height }, hasTouch: width < 900, permissions: ['clipboard-read', 'clipboard-write'] });
}

const worker = async () => { for (let next; (next = queue.shift());) await next(); };
await Promise.all([worker(), worker(), worker()]);
await browser.close();
kids.forEach((k) => k.kill());
for (const x of [ai, aiFail, aiSlow]) x.close();
console.log(`\n${passed} passed, ${failed.length} failed`);
process.exit(failed.length ? 1 : 0);
