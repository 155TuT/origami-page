import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { readdir, readFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";

// Preserve the original WebP addresses of articles imported with a date-based permalink.
export async function getStaticPaths() {
  const paths = [];
  const posts = await getCollection("posts");
  for (const post of posts) {
    const legacySlug = post.data.legacyPath?.split("/").at(-1);
    if (!legacySlug || !post.filePath || basename(post.filePath) !== "index.md") continue;
    const directory = dirname(post.filePath);
    for (const image of await readdir(directory, { withFileTypes: true })) {
      if (!image.isFile() || !image.name.endsWith(".webp")) continue;
      paths.push({
        params: { file: `${legacySlug}/${image.name}` },
        props: { source: join(directory, image.name) },
      });
    }
  }
  return paths;
}

export const GET: APIRoute = async ({ props }) =>
  new Response(await readFile(props.source), { headers: { "Content-Type": "image/webp" } });
