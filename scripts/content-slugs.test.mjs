import assert from "node:assert/strict";
import test from "node:test";
import { indexBySlug } from "../src/publishing/slugs.ts";

const flat = { id: "Paper Notes.md", data: {} };
const bundle = { id: "Paper Notes/index.md", data: {} };

test("flat files and folders publish at the same address and cannot silently replace one another", () => {
  assert.equal(indexBySlug("posts", [flat]).get("paper-notes")?.id, flat.id);
  assert.equal(indexBySlug("posts", [bundle]).get("paper-notes")?.id, bundle.id);
  assert.throws(() => indexBySlug("posts", [flat, bundle]), /Paper Notes\.md.*Paper Notes\/index\.md/);
});

test("explicit slugs normalize Unicode before matching or checking for duplicates", () => {
  const named = { ...flat, data: { slug: "书与Cafe\u0301 + 照片" } };
  const same = { ...bundle, data: { slug: "书与Café + 照片" } };
  assert.equal(indexBySlug("works", [named]).get(same.data.slug)?.id, named.id);
  assert.throws(() => indexBySlug("works", [named, same]), /同一 slug/);
  assert.equal(indexBySlug("works", [flat, same]).size, 2);
});

test("a content slug must fit a single route and leave the local draft page available", () => {
  assert.throws(() => indexBySlug("posts", [{ ...flat, data: { slug: "draft" } }]), /本机草稿列表/);
  assert.throws(() => indexBySlug("works", [{ ...flat, data: { slug: "one/two" } }]), /单个网址路径段/);
});
