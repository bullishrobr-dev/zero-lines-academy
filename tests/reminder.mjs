/*
 * The daily reminder, from the database rules to the knock on the phone.
 *
 * Starts an empty Postgres of its own, puts the real supabase/schema.sql and
 * supabase/reminders.sql into it, and runs the real function against it with a
 * pretend Apple and Google at the other end. Nothing here can reach the live
 * database or a real phone.
 *
 *   npm run test:reminder
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { chownSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? '  ok  ' : '  FAIL'} ${name}${ok || !detail ? '' : `  (${detail})`}`); };

// ── A database of our own ───────────────────────────────────────────────────
const versions = '/usr/lib/postgresql';
const bin = process.env.PG_BIN ||
  (existsSync(versions) && join(versions, readdirSync(versions).sort((a, b) => b - a)[0], 'bin'));
if (!bin || !existsSync(join(bin, 'initdb'))) { console.log('no Postgres on this machine: set PG_BIN'); process.exit(1); }

const dir = mkdtempSync(join(tmpdir(), 'zl-pg-'));
// Postgres refuses to run as root, which is what a container usually is.
const as = {};
if (process.getuid() === 0) {
  as.uid = Number(execFileSync('id', ['-u', 'postgres'])); as.gid = Number(execFileSync('id', ['-g', 'postgres']));
  chownSync(dir, as.uid, as.gid);
}
const pg = (cmd, ...args) => execFileSync(join(bin, cmd), args, { ...as, cwd: dir, stdio: ['ignore', 'ignore', 'inherit'] });
pg('initdb', '-D', join(dir, 'd'), '-U', 'postgres', '-A', 'trust', '--no-sync');
pg('pg_ctl', '-D', join(dir, 'd'), '-l', join(dir, 'log'), '-w', '-o', `-k ${dir} -c listen_addresses= -c fsync=off`, 'start');
const stop = () => { try { pg('pg_ctl', '-D', join(dir, 'd'), '-m', 'immediate', 'stop'); } catch { /* never started */ } rmSync(dir, { recursive: true, force: true }); };
process.on('exit', stop);

function sql(text, { role, uid } = {}) {
  const pre = role ? `set role ${role}; select set_config('request.uid', '${uid ?? ''}', false) \\g /dev/null\n` : '';
  const r = spawnSync(join(bin, 'psql'), ['-h', dir, '-U', 'postgres', '-qAt', '-v', 'ON_ERROR_STOP=1'], { input: pre + text, encoding: 'utf8' });
  if (r.status) throw new Error(r.stderr.trim());
  return r.stdout.trim();
}
const refused = (text, who) => { try { sql(text, who); return ''; } catch (e) { return e.message; } };
const quote = (s) => `'${String(s).replaceAll("'", "''")}'`;

// The bits Supabase brings along, just enough of them.
sql(`
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth; create schema extensions; create schema cron; create schema net;
  grant usage on schema public, auth to anon, authenticated, service_role;
  -- New tables start out open to the app's key there, so they must here too.
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb, encrypted_password text, updated_at timestamptz);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
  create table cron.job (name text primary key, at text, command text);
  create function cron.schedule(n text, a text, c text) returns int language sql as $$
    insert into cron.job values (n, a, c) on conflict (name) do update set at = a, command = c; select 1 $$;
  create table net.asked (url text);
  create function net.http_post(url text, timeout_milliseconds int) returns int language sql as $$ insert into net.asked values (url); select 1 $$;
`);
sql(readFileSync(join(ROOT, 'supabase/schema.sql'), 'utf8'));
const reminders = readFileSync(join(ROOT, 'supabase/reminders.sql'), 'utf8').replace(/^create extension .*$/gm, '');
// In one go, the way the SQL Editor runs it.
sql(`begin; ${reminders} commit;`);
sql(`begin; ${reminders} commit;`);
check('the setup can be run twice', sql('select count(*) from cron.job') === '1');

const ANA = '11111111-1111-4111-8111-111111111111';
const BEN = '22222222-2222-4222-8222-222222222222';
sql(`set zl.provisioning = 'on'; insert into auth.users (id, email, raw_user_meta_data) values
  ('${ANA}', 'ana@x', '{"username":"ana","name":"Ana","location":"andorra"}'),
  ('${BEN}', 'ben@x', '{"username":"ben","name":"Ben","location":"gibraltar"}');`);
const ana = { role: 'authenticated', uid: ANA };
const ben = { role: 'authenticated', uid: BEN };
const sender = { role: 'service_role' };

/** The clock in the shop. */
const real = sql('select public.shop_now()');
const at = (when) => sql(`create or replace function public.shop_now() returns timestamp language sql stable set search_path = '' as $$ select timestamp '${when}' $$`);
check('the shop clock is shop time', Math.abs(new Date(real + 'Z') - new Date(new Date().toLocaleString('sv', { timeZone: 'Europe/Madrid' }).replace(' ', 'T') + 'Z')) < 5000, real);

const phone = (n) => `https://fcm.googleapis.com/fcm/send/phone-${n}`;
const save = (who, endpoint, hour) => sql(`select public.save_reminder(${quote(endpoint)}, ${hour})`, who);
const claim = () => sql('select * from public.claim_reminders()', sender).split('\n').filter(Boolean).sort();
const rows = () => sql('select count(*) from public.reminders');

// ── Who may do what ─────────────────────────────────────────────────────────
at('2027-01-04 09:00');
save(ana, phone(1), 10);
save(ben, phone(2), 10);
for (const t of ['reminders', 'push_keys']) {
  const tries = ['select * from', 'delete from'].flatMap((q) => ['anon', 'authenticated'].map((role) => refused(`${q} public.${t}`, { role, uid: ANA })));
  check(`nobody can read or empty ${t} with the app's own key`, tries.every((m) => /permission denied/.test(m)), tries.join(' | '));
}
check('only the function can ask who is due', ['anon', 'authenticated'].every((role) => /permission denied/.test(refused('select * from public.claim_reminders()', { role, uid: ANA }))));
check('somebody signed out cannot save one', /permission denied/.test(refused(`select public.save_reminder(${quote(phone(9))}, 10)`, { role: 'anon' })) && /Sign in/.test(refused(`select public.save_reminder(${quote(phone(9))}, 10)`, { role: 'authenticated' })));
sql(`select public.drop_reminder(${quote(phone(2))})`, ana);
check('nobody can turn off somebody else\'s', (await rows()) === '2');
const bad = ['https://example.com/x', 'http://fcm.googleapis.com/x', 'https://evilgoogleapis.com/x', 'https://fcm.googleapis.com.evil.com/x', 'https://a@evil.com/fcm.googleapis.com/', 'https://localhost/x'];
check('it only ever knocks on Apple, Google, Mozilla or Microsoft', bad.every((u) => /check constraint/.test(refused(`select public.save_reminder(${quote(u)}, 10)`, ana))));
check('and the real ones are all let in', ['https://web.push.apple.com/QGx', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://wns2-par02p.notify.windows.com/w/?token=x', 'https://fcm.googleapis.com/wp/x'].every((u) => !refused(`select public.save_reminder(${quote(u)}, 10)`, { role: 'authenticated', uid: BEN })));
check('nobody is woken up at night', [0, 7, 22, 23].every((h) => /check constraint/.test(refused(`select public.save_reminder(${quote(phone(1))}, ${h})`, ana))));
for (let i = 20; i < 30; i++) save(ben, phone(i), 10);
check('ten phones each and no more, and the oldest go first', sql(`select string_agg(right(endpoint, 2), ' ' order by used_at) from public.reminders where user_id = '${BEN}'`) === '20 21 22 23 24 25 26 27 28 29');
sql(`delete from public.reminders where user_id = '${BEN}'`);

// ── When ────────────────────────────────────────────────────────────────────
at('2027-01-04 10:00');
check('not on a day they already opened the app', claim().length === 0);
at('2027-01-05 09:00');
check('not before their hour', claim().length === 0);
at('2027-01-05 10:00');
check('on their hour', claim().join() === phone(1));
check('once a day, however often it is asked', claim().length === 0);
at('2027-01-05 11:00');
check('and not again the hour after', claim().length === 0);
at('2027-01-06 11:00');
check('an hour late if a run was missed', claim().join() === phone(1));
at('2027-01-07 13:00');
check('but not half a day late', claim().length === 0);
at('2027-01-08 08:30');
save(ana, phone(1), 10);
at('2027-01-08 10:00');
check('opening the app early enough means no reminder that day', claim().length === 0);

at('2027-01-08 12:00');
save(ana, phone(2), 21);
at('2027-01-09 08:30');
save(ana, phone(2), 21);
at('2027-01-09 10:00');
check('opening it on one phone keeps the other one quiet too', claim().length === 0);
at('2027-01-09 21:00');
save(ana, phone(1), 10);
save(ana, phone(2), 10);
at('2027-01-10 10:00');
check('two phones, and only the one used last is told', claim().join() === phone(2) && claim().length === 0);
sql(`update public.reminders set sent_on = null`);
at('2027-01-10 09:30');
sql(`insert into public.stats (user_id, last_active_date) values ('${ANA}', '2027-01-10') on conflict (user_id) do update set last_active_date = excluded.last_active_date`);
at('2027-01-10 10:00');
check('and so does a lesson on the shop tablet', claim().length === 0);
at('2027-01-09 21:30');
save(ana, phone(2), 21);
sql(`update public.stats set last_active_date = '2027-01-01'`);
at('2027-01-10 22:00');
check('nothing after ten at night, even if a run was missed', claim().length === 0);
sql(`select public.drop_reminder(${quote(phone(2))})`, ana);
at('2027-01-08 12:00');
save(ana, phone(1), 10);

const knocked = [];
for (let d = 9; d <= 9 + 80; d++) {
  const day = new Date(Date.UTC(2027, 0, d)).toISOString().slice(0, 10);
  at(`${day} 10:00`);
  if (claim().length) knocked.push(d - 8);
}
check('ignored three times, it is once a week, and then it stops', knocked.join() === '1,2,3,10,17,24,31,38', knocked.join());
at('2027-04-02 12:00');
save(ana, phone(1), 10);
at('2027-04-03 10:00');
check('opening the app starts it again', claim().join() === phone(1));

at('2027-04-04 09:00');
save(ben, phone(1), 15);
check('a shared phone reminds whoever used it last, and only them', sql(`select user_id || ' ' || hour from public.reminders`) === `${BEN} 15`);
sql(`delete from auth.users where id = '${BEN}'`);
check('somebody removed from the team is never reminded again', (await rows()) === '0');

// ── The function ────────────────────────────────────────────────────────────
const { code } = await esbuild.transform(readFileSync(join(ROOT, 'supabase/functions/daily-reminder/reminder.ts'), 'utf8'), { loader: 'ts', format: 'esm' });
const { run } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));

const knocks = [];
const answers = {};
/** Everything the function can reach: this database, and a pretend push service. */
const world = async (url, init = {}) => {
  const u = new URL(url);
  const headers = new Headers(init.headers);
  if (u.origin !== 'http://db') {
    knocks.push({ url, method: init.method, body: init.body, headers });
    const said = Array.isArray(answers[url]) ? answers[url].shift() : answers[url];
    if (said === 'down') throw new Error('connection reset');
    return new Response(null, { status: said ?? 201 });
  }
  if (headers.get('apikey') !== 'the-secret') return new Response('no', { status: 401 });
  // The real project looks in another app's schema unless it is told otherwise.
  if (headers.get(/^(GET|HEAD)$/.test(init.method ?? 'GET') ? 'accept-profile' : 'content-profile') !== 'public') return new Response('Could not find it in the schema cache', { status: 404 });
  const what = `${init.method ?? 'GET'} ${u.pathname.replace('/rest/v1/', '')}`;
  if (what === 'GET push_keys') return Response.json(JSON.parse(sql(`select coalesce(json_agg(k), '[]') from (select public_key, private_key from public.push_keys) k`, sender)));
  if (what === 'POST push_keys') {
    const b = JSON.parse(init.body);
    sql(`insert into public.push_keys (public_key, private_key) values (${quote(b.public_key)}, ${quote(JSON.stringify(b.private_key))}) on conflict do nothing`, sender);
    return new Response(null, { status: 201 });
  }
  if (what === 'POST rpc/claim_reminders') return Response.json(claim());
  if (what === 'DELETE reminders') { sql(`delete from public.reminders where endpoint = ${quote(u.searchParams.get('endpoint').slice(3))}`, sender); return new Response(null, { status: 204 }); }
  return new Response(what, { status: 404 });
};
const go = (now) => run({ url: 'http://db', key: 'the-secret', contact: 'https://example.org/app/', fetch: world, now, pause: 20 });
const errors = console.error;
console.error = () => {};

check('the app offers no reminder before the function has ever run', sql('select public.push_key() is null', ana) === 't');
at('2027-05-01 07:00');
await Promise.all([go(), go()]);
const key = sql('select public.push_key()', ana);
check('the first run makes the keys, and two at once still make one pair', Buffer.from(key, 'base64url').length === 65 && sql('select count(*) from public.push_keys') === '1');
check('with nobody due, nothing is sent', knocks.length === 0);

const iphone = 'https://web.push.apple.com/QGx/abc?x=1&y=2';
const [cai, dee, eli] = ['3', '4', '5'].map((n) => {
  const uid = `${n.repeat(8)}-${n.repeat(4)}-4${n.repeat(3)}-8${n.repeat(3)}-${n.repeat(12)}`;
  sql(`set zl.provisioning = 'on'; insert into auth.users (id, email, raw_user_meta_data) values ('${uid}', '${n}@x', '{"username":"seller${n}","name":"Seller","location":"andorra"}')`);
  return { role: 'authenticated', uid };
});
save(ana, phone(1), 10);
save(cai, phone(2), 10);
save(dee, phone(3), 10);
save(eli, iphone, 10);
answers[phone(2)] = 410;
answers[phone(3)] = 'down';
answers[iphone] = [503];
at('2027-05-02 10:00');
const told = await go(new Date('2027-05-02T08:00:05Z'));
check('everybody due is knocked on, and one bad phone does not stop the rest', JSON.stringify(told) === '{"sent":2,"gone":1,"failed":1}', JSON.stringify(told));
const tries = (u) => knocks.filter((k) => k.url === u).length;
check('one that failed is tried once more, and only that one', tries(phone(3)) === 2 && tries(iphone) === 2 && tries(phone(1)) === 1 && tries(phone(2)) === 1);
check('a phone that is gone is forgotten, one having a bad minute is not', sql(`select string_agg(right(split_part(endpoint, '?', 1), 3), ',' order by endpoint) from public.reminders`) === 'e-1,e-3,abc', sql('select string_agg(endpoint, \' \') from public.reminders'));
check('the knock is empty: nothing in it for Apple or Google to read', knocks.every((k) => k.method === 'POST' && k.body === undefined && !/ana/i.test(JSON.stringify([...k.headers]))));

const now = Date.now() / 1000;
const pub = await crypto.subtle.importKey('raw', Buffer.from(key, 'base64url'), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
const proper = await Promise.all(knocks.map(async (k) => {
  const [, jwt, kk] = k.headers.get('authorization').match(/^vapid t=([^,]+), k=(.+)$/);
  const [h, p, s] = jwt.split('.');
  const say = JSON.parse(Buffer.from(p, 'base64url'));
  const signed = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, Buffer.from(s, 'base64url'), Buffer.from(`${h}.${p}`));
  return signed && kk === key && say.aud === new URL(k.url).origin && say.sub === 'https://example.org/app/' &&
    say.exp > now && say.exp < now + 86400 && Number(k.headers.get('ttl')) > 0 && /^[\w-]{1,32}$/.test(k.headers.get('topic')) &&
    ['very-low', 'low', 'normal', 'high'].includes(k.headers.get('urgency'));
}));
check('every knock is signed the way Apple and Google ask', proper.every(Boolean));
check('it waits four hours for a phone that is off', (await go(), knocks[0].headers.get('ttl') === '14400'));
check('running it again sends nothing', knocks.length === 6);

const nonsense = 'https://xn--.googleapis.com/x';
save(cai, nonsense, 21);
save(ana, phone(1), 21);
at('2027-05-03 21:00');
knocks.length = 0;
const late = await go(new Date('2027-05-03T19:00:05Z'));
check('one address that makes no sense does not cost the others theirs', late.sent === 1 && late.failed === 1, JSON.stringify(late));
check('and at nine in the evening it only waits until ten', knocks[0].headers.get('ttl') === '3595', knocks[0].headers.get('ttl'));
sql(`delete from public.reminders where endpoint = ${quote(nonsense)}`);

// The way Supabase runs it: the real entry point, with only the network pretended.
const { outputFiles } = await esbuild.build({ entryPoints: [join(ROOT, 'supabase/functions/daily-reminder/index.ts')], bundle: true, format: 'esm', write: false });
for (const [kind, env] of Object.entries({
  newer: { SUPABASE_URL: 'http://db', SUPABASE_SECRET_KEYS: '{"default":"the-secret"}', SUPABASE_SERVICE_ROLE_KEY: 'old' },
  older: { SUPABASE_URL: 'http://db', SUPABASE_SERVICE_ROLE_KEY: 'the-secret' },
})) {
  let answer;
  globalThis.Deno = { env: { get: (n) => env[n] }, serve: (h) => { answer = h; } };
  const [realFetch, log] = [globalThis.fetch, console.log];
  globalThis.fetch = world;
  await import('data:text/javascript;base64,' + Buffer.from(`/* ${kind} */` + outputFiles[0].text).toString('base64'));
  save(ana, phone(1), 10);
  at(kind === 'newer' ? '2027-05-04 10:00' : '2027-05-05 10:00');
  knocks.length = 0;
  console.log = () => {};
  const res = await answer();
  Object.assign(globalThis, { fetch: realFetch });
  console.log = log;
  check(`it runs on Supabase's ${kind} kind of key, and says nothing back`, res.status === 204 && !(await res.text()) && knocks.some((k) => k.url === phone(1)), `${res.status}, ${knocks.length} knocks`);
}
console.error = errors;

sql(sql('select command from cron.job'));
const DB = readFileSync(join(ROOT, 'src/backend/supabaseClient.ts'), 'utf8').match(/SUPABASE_URL = '([^']+)'/)[1];
check('the clock calls the right function, every hour', sql('select url from net.asked') === `${DB}/functions/v1/daily-reminder` && sql('select at from cron.job') === '0 * * * *');

const failed = results.filter((r) => !r).length;
console.log(failed ? `\n${failed} of ${results.length} failed` : `\nall ${results.length} passed`);
process.exit(failed ? 1 : 0);
