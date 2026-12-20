---
name: Love Language Lab
description: A free love language test written like a love letter. Lilac paper, plum ink, handwritten headlines, and the questions on white notes.
colors:
  paper: "#ece4ff"
  paper-deep: "#e2d8fb"
  note: "#ffffff"
  plum: "#5a2a82"
  plum-press: "#47206a"
  ink: "#2a1a3d"
  ink-muted: "#5b4a72"
  blush: "#f3c4dc"
  footer: "#3b1c58"
  envelope: "#3a1858"
  wax: "#7a0f36"
  rule: "rgb(42 26 61 / 0.14)"
  words: "#f2473b"
  time: "#f6b800"
  gifts: "#ec5aa0"
  acts: "#16a86e"
  touch: "#7d5fd9"
typography:
  script:
    fontFamily: "Dancing Script, Script Fallback, cursive"
    fontWeight: 700
    lineHeight: 0.95-1.05
    letterSpacing: "0"
    use: "h1, h2, big display words only (2rem and up)"
  sans:
    fontFamily: "Figtree, Figtree Fallback, ui-sans-serif, system-ui, sans-serif"
    fontWeight: "400 body, 500 labels, 600-700 questions, h3, buttons"
    use: "everything you read or tap"
rounded:
  pill: 999px
  note: 1.1rem
  card: 1.4rem
  arch: "999px 999px 1.25rem 1.25rem"
---

# Design System: Love Language Lab

## Overview

The site reads like a love letter: handwritten plum headlines on lilac paper, and everything practical (questions, answers, scores, buttons) in a plain, round sans on white notes. The client chose each part from visual boards: font 12 (Dancing Script), palette 7 (Lilac & plum), and a mix of layout 2 (centred letter hero, question as a note) and layout 3 (preview of the result).

One 3D scene: the sealed envelope, its letter and the keepsakes inside it, built in code (three.js), because a letter is what the site is about. The envelope is plum card so it stands off the lilac page; its wax seal is crimson, lit matte so it reads as wax.

**Keepsakes** are the main imagery: five polaroid prints, one real photo per language (a pen writing a letter for words, a couple cycling hand in hand at sunset for time, hands offering a wrapped gift for gifts, a couple cooking together for acts, hands held in the sun for touch). They are stock photos from Unsplash (Unsplash License), square-cropped (`public/images/keep-*.jpg`) and credited in the footer and on About. The research print is a studio render of CC0 Poly Haven models. Never present stock photos as users or testimonials. No page loader.

**The paper plane** (`scripts/flight.ts`) is the one element that crosses the whole page: a dart folded from the letter paper (rules, handwriting, a blush heart) that flies down the page with the scroll, hugging the side margins and crossing quickly, banking into turns and bobbing while you rest. It leaves a faint dotted plum trail behind the content and lands beside the closing "Find your mix". Motion-ok and WebGL only; one small moving canvas, never full screen.

## Colors

- **Paper `#ece4ff`**: page background everywhere. `#e2d8fb` for a tinted band (the science call-out).
- **Note `#ffffff`**: questions, result cards, arches, the report sections.
- **Plum `#5a2a82`**: headlines, primary buttons, focus ring, selected answers. The only action colour. Press state `#47206a`.
- **Ink `#2a1a3d`** body text; **muted `#5b4a72`** secondary text (AA on paper and white).
- **Blush `#f3c4dc`**: the footer wordmark, the partner bars on plum, text selection, the envelope lining and "For you". Small doses only.
- **Envelope `#3a1858`** and **wax `#7a0f36`** (renders as crimson under the scene light): the 3D envelope only. Never UI.
- **Footer `#3b1c58`**: the one dark surface.
- **Language colours** identify the five languages only (bars, arch top edges, dots). Text in a language colour uses its `ink` variant from `src/data/languages.ts`.

### Named Rules
- One action colour: plum. Never a second button colour.
- Language colours never carry text at their fill shade.

## Typography

- **Dancing Script 700** for `h1`, `h2`, `.poster-title`, `.d-roman`/`.d-italic`, the brand name and big display words (arch names, weekday names, the result's love style). Never tracked, never uppercase, never under ~2rem except the header brand.
- **Figtree** for everything else, including quiz questions (600–700), h3 (700), labels and eyebrows (600), body (400).
- Script needs room: line-height 0.95–1.05 and extra bottom padding where descenders sit near other text. Clip-path reveals must extend below the box.

## Layout

- Home: two-column hero (headline, one line, Question 1 on a tilted white note, link to the full test; the plum envelope's address side on the right with three keepsakes peeking over its top edge, above the note on phones), then the letter ("Five ways people feel loved", one line per language, each linking to its guide) with the five keepsake prints around it (three left, two right; above and below on phones), then "What you get at the end" (the board is a sheet of the same paper), the research call-out with its print, FAQ (heading and a short aside stick on the left, questions on the right) and a final call to action under a fan of the five prints.
- Question 1 is always above the fold on a laptop and a phone.
- Content width 77.5rem with `max(5vw, 1rem)` gutters. Sections use 3.5–6.5rem vertical padding.

## Motion

- **Focal moment, the sealed letter** (`scripts/envelope-3d.ts`, three.js, loaded lazily after the page is usable): one sticky canvas behind the hero and the letter. The envelope floats into the hero slot showing "For you" and a stamp, three keepsake prints rise from behind it, it tilts with the mouse, then on scroll the prints duck away and it lifts to centre and flips to its crimson wax seal. The seal cracks along a hairline and falls away, the pink-lined flap swings open, the letter slides out, the envelope drops, and the gate-folded letter opens to face you. The real HTML letter is pinned exactly over the 3D sheet and writes in line by line; as each language's line writes, its keepsake print slides out from behind the letter. At the end the letter and prints are sent up and away. Lenis smooths wheel scrolling on the home page.
- **Hero entrance** (`Hero.astro`, CSS): the headline writes in line by line and the note rises in. The note works throughout.
- **Scroll builds the result** (`scripts/home-motion.ts`, motion's `scroll()`): a pinned board where bars fill, rows re-sort into rank, then the partner's bars join. Steps on the left track the phase.
- **Closing fan**: the five prints start stacked and deal out into a fan when the final section comes into view.
- **Supporting**: `.write` headings write in left to right (clip-path on an inner span); a band of handwritten names and taglines slides with scroll; hero lines drift apart on exit; answering lifts the note away; page titles (`h1.poster-title`) write in on load site-wide.
- Only transform, opacity and clip-path. Ease `cubic-bezier(0.16, 1, 0.3, 1)`. No loops.
- Reduced motion, no JS or no WebGL: final states in normal flow, no pinning; the hero shows a drawn plum envelope (SVG), the letter is a plain sheet of paper with the five prints beside it, and the fan is already open.

## Elevation & Depth

Soft plum-tinted shadows under white notes (`--shadow-card`, `--shadow-lift`). No glass except the sticky header, which blurs content scrolling underneath.

## Shapes

- Notes 1.1rem, cards 1.4rem, buttons and chips fully round.
- **Arch**: `999px 999px 1.25rem 1.25rem` with a 6px top edge in the language colour. Used for the five languages on the home page and as the panel on guide pages (`LangArch.astro`).
- The hero note sits at −1.5° and straightens on hover or focus.

## Components

- `Hero.astro`: letter hero with the Question 1 form (saves the answer, opens `/test/` at question 2).
- `LangArch.astro`: arch panel for guide and couples pages.
- Agreement scale (`.agree-*`): five growing rings, plum when picked.
- Buttons: `.btn-primary` plum, `.btn-ghost` plum outline.
- Social images: `functions/og/result/[id].ts` and `scripts/make-og-default.mjs` use the same lilac, plum, Dancing Script and Figtree.

## Do's and Don'ts

### Do:
- Keep the handwriting big and the rest plain.
- Show real product (questions, scores) instead of decoration.
- Let motion explain the product (a letter arriving, a result being built), never decorate.
- Respect reduced motion: every motion has a finished, static state.

### Don't:
- Set questions, answers, numbers or small labels in script.
- Add 3D objects outside the envelope scene, a second accent colour or photos posing as users.
- Use imagery other than the keepsake prints.
- Use "5 Love Languages" as our name or as a branded heading.
