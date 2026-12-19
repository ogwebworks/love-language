---
name: Love Language Lab
description: A free love language test set as a series of movie posters on cinema red. One lit object, one huge condensed title, a billing block underneath.
colors:
  cinema-red: "#b3202f"
  cinema-red-hot: "#c62a3a"
  oxblood: "#7d1220"
  oxblood-deep: "#5c0b16"
  red-shade: "#a11b2a"
  red-well: "#9a1826"
  cream: "#fff3ef"
  blush-text: "#ffd6cf"
  rule: "rgb(255 243 239 / 0.28)"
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
    backgroundColor: "{colors.cream}"
    textColor: "{colors.cinema-red}"
    rounded: "{rounded.pill}"
    padding: "0.85rem 1.6rem"
    height: "3rem"
  button-primary-hover:
    backgroundColor: "#ffffff"
    textColor: "{colors.cinema-red}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.cream}"
    rounded: "{rounded.pill}"
    padding: "0.85rem 1.6rem"
    height: "3rem"
  agree-dot:
    backgroundColor: "{colors.red-well}"
    textColor: "{colors.cream}"
    rounded: "{rounded.pill}"
    size: "2.4rem"
  agree-dot-picked:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.cinema-red}"
  section-tab-active:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.cinema-red}"
    rounded: "{rounded.pill}"
    padding: "0.5rem 0.875rem"
---

# Design System: Love Language Lab

## Overview

**Creative North Star: "The One-Sheet"**

Every love language is a film, and every screen is its poster. A one-sheet has three parts and nothing else: key art lit like a product shot, a title too big to ignore, and a billing block of small, tall copy under a thin rule. The site keeps to that. The home page is a run of five posters, each with a 3D object that is plainly about its language: a worn journal, a pocket watch, flowers in glass, a tea set already poured, and two cushions side by side. All five are real CC0 models, lit by the red around them. Each object passes through its own title. The test, the result report and the guides are printed on the same red stock.

The red is drenched, not accented: it is the paper, not a highlight. Cream is the only ink. The five language colours appear only where a language is being identified (score bars, a rule over a day in the plan, a rim light on an object), never as decoration. The world rejects pink hearts and cupid motifs, clinical dashboards, and grids of rounded cards.

**Key Characteristics:**
- Cinema red ground everywhere, darkening to oxblood at the vignette.
- One typeface, Mona Sans, pushed to its narrowest, heaviest cut for titles.
- 3D objects as key art, threaded through their titles: filled letters behind, outlined letters in front.
- No floor and no shadows: objects hang in the light and sway slowly.
- No boxes: content hangs under thin cream rules.
- One orchestrated motion per surface; scroll moves the camera, not the copy.

## Colors

One red, one cream, and five identification colours that never decorate.

### Primary
- **Cinema Red** (#b3202f): the page itself, on every route. Also the text colour on cream fills (primary button, picked scale dot, active tab).
- **Hot Red** (#c62a3a) and **Oxblood** (#7d1220): the centre and edge of the radial sweep behind the stage (`radial-gradient(120% 90% at 50% 45%, #c62a3a, #b3202f 45%, #7d1220)`).
- **Deep Oxblood** (#5c0b16): the darkest vignette stop and the shadow tone under objects.

### Neutral
- **Cream** (#fff3ef): all text, rules, primary buttons, focus rings and the key light in the 3D scene.
- **Blush Text** (#ffd6cf): secondary copy (intros, captions, meta lines).
- **Rule** (cream at 28%): every hairline: billing rules, header and tab borders, scale track.
- **Red Shade** (#a11b2a) and **Red Well** (#9a1826): the few tonal fills that remain, used for the footer band and for the unpicked scale dots.

### Tertiary (identification only)
- **Words** (#f2473b), **Time** (#f6b800), **Gifts** (#ec5aa0), **Acts** (#16a86e), **Touch** (#a98be6): one per love language. Used for score bars, the 3px rule over a language's block, the lamp dot beside a language name and the rim light behind its object.

### Named Rules
**The One Ink Rule.** Text is cream (or blush for secondary). Never set copy in a language colour, and never put red text on red.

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
**The Through-the-Title Rule.** Every poster title is set twice: a filled copy under the 3D canvas and a cream outline copy (stroke about 0.008em) over it, so the object looks threaded through the letters. Never move the filled title above the canvas to "fix" legibility; move the camera instead.

**The Breathing Title Rule.** Poster titles animate on Mona Sans's width and weight axes with the scroll: wide and light (width 125%, weight 200) on the way in, the poster cut (75%, 900) while the object is on screen, wide again on the way out. The hero title squeezes in once on load. Reduced motion shows the poster cut only.

**The No-Eyebrow Rule.** No small label above a heading. If context is needed, it goes under the title, in the billing block.

## Layout

A centred page container (`container-page`) with 16px gutters on phones. Each surface is a sequence of posters: a title, then a billing block of two or three columns on desktop that collapses to one column under 768px. Sections are spaced widely (about 8rem between report sections) so each title owns its screen. On the home page each language step is a full viewport tall, with its title centred behind the object and the billing grid along the bottom.

Breakpoints follow Tailwind defaults; the header switches to a second nav row under 768px (`md`), and any sticky bar beneath it offsets to match (6.3rem on phones, 4rem above).

## Elevation & Depth

Flat. Depth comes from the 3D scene, not from shadows on UI, and the scene has no floor, light pool or contact shadow either. The stage uses an ACES-tone-mapped renderer with a cream key spotlight overhead and a language-coloured rim light behind each object; the canvas is transparent so the CSS red sweep shows through.

Layers on the home page, bottom to top: red sweep (z0), poster titles (z1), WebGL canvas (z2), billing copy (z3), the opaque content that follows the stage (z4), footer (z5). `.stage-content` must not create a stacking context.

**Shadow Vocabulary:** none on UI. The legacy `--shadow-card` and `--shadow-lift` tokens still exist but nothing on the poster surfaces uses them.

## Shapes

Square by default. Panels have no corners because they have no box: a "card" is a thin cream rule with copy hanging under it. The only rounded shapes are functional: pill buttons, the circular agreement dots, the active tab pill, and the 6px focus ring radius. Language blocks may carry a 3px top rule in their colour instead of the cream hairline.

## Components

**Primary button.** Cream pill, red text, 3rem tall. Hover goes to pure white; press scales to 0.97. One per screen where possible.

**Ghost button.** Transparent pill with a 1px cream inset outline at 50%; full cream on hover.

**Billing block.** `border-top: 1px solid` rule, 1rem above the copy, no background, no side padding. This is what `.card` and `.glass` render as everywhere.

**Agreement scale.** Five circles that grow from 2.4rem to 3.8rem across a 1px track. Unpicked: red well fill, cream number, rule border. Hover or focus: cream border, scale 1.06. Picked: cream fill with red number. Keys 1–5 answer.

**Report section bar.** Sticky under the header, full bleed, red with a bottom rule. The active section is a cream pill with red text that slides between tabs.

**Poster step (home).** A full-viewport article: aria-hidden poster title of the language's short name, the 3D object framed by the camera in front of it, and a three-column billing grid (name with lamp dot and tagline, summary, object caption with a link to the guide).

**Love Signature.** A five-petal bloom printed in cream on red: petal length is how much you like to receive, petal opacity follows the score, the dashed inner petal is how you give, and a language-coloured dot marks each giving tip.

**Object stage (guides, couples).** One object swaying slowly in the light, its canvas masked to a soft radial so there is no frame edge.

**Key-art objects.** Real CC0 models, never code-drawn stand-ins (credits in `public/models/CREDITS.md`): a pair of worn leather journals tipped toward the viewer (Words); a gold vintage pocket watch (Time); flowers in two glass vases (Gifts); an English tea set (Acts); two throw pillows in plain cream linen (Touch). **Lit by the red:** the environment is a room tinted with the sweep, a red light bounces up from below, the hemisphere ground is the sweep colour, and each rim light is red warmed by the language colour. A model whose own print fights the red is re-tinted to cream rather than shown as shipped. Budget: under 900 KB per model (meshopt + WebP 1024).

## Do's and Don'ts

### Do:
- **Do** keep every page on Cinema Red (#b3202f) with cream (#fff3ef) type.
- **Do** set titles in Mona Sans at width 75%, weight 900, uppercase, line-height 0.84.
- **Do** hang content under a 1px rule at cream 28% instead of putting it in a box.
- **Do** keep language colours to identification: bars, 3px block rules, lamp dots, rim lights.
- **Do** honour reduced motion: the stage snaps between shots, objects stop swaying and the titles stay at the poster cut.
- **Do** keep the MIT notice for the hand models in `public/models/CREDITS.md` and the credit line in the footer.
- **Don't** add a floor, contact shadow or light pool under the objects.

### Don't:
- **Don't** add rounded cards, drop shadows or tinted panels to poster surfaces.
- **Don't** add a second typeface; the old serif (Instrument Serif) was removed on purpose.
- **Don't** use hearts, cupids or pink gradients as decoration.
- **Don't** put a small label or eyebrow above a heading.
- **Don't** add the same fade-up to every section; one orchestrated moment per surface.
- **Don't** call the product by the trademarked book title, and keep the Moody Bible Institute notice in the footer.
