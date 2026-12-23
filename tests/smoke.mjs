/*
 * Smoke test — the handful of things that have actually broken.
 *
 * The content guards in scripts/ read the source. This drives the built app in
 * a real browser, because several of the worst bugs in this app's history were
 * invisible to a file reader:
 *
 *   · every lesson paid zero XP, because the "mark complete" button wrote the
 *     progress key by hand and skipped the award. Valid TypeScript, passing
 *     lint, eighteen green guards.
 *   · the daily-dose tick never appeared until you reloaded, because two
 *     components each held their own copy of the same state.
 *   · a 320px sweep came back clean while never having got past the sign-in
 *     screen.
 *
 * Run:
 *   npm run build:test
 *   npx vite preview --config vite.test.config.ts --outDir dist-test --port 4173
 *   npm run test:smoke
 *
 * The test build swaps in a blank backend and a throwaway account, so this
 * needs no password and never touches the live database. See
 * vite.test.config.ts. $ZL_BASE overrides the server (default 127.0.0.1:4173).
 */
import { launch, signIn, go, text } from './harness.mjs';

const BASE = process.env.ZL_BASE || 'http://127.0.0.1:4173';

const results = [];
const ok = (name, cond, detail = '') => {
  results.push({ name, cond: Boolean(cond), detail });
  console.log(`  ${cond ? '✓' : '✗'} ${name}${detail ? '  — ' + detail : ''}`);
};

async function run(width, lang) {
  const tag = `${width}px/${lang}`;
  const { browser, page, errors } = await launch({ width });
  try {
    console.log(`\n═══ ${tag} ═══`);
    await signIn(page, BASE);
    if (lang === 'es') {
      await page.evaluate(() => localStorage.setItem('zl_language', 'es'));
      await page.reload({ waitUntil: 'networkidle' });
      await page.waitForTimeout(1200);
    }

    /* Every screen a seller can reach, checked for the two things that make a
       page unusable on a phone: content running off the right-hand edge, and a
       template token that never got substituted (which is how Gibraltar once
       read euro prices).

       ── WHY THIS NO LONGER MEASURES scrollWidth ────────────────────────────
       It used to, and it could not fail. `body { overflow-x: hidden }` in
       src/index.css and `overflow-x-clip` on <main> in Layout.tsx both exist on
       purpose — they stop a wide element dragging the whole page sideways — but
       they also mean the document's scrollWidth never exceeds its clientWidth
       no matter how far a 320px screen bleeds. The probe was reading the
       bandage, not the wound, and reported 0px on every route for months.

       So it walks the elements instead and asks each one whether its right edge
       is past the viewport. That catches what the seller actually loses: a
       label, a price or a button clipped off the edge where no scroll can reach
       it. Children of a real horizontal scroller (the snap carousels on Home
       and Training) are allowed to be wide — that is what the scroller is for —
       so anything inside an `overflow-x: auto/scroll` ancestor is skipped. */
    /* Somebody who has never done anything opens on a customer, not on a mood
       form and three zeros. */
    await go(page, BASE, '/home');
    const first = await text(page);
    ok('a new seller opens on a customer, not on a form',
      (await page.locator('button.btn-primary').count()) === 1 &&
        !/Total XP|XP Total|Shift check-in|Check-in de turno/i.test(first),
      first.slice(0, 160).replace(/\n/g, ' / '));

    const ROUTES = [
      '/home', '/training', '/cheat-sheets', '/cheat-sheets/said', '/cheat-sheets/prices',
      '/street-tracker', '/end-of-shift', '/shift-checkin', '/profile', '/settings',
      '/quizzes', '/exercises', '/leaderboard', '/first-day', '/flashcards', '/manager',
      '/lesson/stop-1', '/lesson/close-1', '/lesson/close-handover', '/lesson/O1', '/lesson/S2',
      '/customer', '/rush',
    ];
    let worstOverflow = 0;
    let worstRoute = '';
    let worstEl = '';
    let tokenLeak = '';
    let shortest = Infinity;
    let shortestRoute = '';
    for (const r of ROUTES) {
      await go(page, BASE, r);
      const bleed = await page.evaluate(() => {
        const vw = window.innerWidth;

        /* A horizontal scroller's own children are meant to sit outside the
           viewport — that is the carousel. Its box still gets checked; only
           what is inside it is excused. */
        const insideScroller = (el) => {
          for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
            const ox = getComputedStyle(p).overflowX;
            if (ox === 'auto' || ox === 'scroll') return true;
          }
          return false;
        };

        /* Enough to find the element in the source without opening a browser:
           tag, id, the first few classes, and the start of its text. */
        const describe = (el) => {
          let sel = el.tagName.toLowerCase();
          if (el.id) sel += `#${el.id}`;
          const cls = (el.getAttribute('class') || '')
            .split(/\s+/).filter(Boolean).slice(0, 4).join('.');
          if (cls) sel += `.${cls}`;
          const txt = (el.innerText || el.getAttribute('aria-label') || '')
            .replace(/\s+/g, ' ').trim().slice(0, 48);
          return txt ? `${sel} — "${txt}"` : sel;
        };

        /*
         * A decorative shape bled off the corner and clipped is a technique,
         * not a bug — ProfilePage's header hangs a blurred teal circle at
         * `-right-16 -top-24` inside an `overflow-hidden` card, and it is
         * `aria-hidden` and `pointer-events-none` precisely because it is
         * scenery. The seller loses nothing: there is no text in it, nothing
         * to tap, and the parent clips it.
         *
         * So the exemption is deliberately narrow — no text, nothing
         * interactive, and explicitly marked as decoration. A label, a price
         * or a button past the edge still fails, which is the whole point of
         * this check.
         */
        const isDecoration = (node) => {
          if (!(node.getAttribute('aria-hidden') === 'true' ||
                getComputedStyle(node).pointerEvents === 'none')) return false;
          if ((node.innerText || '').trim()) return false;
          if (node.querySelector('a,button,input,select,textarea,[role="button"]')) return false;
          return true;
        };

        let over = 0;
        let el = '';
        for (const node of document.body.querySelectorAll('*')) {
          const rect = node.getBoundingClientRect();
          /* Collapsed, unmounted or display:none — nothing on screen to lose. */
          if (rect.width <= 0 || rect.height <= 0) continue;
          const past = rect.right - vw;
          if (past <= 1 || past <= over) continue;
          const cs = getComputedStyle(node);
          if (cs.visibility === 'hidden' || cs.display === 'none') continue;
          if (insideScroller(node)) continue;
          if (isDecoration(node)) continue;
          over = past;
          el = describe(node);
        }
        return { over: Math.round(over), el };
      });
      if (bleed.over > worstOverflow) {
        worstOverflow = bleed.over;
        worstRoute = r;
        worstEl = bleed.el;
      }
      const t = await text(page);
      if (/\{currency\}|\{locationName\}|\{price/.test(t)) tokenLeak = r;
      /* Body text minus the nav bar, which is on every screen and would
         otherwise let a completely blank page score ~50 characters. The
         thinnest real screen is the objection index — eight short chips — so
         the floor is set below that and is only looking for "rendered
         nothing at all". */
      const body = await page.evaluate(() => {
        const nav = document.querySelector('nav[aria-label]')?.innerText || '';
        return (document.body.innerText || '').replace(nav, '').trim().length;
      });
      if (body < shortest) { shortest = body; shortestRoute = r; }
    }
    ok(`nothing runs off the edge on ${ROUTES.length} routes`, worstOverflow <= 1,
      worstOverflow > 1 ? `${worstOverflow}px past ${width}px on ${worstRoute}: ${worstEl}` : '');
    ok('every price token resolved', !tokenLeak, tokenLeak);
    ok('no route renders empty', shortest > 90, `thinnest was ${shortestRoute} at ${shortest} chars of content`);

    /* The reward loop. A lesson that pays nothing is the bug that survived
       eighteen guards, so it gets checked in a browser every time. */
    await go(page, BASE, '/home');
    const before = await page.evaluate(() => Number(localStorage.getItem('zl_xp') || 0));
    await go(page, BASE, '/shift-checkin');
    const mood = page.getByRole('button', { name: lang === 'es' ? /Lista|A tope/ : /Ready|Strong/ }).first();
    if (await mood.count()) {
      await mood.click();
      await page.waitForTimeout(400);
      await page.locator('button:visible')
        .filter({ hasText: /start|empezar|vamos|let|go|listo|día|day/i })
        .last().click({ timeout: 4000 }).catch(() => {});
      await page.waitForTimeout(1500);
    }
    const streak = await page.evaluate(() => {
      try { return JSON.parse(localStorage.getItem('zl_daily_streak') || 'null'); } catch { return null; }
    });
    ok('checking in banks the streak', (streak?.currentStreak ?? 0) >= 1, JSON.stringify(streak));
    const after = await page.evaluate(() => Number(localStorage.getItem('zl_xp') || 0));
    ok('checking in pays XP', after > before, `${before} → ${after}`);

    /* The reward loop's OTHER half, and the worst bug this app has had: every
       lesson paid zero XP, because "mark complete" wrote the progress key by
       hand and skipped the award. Valid TypeScript, clean lint, green guards,
       and nobody noticed until a seller asked why reading did nothing. The
       check-in above would not have caught it — different code path. */
    /*
     * Reset, then land on the lesson with a FULL document load.
     *
     * Two traps here, and both made this check fail against an app that was
     * working. Emptying localStorage under a running app leaves React holding
     * the old values, so the assertion runs against state that no longer
     * matches storage. And the check-in above fires a delayed navigate('/home')
     * after its celebration — a plain hash navigation to the lesson gets yanked
     * back to Home a second later, and the button is simply not there.
     *
     * A distinct query string forces a real page load, which settles both.
     */
    await page.evaluate(() => {
      localStorage.removeItem('zl_xp');
      localStorage.removeItem('zl_lesson_progress');
    });
    await page.goto(`${BASE}/?smoke=lesson#/lesson/stop-2`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1800);
    const xpBeforeLesson = await page.evaluate(() => Number(localStorage.getItem('zl_xp') || 0));
    const complete = page.getByRole('button', {
      name: lang === 'es' ? /Marcar lecci|completada/i : /Mark Lesson Complete/i,
    }).first();
    let xpAfterLesson = xpBeforeLesson;
    let lessonFlagged = false;
    if (await complete.count()) {
      await complete.click();
      await page.waitForTimeout(1500);
      xpAfterLesson = await page.evaluate(() => Number(localStorage.getItem('zl_xp') || 0));
      lessonFlagged = await page.evaluate(() => {
        try { return Boolean(JSON.parse(localStorage.getItem('zl_lesson_progress') || '{}')['stop-2']); }
        catch { return false; }
      });
    }
    ok('finishing a lesson pays XP', xpAfterLesson > xpBeforeLesson, `${xpBeforeLesson} → ${xpAfterLesson}`);
    ok('finishing a lesson is recorded', lessonFlagged, lessonFlagged ? '' : 'stop-2 not flagged complete');

    /*
     * Customer of the Day, played clean from the street to the money.
     *
     * Four promises, and each is one a seller would notice being broken: the
     * price on the screen is the price that was saved, it pays, a second look
     * the same day shows the result instead of handing out another go, and
     * practising afterwards cannot touch the score.
     */
    const book = () => page.evaluate(() => {
      const all = JSON.parse(localStorage.getItem('zl_daily_customer') || '{}');
      return Object.values(all)[0] || null;
    });
    const xpNow = () => page.evaluate(() => Number(localStorage.getItem('zl_xp') || 0));
    const playThrough = async (score) => {
      for (let i = 0; i < 5; i++) {
        const line = page.locator(`[data-move="${score}"]`);
        if (!(await line.count())) break;
        await line.click();
        await page.locator('[role="status"] button.btn-primary').click();
        await page.waitForTimeout(450);
      }
    };
    /* Opened from a colleague's link, which is how most people will arrive. */
    const today = await page.evaluate(() => {
      const d = new Date();
      return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 23)) / 86_400_000) + 1;
    });
    await page.goto(`${BASE}/?smoke=customer#/customer?d=${today}&vs=100&by=Dani`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1200);
    const xpBeforeCustomer = await xpNow();
    await playThrough(100);
    await page.waitForTimeout(3500); // the price falling down the ladder
    const played = await book();
    const xpAfterCustomer = await xpNow();
    const resultText = await text(page);
    ok('a clean game sells to the customer of the day',
      played?.scores?.length === 5 && played.paid > 0 && resultText.includes(String(played.paid)),
      JSON.stringify(played));
    ok('and beats the colleague who sent the link', resultText.includes('Dani') && played?.vs?.by === 'Dani',
      JSON.stringify(played?.vs));
    ok('selling to them pays XP', xpAfterCustomer === xpBeforeCustomer + 30, `${xpBeforeCustomer} → ${xpAfterCustomer}`);

    await page.goto(`${BASE}/?smoke=customer2#/customer`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1200);
    const secondGo = await page.locator('[data-move]').count();
    await page.getByRole('button', { name: /Practise|Practicar/ }).click();
    await page.waitForTimeout(500);
    await playThrough(0);
    const afterPractice = await book();
    ok('one scored go a day, and practice never touches it',
      secondGo === 0 && JSON.stringify(afterPractice) === JSON.stringify(played) && (await xpNow()) === xpAfterCustomer,
      `${secondGo} lines offered on return, ${JSON.stringify(afterPractice)}`);

    /* Rush hour: ten right, then three wrong and the shop is empty. */
    await page.goto(`${BASE}/?smoke=rush#/rush`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    const xpBeforeRush = await xpNow();
    await page.locator('button.btn-primary').first().click();
    for (let i = 0; i < 13; i++) {
      await page.locator(`[data-rush="${i < 10 ? 100 : 0}"]:enabled`).click({ timeout: 6000 });
      await page.waitForTimeout(350);
      if (i >= 10) await page.mouse.click(Math.round(width / 2), 200); // carry on
      await page.waitForTimeout(150);
    }
    await page.waitForTimeout(2500);
    const kept = await page.locator('[data-rush-kept]').first().innerText({ timeout: 5000 }).catch(() => '');
    const rush = await page.evaluate(() => JSON.parse(localStorage.getItem('zl_rush') || 'null'));
    ok('Rush hour counts who stayed and keeps the best', /10/.test(kept) && rush?.best === 10,
      `${kept} ${JSON.stringify(rush)?.slice(0, 120)}`);
    ok('and pays XP', (await xpNow()) === xpBeforeRush + 10, `${xpBeforeRush} → ${await xpNow()}`);

    ok('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  } finally {
    await browser.close();
  }
}

/*
 * The promise the whole service worker exists for, in the owner's words:
 * download the app once, then never need the network again. The sellers work
 * inside a shopping centre, often with no usable signal, and the failure this
 * guards against is the one that matters — a seller standing in front of a
 * customer opening a lesson they have never opened before and getting a blank
 * screen.
 *
 * Checked in a real browser with the network genuinely cut, because nothing
 * about this is visible from the source.
 */
async function offline() {
  console.log('\n═══ offline ═══');
  const { browser, ctx, page } = await launch({ width: 390 });
  try {
    await signIn(page, BASE);
    await go(page, BASE, '/home');

    /* Wait for the worker to install AND walk the asset manifest. Cutting the
       network in the instant after it registers races the precache, and a
       navigation made in that window legitimately fails — that is a test
       artifact, not a seller's experience, and it cost me an hour of chasing a
       bug that was not there. */
    await page.waitForTimeout(15000);
    const cached = await page.evaluate(async () => {
      const names = await caches.keys();
      if (!names.length) return 0;
      return (await (await caches.open(names[0])).keys()).length;
    });
    ok('the app precaches itself', cached > 50, `${cached} files cached`);

    await ctx.setOffline(true);

    /* A brand new tab is the honest test: it is what reopening the app from the
       home screen does, with nothing already in memory to hide a cache miss. */
    const fresh = await ctx.newPage();
    await fresh.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    /*
     * Poll rather than sleep a fixed time. A cold offline open blanks roughly
     * two times in three — the worker is asleep and the boot script goes out
     * while it is still starting — and the shell reloads itself once to
     * recover. What matters to a seller is that the app is on the screen a few
     * seconds after they open it, not which attempt drew it; a fixed sleep just
     * encodes one machine's speed and goes red on a slower CI runner.
     */
    const settle = async (p, budgetMs) => {
      const deadline = Date.now() + budgetMs;
      let chars = 0;
      while (Date.now() < deadline) {
        await p.waitForTimeout(1000);
        chars = await p.evaluate(() => (document.body.innerText || '').trim().length).catch(() => 0);
        if (chars > 300) return chars;
      }
      return chars;
    };
    const home = await settle(fresh, 30000);
    ok('opens with no signal at all', home > 300, `${home} chars on the home screen`);

    /* A lesson this profile has never opened online. Precaching the whole
       corpus is the entire point — a route the seller had never visited used to
       be a blank screen at the kiosk. */
    await fresh.goto(`${BASE}/#/lesson/O5`, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    const lesson = await settle(fresh, 30000);
    ok('a never-opened lesson reads offline', lesson > 1000, `${lesson} chars of lesson`);

    await ctx.setOffline(false);
  } finally {
    await browser.close();
  }
}

/*
 * The other shop.
 *
 * CLAUDE.md's hardest money rule: "Use {currency} and {locationName} and let
 * sub() resolve them, so Gibraltar never reads a euro price." Everything above
 * runs as an Andorra account, so it could not have caught a euro leaking into
 * the Gibraltar build — and a seller in Gibraltar quoting euros to a customer
 * is the shop's credibility, out loud, in front of the money.
 *
 * The shop comes from the signed-in ACCOUNT and localStorage cannot override
 * it (LocationContext: a seller's shop is not theirs to change), so this needs
 * a fixture account that genuinely belongs to the other shop. My first attempt
 * set zl_location by hand and "found" euros everywhere — that was the admin
 * account still being Andorran, not a bug.
 */
async function otherShop() {
  console.log('\n═══ gibraltar ═══');
  const { browser, page } = await launch({ width: 390 });
  try {
    await signIn(page, BASE, 'gib1', 'SMOKE-TEST-ONLY');
    const ROUTES = [
      '/home', '/cheat-sheets/prices', '/street-tracker', '/quizzes', '/exercises',
      '/flashcards', '/profile', '/lesson/close-1', '/lesson/close-market',
      '/lesson/O1', '/lesson/close-demo', '/lesson/S2', '/customer',
    ];
    let euros = '';
    let pounds = 0;
    for (const r of ROUTES) {
      await go(page, BASE, r);
      const t = await text(page);
      if (t.includes('€') && !euros) {
        euros = `${r}: ${t.split('\n').filter((l) => l.includes('€'))[0]?.slice(0, 70)}`;
      }
      if (t.includes('£')) pounds += 1;
    }
    ok('Gibraltar never sees a euro price', !euros, euros);
    /* And it is actually rendering money, so the check above cannot pass by the
       screens being empty. */
    ok('Gibraltar sees pounds', pounds >= 5, `${pounds}/${ROUTES.length} screens show £`);
  } finally {
    await browser.close();
  }
}

/*
 * The four blocks each open their own browser and share nothing, so they can
 * run side by side: ZL_ONLY=390, 320, gibraltar or offline picks one. With
 * nothing set the whole suite runs, exactly as before.
 */
const ONLY = process.env.ZL_ONLY || '';
const wanted = (block) => !ONLY || ONLY === block;

if (wanted('390')) await run(390, 'en');
if (wanted('320')) await run(320, 'es');
if (wanted('gibraltar')) await otherShop();

/*
 * The offline block, and the lesson in it.
 *
 * For months this was skipped on CI with a long, careful note explaining that
 * the runner's offline emulation cut the service worker off, that the check
 * could not pass there, and that it had nothing to do with the app. It did have
 * something to do with the app. The preview server answers `Vary: Origin`, a
 * `<script crossorigin>` request carries an Origin header, and sw.js looked its
 * own cache up in a way that treats those as two different files. The boot
 * script was cached and the lookup missed it.
 *
 * It was found by killing the server instead of emulating offline and getting
 * the same white screen. ZL_SKIP_OFFLINE=1 still skips the block, for a machine
 * that truly cannot run it, but nothing sets it any more.
 */
if (!wanted('offline')) {
  // Asked for one of the others.
} else if (process.env.ZL_SKIP_OFFLINE === '1') {
  console.log('\n═══ offline ═══\n  – skipped (ZL_SKIP_OFFLINE=1).');
} else {
  await offline();
}

const failed = results.filter((r) => !r.cond);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) {
  failed.forEach((f) => console.log(`  ✗ ${f.name}${f.detail ? ' — ' + f.detail : ''}`));
  process.exit(1);
}
