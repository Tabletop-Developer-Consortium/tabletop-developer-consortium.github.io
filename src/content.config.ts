import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const showcase = defineCollection({
  loader: glob({ pattern: '**/[!_]*.yaml', base: './src/data/showcase' }),
  schema: z.object({
    name: z.string(),
    description: z.string().max(280),
    author: z.string(),
    repo: z.string().url().or(z.literal('')).optional(),
    website: z.string().url().or(z.literal('')).optional(),
    tags: z.array(z.string()).min(1).max(5),
    status: z.enum(['active', 'beta', 'experimental', 'archived']),
    logo: z.string().url().or(z.literal('')).optional(),
  }),
});

const governance = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/data/governance' }),
  schema: z.object({
    title: z.string(),
    order: z.number(),
    lastUpdated: z.coerce.date(),
  }),
});

export const collections = { showcase, governance };
