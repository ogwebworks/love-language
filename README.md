# Love Language Lab

A free love language test with a couples comparison mode, built for **lovelanguagelab.com**. There's no email gate. It's SEO-first: every page is server-rendered HTML that Google can read without JavaScript.

**Design: "Riso love letters".** Your love language is a mix of inks. Each of the five languages is a real risograph spot ink (Bright Red, Yellow, Fluorescent Pink, Green, Blue) printed on paper, and where languages overlap the inks overprint (CSS/SVG `multiply`) into new colours. The type is one family, [Mona Sans](https://github.com/github/mona-sans) by GitHub (OFL), across its width and weight axes. The heart knot is a generative SVG print (`RisoKnot.astro`) with ink-grain filters and a halftone pass, so there's no 3D library or image to load.

- **Stack:** Astro 7 (static output) + React 19 islands · TypeScript · Tailwind CSS v4 (CSS-first tokens) · Motion (quiz and report interactions only) · native cross-document View Transitions
- **Hosting:** Cloudflare Pages + Pages Functions + Workers KV · Satori (via `workers-og`) for per-result share images

---

## Quick start

```bash
npm install
npm run dev          # http://localhost:4321  (static pages + quiz; API falls back to stateless links)
npm test             # scoring unit tests (vitest)
npm run check        # astro check + Functions type-check
npm run preview      # production build + `wrangler pages dev` with local KV → full flow incl. API + OG images
```

`npm run dev` doesn't run the Cloudflare Functions. The app still works in dev, because results fall back to a **stateless ID**: the scores are encoded in the URL (`/result/?id=s-…`). Use `npm run preview` to exercise KV, couples links and the Satori images.

## Environment variables (all optional)

Copy `.env.example` to `.env` for local use. On Cloudflare, set the same variables under **Pages → Settings → Environment variables**.

| Variable | Purpose |
|---|---|
| `PUBLIC_CF_BEACON_TOKEN` | Cloudflare Web Analytics (free, no cookies). Counts page views only; it has no custom events. |
| `PUBLIC_PLAUSIBLE_DOMAIN` | Turns on Plausible, which supports custom events (`test_start`, `test_complete`, `share_click`, `couples_invite`, `email_signup`). Plausible is a **paid** service, or you can self-host it. |
| `PUBLIC_PLAUSIBLE_SRC` | URL of the Plausible script, for a self-hosted instance. |
| `PUBLIC_EMAIL_ENDPOINT` | POST endpoint for the optional "Email me my result" box. If it's empty, the box stays hidden. **This collects personal data**, so pick a provider and update `/privacy/` before turning it on. If the endpoint is on another domain, also add it to `connect-src` in `public/_headers`. |

## Deploy to Cloudflare Pages + KV

1. Create the KV namespace:
   ```bash
   npx wrangler kv namespace create LLL_KV
   ```
2. Paste the returned `id` into `wrangler.toml` (`[[kv_namespaces]]`).
3. Create a Pages project, connected to Git or set up with `npx wrangler pages project create love-language-lab`:
   - Build command: `npm run build`
   - Output directory: `dist`
   - Node version: 22
4. Bind KV: go to **Pages → Settings → Functions → KV namespace bindings** and set `LLL_KV` to the namespace for both Production and Preview. If you deploy via `wrangler pages deploy`, `wrangler.toml` covers this.
5. Deploy: either push to Git, or run:
   ```bash
   npm run build && npx wrangler pages deploy dist
   ```
6. Add the custom domain `lovelanguagelab.com`. Preview domains (`*.pages.dev`) automatically send `X-Robots-Tag: noindex` (see `public/_headers`).
7. Recommended: add a WAF **rate-limiting rule** for `POST /api/*` (for example, 20 requests a minute per IP). The API already enforces a same-origin check and a 4 KB body cap.

### What runs where

| Path | Served by |
|---|---|
| Everything else | Static HTML from `dist/` |
| `POST /api/results` | Scores the answers on the server and stores **only the 15 scores** under a random 10-character ID (TTL 1 year) |
| `GET /api/results/:id` | Returns the scores |
| `POST /api/pairs` · `GET /api/pairs/:id` · `POST /api/pairs/:id/join` | Couples links: two result IDs and nothing personal (TTL 90 days) |
| `GET /og/result/:id.png` | Satori share image, edge-cached |
| `GET /result/:id/` | Static result shell, with the per-result `og:image` and title injected by `HTMLRewriter` |
| `/couples/:id/` | Rewritten to the static `/couples/pair/` shell via `_redirects` (no Function call) |

`public/_routes.json` limits Function invocations to `/api/*`, `/og/*` and `/result/*`, so static pages never use Function quota.

## Images

Put your Gemini images in `public/images/` using these names (any of `.jpg`/`.png`/`.webp`):

`hero-couple-kitchen`, `quality-time-walk`, `words-note-mirror`, `gifts-small-box`, `acts-coffee-morning`, `touch-hands-sofa`, `couples-phone-compare`, `science-desk`, `og-default` (1200×630)

```bash
npm run images      # → public/images/opt/{name}-{480,960,1600}.{avif,webp} + src/data/image-manifest.json
```

The repo currently ships **soft gradient placeholders** with those names, generated by `npm run placeholders`. To swap in your photos, delete each placeholder `.jpg`, drop in your file and run `npm run images`. Alt text for every image lives in `src/data/images.ts`; update it if your images differ from the descriptions. The `<Picture>` component outputs `<picture>` elements with AVIF + WebP, explicit `width`/`height`, and `loading="lazy"` on everything except eager images.

**Default OG image.** `NODE_PATH=$(npm root -g) npm run og-default -- --force` renders the riso `og-default.jpg`. It only runs if you haven't supplied one; pass `--force` to overwrite.

## Project map

```
src/
  components/
    Hero.astro               poster hero: two-pass printed headline + question 1 on a printed sheet
    RisoKnot.astro           generative riso print of the heart knot (SVG, multiply inks, grain, halftone)
    Loader.astro             first-visit loader: the five inks print one pass at a time
    ScrollStory.astro        "How it works" (3 numbered steps with printed proofs)
    LanguageCards.astro      the five languages as a riso ink chart
    Quiz.tsx                 quiz island (Motion, keyboard, sessionStorage autosave)
    ResultView.tsx, ResultBars.tsx, ShareCard.tsx, EmailBox.tsx
    CouplesCompare.tsx       radar + paired bars, matches, gaps, "3 things to try"
    FAQ.astro                visible <details> FAQ + matching FAQPage JSON-LD
    Footer.astro, Header.astro, SEO.astro, Breadcrumbs.astro, Picture.astro, MiniQuiz.astro, TestCTA.astro
  content/languages/*.mdx    5 type pages (1,200+ words each incl. FAQ)
  content/guides/*.mdx       /what-is-my-love-language/ and /science/
  data/quiz.json             30 original items
  data/languages.ts          names, colors, tips, "try this week" ideas, icons
  lib/scoring.ts             scoring, ranking, result codes, couples comparison (shared with Functions)
  scripts/site.ts            theme toggle, count-up
  styles/global.css          design tokens (Tailwind v4 @theme + themeable CSS variables)
functions/                   Cloudflare Pages Functions (API, OG, result meta)
tests/scoring.test.ts        unit tests
```

## Scoring

There are 30 items:

- **20 agreement items** (1–5): four per language, two about *receiving* and two about *giving*.
- **10 forced-choice pairs**: every combination of two languages exactly once.

Scores per language:

- `receiving` = 50% receiving-rating mean + 50% share of pairs won
- `giving` = giving-rating mean
- `overall` = 60% receiving + 40% giving

All scores run 0–100. Ties are broken deterministically. Top two within 5 points is reported as a "blend". The full details are on `/methodology/` and in `src/lib/scoring.ts`.

## SEO

- Unique titles and descriptions, plus canonical tags on every page.
- `sitemap-index.xml` contains indexable pages only, and `robots.txt` points to it.
- Structured data:
  - JSON-LD **Organization** and **WebSite** on every page
  - **Article** + **BreadcrumbList** on guides
  - **FAQPage** only where an FAQ is rendered
- `noindex, follow` (meta tag and `X-Robots-Tag` header) on:
  - `/test/`, which avoids cannibalising the home page
  - `/result/*`
  - `/couples/:id/`

  `/couples/` itself is an indexable landing page.
- Every guide links to `/test/` with an inline CTA and a sticky sidebar CTA.
- Trademark notice in the footer. "5 Love Languages" is never used as our name or as a heading brand.

## Accessibility and motion

- With `prefers-reduced-motion`, the loader and the ink print-in are skipped and the quiz uses simple fades.
- No content requires JS or motion to read. Pinned layouts are only applied when `html.motion-ok` is set (an inline script does this before first paint), so there's zero CLS.
- Quiz keyboard controls: `1–5`, `A/B` and `←`. Focus moves to each new question, and a polite live region announces progress.
