# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
US adults and couples who search "love language test" or "what is my love language" and want a quick, private answer. Typical situation: on a phone, often during a relationship moment (a new relationship, a rough patch, a date-night conversation), wanting to understand how they give and receive care and to share that with a partner.

## Product Purpose
Love Language Lab is a free love language test: 30 questions, no email, results in about three minutes. It scores all five love languages, splits each into giving and receiving, and offers a couples comparison through a private link. Success means people finish the test, understand their result, and use it to start a conversation with their partner; for the business, ranking for "love language test" and "what is my love language".

## Positioning
- Free with no email gate, before or after results.
- Scores giving and receiving separately, not one label.
- Couples mode compares two profiles side by side from a private link, with no accounts and no names.
- Honest about the science: summarises the 2024 review by Impett, Park and Muise (Current Directions in Psychological Science) and frames results as conversation starters, not personality types.

## Operating Context
Arrives from search on mobile, takes the test in one sitting, shares the result link or invites a partner by message. Guide pages (one per language, a "what is my love language" guide, a science summary) are read before or after the test.

## Capabilities and Constraints
- Astro static site on Cloudflare Pages; Cloudflare KV stores anonymous result IDs and couples pairs (scores only, no personal data); Satori share images.
- 30 original quiz items (20 agreement items, 10 forced-choice pairs); never copy or paraphrase the official quiz.
- All indexable text is server-rendered; result, test and couples pages are noindex.
- Email signup exists but stays off until a provider and privacy review are chosen.
- Analytics events: test_start, test_complete, share_click, couples_invite, email_signup (provider undecided).

## Brand Commitments
- Name: Love Language Lab (lovelanguagelab.com).
- Never use "5 Love Languages" as our name or as a brand in headings; footer carries the Moody Bible Institute trademark notice and a non-affiliation statement.
- Voice: warm, smart, a little playful, science-honest.

## Evidence on Hand
- Real content: quiz items (src/data/quiz.json), five long-form language guides, the "what is my love language" guide and the science summary (src/content/).
- No testimonials, user counts, ratings, press or benchmarks exist. Do not fabricate any.
- No real photography yet; placeholder images only. Gemini prompts for future photos are in docs/image-prompts.md. AI images are mood only and never presented as real users.

## Product Principles
1. Respect the person's time and privacy: no gates, no dark patterns.
2. Show the whole mix, not a single label.
3. Be honest about what the research does and doesn't support.
4. Make the result useful between two people, not just interesting to one.

## Accessibility & Inclusion
WCAG 2.1 AA, keyboard-complete quiz, prefers-reduced-motion respected everywhere, fast on mobile (LCP under 1.5 s target). Inclusive of all couple types and genders.
