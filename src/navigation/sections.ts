const navigation = [
  { id: "home", label: "首页", path: "", model: "crane" },
  { id: "works", label: "作品集", path: "works", model: "crown" },
  { id: "articles", label: "文章", path: "archives", model: "paper-boat" },
  { id: "albums", label: "影集", path: "albums", model: "kawasaki-rose" },
] as const;

export const sections = navigation.map(section => ({
  ...section,
  icon: `art/folds/${section.model}/solid.png`,
  outline: `art/folds/${section.model}/outline.svg`,
}));

export type NavSection = typeof sections[number];
export type Section = NavSection["id"];

const base = import.meta.env.BASE_URL.replace(/\/?$/, "/");
export const href = (path = "") => base + path.replace(/^\/+/, "");
export function sectionURL(id: Section, child = "") {
  const path = sections.find(section => section.id === id)!.path;
  return href([path, child].filter(Boolean).join("/"));
}

// Astro renders file-format pages with their output filename during a static build.
export function pagePath(pathname: string) {
  if (pathname === base || pathname === base + "index.html" || pathname === base.slice(0, -1)) return base;
  return pathname.replace(/(?:\.html|\/)$/, "") || "/";
}

export function sectionForPath(pathname: string): Section | undefined {
  const path = pagePath(pathname);
  return sections.find(section => {
    const root = href(section.path);
    return path === root || (section.path && path.startsWith(root + "/"));
  })?.id;
}
