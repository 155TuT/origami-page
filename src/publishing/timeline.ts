import { entrySummary, newestFirst, readEntries, type EntrySummary, type PublicCollection } from "./entries";
import { timelineCover } from "./images";

export type ListEntry = EntrySummary & { cover?: { src: string; alt: string } };

export async function timelineEntries(collection: PublicCollection): Promise<ListEntry[]> {
  const entries = await readEntries(collection);
  entries.sort((a, b) => Math.max(0, b.data.sticky ?? 0) - Math.max(0, a.data.sticky ?? 0) || newestFirst(a, b));
  return Promise.all(entries.map(async entry => ({ ...entrySummary(entry), cover: await timelineCover(entry) })));
}
