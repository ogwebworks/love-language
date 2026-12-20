---
version: 2
slug: "src-pages-index-astro"
primary_target: "src/pages/index.astro"
related_targets: ["src/pages/test/index.astro","src/pages/result/index.astro"]
---

# Home + test + result (Love Language Lab)

Scope: home page (`src/pages/index.astro`), test page, result report, couples view; guides inherit.
Mode: Persuade (home, motion carries the voice); Operate (test, result: fast feedback only).
Audience/job: people on their phone, usually evening on the couch, often beside a partner, who want an insightful answer about how they give and receive love.
Proof: real quiz items, real scoring (giving vs receiving), real result previews. No testimonials or stats exist; none are invented.
Constraints: question 1 stays in the hero above the fold; every quiz and result feature stays; WCAG AA; reduced motion respected; no 3D objects.

## Direction contract (client-picked)

THESIS: The test is a love letter. Handwritten plum headlines on lilac paper; everything practical on white notes in Figtree.
PICKS: font 12 Dancing Script (headings only), palette 7 Lilac & plum, layout 2 (centred letter hero, Q1 as a note) + layout 3 (preview of the result).

## Motion thesis

- Focal moment: the letter arrives. Envelope rises, flap opens, the Q1 note slides out and settles; the envelope drops away; the headline writes itself in. Under 1.7 s, Q1 usable throughout.
- Scroll as meaning: a pinned "what you get" stage where scrolling builds the result (bars fill, re-sort into rank, partner bars join). A pinned horizontal track for the five languages; each name writes in at centre.
- Supporting: headings write in left to right; scroll-linked band of handwritten language words; hero lines drift apart on exit; answering sends the note off.
- Feedback: answer dots spring, the picked dot fills plum, the note lifts away.
- Budget: transforms, opacity and clip-path only; one rAF-driven scroll handler per section via motion's `scroll()`; nothing loops offscreen.
- Reduced motion / no JS: final states, normal document flow, no pinning.
