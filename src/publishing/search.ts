import type { EntrySummary, PublishedEntry } from "./entries";
import tagGroups from "../../content/tag-groups.json";
import { href } from "../navigation/sections";

export const searchText = (value: string) => value.normalize("NFKC").toLowerCase();
export const tagURL = (name: string) => href("search") + "?" + new URLSearchParams({ tag: name });
export const tagAnchor = (name: string) => "tag-" + encodeURIComponent(name);

export function searchableText(entry: PublishedEntry) {
  const { title, description, tags } = entry.data;
  const captions = entry.collection === "albums" ? entry.data.photos.map(photo => [photo.alt, photo.caption].join(" ")) : [];
  return searchText([title, description, ...tags, entry.body, ...captions].join(" "));
}

export function groupedTags(entries: EntrySummary[]) {
  const groups = new Map<string, EntrySummary[]>();
  for (const entry of entries) {
    for (const tag of entry.tags) {
      const matches = groups.get(tag) ?? [];
      matches.push(entry);
      groups.set(tag, matches);
    }
  }
  const categories = new Map(Object.entries(tagGroups).flatMap(([label, names]) =>
    names.map(name => [name, label] as const)));
  const tags = [...groups].map(([name, matches]) => ({
    name, count: matches.length, matches, category: categories.get(name) ?? "其他",
  })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "zh-CN"));

  return [...new Set([...Object.keys(tagGroups), "其他"])]
    .map(label => ({ label, tags: tags.filter(tag => tag.category === label) }))
    .filter(group => group.tags.length > 0);
}
