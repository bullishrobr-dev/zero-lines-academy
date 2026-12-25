// ─────────────────────────────────────────────────────────────────────────────
// reminder.ts — knocks on the phones of whoever is due their daily reminder.
//
// The rules (who, when, how often) are in supabase/reminders.sql. This only does
// the part the database cannot: signing the knock (VAPID, RFC 8292) and sending
// it. The knock carries no message at all, so there is nothing to encrypt and
// nothing for Apple or Google to read. The phone writes the words, see sw.js.
//
// No libraries on purpose. The same code runs in Supabase and in the test.
// ─────────────────────────────────────────────────────────────────────────────

export interface Setup {
  url: string;
  /** A key that is only ever in the function's own environment. */
  key: string;
  /** Who Apple and Google can look up if we misbehave. */
  contact: string;
  fetch?: typeof fetch;
  now?: Date;
  /** Before the second try, in milliseconds. */
  pause?: number;
}

/** Seconds until ten at night in the shops. Nobody's phone makes a noise after that. */
function untilTen(now: Date): number {
  const [h, m, s] = now.toLocaleTimeString('en-GB', { timeZone: 'Europe/Madrid' }).split(':').map(Number);
  return 22 * 3600 - (h * 3600 + m * 60 + s);
}

const ES256 = { name: 'ECDSA', namedCurve: 'P-256' };

function b64url(data: Uint8Array | string): string {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function run({ url, key, contact, fetch: get = fetch, now = new Date(), pause = 10_000 }: Setup) {
  const db = async (path: string, init: RequestInit = {}) => {
    const res = await get(`${url}/rest/v1/${path}`, {
      ...init,
      headers: {
        apikey: key,
        // The older kind of key goes in both places, the newer kind only in one.
        ...(key.startsWith('eyJ') ? { authorization: `Bearer ${key}` } : {}),
        // Another app shares this project, and its schema is the one you get if
        // you do not say.
        'accept-profile': 'public',
        'content-profile': 'public',
        'content-type': 'application/json',
        ...init.headers,
      },
    });
    if (!res.ok) throw new Error(`${path.split('?')[0]}: ${res.status} ${await res.text()}`);
    return res;
  };

  interface Keys { public_key: string; private_key: JsonWebKey }
  const readKeys = async () => ((await (await db('push_keys?select=public_key,private_key')).json()) as Keys[])[0];

  let keys = await readKeys();
  if (!keys) {
    const pair = (await crypto.subtle.generateKey(ES256, true, ['sign', 'verify'])) as CryptoKeyPair;
    const made: Keys = {
      public_key: b64url(new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))),
      private_key: await crypto.subtle.exportKey('jwk', pair.privateKey),
    };
    // Two first runs at once: the first pair in wins, and both read that one back.
    await db('push_keys', {
      method: 'POST',
      headers: { prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify(made),
    });
    keys = await readKeys();
  }
  const signing = await crypto.subtle.importKey('jwk', keys.private_key, ES256, false, ['sign']);

  const passes = new Map<string, Promise<string>>();
  /** One pass per push service, good for twelve hours. Apple refuses more than a day. */
  const passFor = (origin: string) => {
    if (!passes.has(origin)) {
      passes.set(origin, (async () => {
        const exp = Math.floor(Date.now() / 1000) + 12 * 3600;
        const said = `${b64url(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))}.${b64url(JSON.stringify({ aud: origin, exp, sub: contact }))}`;
        const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, signing, new TextEncoder().encode(said));
        return `vapid t=${said}.${b64url(new Uint8Array(sig))}, k=${keys.public_key}`;
      })());
    }
    return passes.get(origin)!;
  };

  const due = (await (await db('rpc/claim_reminders', { method: 'POST', body: '{}' })).json()) as string[];
  const count = { sent: 0, gone: 0, failed: 0 };
  // A phone that is off gets it when it comes back on, for four hours or until ten.
  // After that today's customer is old news.
  const ttl = String(Math.max(60, Math.min(4 * 3600, untilTen(now))));
  /** True if it is worth trying once more. */
  const knock = async (endpoint: string): Promise<boolean> => {
    let res: Response;
    try {
      res = await get(endpoint, {
        method: 'POST',
        headers: {
          authorization: await passFor(new URL(endpoint).origin),
          ttl,
          // A newer one replaces an older one that has not been delivered yet.
          topic: 'customer',
          urgency: 'normal',
        },
      });
      await res.body?.cancel();
    } catch (e) {
      console.error(e instanceof Error ? e.message : e);
      return true;
    }
    if (res.ok) count.sent++;
    else if (res.status === 404 || res.status === 410) {
      // They removed the app, turned notifications off or signed out.
      count.gone++;
      await db(`reminders?endpoint=eq.${encodeURIComponent(endpoint)}`, { method: 'DELETE' });
    } else {
      console.error(`${new URL(endpoint).host} said ${res.status}`);
      return true;
    }
    return false;
  };
  // One bad address must not cost the others theirs, whatever it is that goes wrong.
  const round = async (who: string[]) => {
    const how = await Promise.allSettled(who.map(knock));
    return who.filter((_, i) => how[i].status === 'fulfilled' && (how[i] as PromiseFulfilledResult<boolean>).value);
  };
  let left = await round(due);
  if (left.length) {
    // Apple or Google was having a bad moment. Once more, and then it is tomorrow.
    await new Promise((r) => setTimeout(r, pause));
    left = await round(left);
  }
  count.failed = left.length;
  return count;
}
