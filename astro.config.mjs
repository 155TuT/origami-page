import { defineConfig } from "astro/config";
import { satteri, satteriHeadingIdsPlugin } from "@astrojs/markdown-satteri";
import katex from "katex";

const base = process.env.BASE_PATH || "/";
function renderMath(node, context) {
  const value = katex.renderToString(node.value, {
    displayMode: node.type === "math",
    output: "mathml",
  });
  context.replaceNode(node, { type: "html", value });
}

function linkHeading(node, context) {
  let id = node.properties.id;
  if (!id) {
    // A heading made entirely of punctuation or emoji can have an empty GitHub slug.
    const { headings } = context.data.astro;
    id = "section";
    for (let n = 1; headings.some(heading => heading.slug === id); n++) id = `section-${n}`;
    context.setProperty(node, "id", id);
  }
  context.wrapNode(node, {
    type: "element", tagName: "div", properties: { className: ["markdown-heading"] },
    children: [{
      type: "element", tagName: "a",
      properties: { className: ["heading-anchor"], href: "#" + encodeURIComponent(id),
        ariaLabel: `链接到「${context.textContent(node)}」` },
      children: [{ type: "text", value: "#" }],
    }],
  });
}

// Match the static host's redirect for old bookmarks during local authoring.
function redirectOldPageURLs(server) {
  const root = base.replace(/\/?$/, "/");
  server.middlewares.use((request, response, next) => {
    if (request.method !== "GET" && request.method !== "HEAD") return next();
    // Astro may already have stripped the deployment prefix from request.url.
    const url = URL.parse(request.originalUrl ?? request.url, "http://localhost");
    if (!url) return next();
    const { pathname, search } = url;
    if (!pathname.endsWith("/") || pathname === root || !pathname.startsWith(root) || pathname.startsWith("//")) return next();
    response.writeHead(301, { Location: pathname.replace(/\/+$/, "") + search });
    response.end();
  });
}

export default defineConfig({
  site: process.env.SITE_URL || undefined,
  base,
  markdown: {
    processor: satteri({
      features: { math: true },
      mdastPlugins: [{
        name: "journal-markdown",
        math: renderMath,
        inlineMath: renderMath,
        image(node, context) {
          if (node.url.startsWith("/media/")) {
            context.setField(node, "url", base.replace(/\/$/, "") + node.url);
          }
        },
      }],
      hastPlugins: [
        satteriHeadingIdsPlugin(),
        { name: "heading-links", element: { filter: ["h1", "h2", "h3", "h4", "h5", "h6"], visit: linkHeading } },
      ],
    }),
  },
  output: "static",
  prerenderConflictBehavior: "error",
  // In dev, allow old paths through Astro's route check so the HTTP redirect can run.
  trailingSlash: process.env.NODE_ENV === "development" ? "ignore" : "never",
  build: { format: "file" },
  vite: {
    plugins: [{ name: "old-page-urls", enforce: "pre", configureServer: redirectOldPageURLs }],
  },
  // Only the reader's navigation starts a document request in either loading mode.
  prefetch: false,
  devToolbar: { enabled: false },
});
