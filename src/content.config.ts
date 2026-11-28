import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const faq = z.array(z.object({ q: z.string(), a: z.string() })).default([]);

const languages = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/languages' }),
  schema: z.object({
    language: z.enum(['words', 'time', 'gifts', 'acts', 'touch']),
    title: z.string().max(65),
    description: z.string().min(110).max(160),
    h1: z.string(),
    intro: z.string(),
    image: z.string(),
    published: z.coerce.date(),
    updated: z.coerce.date(),
    faq,
  }),
});

const guides = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/guides' }),
  schema: z.object({
    title: z.string().max(65),
    description: z.string().min(110).max(160),
    h1: z.string(),
    intro: z.string(),
    image: z.string().optional(),
    published: z.coerce.date(),
    updated: z.coerce.date(),
    faq,
  }),
});

export const collections = { languages, guides };
