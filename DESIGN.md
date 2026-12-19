---
name: Love Language Lab
description: A free love language test set as a series of summer film posters in daylight. Sky at the top of every page, pale horizon at the bottom, one lit object, one huge red condensed title, a billing block underneath.
colors:
  sky-top: "#a9d2ef"
  sky: "#e3f0f9"
  haze: "#eef5f3"
  haze-band: "#e8f1f5"
  poster-red: "#c8202f"
  poster-red-press: "#a8141f"
  ink: "#14233a"
  ink-muted: "#45566d"
  sunlight: "#ffcf6b"
  white: "#ffffff"
  rule: "rgb(20 35 58 / 0.2)"
  words: "#f2473b"
  time: "#f6b800"
  gifts: "#ec5aa0"
  acts: "#16a86e"
  touch: "#a98be6"
typography:
  poster:
    fontFamily: "Mona Sans, Mona Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(3rem, 1.6rem + 6vw, 8rem)"
    fontWeight: 900
    lineHeight: 0.84
    letterSpacing: "-0.012em"
    fontVariation: "'wdth' 75"
  headline:
    fontFamily: "Mona Sans, Mona Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.8rem, 1.4rem + 1.4vw, 2.4rem)"
    fontWeight: 780
    lineHeight: 1.05
    letterSpacing: "-0.035em"
    fontVariation: "'wdth' 110"
  title:
    fontFamily: "Mona Sans, Mona Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.2rem, 1.08rem + 0.5vw, 1.5rem)"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  lead:
    fontFamily: "Mona Sans, Mona Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.08rem, 1rem + 0.35vw, 1.25rem)"
    fontWeight: 400
    lineHeight: 1.55
  body:
    fontFamily: "Mona Sans, Mona Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.075rem"
    fontWeight: 400
    lineHeight: 1.72
rounded:
  pill: "999px"
  focus: "6px"
spacing:
  unit: "0.25rem"
  billing-gap: "1rem"
  section: "8rem"
components:
  button-primary:
    backgroundColor: "{colors.poster-red}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    padding: "0.85rem 1.6rem"
    height: "3rem"
  button-primary-hover:
    backgroundColor: "{colors.poster-red-press}"
    textColor: "{colors.white}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0.85rem 1.6rem"
    height: "3rem"
  agree-dot:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    size: "2.4rem"
  agree-dot-picked:
    backgroundColor: "{colors.poster-red}"
    textColor: "{colors.white}"
  section-tab-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sky}"
    rounded: "{rounded.pill}"
    padding: "0.5rem 0.875rem"
---

# Design System: Love Language Lab

## Overview

**Creative North Star: "The Daylight One-Sheet"**

Every love language is a summer film, and every screen is its poster. A one-sheet has three parts and nothing else: key art lit like a product shot, a title too big to ignore, and a billing block of small, tall copy under a thin rule. The site keeps to that. The home page is a run of five posters, each with a 3D object that is plainly about its language: a worn journal, a pocket watch, flowers in glass, a tea set already poured, and two cushions side by side. All five are real CC0 models in daylight. Each object passes through its own title. The test, the result report and the guides share the same sky.

Each page is one day, read from top to bottom: open sky where it starts, pale horizon where it ends. On the home page a sun sinks from the top right towards the bottom as you scroll, a rail on the right tracks the same position, and the camera falls down a vertical column of objects in page order. Poster red is kept for titles and the one action per screen; ink carries all reading. The five language colours appear only where a language is being identified (score bars, a rule over a day in the plan, a rim light on an object), never as decoration. The world rejects pink hearts and cupid motifs, clinical dashboards, and grids of rounded cards.

**Key Characteristics:**
- Daylight: a sky-to-haze gradient down the full length of every page.
- One typeface, Mona Sans, pushed to its narrowest, heaviest cut for titles, in poster red.
- 3D objects as key art, threaded through their titles: filled letters behind, outlined letters in front.
- Top to bottom: the scroll lowers the camera down the object column, the sun sets, the rail fills, billing blocks are drawn downward from their rules.
- No floor and no shadows: objects hang in the light, turning as the camera passes.
- No boxes: content hangs under thin ink rules.

## Colors

Sky, horizon, one red, one ink, sunlight, and five identification colours that never decorate.

### Primary
- **Poster Red** (#c8202f): every poster title and its outline copy, the primary button (white text, 5.9:1), the picked scale dot, focus rings, selection, the rail fill. Pressed or hovered: #a8141f.
- **Sunlight** (#ffcf6b): the sun glow on the home page and the rail's marker. Never text.

### Neutral
- **Sky Top** (#a9d2ef) → **Sky** (#e3f0f9) → **Horizon** (#eef5f3): the body gradient, `linear-gradient(180deg, sky-top 0, sky min(60rem, 35%), haze 100%)`, spanning the whole document. Sky is also the solid behind the translucent header (78%, blurred).
- **Horizon Band** (#e8f1f5): the footer band and quiet tonal fills.
- **Ink** (#14233a): all reading text, ghost-button outlines, the active tab pill, text on language-colour chips.
- **Ink Muted** (#45566d): secondary copy (intros, captions, meta lines); 6:1 on Sky.
- **Rule** (ink at 20%): every hairline.
- **White**: unpicked scale dots and input fields.

### Tertiary (identification only)
- **Words** (#f2473b), **Time** (#f6b800), **Gifts** (#ec5aa0), **Acts** (#16a86e), **Touch** (#a98be6): one per love language. Used for score bars, the 3px rule over a language's block, the lamp dot beside a language name and the rim light behind its object. Text versions (`--color-*-ink`) are darkened for AA on light; chip tints are `--color-*-soft`.

### Named Rules
**The Two Inks Rule.** Titles are poster red; everything you read is ink. Never set body copy in red or in a language colour.

**The Identification Rule.** A language colour appears only next to that language's name or score. If removing the colour would lose no information, remove it.

## Typography

**Font:** Mona Sans variable (width 75–125, weight 200–900), self-hosted, with a metric-matched fallback. One family carries everything; the contrast comes from width and weight, not from a second face.

### Hierarchy
- **Poster** (900, width 75%, uppercase, line-height 0.84, -0.012em): hero titles, the five language posters, report section titles, the result archetype, guide h1s, the footer wordmark. Sizes are set per surface with `clamp()` against the viewport and `svh`, from about 3rem on phones to 16rem on the home intro. Always `text-wrap: balance`.
- **Headline** (780, width 110%, -0.035em, line-height ~1): prose h2s inside guides, the question text in the test (at width 85%, 750).
- **Title** (600, 1.2–1.5rem): block headings inside billing blocks (an insight, a tip list, a language name).
- **Lead** (400, 1.08–1.25rem, line-height 1.55): intros under a poster title, always under a billing rule.
- **Body** (400, 1.075rem, line-height 1.72, max 40rem): guide prose and report copy.

### Named Rules
**The Through-the-Title Rule.** Every poster title is set twice: a filled copy under the 3D canvas and a poster-red outline copy (stroke about 0.008em) over it, so the object looks threaded through the letters. Never move the filled title above the canvas to "fix" legibility; move the camera instead.

**The Breathing Title Rule.** Poster titles animate on Mona Sans's width and weight axes with the scroll: wide and light (width 125%, weight 200) on the way in, the poster cut (75%, 900) while the object is on screen, wide again on the way out. The hero title squeezes in once on load. Reduced motion shows the poster cut only.

**The No-Eyebrow Rule.** No small label above a heading. If context is needed, it goes under the title, in the billing block.

## Layout

A centred page container (`container-page`) with 16px gutters on phones. Each surface is a sequence of posters: a title, then a billing block of two or three columns on desktop that collapses to one column under 768px. Sections are spaced widely (about 8rem between report sections) so each title owns its screen. On the home page each language step is a full viewport tall, with its title centred behind the object and the billing grid along the bottom.

Breakpoints follow Tailwind defaults; the header switches to a second nav row under 768px (`md`), and any sticky bar beneath it offsets to match (6.3rem on phones, 4rem above).

## Elevation & Depth

Flat. Depth comes from the 3D scene, not from shadows on UI, and the scene has no floor, light pool or contact shadow either. The stage uses an ACES-tone-mapped renderer in daylight: a blue-sky / warm-ground hemisphere, a warm sun from the upper left that travels with the camera, a neutral room environment for reflections, and a soft language-coloured rim behind each object. The canvas is transparent so the CSS sky shows through.

Layers on the home page, bottom to top: sky (body) and sun (z0), poster titles (z1), WebGL canvas (z2), billing copy (z3), the content that follows the stage (z4, transparent: the sky continues), the rail (z6, fixed, desktop only), footer (z5). `.stage-content` must not create a stacking context.

**Shadow Vocabulary:** none on UI. The legacy `--shadow-card` and `--shadow-lift` tokens still exist but nothing on the poster surfaces uses them.

## Shapes

Square by default. Panels have no corners because they have no box: a "card" is a thin ink rule with copy hanging under it. The only rounded shapes are functional: pill buttons, the circular agreement dots, the active tab pill, and the 6px focus ring radius. Language blocks may carry a 3px top rule in their colour instead of the cream hairline.

## Components

**Primary button.** Poster-red pill, white text, 3rem tall. Hover darkens to #a8141f; press scales to 0.97. One per screen where possible.

**Ghost button.** Transparent pill with a 1px ink inset outline at 45%; full ink on hover.

**Billing block.** `border-top: 1px solid` rule, 1rem above the copy, no background, no side padding. This is what `.card` and `.glass` render as everywhere.

**Agreement scale.** Five circles that grow from 2.4rem to 3.8rem across a 1px track. Unpicked: white fill, ink number, rule border. Hover or focus: red border, scale 1.06. Picked: red fill with white number. Keys 1–5 answer.

**Report section bar.** Sticky under the header, full bleed, sky with a bottom rule. The active section is an ink pill with sky text that slides between tabs.

**Poster step (home).** A full-viewport article (`#lang-<id>`): aria-hidden poster title of the language's short name, the 3D object framed by the camera in front of it, and a three-column billing grid (name with lamp dot and tagline, summary, object caption with a link to the guide).

**Love Signature.** A five-petal bloom in ink on sky: petal length is how much you like to receive, petal opacity follows the score, the dashed inner petal is how you give, and a language-coloured dot marks each giving tip.

**Day rail (home, ≥1100px).** Fixed at the right edge: a 2px track that fills with poster red from top to bottom, a sunlight marker at the current position, and the five language names as links to their posters (`aria-current="step"` on the one in view). Hidden over the hero and once the stage fades.

**Scroll choreography (home).** All of it runs top to bottom and is scrubbed by scroll, never on a timer: the camera descends the object column; each poster title drifts down slower than the page (parallax, ±18svh) while it breathes; each billing block draws its rule from the left, then its three columns drop in from the rule, left to right. Reduced motion: titles at the poster cut, no drift, blocks shown, stage snaps between shots.

**Object stage (guides, couples).** One object swaying slowly in the light, its canvas masked to a soft radial so there is no frame edge.

**Key-art objects.** Real CC0 models, never code-drawn stand-ins (credits in `public/models/CREDITS.md`): a pair of worn leather journals tipped toward the viewer (Words); a gold vintage pocket watch (Time); flowers in two glass vases (Gifts); an English tea set (Acts); two throw pillows in their original zigzag print (Touch). On the home page they hang in one vertical column in page order, the hero's flowers at the top; each turns about a quarter turn as the camera passes, driven by scroll. Budget: under 900 KB per model (meshopt + WebP 1024).

## Do's and Don'ts

### Do:
- **Do** keep every page on the sky-to-haze daylight gradient, with poster-red titles and ink copy.
- **Do** set titles in Mona Sans at width 75%, weight 900, uppercase, line-height 0.84.
- **Do** hang content under a 1px rule at ink 20% instead of putting it in a box.
- **Do** keep language colours to identification: bars, 3px block rules, lamp dots, rim lights.
- **Do** honour reduced motion: the stage snaps between shots, objects stop swaying and the titles stay at the poster cut.
- **Do** keep `public/models/CREDITS.md` and the footer credit line in step with the models.
- **Do** make every scroll movement read top to bottom.
- **Don't** add a floor, contact shadow or light pool under the objects.

### Don't:
- **Don't** add rounded cards, drop shadows or tinted panels to poster surfaces.
- **Don't** add a second typeface; the old serif (Instrument Serif) was removed on purpose.
- **Don't** use hearts, cupids or pink gradients as decoration.
- **Don't** put a small label or eyebrow above a heading.
- **Don't** add the same fade-up to every section; one orchestrated moment per surface.
- **Don't** call the product by the trademarked book title, and keep the Moody Bible Institute notice in the footer.
