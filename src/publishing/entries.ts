import { getCollection, type CollectionEntry } from "astro:content";
import { sectionURL } from "../navigation/sections";
import { indexBySlug } from "./slugs";

export type PublicCollection = "posts" | "works" | "albums";
type Collection = PublicCollection | "drafts";
export type Entry<C extends Collection = Collection> = CollectionEntry<C> & { slug: string };
export type PublishedEntry = Entry<PublicCollection>;
export type Ruling = Entry["data"]["ruling"];

const sections = { posts: "articles", works: "works", albums: "albums", drafts: "articles" } as const;

async function collectionIndex<C extends Collection>(collection: C) {
  return indexBySlug(collection, await getCollection(collection));
}

// All production pages share the footer's work lookup. Development re-reads edits.
let publishedWorks: Promise<Map<string, Entry<"works">>> | undefined;
export async function configuredWork(slug: string) {
  const works = await (import.meta.env.DEV ? collectionIndex("works") : publishedWorks ??= collectionIndex("works"));
  const work = works.get(slug.normalize());
  if (!work) throw new Error(`site.config.ts 引用了不存在的作品：${slug}`);
  return work;
}

export function entryURL(entry: Entry) {
  // Astro normalizes static path parameters and matches them with decodeURI.
  const slug = encodeURI(entry.slug);
  return sectionURL(sections[entry.collection], entry.collection === "drafts" ? "draft/" + slug : slug);
}

export function newestFirst(a: Entry, b: Entry) {
  return b.data.date.getTime() - a.data.date.getTime() ||
    a.collection.localeCompare(b.collection) || a.slug.localeCompare(b.slug);
}

export async function readEntries<C extends Collection>(collection: C): Promise<Entry<C>[]> {
  return [...(await collectionIndex(collection)).values()];
}

export async function publishedEntries(): Promise<PublishedEntry[]> {
  const [posts, works, albums] = await Promise.all([
    readEntries("posts"), readEntries("works"), readEntries("albums"),
  ]);
  return [...posts, ...works, ...albums].sort(newestFirst);
}

export function entrySummary(entry: Entry) {
  const { title, description, date, tags, sticky } = entry.data;
  return { collection: entry.collection, title, description, date, tags, pinned: (sticky ?? 0) > 0, url: entryURL(entry) };
}

export type EntrySummary = ReturnType<typeof entrySummary>;
