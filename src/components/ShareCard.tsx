/**
 * ShareCard — preview of the per-result Open Graph image (rendered by Satori in
 * functions/og/result/[id].ts), plus native share / copy-link / invite actions.
 */
import { m } from 'motion/react';
import { useState } from 'react';
import { LANGUAGES } from '../data/languages';
import type { Result } from '../lib/scoring';
import { track } from '../lib/analytics';
import { createPair } from '../lib/api';
import { absUrl, isPreview } from '../lib/url';

const SPRING = { type: 'spring', stiffness: 260, damping: 24 } as const;

async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

export default function ShareCard({ id, result, stateless }: { id: string; result: Result; stateless: boolean }) {
  const [copied, setCopied] = useState<'link' | 'invite' | null>(null);
  const [invite, setInvite] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const l = LANGUAGES[result.top];
  const shareUrl = absUrl(stateless ? `/result/?id=${id}` : `/result/${id}/`);
  const ogSrc = `/og/result/${id}.png`;
  const [ogOk, setOgOk] = useState(!isPreview());

  const flash = (k: 'link' | 'invite') => { setCopied(k); setTimeout(() => setCopied(null), 2200); };

  const share = async () => {
    track('share_click', { method: 'native' in navigator ? 'native' : 'copy' });
    const data = { title: `My love language: ${l.name}`, text: `My top love language is ${l.name}. What’s yours?`, url: shareUrl };
    if (navigator.share) { try { await navigator.share(data); return; } catch { /* cancelled */ } }
    if (await copy(shareUrl)) flash('link');
  };

  const copyLink = async () => {
    track('share_click', { method: 'copy' });
    if (await copy(shareUrl)) flash('link');
  };

  const inviteFn = async () => {
    setBusy(true);
    try {
      const p = invite ? { url: invite } : await createPair(id);
      setInvite(p.url);
      track('couples_invite');
      const data = { title: 'Compare love languages with me', text: 'I took a free love language test — take it too and we’ll see how we compare.', url: p.url };
      if (navigator.share) { try { await navigator.share(data); return; } catch {} }
      if (await copy(p.url)) flash('invite');
    } finally { setBusy(false); }
  };

  return (
    <div className="card overflow-hidden">
      {ogOk && (
        <img
          src={ogSrc}
          width={1200}
          height={630}
          alt={`Share card: my top love language is ${l.name}, with scores for all five.`}
          className="aspect-[1200/630] w-full bg-[var(--bg-alt)] object-cover"
          loading="lazy"
          onError={() => setOgOk(false)}
        />
      )}
      <div className="p-6">
        <p className="font-sans font-bold text-xl">Share your result</p>
        <p className="mt-1 text-sm text-[var(--muted)]">Your link shows only your five scores — no name, no answers.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <m.button type="button" whileTap={{ scale: 0.95 }} transition={SPRING} onClick={share} className="btn btn-primary">Share</m.button>
          <m.button type="button" whileTap={{ scale: 0.95 }} transition={SPRING} onClick={copyLink} className="btn btn-ghost">
            {copied === 'link' ? 'Link copied ✓' : 'Copy link'}
          </m.button>
          <m.button type="button" whileTap={{ scale: 0.95 }} transition={SPRING} onClick={inviteFn} disabled={busy} className="btn btn-ghost">
            {copied === 'invite' ? 'Invite link copied ✓' : busy ? 'Creating link…' : 'Invite your partner'}
          </m.button>
        </div>
        {invite && (
          <div className="mt-5 rounded-2xl bg-[var(--bg-alt)] p-4 text-sm">
            <label htmlFor="invite-url" className="font-medium">Your private couples link</label>
            <input id="invite-url" readOnly value={invite} onFocus={(e) => e.currentTarget.select()} className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2 font-mono text-xs" />
            <p className="mt-2 text-[var(--muted)]">Send it to your partner. When they finish the test, you’ll both see the comparison{stateless ? ' at the link they share back with you' : ' at this link'}.</p>
          </div>
        )}
        <div className="sr-only" aria-live="polite">{copied ? 'Copied to clipboard' : ''}</div>
      </div>
    </div>
  );
}
