import { slug as githubSlug } from "github-slugger";

interface Manuscript {
  id: string;
  filePath?: string;
  data: { slug?: string };
}

/** Index one collection at a time. The Astro ID is its relative Markdown filename. */
export function indexBySlug<T extends Manuscript>(collection: string, entries: T[]) {
  const result = new Map<string, T & { slug: string }>();
  for (const entry of entries) {
    const filename = entry.id.replace(/(?:\/index)?\.md$/, "");
    const slug = (entry.data.slug ?? githubSlug(filename)).normalize();
    const source = entry.filePath ?? entry.id;
    if (!slug || /[/\\?#%]/.test(slug) || slug === "." || slug === "..") {
      throw new Error(`${source} 的 slug 须为单个网址路径段。`);
    }
    if (collection === "posts" && slug === "draft") {
      throw new Error(`${source} 使用了为本机草稿列表保留的地址 /archives/draft。`);
    }
    const previous = result.get(slug);
    if (previous) {
      throw new Error(`栏目 ${collection} 的两份稿件使用了同一 slug「${slug}」：${previous.filePath ?? previous.id}、${source}。`);
    }
    result.set(slug, { ...entry, slug });
  }
  return result;
}
