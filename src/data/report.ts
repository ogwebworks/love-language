/**
 * Extra copy for the result report: what fills / drains each language,
 * playful "love style" archetypes for top-two combinations, and the
 * ingredients of the 7-day plan. Framework-free.
 */
import type { LanguageId } from './languages';

export const FILLS: Record<LanguageId, { fills: string[]; drains: string[]; dayIdea: string }> = {
  words: {
    fills: ['Specific compliments about effort and character', 'Encouraging messages before something hard', 'Hearing “I’m proud of you” out loud', 'Notes you can keep and reread'],
    drains: ['Criticism with no warmth around it', 'Sarcasm and eye-rolls', 'Effort that goes unacknowledged', 'Silence after you’ve shared something important'],
    dayIdea: 'Swap one specific appreciation each: name something the other did this week.',
  },
  time: {
    fills: ['Undivided attention with phones away', 'Long conversations that run over time', 'Shared rituals you can count on', 'New experiences, just the two of you'],
    drains: ['Being half-listened to', 'Last-minute cancellations', 'Only ever getting leftover energy', 'Screens at the dinner table'],
    dayIdea: 'Take a 30-minute, phone-free walk and ask one question you’ve never asked.',
  },
  gifts: {
    fills: ['Small surprises that prove you were remembered', 'Souvenirs from time apart', 'Meaningful dates remembered', 'A gift with a story behind it'],
    drains: ['Forgotten birthdays and anniversaries', 'Last-minute, thoughtless presents', 'Gifts dismissed as “materialistic”', 'Careless handling of a meaningful object'],
    dayIdea: 'Bring home one small thing under $10 that made you think of the other.',
  },
  acts: {
    fills: ['A dreaded task handled without being asked', 'Follow-through on promised help', 'A fair, shared load at home', 'Mornings made easier by someone else'],
    drains: ['“I’ll do it later” that never happens', 'Having to ask for the same thing again', 'Mess left behind for you to fix', 'Help that has to be redone'],
    dayIdea: 'Each quietly take one chore the other dislikes off their plate.',
  },
  touch: {
    fills: ['Long, unhurried hugs', 'Holding hands on a walk', 'Sitting close on the sofa', 'A reassuring hand in a hard moment'],
    drains: ['Physical distance for long stretches', 'Pulling away during conflict', 'Rushed, absent-minded affection', 'Any touch that isn’t wanted'],
    dayIdea: 'Try a six-second hug at hello and goodbye — long enough to breathe.',
  },
};

export interface Archetype { name: string; line: string; description: string }

const key = (a: LanguageId, b: LanguageId) => [a, b].sort().join('+');

const ARCHETYPES: Record<string, Archetype> = {
  [key('words', 'time')]: { name: 'The Deep Talker', line: 'Closeness, said out loud.', description: 'You feel most loved in long, honest conversations where you’re both fully present and saying what you really mean. Attention and words are your two favorite ingredients.' },
  [key('words', 'gifts')]: { name: 'The Keepsake Collector', line: 'Love you can reread.', description: 'Cards, notes and small tokens with meaning tell you that you were thought of. You probably still have messages from years ago — and you treasure them.' },
  [key('words', 'acts')]: { name: 'The Teammate', line: 'Say it, then show it.', description: 'You want appreciation spoken and support delivered. A partner who notices your effort and helps carry the load makes you feel unbeatable.' },
  [key('words', 'touch')]: { name: 'The Warm Heart', line: 'Affection in every form.', description: 'Spoken affection and physical closeness are what fill you up. “I love you” plus a long hug is close to your perfect sentence.' },
  [key('time', 'gifts')]: { name: 'The Memory Maker', line: 'Moments, kept.', description: 'You love shared experiences — and the little mementos that make them last. Tickets, photos and places you went together mean a lot.' },
  [key('time', 'acts')]: { name: 'The Steady Partner', line: 'Present and dependable.', description: 'Showing up — with full attention and practical help — is what love looks like to you. Reliability isn’t boring to you; it’s romantic.' },
  [key('time', 'touch')]: { name: 'The Cozy Soul', line: 'Close, and in no hurry.', description: 'Slow evenings, leaning into each other, nowhere else to be. You feel most loved when time and closeness come together.' },
  [key('gifts', 'acts')]: { name: 'The Thoughtful Planner', line: 'Care you can see.', description: 'You notice evidence of thought — a surprise that fits perfectly, a problem solved before you mentioned it. Effort and foresight speak loudly to you.' },
  [key('gifts', 'touch')]: { name: 'The Romantic', line: 'Tangible, physical love.', description: 'Flowers and a long embrace; a surprise and a kiss. You like love you can hold — in your hands and in someone’s arms.' },
  [key('acts', 'touch')]: { name: 'The Grounded Lover', line: 'Care through hands.', description: 'Love is practical and physical for you: someone who helps with what’s hard and holds you when it’s hard. Few words needed.' },
};

export function archetype(a: LanguageId, b: LanguageId): Archetype {
  return ARCHETYPES[key(a, b)]!;
}

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
