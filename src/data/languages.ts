/**
 * Single source of truth for the five love languages.
 * Used by pages, the quiz, result + couples views and the OG image function.
 * (Kept framework-free so Cloudflare Functions can import it too.)
 */
export const LANGUAGE_IDS = ['words', 'time', 'gifts', 'acts', 'touch'] as const;
export type LanguageId = (typeof LANGUAGE_IDS)[number];

export interface Language {
  id: LanguageId;
  name: string;
  short: string;
  slug: string;
  color: string; // fill colour
  ink: string; // AA text colour on cream
  soft: string; // tint
  tagline: string;
  summary: string;
  /** Tips for the person who has this as their top language */
  tipsForYou: string[];
  /** Tips for their partner */
  tipsForPartner: string[];
  /** Ideas used in couples mode "3 things to try this week" */
  tryThisWeek: string[];
}

export const LANGUAGES: Record<LanguageId, Language> = {
  words: {
    id: 'words',
    name: 'Words of Affirmation',
    short: 'Words',
    slug: 'words-of-affirmation',
    color: '#FF6B5B',
    ink: '#B4402F',
    soft: '#FFE3DF',
    tagline: 'Love, said out loud.',
    summary:
      'You feel most cared for when appreciation is put into words — specific praise, encouragement, a note that says “I see you.”',
    tipsForYou: [
      'Tell your partner which words land: “I love it when you notice the effort, not just the result.”',
      'Keep a folder of messages that made you feel loved and reread it on hard days.',
      'Notice non-verbal care too — not everyone grew up with the vocabulary you value.',
    ],
    tipsForPartner: [
      'Be specific: “You handled that call so calmly” beats a generic “You’re great.”',
      'Say it in writing sometimes — a sticky note or a mid-day text lasts longer than you think.',
      'Criticism hits harder here. Lead with what is working before what needs to change.',
    ],
    tryThisWeek: [
      'Send one unprompted text naming something specific you admire about your partner.',
      'At dinner, each share one moment this week when you felt proud of the other.',
      'Leave a short handwritten note somewhere they will find it tomorrow morning.',
    ],
  },
  time: {
    id: 'time',
    name: 'Quality Time',
    short: 'Time',
    slug: 'quality-time',
    color: '#E9B872',
    ink: '#8A6420',
    soft: '#FBEFDB',
    tagline: 'Love, fully present.',
    summary:
      'You feel most cared for through undivided attention — shared moments, real conversation, and phones face-down on the table.',
    tipsForYou: [
      'Ask for time in concrete terms: “Can we have a no-phones walk on Sunday?” works better than “We never hang out.”',
      'Protect one recurring ritual — a weekly breakfast, an evening walk — so connection doesn’t depend on spare time.',
      'Remember that attention can be short and still deep: ten focused minutes count.',
    ],
    tipsForPartner: [
      'Presence beats duration. Put the phone in another room for the first ten minutes after you get home.',
      'Plan something together instead of asking “What do you want to do?” — the planning itself says “you matter.”',
      'Cancelled plans sting more here. If you must reschedule, offer a specific new time right away.',
    ],
    tryThisWeek: [
      'Book a 30-minute, no-screens walk and take turns choosing the questions.',
      'Cook one meal together from start to finish, including the playlist.',
      'Swap your usual scroll before bed for 10 minutes of talking about your day.',
    ],
  },
  gifts: {
    id: 'gifts',
    name: 'Receiving Gifts',
    short: 'Gifts',
    slug: 'receiving-gifts',
    color: '#E58FA6',
    ink: '#A8436A',
    soft: '#FBE4EA',
    tagline: 'Love you can hold.',
    summary:
      'You feel most cared for through thoughtful tokens — not price tags, but proof that someone was thinking of you when you weren’t there.',
    tipsForYou: [
      'Explain that it’s the thought, not the cost — partners often assume this language means “expensive.”',
      'Share a running wishlist or “things I love” note so the guesswork is lower.',
      'Celebrate small gestures out loud; it teaches what lands.',
    ],
    tipsForPartner: [
      'Small and specific wins: their favourite snack, a postcard from your trip, a flower from the walk home.',
      'Remember the dates that matter. Forgetting a birthday hurts more than you might expect.',
      'Wrap it, even simply. The ritual of opening is part of the gift.',
    ],
    tryThisWeek: [
      'Bring home one small thing that reminded you of your partner — under $10.',
      'Make a tiny “coupon” for something they love (a back rub, their pick of film).',
      'Swap one meaningful object each: a photo, a book, a playlist — and explain why.',
    ],
  },
  acts: {
    id: 'acts',
    name: 'Acts of Service',
    short: 'Acts',
    slug: 'acts-of-service',
    color: '#8FB39A',
    ink: '#4D7559',
    soft: '#E5EFE8',
    tagline: 'Love, rolled-up sleeves.',
    summary:
      'You feel most cared for when someone lightens your load — doing the task you dread, without being asked, because they noticed.',
    tipsForYou: [
      'Name the specific tasks that make you feel cared for; “help more” is too vague to act on.',
      'Let your partner do things their way — redoing their help can feel like rejection.',
      'Say thank you for the invisible work, too. It keeps the cycle going.',
    ],
    tipsForPartner: [
      'Notice the friction points in their week and quietly remove one.',
      'Follow through. A promised favour left undone can hurt more than never offering.',
      'Ask “What’s one thing I could take off your plate this week?” — then do it.',
    ],
    tryThisWeek: [
      'Each pick one chore the other dislikes and do it without being reminded.',
      'Prepare tomorrow morning for your partner: coffee set up, bag packed, car warmed.',
      'Sit down together for 15 minutes and split one lingering task you’ve both avoided.',
    ],
  },
  touch: {
    id: 'touch',
    name: 'Physical Touch',
    short: 'Touch',
    slug: 'physical-touch',
    color: '#B6A4E0',
    ink: '#6A55A8',
    soft: '#ECE6F8',
    tagline: 'Love, close by.',
    summary:
      'You feel most cared for through physical closeness — a hand on your back, a long hug, sitting close on the sofa. Always consensual, always mutual.',
    tipsForYou: [
      'Tell your partner what kinds of touch feel caring (not only romantic), and when.',
      'Ask for touch directly — “Can I have a hug?” is clear and kind.',
      'Respect different comfort levels; for some people touch needs more trust or energy.',
    ],
    tipsForPartner: [
      'Small, frequent touch matters: a squeeze of the hand, a hug that lasts six seconds.',
      'In hard moments, closeness can say more than advice. Sit near, offer a hand.',
      'Always check in — consent and comfort come first, every time.',
    ],
    tryThisWeek: [
      'Try a daily six-second hug — long enough to slow down and breathe.',
      'Hold hands on one walk or while watching a film, phones away.',
      'Ask each other: “What kind of touch feels comforting when you’re stressed?”',
    ],
  },
};

export const LANGUAGE_LIST: Language[] = LANGUAGE_IDS.map((id) => LANGUAGES[id]);

/** Abstract, geometric icon paths (24×24 viewBox, stroke-based). Intentionally no hearts. */
export const ICONS: Record<LanguageId, string> = {
  // three nested arcs radiating outward — a voice carrying
  words: 'M5 17a7 7 0 0 1 0-10 M8.5 14.5a3.5 3.5 0 0 1 0-5 M12 12h.01 M15.5 9.5a3.5 3.5 0 0 1 0 5 M19 7a7 7 0 0 1 0 10',
  // two overlapping rings — a shared moment
  time: 'M9 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0 M5 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0',
  // a diamond held inside a circle
  gifts: 'M12 6l6 6l-6 6l-6-6z M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0',
  // two interlocking chevrons — hands passing something on
  acts: 'M4 9l5 5l5-5 M10 15l5-5l5 5',
  // two soft forms leaning into each other
  touch: 'M7 20c-2.5-3-2.5-13 3-16c2 4 2 12-3 16z M17 20c2.5-3 2.5-13-3-16c-2 4-2 12 3 16z',
};
