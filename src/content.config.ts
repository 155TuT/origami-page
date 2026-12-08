import { defineCollection, type SchemaContext } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

function manuscripts(directory: string, exclude: string[] = []) {
  return glob({
    base: "./content/" + directory,
    pattern: ["*.md", "*/index.md", ...exclude],
    // Keep both source files until their public slugs can be checked together.
    generateId: ({ entry }) => entry,
  });
}

function photo({ image }: SchemaContext) {
  return z.object({
    src: z.union([z.url({ protocol: /^https?$/ }), image()]),
    alt: z.string().min(1),
    caption: z.string().optional(),
  });
}

function commonFields(context: SchemaContext) {
  return z.object({
    slug: z.string().min(1).optional(),
    title: z.string().min(1),
    description: z.string().min(1),
    date: z.coerce.date(),
    tags: z.array(z.string().min(1)).default([]).transform(tags => [...new Set(tags)]),
    ruling: z.enum(["blank", "ruled", "grid"]).default("blank"),
    sticky: z.number().optional(),
    cover: photo(context).optional(),
  });
}

function articleFields(context: SchemaContext) {
  return commonFields(context).extend({ art: z.enum(["crane", "river"]).optional() });
}

export const collections = {
  posts: defineCollection({
    loader: manuscripts("posts", ["!draft/**"]),
    schema: context => articleFields(context).extend({
      legacyPath: z.string().regex(/^\d{4}\/\d{2}\/\d{2}\/[^/]+$/).optional(),
    }),
  }),
  works: defineCollection({
    loader: manuscripts("works"),
    schema: articleFields,
  }),
  albums: defineCollection({
    loader: manuscripts("albums"),
    schema: context => commonFields(context).extend({ photos: z.array(photo(context)).min(1) }),
  }),
  drafts: defineCollection({
    loader: import.meta.env.DEV ? manuscripts("posts/draft") : () => [],
    schema: context => articleFields(context).extend({ category: z.string().optional() }),
  }),
};
