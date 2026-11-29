# Gemini image prompts — Love Language Lab

Paste each prompt into Gemini (gemini.google.com → "Create image"). Download the result and save it in `public/images/` with the **exact file name** shown, replacing the placeholder `.jpg`. Then run:

```bash
npm run images
```

Shared art direction (already included in every prompt): warm editorial lifestyle photography, soft natural light, shallow depth of field, a palette of warm cream, blush, coral, amber, jade and violet accents, natural film grain, no text, no logos, no watermarks, faces not centered or fully frontal (mood, not portraits).

Images are mood/editorial only. Never present them as real users, testimonials or staff. The site's footer already says so.

| File name | Aspect ratio | Prompt |
|---|---|---|
| `hero-couple-kitchen.jpg` | 3:2 landscape | Editorial lifestyle photo of a couple in their thirties cooking together in a sunlit home kitchen, one stirring a pot while the other leans in laughing, warm morning window light, cream walls, a coral linen tea towel and amber glass jars, shallow depth of field, candid moment, faces partly turned away, natural film grain, no text, no logos |
| `quality-time-walk.jpg` | 4:5 portrait | Two people walking side by side on a quiet tree-lined path at golden hour, seen from behind and slightly to the side, deep in conversation, no phones, long soft shadows, warm amber and blush tones in the sky, editorial lifestyle photography, shallow depth of field, natural film grain, no text, no logos |
| `words-note-mirror.jpg` | 4:5 portrait | Close-up of a small handwritten paper note stuck to a bathroom mirror in soft morning light, the handwriting is out of focus and illegible, a sprig of eucalyptus and a ceramic cup on the sink, cream and coral tones, editorial still-life photography, shallow depth of field, natural film grain, no readable text, no logos |
| `gifts-small-box.jpg` | 4:5 portrait | Two hands holding out a small, simply wrapped gift box tied with a rose-pink satin ribbon, warm window light, cream knitted sleeve, soft blush background, editorial still-life photography, shallow depth of field, natural film grain, no text, no logos |
| `acts-coffee-morning.jpg` | 4:5 portrait | A freshly made cup of coffee in a speckled ceramic mug next to a packed tote bag and a set of keys on a kitchen counter at dawn, soft jade-green plant leaves in the corner, gentle steam rising, warm cream light, editorial still-life photography, shallow depth of field, natural film grain, no text, no logos |
| `touch-hands-sofa.jpg` | 4:5 portrait | Close-up of two hands gently intertwined resting on a soft violet-grey sofa cushion in warm evening lamp light, cosy knitted throw, intimate but not sensual, editorial lifestyle photography, shallow depth of field, natural film grain, no text, no logos |
| `couples-phone-compare.jpg` | 3:2 landscape | A couple sitting close together on a sofa looking at a phone screen and smiling, the screen glows softly and its content is not visible, warm evening light, cream and violet cushions, editorial lifestyle photography, shallow depth of field, faces partly turned, natural film grain, no text, no logos |
| `science-desk.jpg` | 3:2 landscape | A tidy wooden desk with an open academic journal, a notebook with out-of-focus handwritten notes, reading glasses and a mug of tea, soft daylight, muted plum and amber tones, editorial still-life photography, shallow depth of field, natural film grain, no readable text, no logos |
| `og-default.jpg` *(optional)* | 1200×630 | Already generated from the 3D knot. Only replace it if you want a photo instead. |

## Tips
- If a result shows readable text or a logo, regenerate it. Gemini sometimes adds them despite the prompt.
- Keep people diverse across the set (ages, ethnicities, couple types) so no single image reads as "the" couple.
- Then update the alt text in `src/data/images.ts` if anything in your image differs from the description.
