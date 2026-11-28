/**
 * Privacy-friendly analytics wrapper. No cookies, no personal data.
 * Events: test_start, test_complete, share_click, couples_invite, email_signup.
 * Sends to Plausible only if its script was loaded (PUBLIC_PLAUSIBLE_DOMAIN set).
 * Cloudflare Web Analytics (if enabled) records page views only — it has no custom events.
 */
export type LabEvent = 'test_start' | 'test_complete' | 'share_click' | 'couples_invite' | 'email_signup';

declare global {
  interface Window {
    plausible?: (event: string, opts?: { props?: Record<string, string | number> }) => void;
  }
}

export function track(event: LabEvent, props?: Record<string, string | number>) {
  try {
    window.plausible?.(event, props ? { props } : undefined);
    if (import.meta.env.DEV) console.debug('[track]', event, props ?? '');
  } catch {
    /* never break the UI for analytics */
  }
}
