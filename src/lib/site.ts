export const SITE = {
  name: 'Love Language Lab',
  url: 'https://lovelanguagelab.com',
  domain: 'lovelanguagelab.com',
  description:
    'Take the free love language test — no email, results in 3 minutes. 30 original questions, giving vs receiving scores, and a couples comparison mode.',
  email: 'hello@lovelanguagelab.com',
  locale: 'en_US',
  twitter: '@lovelanguagelab',
  ogDefault: '/images/og-default.jpg',
  trademark:
    'The 5 Love Languages® is a registered trademark of The Moody Bible Institute of Chicago. Love Language Lab is not affiliated with or endorsed by Gary Chapman or Moody Publishers.',
} as const;

export const NAV = [
  { href: '/what-is-my-love-language/', label: 'Guide' },
  { href: '/#languages', label: 'The languages' },
  { href: '/couples/', label: 'Couples' },
  { href: '/science/', label: 'Science' },
] as const;

export const abs = (path: string) => new URL(path, SITE.url).toString();
