/*
 * Signing in, staying signed in, and signing out, against a pretend server.
 *
 * The smoke test runs with no backend at all, so everything between the app and
 * the real one was only ever tested by sellers. That is where these lived:
 *
 *   · a phone with no signal was told nobody was signed in, and the seller was
 *     thrown to a password screen that could not work either
 *   · a new seller chose a password and landed back on the same empty form, as
 *     if it had not been saved
 *   · signing out of a shared tablet with no signal did not sign out
 *   · an app opened with no signal wrote its old XP over the bigger number the
 *     same seller had earned on another phone
 *   · a sign-in that broke half way let the next person in, with the last one's
 *     progress and journal on their account
 *   · the first opening after an update moved one seller's journal to another
 *   · a list that arrived late put one seller's lessons on the next one's account
 *   · a new phone's zeros replaced the good backup they were meant to come from
 *   · a check-in on a second phone turned a streak of 41 into 1, everywhere
 *
 * And the daily reminder, which has to follow the seller and not the phone.
 *
 * This drives the PRODUCTION build, with every request to the database answered
 * here, inside the browser. Nothing leaves the machine: anything that is not this
 * page or the pretend server is refused, and the run fails if one was tried.
 *
 *   npm run build && npm run test:session
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = process.env.ZL_DIST || join(ROOT, 'dist');
const DB = readFileSync(join(ROOT, 'src/backend/supabaseClient.ts'), 'utf8').match(/SUPABASE_URL = '([^']+)'/)[1];
const SESSION_KEY = `sb-${new URL(DB).hostname.split('.')[0]}-auth-token`;

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
/** The background worker one phone gets instead of the one in the build. By cookie,
    because the other phones in here are at it at the same time. */
let oneWorker = null;
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  try {
    const mine = path === '/sw.js' && /one-worker/.test(req.headers.cookie || '') && oneWorker;
    const body = mine || await readFile(join(DIST, path === '/' ? 'index.html' : path));
    res.writeHead(200, { 'content-type': TYPES[extname(path)] || (path === '/' ? 'text/html' : 'application/octet-stream') }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const person = (id, username, name, role, location, extra = {}) => ({
  id, username, name, role, location, manager_id: null, must_change_password: false, created_at: '2026-09-01T09:00:00Z', ...extra,
});

/** One phone and one pretend server. */
async function phone(profiles, { push = false } = {}) {
  const srv = { profiles, pushKey: null, reminders: {}, up: true, delay: 0, revoked: false, calls: [], outside: [], stats: [], progress: [], backups: {}, rule: null };
  const browser = await chromium.launch({
    /* The small browser Playwright uses by default always says notifications are
       refused, whatever it was given. The full one is installed next to it. */
    ...(process.env.ZL_CHROME ? { executablePath: process.env.ZL_CHROME } : push ? { channel: 'chromium' } : {}),
    /* Belt and braces: with no proxy and no DNS, a request the route below somehow
       missed has nowhere to go. */
    args: ['--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'],
  });
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    serviceWorkers: push ? 'allow' : 'block',
    ...(push ? { permissions: ['notifications'] } : {}),
  });
  const session = (p) => ({
    access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: p.id, exp: Math.floor(Date.now() / 1000) + 3600 })}.x`,
    token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600,
    refresh_token: 'r-' + p.id, user: { id: p.id, aud: 'authenticated', role: 'authenticated', email: p.username + '@zerolines.local' },
  });
  await ctx.route('**/*', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === BASE || url.protocol === 'data:' || url.protocol === 'blob:') return route.continue();
    if (url.origin !== DB) { srv.outside.push(url.origin); return route.abort(); }
    /** One request going wrong while the rest work: { delay, fail, status, html }. */
    const rule = req.method() === 'OPTIONS' ? null : srv.rule?.(url, req);
    const delay = rule?.delay ?? srv.delay;
    if (delay) await new Promise((r) => setTimeout(r, delay));
    if (!srv.up || rule?.fail) return route.abort('internetdisconnected').catch(() => {});
    const say = (status, body, headers = {}) => route.fulfill({
      status, body: body === undefined ? '' : JSON.stringify(body),
      headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', ...headers },
    }).catch(() => {});
    if (req.method() === 'OPTIONS') return say(200);
    srv.calls.push(`${req.method()} ${url.pathname}${url.search}`);
    if (rule?.html) return say(rule.html, 'Please accept the wifi terms', { 'content-type': 'text/html' });
    if (rule?.status) return say(rule.status, { message: 'having a bad minute' });
    const data = (() => { try { return req.postDataJSON(); } catch { return null; } })();
    const bearer = (() => { try { return JSON.parse(Buffer.from((req.headers().authorization || '').split('.')[1], 'base64url')).sub; } catch { return null; } })();
    if (url.pathname === '/auth/v1/token') {
      if (url.searchParams.get('grant_type') === 'password') {
        const p = srv.profiles.find((x) => x.username + '@zerolines.local' === data.email);
        return p ? say(200, session(p)) : say(400, { code: 'invalid_credentials', message: 'Invalid login credentials' });
      }
      const p = srv.profiles.find((x) => 'r-' + x.id === data.refresh_token);
      return p && !srv.revoked ? say(200, session(p)) : say(400, { code: 'refresh_token_not_found', message: 'Invalid Refresh Token' });
    }
    if (url.pathname === '/auth/v1/user') {
      const p = srv.profiles.find((x) => x.id === bearer);
      return p ? say(200, session(p).user) : say(403, { code: 'user_not_found', message: 'User from sub claim in JWT does not exist' });
    }
    if (url.pathname === '/auth/v1/logout') return say(204);
    if (url.pathname === '/rest/v1/rpc/set_own_password') {
      const p = srv.profiles.find((x) => x.id === bearer);
      if (p) p.must_change_password = false;
      return say(200, null);
    }
    // Before supabase/reminders.sql has been run, the real one has no such function.
    if (/push_key|_reminder$/.test(url.pathname)) {
      if (!srv.pushKey) return say(404, { code: 'PGRST202', message: 'Could not find the function' });
      if (!bearer) return say(401, { code: '42501', message: 'permission denied' });
      if (url.pathname.endsWith('push_key')) return say(200, srv.pushKey);
      if (url.pathname.endsWith('save_reminder')) srv.reminders[data.p_endpoint] = { who: bearer, hour: data.p_hour };
      else if (srv.reminders[data.p_endpoint]?.who === bearer) delete srv.reminders[data.p_endpoint];
      return say(200, null);
    }
    if (url.pathname === '/rest/v1/profiles' && req.method() === 'GET') {
      let rows = srv.profiles;
      for (const [k, v] of url.searchParams) if (v.startsWith('eq.')) rows = rows.filter((r) => String(r[k]) === v.slice(3));
      return (req.headers().accept || '').includes('pgrst.object') ? (rows[0] ? say(200, rows[0]) : say(406, { code: 'PGRST116', message: 'no rows', details: '0 rows' })) : say(200, rows);
    }
    // As the real one: a stranger gets "no rows", and nobody writes for anybody else.
    const mine = (row) => url.searchParams.get('user_id') === null || url.searchParams.get('user_id') === 'eq.' + row.user_id;
    if (url.pathname === '/rest/v1/stats') {
      if (req.method() === 'GET') return srv.statsDown ? say(500, { message: 'down' }) : say(200, bearer ? srv.stats.filter(mine) : []);
      if (data.user_id !== bearer) return say(403, { code: '42501', message: 'row-level security' });
      const held = srv.stats.find((x) => x.user_id === bearer);
      if (req.method() === 'PATCH') {
        const upTo = Number(url.searchParams.get('xp')?.replace('lte.', '') ?? Infinity);
        if (!held || held.xp > upTo) return say(200, []);
        return say(200, [Object.assign(held, data)]);
      }
      if (held && (req.headers().prefer || '').includes('ignore-duplicates')) return say(200, []);
      if (held) Object.assign(held, data); else srv.stats.push({ ...data });
      return say(201, [data]);
    }
    if (url.pathname === '/rest/v1/progress') {
      if (req.method() === 'GET') return say(200, bearer ? srv.progress.filter(mine) : []);
      if (data.user_id !== bearer) return say(403, { code: '42501', message: 'row-level security' });
      srv.progress.push(data);
      return say(201, []);
    }
    if (url.pathname === '/rest/v1/device_backups') {
      if (req.method() === 'GET') return say(200, bearer && srv.backups[bearer] && mine({ user_id: bearer }) ? [{ data: srv.backups[bearer] }] : []);
      if (data.user_id !== bearer) return say(403, { code: '42501', message: 'row-level security' });
      srv.backups[bearer] = data.data;
      return say(201, []);
    }
    return req.method() === 'GET' ? say(200, []) : say(201, []);
  });
  const page = await ctx.newPage();
  const at = () => page.evaluate(() => location.hash);
  /** Until the address settles on something that starts with `want`. */
  const lands = async (want, ms = 6000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) { if ((await at()).startsWith(want)) return true; await page.waitForTimeout(50); }
    return false;
  };
  const signIn = async (username, { stay = false } = {}) => {
    if (!stay) await page.goto(BASE + '/#/auth');
    await page.evaluate(() => localStorage.setItem('zl_language', 'en'));
    const skip = page.getByText(/^Sign in$|Iniciar sesión/i).first();
    if (await page.locator('input').count() < 2) { await skip.waitFor({ timeout: 8000 }).catch(() => {}); await skip.click().catch(() => {}); }
    await page.locator('input').nth(1).waitFor({ timeout: 8000 });
    await page.locator('input').nth(0).fill(username);
    await page.locator('input').nth(1).fill('whatever-it-is');
    await page.locator('button').filter({ hasText: /sign in|entrar/i }).last().click();
  };
  /** Close the app and open it again from the icon. */
  const reopen = async (hash = '#/home') => { await page.goto('about:blank'); await page.goto(BASE + '/' + hash, { waitUntil: 'commit' }); };
  const signOut = async () => {
    await page.goto(BASE + '/#/settings');
    const b = page.getByRole('button', { name: /sign out|log out/i }).first();
    await b.waitFor({ timeout: 8000 });
    await b.click();
    const sure = page.getByRole('button', { name: /sign out|log out/i }).last();
    if (!(await at()).startsWith('#/auth')) await sure.click({ timeout: 1500 }).catch(() => {});
    return lands('#/auth');
  };
  const held = (key) => page.evaluate((k) => localStorage.getItem(k), key);
  const online = () => page.evaluate(() => window.dispatchEvent(new Event('online')));
  /** Five clean lines to the customer of the day: 30 XP. */
  const sell = async () => {
    for (let i = 0; i < 5; i++) {
      await page.locator('[data-move="100"]').click({ timeout: 8000 });
      await page.waitForTimeout(500);
      await page.locator('[role="status"] button.btn-primary.w-full').click({ timeout: 8000 });
      await page.waitForTimeout(300);
    }
  };
  return { srv, ctx, page, at, lands, signIn, signOut, reopen, held, online, sell, close: async () => { await browser.close(); return srv.outside; } };
}

const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? '  ok  ' : '  FAIL'} ${name}${ok || !detail ? '' : `  (${detail})`}`); };
const SELLER = () => person('11111111-1111-4111-8111-111111111111', 'testseller', 'Test Seller', 'employee', 'gibraltar');

async function newSeller() {
  const p = await phone([{ ...SELLER(), must_change_password: true }]);
  p.srv.delay = 300;
  await p.signIn('testseller');
  check('a new seller is asked to choose a password', await p.lands('#/set-password'));
  const boxes = p.page.locator('form input:not([hidden])');
  await p.page.waitForTimeout(600);
  await boxes.nth(0).fill('a-new-password', { timeout: 5000 });
  await boxes.nth(1).fill('a-new-password', { timeout: 5000 });
  await p.page.locator('form button[type=submit]').click({ timeout: 5000 });
  await p.page.waitForTimeout(3000);
  if (process.env.ZL_SHOT) await p.page.screenshot({ path: process.env.ZL_SHOT });
  check('and lands on Home, not back on the same form', (await p.at()).startsWith('#/home'), await p.at());
  return p.close();
}

async function reopening() {
  const p = await phone([SELLER()]);
  await p.signIn('testseller');
  check('signs in', await p.lands('#/home'));
  await p.page.waitForTimeout(800);

  p.srv.delay = 5000;
  let t = Date.now();
  await p.reopen();
  const seen = await p.page.getByText('Test', { exact: true }).first().waitFor({ timeout: 4000 }).then(() => true, () => false);
  check('opens straight away while the server takes five seconds', seen, `${Date.now() - t} ms, at ${await p.at()}`);
  p.srv.delay = 0;

  p.srv.up = false;
  await p.reopen();
  await p.page.waitForTimeout(2500);
  check('stays signed in with no signal', (await p.at()).startsWith('#/home'), await p.at());

  await p.page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.expires_at = 1; localStorage.setItem(k, JSON.stringify(s)); }, SESSION_KEY);
  await p.reopen();
  await p.page.waitForTimeout(9500); // past the point where the app stops waiting
  check('and the next day, with the session gone stale', (await p.at()).startsWith('#/home'), await p.at());

  p.srv.profiles[0].name = 'Renamed Seller';
  p.srv.up = true;
  await p.page.evaluate(() => window.dispatchEvent(new Event('online')));
  check('catches up when the signal returns', await p.page.getByText('Renamed', { exact: true }).first().waitFor({ timeout: 40000 }).then(() => true, () => false));
  return p.close();
}

async function shownTheDoor() {
  const p = await phone([SELLER()]);
  await p.signIn('testseller');
  await p.lands('#/home');
  await p.page.waitForTimeout(500);
  p.srv.profiles.length = 0;
  await p.reopen();
  check('a deleted account is signed out', await p.lands('#/auth'), await p.at());
  p.srv.profiles.push(SELLER());
  await p.signIn('testseller');
  await p.lands('#/home');
  await p.page.waitForTimeout(500);
  const goStale = () => p.page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.expires_at = 1; localStorage.setItem(k, JSON.stringify(s)); }, SESSION_KEY);
  await goStale();
  p.srv.rule = (url) => (url.searchParams.get('grant_type') === 'refresh_token' ? { status: 500 } : null);
  await p.reopen();
  await p.page.waitForTimeout(2500);
  p.srv.rule = null;
  await p.page.waitForTimeout(5000);
  check('a server having a bad minute signs nobody out', (await p.at()).startsWith('#/home') && !!(await p.held(SESSION_KEY)), await p.at());
  await goStale();
  p.srv.rule = (url) => (url.searchParams.get('grant_type') === 'refresh_token' ? { html: 403 } : null);
  await p.reopen();
  await p.page.waitForTimeout(2500);
  p.srv.rule = null;
  check('nor does a wifi page that gets in the way', (await p.at()).startsWith('#/home') && !!(await p.held(SESSION_KEY)), await p.at());
  p.srv.revoked = true;
  await goStale();
  await p.reopen();
  check('a session ended by the server is signed out', await p.lands('#/auth', 10000), await p.at());
  return p.close();
}

async function signingOut() {
  const p = await phone([SELLER()]);
  await p.signIn('testseller');
  await p.lands('#/home');
  await p.page.waitForTimeout(500);
  check('signs out', await p.signOut(), await p.at());
  await p.page.waitForTimeout(1500);
  const call = p.srv.calls.find((c) => c.includes('/auth/v1/logout')) || 'no call';
  check('on this phone only, not on every phone they own', call.includes('scope=local'), call);
  await p.reopen();
  check('and is still signed out next time', await p.lands('#/auth'), await p.at());

  await p.signIn('testseller');
  await p.lands('#/home');
  await p.page.waitForTimeout(500);
  await p.page.goto(BASE + '/#/settings');
  await p.page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.expires_at = 1; localStorage.setItem(k, JSON.stringify(s)); }, SESSION_KEY);
  p.srv.up = false;
  await p.signOut();
  await p.reopen(); // the tablet is closed at once
  await p.page.waitForTimeout(1000);
  p.srv.up = true;
  await p.reopen();
  await p.page.waitForTimeout(3000);
  check('signing out with no signal really signs out', !(await p.at()).startsWith('#/home'), await p.at());
  return p.close();
}

async function theOwner() {
  const boss = person('22222222-2222-4222-8222-222222222222', 'testowner', 'Test Owner', 'admin', null);
  const other = person('33333333-3333-4333-8333-333333333333', 'testmanager', 'Test Manager', 'manager', 'andorra');
  const p = await phone([boss, other, SELLER(),
    person('44444444-4444-4444-8444-444444444444', 'andorraone', 'Andorra One', 'employee', 'andorra'),
    person('55555555-5555-4555-8555-555555555555', 'managedtwo', 'Managed Two', 'employee', 'andorra', { manager_id: other.id })]);
  await p.signIn('testowner');
  await p.lands('#/home', 9000);
  await p.page.goto(BASE + '/#/manager');
  // Waits for the list as a person would. On a slow phone with a bad signal it takes
  // nearly five seconds, and a look at two and a half once called that a missing team.
  const all = ['Test Seller', 'Andorra One', 'Managed Two'];
  await p.page.waitForFunction((names) => names.every((n) => document.body.innerText.includes(n)), all, { timeout: 15000 }).catch(() => {});
  const text = await p.page.evaluate(() => document.body.innerText);
  const missing = all.filter((n) => !text.includes(n));
  check('the owner sees every seller in both shops', !missing.length, `missing ${missing.join(', ')}; at ${await p.at()}`);

  // Half an answer must not turn into "none of these people ever started".
  check('and who has never been in', /Get them in/.test(text) && /never started/i.test(text));
  p.srv.statsDown = true;
  await p.page.goto(BASE + '/#/home');
  await p.page.goto(BASE + '/#/manager');
  const again = p.page.getByRole('button', { name: 'Try again' });
  const said = await again.waitFor({ timeout: 15000 }).then(() => true, () => false);
  const guessed = await p.page.getByText('Get them in').count();
  p.srv.statsDown = false;
  if (said) await again.click();
  const back = await p.page.getByText('Get them in').first().waitFor({ timeout: 15000 }).then(() => true, () => false);
  check('and is told when it did not load, not given a wrong list', said && !guessed && back, `said ${said}, guessed ${guessed}, back ${back}`);
  return p.close();
}

const ANNA = () => person('aaaaaaaa-1111-4111-8111-111111111111', 'anna', 'Anna Alpha', 'employee', 'gibraltar');
const BRUNO = () => person('bbbbbbbb-1111-4111-8111-111111111111', 'bruno', 'Bruno Beta', 'employee', 'gibraltar');
const diaryOf = (name) => JSON.stringify([{ id: name, date: '2026-12-01', type: 'stop', outcome: 'walked', note: `private to ${name}`, timestamp: Date.UTC(2026, 11, 1) }]);

const row = (id, xp, extra = {}) => ({ user_id: id, xp, current_streak: 3, best_streak: 9, last_active_date: null, lessons_done: 0, quizzes_passed: 0, ...extra });

async function anotherPhone() {
  const me = SELLER();
  const p = await phone([me]);
  p.srv.stats.push(row(me.id, 2000));
  await p.signIn('testseller');
  await p.lands('#/home');
  await p.page.waitForFunction(() => localStorage.getItem('zl_xp') === '2000', null, { timeout: 8000 }).catch(() => {});

  // They earn 600 more on their own phone, then open this one in the back room.
  p.srv.stats[0].xp = 2600;
  p.srv.up = false;
  await p.reopen();
  await p.page.waitForTimeout(9500); // the library asks four times before it gives up
  p.srv.up = true;
  await p.online();
  await p.page.waitForFunction(() => localStorage.getItem('zl_xp') === '2600', null, { timeout: 25000 }).catch(() => {});
  check('opening with no signal never costs XP earned on another phone', p.srv.stats[0].xp === 2600 && (await p.held('zl_xp')) === '2600', `server ${p.srv.stats[0].xp}, phone ${await p.held('zl_xp')}`);

  // Both open at once: the other one is ahead when this one writes.
  p.srv.stats[0].xp = 3000;
  await p.page.goto(BASE + '/#/customer');
  await p.sell();
  await p.page.waitForTimeout(3000);
  check('nor does playing on two phones at once', p.srv.stats[0].xp >= 3000, `server ${p.srv.stats[0].xp}`);
  return p.close();
}

async function sharedTablet() {
  const anna = ANNA();
  const bruno = BRUNO();
  const p = await phone([anna, bruno]);
  p.srv.stats.push(row(anna.id, 1500), row(bruno.id, 40));
  const xpIs = (n) => p.page.waitForFunction((x) => localStorage.getItem('zl_xp') === x, String(n), { timeout: 8000 }).then(() => true, () => false);
  await p.signIn('anna');
  await p.lands('#/home');
  await xpIs(1500);
  await p.page.evaluate((d) => localStorage.setItem('zl_street_tracker', d), diaryOf('anna'));

  p.srv.up = false;
  await p.reopen();
  await p.page.waitForTimeout(1500);
  await p.signOut();
  await p.page.waitForTimeout(800);
  await p.signIn('bruno', { stay: true });
  await p.page.waitForTimeout(1500);
  p.srv.up = true;
  await p.online();
  await p.page.waitForTimeout(4000);
  check('the last seller does not come back by themselves', (await p.at()).startsWith('#/auth'), await p.at());

  p.srv.rule = (url) => (url.pathname === '/rest/v1/profiles' ? { fail: true } : null);
  await p.signIn('bruno');
  await p.page.getByText(/cannot reach the server/i).waitFor({ timeout: 20000 }).catch(() => {});
  p.srv.rule = null;
  await p.reopen();
  await p.page.waitForTimeout(2500);
  check('a sign-in that broke half way lets nobody in', (await p.at()).startsWith('#/auth'), await p.at());

  await p.signIn('bruno');
  await p.lands('#/home');
  const his = await xpIs(40);
  await p.page.waitForTimeout(2500);
  const journal = (await p.held('zl_street_tracker')) || '';
  check('and nobody gets the last one\'s XP or journal', his && !journal.includes('private to anna') && p.srv.stats[1].xp === 40, `phone ${await p.held('zl_xp')}, server ${p.srv.stats[1].xp}`);

  // Bruno's sign-out is still on its way when Anna is already in.
  p.srv.rule = (url) => (url.pathname === '/auth/v1/logout' ? { delay: 4000 } : null);
  await p.signOut();
  await p.signIn('anna', { stay: true });
  const inNow = await p.lands('#/home');
  await p.page.waitForTimeout(5500);
  const whose = JSON.parse((await p.held(SESSION_KEY)) || '{}').user?.id;
  check('a slow sign-out does not sign out the next seller', inNow && whose === anna.id, `in ${inNow}, session ${whose}`);
  check('who has their own journal back', ((await p.held('zl_street_tracker')) || '').includes('private to anna'));
  return p.close();
}

async function theLink() {
  const fresh = { ...SELLER(), must_change_password: true };
  const p = await phone([fresh]);
  await p.page.goto(BASE + '/#/auth');
  const link = await p.page.evaluate(() => {
    const n = new Date();
    const day = Math.round((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - Date.UTC(2026, 11, 23)) / 864e5) + 1;
    return `#/customer?d=${day}&vs=100&by=Tom&t=zzzz`;
  });
  await p.reopen(link);
  await p.lands('#/auth');
  await p.page.evaluate(() => localStorage.setItem('zl_language', 'en'));
  await p.signIn('testseller', { stay: true });
  await p.lands('#/set-password');
  const boxes = p.page.locator('form input:not([hidden])');
  await p.page.waitForTimeout(600);
  await boxes.nth(0).fill('a-new-password', { timeout: 5000 });
  await boxes.nth(1).fill('a-new-password', { timeout: 5000 });
  await p.page.locator('form button[type=submit]').click({ timeout: 5000 });
  const there = await p.lands('#/customer');
  const tom = await p.page.getByText(/Tom/).first().waitFor({ timeout: 5000 }).then(() => true, () => false);
  check('a colleague\'s link survives signing in and choosing a password', there && tom, `at ${await p.at()}, Tom ${tom}`);
  await p.sell();
  const saved = async () => { for (let i = 0; i < 40; i++) { if (p.srv.stats[0]?.xp === 30) return true; await p.page.waitForTimeout(200); } return false; };
  check('and what they earn from it reaches the server', await saved(), JSON.stringify(p.srv.stats));

  await p.signOut();
  fresh.must_change_password = false;
  await p.signIn('testseller', { stay: true });
  check('signing out does not leave the next seller on the last one\'s screen', await p.lands('#/home'), await p.at());
  return p.close();
}

/** What build 64 could leave on a tablet: Bruno let in by half a sign-in, Anna's name still on the label. */
async function firstOpeningAfterAnUpdate() {
  const anna = ANNA();
  const bruno = BRUNO();
  const p = await phone([anna, bruno]);
  p.srv.stats.push(row(anna.id, 1500), row(bruno.id, 40));
  await p.signIn('bruno');
  await p.lands('#/home');
  await p.page.waitForTimeout(1500);
  await p.page.goto('about:blank');
  await p.page.goto(BASE + '/asset-manifest.json');
  await p.page.evaluate(([label, d]) => {
    localStorage.removeItem('zl_session_user');
    localStorage.setItem('zl_last_user_id', label);
    localStorage.setItem('zl_street_tracker', d);
  }, [anna.id, diaryOf('bruno')]);

  await p.reopen();
  await p.lands('#/home');
  await p.page.waitForTimeout(1500);
  check('the first opening after an update keeps their journal', ((await p.held('zl_street_tracker')) || '').includes('private to bruno') && (await p.held('zl_xp')) === '40', `xp ${await p.held('zl_xp')}`);
  await p.signOut();
  await p.signIn('anna', { stay: true });
  await p.lands('#/home');
  await p.page.waitForTimeout(1500);
  const hers = (await p.held('zl_street_tracker')) || '';
  check('and does not hand it to whoever had the tablet before', !hers.includes('private to bruno') && (await p.held('zl_xp')) === '1500', `xp ${await p.held('zl_xp')}`);
  await p.signOut();
  await p.signIn('bruno', { stay: true });
  await p.lands('#/home');
  await p.page.waitForTimeout(800);
  check('who still finds it there the next day', ((await p.held('zl_street_tracker')) || '').includes('private to bruno'));
  return p.close();
}

async function lateAnswers() {
  const anna = ANNA();
  const bruno = BRUNO();
  const p = await phone([anna, bruno]);
  p.srv.stats.push(row(anna.id, 1500), row(bruno.id, 40));
  for (const id of ['stop-1', 'stop-2']) p.srv.progress.push({ user_id: anna.id, lesson_id: id });
  await p.signIn('anna');
  await p.lands('#/home');
  await p.page.waitForTimeout(1200);
  p.srv.rule = (url, req) => (req.method() === 'GET' && url.pathname === '/rest/v1/progress' && url.search.includes(anna.id) ? { delay: 5000 } : null);
  await p.reopen();
  await p.page.waitForTimeout(1200);
  await p.signOut();
  await p.signIn('bruno', { stay: true });
  await p.lands('#/home');
  await p.page.waitForTimeout(5500);
  p.srv.rule = null;
  await p.reopen();
  await p.page.waitForTimeout(2500);
  const his = p.srv.progress.filter((x) => x.user_id === bruno.id);
  check('a late lesson list does not land on the next seller', !his.length && !((await p.held('zl_lesson_progress')) || '').includes('stop-1'), `${his.length} on the server`);

  // The same phone, open twice.
  await p.page.evaluate((d) => localStorage.setItem('zl_street_tracker', d), diaryOf('bruno'));
  const old = await p.ctx.newPage();
  await old.goto(BASE + '/#/street-tracker');
  await old.waitForTimeout(1500);
  await p.signOut();
  await p.signIn('anna', { stay: true });
  await p.lands('#/home');
  await old.waitForTimeout(800);
  await old.getByRole('button').filter({ hasText: /^Stop/i }).first().click({ timeout: 2000 }).catch(() => {});
  await old.waitForTimeout(500);
  const hers = (await p.held('zl_street_tracker')) || '';
  check('an old tab does not write one journal into another', !hers.includes('private to bruno') && !(await old.evaluate(() => document.body.innerText)).includes('Bruno'));
  return p.close();
}

async function aNewPhone() {
  const me = SELLER();
  const p = await phone([me]);
  const today = new Date().toLocaleDateString('en-CA');
  const streak = JSON.stringify({ currentStreak: 41, lastCountedDate: today });
  const cards = JSON.stringify({ progress: {}, reviewLog: [], totalReviews: 812, lastStudyDate: today, currentStreak: 19 });
  p.srv.stats.push(row(me.id, 2000));
  p.srv.backups[me.id] = { zl_daily_streak: streak, zl_flashcard_state: cards };
  const backup = () => p.srv.backups[me.id];
  p.srv.rule = (url, req) => (req.method() === 'GET' && url.pathname === '/rest/v1/device_backups' ? { delay: 4600 } : null);
  await p.signIn('testseller');
  await p.lands('#/home', 9000);
  p.srv.rule = null;
  await p.page.waitForTimeout(6500); // the first backup goes up after five seconds
  check('a new phone does not empty the backup', backup().zl_daily_streak === streak && backup().zl_flashcard_state === cards, backup().zl_daily_streak);
  await p.reopen();
  await p.page.waitForTimeout(1500);
  const mine = async () => `${JSON.parse((await p.held('zl_daily_streak')) || '{}').currentStreak} days, ${JSON.parse((await p.held('zl_flashcard_state')) || '{}').totalReviews} cards`;
  check('and has it all the next time it opens', (await mine()) === '41 days, 812 cards', await mine());

  await p.page.evaluate((d) => localStorage.setItem('zl_street_tracker', d), diaryOf('me'));
  await p.reopen('#/settings');
  await p.page.getByRole('button', { name: /delete my journal/i }).click({ timeout: 8000 });
  await p.page.getByRole('button', { name: /^delete it$/i }).click({ timeout: 8000 });
  await p.page.waitForTimeout(2500);
  const left = (await p.held('zl_street_tracker')) || '';
  check('deleting the journal deletes it, and nothing else', !left.includes('private') && (await mine()) === '41 days, 812 cards' && (await p.held('zl_xp')) === '2000', `${left} ${await mine()}`);
  return p.close();
}

/** She checks in on a phone that has not heard of her 41 days yet. */
async function aSecondPhone() {
  const me = SELLER();
  const p = await phone([me]);
  const d = new Date(Date.now() - 86_400_000);
  const yesterday = d.toLocaleDateString('en-CA');
  p.srv.stats.push({ ...row(me.id, 2000), current_streak: 12, best_streak: 30, last_active_date: yesterday });
  p.srv.backups[me.id] = {
    zl_daily_streak: JSON.stringify({ currentStreak: 41, lastCountedDate: yesterday }),
    zl_streak: JSON.stringify({ current: 12, best: 30, lastActiveDate: yesterday }),
  };
  p.srv.rule = (url, req) => (req.method() === 'GET' && url.pathname === '/rest/v1/device_backups' ? { delay: 4600 } : null);
  await p.signIn('testseller');
  await p.lands('#/home', 9000);
  p.srv.rule = null;
  await p.page.goto(BASE + '/#/shift-checkin');
  await p.page.locator('button[aria-pressed]').nth(2).click({ timeout: 8000 });
  await p.page.getByRole('button').filter({ hasText: /start|shift|let|go/i }).last().click();
  await p.page.waitForTimeout(500);
  await p.online();
  await p.page.waitForTimeout(6000);
  const inBackup = JSON.parse(p.srv.backups[me.id].zl_daily_streak).currentStreak;
  await p.reopen();
  await p.page.waitForTimeout(1500);
  const here = JSON.parse((await p.held('zl_daily_streak')) || '{}').currentStreak;
  check('checking in on a second phone is day 42, not day 1', inBackup === 42 && here === 42, `backup ${inBackup}, phone ${here}`);
  check('and the best streak on the shop\'s figures does not drop', p.srv.stats[0].best_streak >= 30, String(p.srv.stats[0].best_streak));
  return p.close();
}

/** Anna's app was closed half way through signing in. Her backup arrives when Bruno has the phone. */
async function aLateBackup() {
  const anna = ANNA();
  const bruno = BRUNO();
  const p = await phone([anna, bruno]);
  p.srv.stats.push(row(anna.id, 900), row(bruno.id, 40));
  p.srv.backups[anna.id] = { zl_xp: '900', zl_lesson_progress: JSON.stringify({ 'stop-1': true }) };
  p.srv.rule = (url, req) => (req.method() === 'GET' && url.pathname === '/rest/v1/profiles' ? { fail: true, delay: 60000 } : null);
  await p.signIn('anna');
  await p.page.waitForTimeout(1200);
  await p.page.goto('about:blank');
  p.srv.rule = (url, req) => {
    if (req.method() !== 'GET' || !url.search.includes(anna.id)) return null;
    return url.pathname === '/rest/v1/profiles' ? { delay: 6000 } : url.pathname === '/rest/v1/device_backups' ? { delay: 3500 } : null;
  };
  await p.reopen();
  await p.page.locator('input').nth(1).waitFor({ timeout: 12000 });
  await p.signIn('bruno', { stay: true });
  await p.lands('#/home');
  await p.page.waitForTimeout(4000);
  check('a backup that arrives late does not land on the next seller', (await p.held('zl_xp')) === '40' && !((await p.held('zl_lesson_progress')) || '').includes('stop-1'), `xp ${await p.held('zl_xp')}`);
  return p.close();
}

/** No room left on the phone to put Anna's things away when Bruno signs in. */
async function aFullPhone(spare = 3000) {
  const anna = ANNA();
  const bruno = BRUNO();
  const p = await phone([anna, bruno]);
  p.srv.stats.push(row(anna.id, 900), row(bruno.id, 40));
  await p.signIn('anna');
  await p.lands('#/home', 9000);
  await p.page.waitForFunction(() => localStorage.getItem('zl_xp') === '900', null, { timeout: 8000 }).catch(() => {});
  const many = JSON.stringify(Array.from({ length: 200 }, (_, i) => ({ id: `anna-${i}`, date: '2026-12-01', type: 'stop', timestamp: 1000 + i, outcome: 'walked', reason: 'price' })));
  await p.page.evaluate((d) => localStorage.setItem('zl_street_tracker', d), many);
  await p.reopen();
  await p.page.waitForTimeout(1200);
  await p.page.evaluate((left) => {
    let lo = 0;
    let hi = 6e6;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      try { localStorage.setItem('other_junk', 'x'.repeat(mid)); lo = mid; } catch { hi = mid; }
    }
    localStorage.setItem('other_junk', 'x'.repeat(lo - left));
  }, spare);
  await p.signOut();
  /** What Bruno would find on this phone right now. */
  const seen = async () => ({ hers: ((await p.held('zl_street_tracker')) || '').includes('anna-'), xp: await p.held('zl_xp') });

  // His sign-in is cut off half way: the password was right, and the app is closed.
  p.srv.rule = (url, req) => (req.method() === 'GET' && url.pathname === '/rest/v1/profiles' ? { fail: true, delay: 60000 } : null);
  await p.signIn('bruno', { stay: true });
  await p.page.waitForTimeout(1500);
  await p.page.goto('about:blank');
  p.srv.rule = null;
  await p.reopen();
  await p.page.getByText('Bruno', { exact: true }).first().waitFor({ timeout: 12000 });
  await p.page.waitForTimeout(1500);
  const half = await seen();
  await p.signOut();

  // And now all the way in, with the phone still full.
  await p.signIn('bruno', { stay: true });
  await p.page.getByText('Bruno', { exact: true }).first().waitFor({ timeout: 12000 });
  await p.page.waitForTimeout(1500);
  const full = await seen();
  await p.page.evaluate(() => localStorage.removeItem('other_junk'));
  await p.reopen();
  await p.page.waitForTimeout(1500);
  const after = await seen();
  const hisXP = p.srv.stats.find((x) => x.user_id === bruno.id).xp;
  await p.signOut();
  await p.signIn('anna', { stay: true });
  await p.page.getByText('Anna', { exact: true }).first().waitFor({ timeout: 12000 });
  await p.page.waitForTimeout(1200);
  const hers = JSON.parse((await p.held('zl_street_tracker')) || '[]').length;
  const left = `with ${spare} characters of room`;
  check(`a full phone never shows one seller the other one's journal, ${left}`, !half.hers && !full.hers && !after.hers && full.xp === '40', `half way ${JSON.stringify(half)}, full ${JSON.stringify(full)}, after ${JSON.stringify(after)}`);
  check(`and hers is all there when she comes back, ${left}`, hers === 200, `${hers} stops`);
  check(`nor her XP on the server, ${left}`, hisXP === 40, String(hisXP));
  return p.close();
}
/* Any less, and the browser has nowhere to keep a sign-in: nobody gets in at all. */
const aPhoneNearlyFull = () => aFullPhone(600);

/** The same seller with the app open twice. */
async function openTwice() {
  const p = await phone([ANNA()]);
  await p.signIn('anna');
  await p.lands('#/home');
  await p.page.waitForTimeout(900);
  await p.page.goto(BASE + '/#/street-tracker');
  const other = await p.ctx.newPage();
  await other.goto(BASE + '/#/street-tracker');
  await other.waitForTimeout(1500);
  const stop = async (page) => {
    await page.getByRole('button').filter({ hasText: /^Stop/i }).first().click({ timeout: 5000 });
    await page.waitForTimeout(300);
  };
  await stop(p.page);
  await stop(p.page);
  await stop(p.page);
  await stop(other);
  const n = async () => JSON.parse((await p.held('zl_street_tracker')) || '[]').length;
  check('with the app open twice, every stop is kept', (await n()) === 4, `${await n()} of 4`);
  // More than once, because what went wrong here was a race between the two.
  const after = [];
  for (let i = 0; i < 4; i++) {
    await p.signOut();
    await p.page.waitForTimeout(400);
    await p.signIn('anna', { stay: true });
    await p.lands('#/home');
    await p.page.waitForTimeout(1000);
    after.push(await n());
  }
  await other.goto(BASE + '/#/street-tracker');
  await other.waitForTimeout(800);
  check('nor does signing out and in again empty it', after.every((x) => x === 4), after.join(' '));
  await p.page.goto(BASE + '/#/settings');
  await p.page.getByRole('button', { name: /delete my journal/i }).click({ timeout: 8000 });
  await p.page.getByRole('button', { name: /^delete it$/i }).click({ timeout: 8000 });
  await p.page.waitForTimeout(1500);
  await stop(other);
  check('and a deleted journal does not come back from the other one', (await n()) === 1, `${await n()} left`);
  return p.close();
}

/**
 * The daily reminder, on the phone's side. The browser's own push service is out
 * of reach on purpose, so getting an address is pretended. Everything after that
 * is the real thing: a push is delivered to the real service worker.
 */
async function aReminder() {
  const anna = person('44444444-4444-4444-8444-444444444444', 'anna', 'Anna One', 'employee', 'gibraltar');
  const ben = person('55555555-5555-4555-8555-555555555555', 'ben', 'Ben Two', 'employee', 'andorra');
  const p = await phone([anna, ben], { push: true });
  await p.ctx.addInitScript(() => {
    const at = 'test_address';
    const sub = () => localStorage.getItem(at) && {
      endpoint: localStorage.getItem(at),
      options: { applicationServerKey: new Uint8Array(JSON.parse(localStorage.getItem('test_key'))).buffer },
      // Slower than somebody else can sign in.
      unsubscribe: async () => {
        await new Promise((r) => setTimeout(r, Number(localStorage.getItem('test_slow')) || 0));
        localStorage.removeItem(at);
        return true;
      },
    };
    PushManager.prototype.getSubscription = async () => sub() || null;
    PushManager.prototype.subscribe = async ({ userVisibleOnly, applicationServerKey: k }) => {
      if (!userVisibleOnly || k.length !== 65) throw new Error('refused');
      if (!sub()) {
        localStorage.setItem(at, `https://fcm.googleapis.com/fcm/send/${Math.random()}`);
        localStorage.setItem('test_key', JSON.stringify([...k]));
      }
      return sub();
    };
  });
  const offer = p.page.getByRole('button', { name: 'Yes, remind me' });
  const toCustomer = async () => { await p.page.goto(BASE + '/#/customer'); await p.page.waitForTimeout(400); };
  const list = () => Object.values(p.srv.reminders).map((r) => `${r.who === anna.id ? 'anna' : 'ben'} ${r.hour}`).join();
  const until = async (ok, ms = 5000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await ok()) return true; await p.page.waitForTimeout(100); } return false; };

  /* She has had the app since before there were reminders. Her phone still runs the
     old background worker, and goes on doing so after the update has arrived. */
  const sw = readFileSync(join(DIST, 'sw.js'), 'utf8');
  await p.ctx.addCookies([{ name: 'one-worker', value: '1', url: BASE }]);
  oneWorker = sw.replace(/CACHE_VERSION = 'v\d+'/, "CACHE_VERSION = 'v21'").replace(/self\.addEventListener\('(push|notificationclick)'/g, "void ('$1'");
  await p.signIn('anna');
  await p.lands('#/home');
  await until(() => p.page.evaluate(async () => (await caches.keys()).includes('zero-lines-v21') && !!navigator.serviceWorker.controller));
  oneWorker = null;
  await p.page.reload();
  await toCustomer();
  await p.sell();
  await p.page.getByText('New customer tomorrow').waitFor({ timeout: 8000 });
  await p.page.waitForTimeout(600);
  check('no reminder is offered until the server can send one', await offer.count() === 0);

  p.srv.pushKey = Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 7)]).toString('base64url');
  await p.page.goto(BASE + '/#/home');
  await p.page.waitForTimeout(400);
  await toCustomer();
  await offer.waitFor({ timeout: 8000 }).catch(() => {});
  check('it is offered once today is played', await offer.count() === 1);
  const caches21 = () => p.page.evaluate(async () => (await caches.keys()).includes('zero-lines-v21'));
  check('(the old worker is still in charge here)', await caches21() && await until(() => p.page.getByText('New version ready').count()));
  p.srv.up = false;
  await offer.click({ timeout: 5000 });
  check('with no signal it says so, and does not pretend', await until(() => p.page.getByText('Check your signal').count()) && !(await p.held('test_address')));
  p.srv.up = true;
  await offer.click({ timeout: 5000 });
  check('one tap and it is on', await until(() => p.page.getByText('Tomorrow at 10:00').count()) && list() === 'anna 10', list());
  check('with the new worker in charge, not the one from before the update', !(await caches21()) && await until(async () => !(await p.page.getByText('New version ready').count())));

  await p.page.goto(BASE + '/#/settings');
  await p.page.getByLabel('What time').selectOption('15');
  check('the time can be changed', await until(() => list() === 'anna 15'), list());
  await p.srv.calls.splice(0);
  await p.reopen();
  await p.page.waitForTimeout(1200);
  check('opening the app twice in a day tells the server once', !p.srv.calls.some((c) => c.includes('save_reminder')));

  // A real push, to the real worker.
  const cdp = await p.ctx.newCDPSession(p.page);
  let registrationId;
  cdp.on('ServiceWorker.workerRegistrationUpdated', (e) => { registrationId = e.registrations.find((r) => !r.isDeleted)?.registrationId ?? registrationId; });
  await cdp.send('ServiceWorker.enable');
  await until(() => registrationId);
  const shown = () => p.page.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    const all = await reg.getNotifications();
    const out = all.map((n) => ({ title: n.title, body: n.body, open: n.data?.open, icon: n.icon, renotify: n.renotify }));
    all.forEach((n) => n.close());
    return out;
  });
  const knock = async () => {
    await cdp.send('ServiceWorker.deliverPushMessage', { origin: BASE, registrationId, data: '' });
    let got = [];
    await until(async () => (got = await shown()).length);
    return got;
  };
  const [first] = await knock();
  const name = await p.page.evaluate(async () => {
    const words = await (await (await caches.open('zero-lines-reminder')).match('./reminder.json')).json();
    return Object.values(words.days)[0].title;
  });
  check('the knock turns into today\'s customer by name', first?.title === name && / is waiting for you$/.test(name) && first.body.length > 20, JSON.stringify(first));
  check('and makes a sound even if yesterday\'s is still sitting there', first?.renotify === true);
  /* A phone also fetches an update by itself, with the app closed. Nobody is there to
     leave the words again, so the new worker had better not throw them away. */
  oneWorker = sw.replace(/CACHE_VERSION = 'v\d+'/, "CACHE_VERSION = 'v99'");
  await p.page.goto('about:blank');
  await cdp.send('ServiceWorker.updateRegistration', { scopeURL: BASE + '/' });
  await p.page.waitForTimeout(1500);
  await p.page.goto(BASE + '/icon-192.png');
  const inCharge = await until(() => p.page.evaluate(async () => { const k = await caches.keys(); return k.includes('zero-lines-v99') && k.filter((n) => /-v\d+$/.test(n)).length === 1; }));
  const [updated] = await knock();
  check('an update does not throw the words away', inCharge && updated?.title === name, `${inCharge} ${JSON.stringify(updated)}`);
  await p.reopen();
  await p.page.waitForTimeout(800);
  await p.page.evaluate(() => caches.delete('zero-lines-reminder'));
  const [plain] = await knock();
  check('and still says something if the phone threw the words away', plain?.title === 'Your customer of the day is waiting', JSON.stringify(plain));

  const worker = p.ctx.serviceWorkers()[0];
  await worker.evaluate(async () => {
    await self.registration.showNotification('x', { data: { open: '#/customer' } });
    const [notification] = await self.registration.getNotifications();
    self.dispatchEvent(new NotificationEvent('notificationclick', { notification }));
  });
  check('tapping it opens the customer', await p.lands('#/customer'), await p.at());

  // The phone changes hands.
  await p.signOut();
  check('signing out turns it off on this phone', await until(async () => !(await p.held('test_address'))));
  check('and the server forgets the phone, so it does not count as one of theirs', await until(() => list() === ''), list());
  await p.signIn('ben', { stay: true });
  await p.lands('#/home');
  await p.page.waitForTimeout(1200);
  check('the next seller does not get somebody else\'s', !(await p.held('test_address')) && !list().includes('ben'), list());
  await p.signOut();
  await p.signIn('anna', { stay: true });
  await p.lands('#/home');
  check('and it comes back with the one who asked, at their time', await until(() => p.held('test_address')) && await until(async () => p.srv.reminders[await p.held('test_address')]?.hour === 15), list());

  // Ben asks for one too, and now they hand the tablet back and forth.
  await p.signOut();
  await p.signIn('ben', { stay: true });
  await p.lands('#/home');
  const toggle = p.page.getByRole('switch', { name: 'Daily reminder' });
  await p.page.goto(BASE + '/#/settings');
  await toggle.click({ timeout: 5000 });
  await until(() => list() === 'ben 10');
  await p.page.evaluate(() => localStorage.setItem('test_slow', '2500'));
  await p.signOut();
  await p.signIn('anna', { stay: true });
  await p.lands('#/home');
  await p.page.waitForTimeout(4000);
  check('a phone that is slow to let go of one still ends up with the other', await until(async () => p.srv.reminders[await p.held('test_address')]?.who === anna.id, 9000), list());
  await p.page.evaluate(() => localStorage.removeItem('test_slow'));

  // Anna turns hers off and on again, but the signal hangs, and Ben takes over.
  await p.page.goto(BASE + '/#/settings');
  await toggle.click({ timeout: 5000 });
  await until(() => list() === '');
  p.srv.rule = (url, req) => (url.pathname.endsWith('save_reminder') && (req.headers().authorization || '').includes(b64({ alg: 'HS256', typ: 'JWT' })) && !p.srv.hung ? (p.srv.hung = true, { delay: 6000, fail: true }) : null);
  await toggle.click({ timeout: 5000 });
  await until(() => p.srv.hung);
  await p.signOut();
  await p.signIn('ben', { stay: true });
  await p.lands('#/home');
  await p.page.waitForTimeout(6500);
  p.srv.rule = null;
  check('one seller\'s bad signal does not turn off the next one\'s', JSON.parse((await p.held('zl_reminder')) || '{}').on === true && await until(async () => p.srv.reminders[await p.held('test_address')]?.who === ben.id), list());

  // The shop's key was made again, so the old address is no use to anybody.
  const before = await p.held('test_address');
  p.srv.pushKey = Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 8)]).toString('base64url');
  await p.reopen();
  check('a new key means a new address', await until(async () => { const now = await p.held('test_address'); return now && now !== before && now in p.srv.reminders; }), list());

  await p.signOut();
  await p.signIn('anna', { stay: true });
  await p.lands('#/home');
  await p.page.goto(BASE + '/#/settings');
  if (await toggle.getAttribute('aria-checked') !== 'true') await toggle.click({ timeout: 5000 });
  await until(async () => p.srv.reminders[await p.held('test_address')]?.who === anna.id);
  const was = await p.held('test_address');
  await p.page.getByRole('switch', { name: 'Daily reminder' }).click({ timeout: 5000 });
  check('one tap in Settings turns it off for good', await until(() => !(was in p.srv.reminders)) && !(await p.held('test_address')));
  await toCustomer();
  await p.page.waitForTimeout(800);
  check('and it does not ask again the same day', await offer.count() === 0);
  return p.close();
}

const ONLY = process.env.ZL_ONLY;
const blocks = {
  newSeller, reopening, shownTheDoor, signingOut, theOwner, anotherPhone, sharedTablet, theLink,
  firstOpeningAfterAnUpdate, lateAnswers, aNewPhone, aSecondPhone, aLateBackup, aFullPhone, aPhoneNearlyFull, openTwice, aReminder,
};
/* A few phones at a time. All fifteen at once is more browsers than a small CI
   machine can draw, and then what fails is the machine and not the app. */
const queue = Object.entries(blocks).filter(([k]) => !ONLY || ONLY === k);
const outside = [];
await Promise.all(Array.from({ length: Number(process.env.ZL_PHONES) || 5 }, async () => {
  while (queue.length) {
    const [name, run] = queue.shift();
    outside.push(...await run().catch((e) => { check(name, false, e.message.split('\n').slice(0, 4).join(' | ')); return []; }));
  }
}));
check('nothing was sent anywhere real', !outside.length, [...new Set(outside)].join(', '));
server.close();
const failed = results.filter((r) => !r).length;
console.log(failed ? `\n${failed} of ${results.length} failed` : `\nall ${results.length} passed`);
process.exit(failed ? 1 : 0);
