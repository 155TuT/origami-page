import { getImage } from "astro:assets";
import type { CollectionEntry } from "astro:content";
import { href } from "../navigation/sections";
import { artwork } from "../data/artwork";
import type { PublishedEntry } from "./entries";

export type Photo = CollectionEntry<"albums">["data"]["photos"][number];
export function photoURL(src: Photo["src"]) {
  return typeof src === "string" ? src : src.src;
}

export function albumCover(album: CollectionEntry<"albums">) {
  return album.data.cover ?? album.data.photos[0];
}

export async function timelineCover(entry: PublishedEntry) {
  const cover = entry.collection === "albums" ? albumCover(entry) : entry.data.cover;
  if (!cover) {
    const art = entry.collection !== "albums" && entry.data.art;
    return art ? { src: href(artwork[art].src), alt: artwork[art].alt } : undefined;
  }
  if (entry.collection !== "posts" || typeof cover.src === "string") {
    return { src: photoURL(cover.src), alt: cover.alt };
  }
  const width = Math.min(1280, cover.src.width, cover.src.height * 4);
  const preview = await getImage({
    src: cover.src, width, height: Math.max(1, Math.round(width / 4)),
    fit: "cover", position: "center", format: "webp", quality: 80,
  });
  return { src: preview.src, alt: cover.alt };
}
