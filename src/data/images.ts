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
  // Keepsakes: stock photos from Unsplash (Unsplash License), square-cropped; the research print is a studio render of CC0 Poly Haven models.
  'keep-words': {
    alt: 'A fountain pen mid-word on a handwritten letter.',
  },
  'keep-time': {
    alt: 'Two people on bicycles reaching across to hold hands, silhouetted against a pink sunset.',
  },
  'keep-gifts': {
    alt: 'Hands holding out a small gift wrapped in brown paper and red-and-white string.',
  },
  'keep-acts': {
    alt: 'A couple cooking together at the stove, one reading out the recipe.',
  },
  'keep-touch': {
    alt: 'Two hands reaching for each other in the sun, their shadows holding hands on the grass below.',
  },
  'keep-science': {
    alt: 'An open leather notebook with pencils, and a pair of round reading glasses resting on the page.',
  },
  'science-desk': {
    alt: 'A tidy desk with an open research journal, a notebook of handwritten notes, reading glasses and a mug of tea.',
  },
} as const;

export type ImageName = keyof typeof IMAGES;
