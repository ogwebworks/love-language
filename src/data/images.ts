/**
 * Editorial images (AI-generated with Gemini — mood only; never presented as real users,
 * testimonials or staff). Alt text describes what the image shows.
 */
export const IMAGES = {
  'hero-couple-kitchen': {
    alt: 'A couple laughing together while cooking in a sunlit kitchen, one stirring a pot while the other leans in close.',
  },
  'quality-time-walk': {
    alt: 'Two people walking side by side on a quiet path at golden hour, deep in conversation, phones nowhere in sight.',
  },
  'words-note-mirror': {
    alt: 'A handwritten note stuck to a bathroom mirror reading a short, affectionate message, morning light on the glass.',
  },
  'gifts-small-box': {
    alt: 'A small, simply wrapped gift box with a ribbon resting in open hands.',
  },
  'acts-coffee-morning': {
    alt: 'A freshly made cup of coffee set beside a packed bag on a kitchen counter, ready for someone’s morning.',
  },
  'touch-hands-sofa': {
    alt: 'Two hands gently intertwined on a soft sofa cushion in warm evening light.',
  },
  'couples-phone-compare': {
    alt: 'A couple sitting close on a sofa, comparing something on a phone screen and smiling.',
  },
  // Keepsakes: studio renders of CC0 scanned 3D models from Poly Haven (gift boxes and notes modelled in code)
  'keep-words': {
    alt: 'Handwritten notes reading “You make the ordinary days feel special” and “Proud of you!” resting on old postcards.',
  },
  'keep-time': {
    alt: 'An antique brass pocket watch lying on a pale yellow backdrop.',
  },
  'keep-gifts': {
    alt: 'A pink gift box tied with a plum ribbon bow, beside a smaller white one.',
  },
  'keep-acts': {
    alt: 'A china teapot, sugar bowl and cup of tea, with a croissant set beside them.',
  },
  'keep-touch': {
    alt: 'Two soft plum and pink chevron cushions leaning together.',
  },
  'keep-science': {
    alt: 'An open leather notebook with pencils, and a pair of round reading glasses resting on the page.',
  },
  'science-desk': {
    alt: 'A tidy desk with an open research journal, a notebook of handwritten notes, reading glasses and a mug of tea.',
  },
} as const;

export type ImageName = keyof typeof IMAGES;
