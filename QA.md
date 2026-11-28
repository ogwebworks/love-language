# QA checklist — run on 2026-11-28

Environment: a production build (`astro build`) served by `wrangler pages dev` with local KV, driven by Playwright (Chromium). Lighthouse 12 ran with its mobile preset (simulated slow 4G, 4× CPU slowdown). These are **lab** results; field numbers come from real devices.

## Lighthouse (mobile)

| Page | Perf | A11y | Best Pr. | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| `/` | 98 | 100 | 100 | 100 | 2.2 s | 0 | 0 ms |
| `/words-of-affirmation/` | 100 | 100 | 100 | 100 | 1.5 s | 0 | 0 ms |
| `/what-is-my-love-language/` | 100 | 100 | 100 | 100 | 1.7 s | 0 | 0 ms |
| `/couples/` | 99 | 100 | 100 | 100 | 1.8 s | 0 | 0 ms |
| `/about/` | 100 | 100 | 100 | 100 | 1.5 s | 0 | 0 ms |
| `/result/:id/` | 95 | 100 | 100 | 69* | 2.8 s | 0 | — |
| `/test/` | 99 | 100 | 100 | 66* | 1.8 s | 0 | 0 ms |

\* Intentionally `noindex` (Lighthouse's "is-crawlable" audit), so these scores are expected.

- The home page's lab LCP of 2.2 s comes from Lighthouse's simulated slow 4G. The LCP element is the hero AVIF poster (preloaded, `fetchpriority=high`, ~20 KB). The < 1.5 s target is for real-world mobile field data. Verify it in Cloudflare Web Analytics / CrUX after launch.
- Home-page JS before interaction: **~8 KB gzipped** (theme, magnetic CTA, count-up, hero loader). Lenis + GSAP (~53 KB) load on idle. Three.js / R3F (~264 KB) load only on capable devices, after `load` + idle.

## Reduced motion (`prefers-reduced-motion: reduce`)
- [x] Static hero poster is shown and the WebGL scene is never loaded
- [x] No Lenis smooth scroll, no GSAP, no pinning, no horizontal scroll-jacking
- [x] "How it works" is a normal 3-column section; the 5 languages show as a grid on desktop
- [x] Hero words and reveals don't animate (CSS guarded by media queries)
- [x] Quiz uses fades only; result bars fade in without growing; the top card shows without flipping
- [x] View Transitions are disabled

## Keyboard only
- [x] First Tab stop is "Skip to content"
- [x] Whole test completed keyboard-only: `1–5` for ratings, `A/B` for pairs, `←` back. Focus moves to each new question heading, and progress is announced politely.
- [x] Result page reached → "Invite your partner" → second browser joined the couples link via keyboard → comparison view loaded for both partners
- [x] FAQ uses native `<details>`, so it's operable by keyboard
- [x] Focus ring is visible everywhere (3 px coral `:focus-visible`)

## Functional
- [x] `POST /api/results` → 201 with ID. Invalid answers → 400. Cross-origin POST → 403.
- [x] `GET /result/:id/` injects the per-result `og:image`/`og:title` and sends `X-Robots-Tag: noindex, follow`
- [x] `/og/result/:id.png` renders the Satori share card (1200×630)
- [x] Couples flow: create pair → partner joins → a third join of your own result is rejected (409)
- [x] Stateless fallback (no KV): `/result/?id=s-…` and `/couples/pair/?a=…&b=…`
- [x] 20/20 scoring unit tests pass (`npm test`); `astro check` and the Functions type-check report 0 errors
- [x] Dark theme checked on a guide page; language accent colors switch to dark-safe tokens

## Not verified here (please check before launch)
- [ ] **Real mobile Safari / iOS.** WebKit isn't available in this build environment; only an iPhone-sized Chromium viewport was tested. Things to check on a real iPhone:
  - sticky pinning with Lenis
  - the `@view-transition` cross-fade (Safari 18.2+)
  - the hero WebGL scene's performance
  - the `<details>` height animation (falls back to instant)
- [ ] **Real GPU rendering of the 3D hero.** It was verified with SwiftShader (software). On real GPUs the same MeshTransmissionMaterial should look identical or smoother.
- [ ] **Deployed Cloudflare environment:** KV binding, `*.pages.dev` noindex header, Web Analytics beacon.
