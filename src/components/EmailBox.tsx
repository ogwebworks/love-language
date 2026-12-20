import { u } from '../lib/url';
/**
 * Optional, post-result email signup. Hidden unless PUBLIC_EMAIL_ENDPOINT is set
 * (collecting emails is personal data → needs a provider + privacy review first).
 */
import { useState } from 'react';
import { track } from '../lib/analytics';

const ENDPOINT = import.meta.env.PUBLIC_EMAIL_ENDPOINT as string | undefined;

export default function EmailBox({ resultId }: { resultId: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  if (!ENDPOINT) return null;

  const submit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (!fd.get('consent')) return;
    setState('sending');
    try {
      const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: fd.get('email'), resultId }) });
      if (!res.ok) throw new Error();
      track('email_signup');
      setState('done');
    } catch { setState('error'); }
  };

  if (state === 'done') return <div className="card p-6"><p className="font-sans font-bold text-xl">Check your inbox ✓</p><p className="mt-2 text-sm text-[var(--muted)]">You can unsubscribe from any email in one click.</p></div>;

  return (
    <form className="card p-6" onSubmit={submit}>
      <p className="font-sans font-bold text-xl">Email me my result + weekly tips</p>
      <p className="mt-1 text-sm text-[var(--muted)]">Optional. One short, practical email a week. Unsubscribe anytime.</p>
      <label htmlFor="email" className="sr-only">Email address</label>
      <input id="email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" className="mt-4 w-full rounded-full border border-[var(--line)] bg-[var(--surface)] px-5 py-3" />
      <label className="mt-3 flex items-start gap-2 text-sm text-[var(--muted)]">
        <input type="checkbox" name="consent" required className="mt-1 accent-[var(--color-coral)]" />
        <span>I agree to receive emails and accept the <a className="link" href={u("/privacy/")}>privacy policy</a>.</span>
      </label>
      <button type="submit" className="btn btn-primary mt-4" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send it to me'}</button>
      {state === 'error' && <p className="mt-2 text-sm" role="alert">Sorry — that didn’t work. Please try again.</p>}
    </form>
  );
}
