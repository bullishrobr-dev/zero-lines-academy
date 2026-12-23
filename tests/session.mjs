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
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  try {
    const body = await readFile(join(DIST, path === '/' ? 'index.html' : path));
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
async function phone(profiles) {
  const srv = { profiles, up: true, delay: 0, revoked: false, calls: [], outside: [], stats: [] };
  const browser = await chromium.launch({
    ...(process.env.ZL_CHROME ? { executablePath: process.env.ZL_CHROME } : {}),
    /* Belt and braces: with no proxy and no DNS, a request the route below somehow
       missed has nowhere to go. */
    args: ['--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'],
  });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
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
    if (srv.delay) await new Promise((r) => setTimeout(r, srv.delay));
    if (!srv.up) return route.abort('internetdisconnected');
    const say = (status, body, headers = {}) => route.fulfill({
      status, body: body === undefined ? '' : JSON.stringify(body),
      headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', ...headers },
    }).catch(() => {});
    if (req.method() === 'OPTIONS') return say(200);
    srv.calls.push(`${req.method()} ${url.pathname}${url.search}`);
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
    if (url.pathname === '/rest/v1/profiles' && req.method() === 'GET') {
      let rows = srv.profiles;
      for (const [k, v] of url.searchParams) if (v.startsWith('eq.')) rows = rows.filter((r) => String(r[k]) === v.slice(3));
      return (req.headers().accept || '').includes('pgrst.object') ? (rows[0] ? say(200, rows[0]) : say(406, { code: 'PGRST116', message: 'no rows', details: '0 rows' })) : say(200, rows);
    }
    if (url.pathname === '/rest/v1/stats' && req.method() === 'GET') return srv.statsDown ? say(500, { message: 'down' }) : say(200, srv.stats);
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
  const signIn = async (username) => {
    await page.goto(BASE + '/#/auth');
    await page.evaluate(() => localStorage.setItem('zl_language', 'en'));
    const skip = page.getByText(/^Sign in$|Iniciar sesión/i).first();
    if (await page.locator('input').count() < 2) { await skip.waitFor({ timeout: 8000 }).catch(() => {}); await skip.click().catch(() => {}); }
    await page.locator('input').nth(1).waitFor({ timeout: 8000 });
    await page.locator('input').nth(0).fill(username);
    await page.locator('input').nth(1).fill('whatever-it-is');
    await page.locator('button').filter({ hasText: /sign in|entrar/i }).last().click();
  };
  /** Close the app and open it again from the icon. */
  const reopen = async () => { await page.goto('about:blank'); await page.goto(BASE + '/#/home', { waitUntil: 'commit' }); };
  return { srv, page, at, lands, signIn, reopen, close: async () => { await browser.close(); return srv.outside; } };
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
  p.srv.revoked = true;
  await p.page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.expires_at = 1; localStorage.setItem(k, JSON.stringify(s)); }, SESSION_KEY);
  await p.reopen();
  check('a session ended by the server is signed out', await p.lands('#/auth', 10000), await p.at());
  return p.close();
}

async function signingOut() {
  const p = await phone([SELLER()]);
  const out = async () => {
    await p.page.goto(BASE + '/#/settings');
    const b = p.page.getByRole('button', { name: /sign out|log out/i }).first();
    await b.waitFor({ timeout: 8000 });
    await b.click();
    const sure = p.page.getByRole('button', { name: /sign out|log out/i }).last();
    if (!(await p.at()).startsWith('#/auth')) await sure.click({ timeout: 1500 }).catch(() => {});
    return p.lands('#/auth');
  };
  await p.signIn('testseller');
  await p.lands('#/home');
  await p.page.waitForTimeout(500);
  check('signs out', await out(), await p.at());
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
  await out();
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
  await p.lands('#/');
  await p.page.waitForTimeout(500);
  await p.page.goto(BASE + '/#/manager');
  await p.page.waitForTimeout(2500);
  const text = await p.page.evaluate(() => document.body.innerText);
  const missing = ['Test Seller', 'Andorra One', 'Managed Two'].filter((n) => !text.includes(n));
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

const ONLY = process.env.ZL_ONLY;
const blocks = { newSeller, reopening, shownTheDoor, signingOut, theOwner };
const outside = (await Promise.all(Object.entries(blocks).filter(([k]) => !ONLY || ONLY === k).map(([k, f]) => f().catch((e) => { check(k, false, e.message.split('\n').slice(0, 4).join(' | ')); return []; })))).flat();
check('nothing was sent anywhere real', !outside.length, [...new Set(outside)].join(', '));
server.close();
const failed = results.filter((r) => !r).length;
console.log(failed ? `\n${failed} of ${results.length} failed` : `\nall ${results.length} passed`);
process.exit(failed ? 1 : 0);
