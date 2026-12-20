---
version: 3
slug: "src-pages-index-astro"
primary_target: "src/pages/index.astro"
related_targets: ["src/pages/test/index.astro","src/pages/result/index.astro"]
---

# Home + test + result (Love Language Lab)

Scope: home page (`src/pages/index.astro`), test page, result report, couples view; guides inherit.
Mode: Persuade (home, motion carries the voice); Operate (test, result: fast feedback only).
Audience/job: people on their phone, usually evening on the couch, often beside a partner, who want an insightful answer about how they give and receive love.
Proof: real quiz items, real scoring (giving vs receiving), real result previews. No testimonials or stats exist; none are invented.
Constraints: question 1 stays in the hero above the fold; every quiz and result feature stays; WCAG AA; reduced motion respected; the only 3D object is the sealed envelope and letter (client asked for real-time 3D, direction 2 of 10).

## Direction contract (client-picked)

THESIS: The test is a love letter. Handwritten plum headlines on lilac paper; everything practical on white notes in Figtree.
PICKS: font 12 Dancing Script (headings only), palette 7 Lilac & plum, direction 2 "The sealed letter" (from 10 directions distilled from ~970 MotionSites demos), built as real-time 3D (three.js).

## Motion thesis

- Focal moment: the sealed letter. A 3D envelope (address side, "For you", stamp) rides in the hero slot; scrolling lifts it to centre, flips it to the wax seal, cracks the seal, opens the flap, draws the letter out and drops the envelope; the gate-fold letter opens to face you and the HTML letter (five languages, linked) writes in over it, then is sent up and away.
- Scroll as meaning: the pinned "what you get" board builds the result (bars fill, re-sort into rank, partner bars join).
- Supporting: headline writes in, note rises in, headings write in, hero lines drift apart on exit, answering sends the note off. Lenis smooth wheel scrolling.
- Budget: three.js chunk (~145 KB gzip) loaded lazily after fonts, only with WebGL and no Save-Data; pixel ratio capped (1.5 phones, 1.75 desktop); render loop runs only while the scene is on screen; the idle float settles after ~8 s.
- Reduced motion / no JS / no WebGL: final states, normal document flow, no pinning; drawn SVG envelope in the hero and a plain paper letter.
