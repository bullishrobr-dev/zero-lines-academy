// Called once an hour by the job at the bottom of supabase/reminders.sql.
//
// Open to anybody, deliberately: it takes no input, says nothing back, and each
// reminder can only be claimed once a day, so calling it again does nothing.
// Deploy with verify_jwt off.
import { run } from './reminder.ts';

declare const Deno: {
  env: { get(name: string): string | undefined };
  serve(handler: () => Promise<Response>): void;
};

Deno.serve(async () => {
  try {
    const newer = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}') as Record<string, string>;
    const count = await run({
      url: Deno.env.get('SUPABASE_URL')!,
      key: newer.default ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      contact: 'https://bullishrobr-dev.github.io/zero-lines-academy/',
    });
    console.log(JSON.stringify(count));
    return new Response(null, { status: 204 });
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    return new Response(null, { status: 500 });
  }
});
