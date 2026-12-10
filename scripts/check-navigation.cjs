// Run against a production preview with Playwright available, as for bench.cjs.
const assert = require("node:assert/strict");
const { chromium, firefox, webkit } = require("playwright");
const base = new URL(process.env.ORIGAMI_URL || "http://127.0.0.1:4321/");
const engine = process.env.ORIGAMI_BROWSER || "chrome";

async function settled(page, path, title) {
  await page.waitForFunction(({ path, title }) =>
    location.pathname === path && document.title === title &&
    !document.documentElement.dataset.foldPhase && !document.querySelector("main").inert,
    { path, title });
}

const paperTop = page => page.locator("#content").evaluate(paper => paper.scrollTop);

const cachedMasksVisible = page => page.evaluate(() => {
  const saved = JSON.parse(localStorage.getItem("fold-journal:desk-texture"));
  const desk = document.querySelector(".desk-backdrop");
  return !!saved && getComputedStyle(desk, "::before").maskImage.includes(saved.strong) &&
    getComputedStyle(desk, "::after").maskImage.includes(saved.lite);
});

async function checkTextureCache(page) {
  await page.addInitScript(() => {
    window.tileEncodes = 0;
    const encode = HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.toDataURL = function (...args) {
      if (this.width === 384 && this.height === 384) window.tileEncodes++;
      return encode.apply(this, args);
    };
  });
  const files = [];
  const track = request => { if (/\/fiber-(strong|lite)[.]/.test(request.url())) files.push(request.url()); };
  page.on("request", track);
  await page.goto(base.href);
  assert.ok(await cachedMasksVisible(page), "a cold visit stores and displays both generated masks");
  assert.equal(await page.evaluate(() => window.tileEncodes), 2);
  await page.reload();
  assert.ok(await cachedMasksVisible(page), "a reload must use the stored masks");
  assert.equal(await page.evaluate(() => window.tileEncodes), 0, "a warm reload must skip the generator");
  assert.deepEqual(files, [], "storage-backed visits must not request the fallback images");
  page.off("request", track);
}

async function checkPageTitle(page, visible) {
  const heading = page.getByRole("main").getByRole("heading", { level: 1 });
  assert.equal(await heading.count(), 1);
  const name = (await heading.textContent()).trim();
  assert.ok(name && (await page.title()).startsWith(name + " · "));
  assert.equal(await page.getByRole("main", { name, exact: true }).count(), 1);
  const { width, height, clipped } = await heading.evaluate(node => {
    const box = node.getBoundingClientRect();
    return { width: box.width, height: box.height, clipped: getComputedStyle(node).clipPath !== "none" };
  });
  if (visible) assert.ok(width > 1 && height > 1 && !clipped, "show the content title: " + name);
  else assert.ok(width <= 1 && height <= 1 && clipped, "keep the entry name off the sheet: " + name);
}

async function checkLayout(page) {
  const layout = await page.evaluate(async () => {
    await document.fonts.ready;
    const rect = selector => document.querySelector(selector).getBoundingClientRect();
    const inkBottom = selector => {
      const label = document.querySelector(selector);
      const style = getComputedStyle(label);
      const ctx = document.createElement("canvas").getContext("2d");
      ctx.font = [style.fontStyle, style.fontWeight, style.fontSize, style.fontFamily].join(" ");
      const descent = ctx.measureText(label.textContent).actualBoundingBoxDescent;
      const baseline = document.createElement("span");
      baseline.style.display = "inline-block";
      label.append(baseline);
      const y = baseline.getBoundingClientRect().bottom;
      baseline.remove();
      return y + descent;
    };
    const sheet = document.querySelector("#content");
    const originalTop = sheet.scrollTop;
    sheet.scrollTop = 0;
    const paper = rect("#content"), header = rect(".site-header"), desk = rect(".desk-backdrop");
    const content = rect(".sheet-content");
    const inset = content.left - paper.left;
    const nav = [...document.querySelectorAll(".site-nav a")].map(link => link.getBoundingClientRect());
    const activeLink = document.querySelector(".site-nav a[aria-current]");
    let labelClearance;
    if (activeLink && window.innerWidth <= 700) {
      const underline = getComputedStyle(activeLink, "::after");
      const lineTop = activeLink.getBoundingClientRect().bottom - parseFloat(underline.bottom) - parseFloat(underline.height);
      labelClearance = lineTop - activeLink.lastElementChild.getBoundingClientRect().bottom;
    }
    const brand = rect(".wordmark");
    const tools = rect(".header-tools");
    const stacked = nav[0].top >= brand.bottom;
    const footer = sheet.querySelector("footer");
    sheet.scrollTop = sheet.scrollHeight / 2;
    const ink = sheet.querySelector(".sheet-ink");
    const hitInk = y => ink.contains(document.elementFromPoint(paper.left + paper.width / 2, y));
    const fullScrollport = sheet.clientTop === 0 && Math.abs(sheet.clientHeight - paper.height) <= 1 &&
      hitInk(paper.top + 1) && hitInk(paper.bottom - 1);
    sheet.scrollTop = sheet.scrollHeight;
    const bottomInset = paper.bottom - footer.getBoundingClientRect().bottom;
    const footerLinks = [...footer.querySelectorAll("nav a")];
    const linkRects = footerLinks.map(link => link.getBoundingClientRect());
    const filings = rect(".filings");
    const footerText = footerLinks.map(link => link.textContent.trim());
    const footerRow = linkRects.length === 3 && linkRects.every(link => Math.abs(link.top - linkRects[0].top) <= 1)
      && Math.abs(linkRects[0].left - content.left) <= 1;
    const desktopFilings = window.innerWidth < 1100 || (Math.abs(filings.top - linkRects[0].top) <= 1
      && Math.abs(filings.right - content.right) <= 1);
    const fixed = rect(".site-header").bottom === header.bottom && rect(".desk-backdrop").top === desk.top;
    sheet.scrollTop = originalTop;
    return {
      path: location.pathname, width: window.innerWidth, sheetWidth: paper.width, sheetLeft: paper.left,
      brand: brand.left - paper.left,
      menu: stacked ? (nav[0].left + nav.at(-1).right - window.innerWidth) / 2 : nav.at(-1).right - paper.right,
      wordmark: inkBottom(".wordmark i") - inkBottom(".wordmark strong"),
      labelClearance, menuFits: nav[0].left >= 0 && nav.at(-1).right <= window.innerWidth &&
        nav.slice(1).every((link, i) => link.left >= nav[i].right),
      toolGap: tools.left - brand.right,
      settingsFits: tools.left >= brand.right && (stacked || tools.right <= nav[0].left),
      seam: paper.top - header.bottom, rootY: window.scrollY, deskTop: desk.top,
      deskHeight: desk.height - window.innerHeight,
      bottom: paper.bottom - window.innerHeight,
      inset, topInset: content.top - paper.top, rightInset: paper.right - content.right, bottomInset,
      fullScrollport, fixed, overflowX: sheet.scrollWidth - sheet.clientWidth,
      footerRow, desktopFilings, footerText, siteName: document.querySelector(".wordmark strong").textContent,
      footer: document.querySelectorAll("footer").length === 1 && footer.textContent.includes("闽ICP备")
        && footer.textContent.includes("闽公网安备"),
    };
  });
  for (const error of [layout.sheetWidth - layout.width * .6, layout.sheetLeft - layout.width * .2,
    layout.brand, layout.menu, layout.wordmark, layout.seam, layout.rootY, layout.deskTop, layout.deskHeight,
    layout.bottom, layout.topInset - layout.inset, layout.rightInset - layout.inset,
    layout.bottomInset - layout.inset, layout.overflowX]) assert.ok(Math.abs(error) <= 1, JSON.stringify(layout));
  assert.ok(layout.inset >= 10 && layout.menuFits && layout.settingsFits && layout.footer &&
    layout.fullScrollport && layout.fixed && layout.footerRow && layout.desktopFilings, JSON.stringify(layout));
  if (layout.labelClearance !== undefined) assert.ok(layout.labelClearance >= 1, JSON.stringify(layout));
  assert.deepEqual(layout.footerText.slice(0, 2), ["友链", "RSS"]);
  assert.match(layout.footerText[2], /^©\d{4} /u);
  assert.equal(layout.footerText[2].slice(6), layout.siteName);
}

async function delayedTurn(page, link, parallel) {
  const url = new URL(await link.getAttribute("href"), base);
  const oldTitle = await page.title();
  let release, requested, requests = 0;
  const gate = new Promise(done => { release = done; });
  const started = new Promise(done => { requested = done; });
  const handler = async route => {
    requests++;
    requested();
    await gate;
    await route.continue();
  };
  await page.route(url.href, handler);
  await page.evaluate(() => { window.foldLog.length = 0; });
  try {
    await link.click();
    await Promise.race([started, page.waitForTimeout(4000)]);
    assert.equal(requests, 1, "one navigation must start one target document request");
    if (parallel) {
      await page.waitForFunction(() => document.documentElement.dataset.foldPhase === "docked");
    } else {
      await page.waitForTimeout(350);
      assert.equal(await page.evaluate(() => window.foldLog.length), 0, "serial mode must keep the old page readable while loading");
    }
    assert.equal(await page.title(), oldTitle);
  } finally {
    release();
  }
  await page.waitForURL(url.href);
  await page.waitForFunction(() => window.foldLog.at(-1)?.phase === "idle" && !document.documentElement.dataset.foldPhase);
  await page.unroute(url.href, handler);
  assert.equal(requests, 1);
  const log = await page.evaluate(() => window.foldLog);
  assert.deepEqual(log.map(entry => entry.phase), ["closing", "docked", "opening", "idle"]);
  const time = phase => log.find(entry => entry.phase === phase)?.at;
  const closing = Math.round(time("docked") - time("closing"));
  const opening = Math.round(time("idle") - time("opening"));
  assert.ok(closing >= 1140 && opening >= 1140, "both full animation halves must play: " + JSON.stringify(log));
  console.log((parallel ? "parallel" : "serial") + " close/open (ms)", closing, opening);
}

async function directTurn(page, link) {
  const url = new URL(await link.getAttribute("href"), base);
  await page.evaluate(() => { window.foldLog.length = 0; });
  await link.click();
  await page.waitForURL(url.href);
  await page.waitForFunction(() => !document.documentElement.dataset.foldPhase);
  assert.deepEqual(await page.evaluate(() => window.foldLog), [], "direct navigation should never start a fold");
}

async function checkDocks(page, active, current) {
  const docks = await page.locator(".site-nav [data-fold-dock]").evaluateAll(nodes => nodes.map(node => ({
    id: node.dataset.foldDock, current: node.closest("a").getAttribute("aria-current"),
    model: node.dataset.foldModel,
    print: node.querySelector("[data-fold-solid]").src,
    width: node.getBoundingClientRect().width,
    solid: getComputedStyle(node.querySelector("[data-fold-solid]")).visibility,
    loaded: node.querySelector("[data-fold-solid]").naturalWidth > 0,
    outline: getComputedStyle(node, "::before").maskImage,
  })));
  assert.deepEqual(docks.map(dock => dock.id), ["home", "works", "articles", "albums"]);
  assert.deepEqual(docks.map(dock => dock.model), ["crane", "crown", "paper-boat", "kawasaki-rose"]);
  assert.equal(new Set(docks.map(dock => dock.print)).size, 4, "each section has its own solid print");
  assert.equal(new Set(docks.map(dock => dock.outline)).size, 4, "each section has its own fold outline");
  for (const dock of docks) {
    const assetDir = new URL("art/folds/" + dock.model + "/", base);
    assert.equal(dock.print, new URL("solid.png", assetDir).href);
    assert.ok(dock.outline.includes(new URL("outline.svg", assetDir).href));
    assert.equal(dock.width, 39, "all four sections keep the 39 px docking frame");
    assert.equal(dock.current, dock.id === active ? current : null);
    assert.equal(dock.solid, dock.id === active ? "hidden" : "visible");
    assert.ok(dock.loaded, "the navigation print must load for " + dock.id);
    assert.notEqual(dock.outline, "none", "the line drawing must remain underneath every print");
  }
}

async function observeMotion(page) {
  await page.evaluate(async () => {
    // A rebuilt Site module can be evaluated in the window that ClientRouter retained.
    if (window.foldLog) return;
    const entry = [...document.scripts].find(script => script.src.includes("/Site."));
    await import(entry.src + "?navigation-regression");
    window.foldLog = [];
    window.dockChecks = [];
    function recordDock(direction) {
      const sheet = document.querySelector("main[data-fold-paper]");
      const section = sheet.dataset.foldPaper;
      const icon = document.querySelector('[data-fold-dock="' + section + '"]');
      const dock = icon.getBoundingClientRect();
      const shuttle = document.getElementById("shuttle");
      const position = new DOMMatrix(shuttle.style.transform);
      const print = icon.querySelector("[data-fold-solid]");
      const width = document.documentElement.clientWidth;
      const flat = document.querySelector(".fold-flat").style;
      const stock = document.querySelector(".fold-flat canvas");
      const blankStock = () => stock && !stock.getContext("2d").getImageData(0, 0, stock.width, stock.height)
        .data.some((value, i) => i % 4 === 3 && value !== 0);
      const top = document.querySelector(".site-header").getBoundingClientRect().bottom;
      window.dockChecks.push({
        direction, section, matchesPaper: stock?.dataset.ruling === sheet.dataset.ruling &&
          (sheet.dataset.ruling !== "blank" || blankStock()),
        reachesDock: Math.abs(position.m41 - dock.left) < 1 && Math.abs(position.m42 - dock.top) < 1,
        samePrint: shuttle.hidden === (direction === "in") && shuttle.src === print.src &&
          Math.abs(parseFloat(shuttle.style.width) - dock.width) < 1 &&
          Math.abs(parseFloat(shuttle.style.height) - dock.height) < 1 &&
          getComputedStyle(icon, "::before").maskImage !== "none" &&
          getComputedStyle(print).visibility === (direction === "in" ? "visible" : "hidden"),
        centered: Math.abs(parseFloat(flat.width) - width * .6) < 1 && Math.abs(parseFloat(flat.left) - width * .2) < 1,
        fixedFrame: Math.abs(parseFloat(flat.top) - top) < 1 &&
          Math.abs(parseFloat(flat.height) - (innerHeight - top)) < 1,
      });
    }
    document.addEventListener("astro:before-swap", () => {
      if (document.documentElement.dataset.foldPhase === "docked") recordDock("in");
    });
    new MutationObserver(() => {
      const phase = document.documentElement.dataset.foldPhase || "idle";
      if (window.foldLog.at(-1)?.phase === phase) return;
      window.foldLog.push({ phase, at: performance.now() });
      if (phase === "opening") recordDock("out");
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-fold-phase"] });
  });
}

function linkTo(page, path, scope) {
  return page.locator(scope).locator(`a[href="${new URL(path, base).pathname}"]`).first();
}

async function setting(page, name, checked) {
  const toggle = page.locator("[data-settings] summary");
  await toggle.click();
  await page.locator(`[data-setting="${name}"]`).setChecked(checked);
  await toggle.click();
}

async function checkHandoff(page, from, to, path, parallel) {
  const renderer = page.locator("#renderer-info");
  const gpuWasReady = await renderer.getAttribute("data-ready") === "true";
  await page.evaluate(() => { window.dockChecks.length = 0; });
  await delayedTurn(page, linkTo(page, path, ".site-nav"), parallel);
  await checkDockEvidence(page, from, to);
  if (gpuWasReady) assert.notEqual(await renderer.getAttribute("data-decision"), "unavailable", await renderer.textContent());
}

async function checkDockEvidence(page, from, to) {
  const checks = await page.evaluate(() => window.dockChecks);
  assert.deepEqual(checks.map(check => [check.direction, check.section]), [["in", from], ["out", to]]);
  assert.ok(checks.every(check => check.centered && check.reachesDock && check.fixedFrame && check.samePrint && check.matchesPaper),
    JSON.stringify(checks));
  await checkDocks(page, to, "page");
}

async function checkHistoryAndAnchors(page, project) {
  const detail = { path: new URL(page.url()).pathname, title: await page.title() };
  const start = await page.locator("#content").evaluate(paper => { paper.scrollTop = 187; return paper.scrollTop; });
  assert.ok(start > 0 && await page.evaluate(() => window.scrollY === 0));
  const before = await page.evaluate(() => history.length);
  await directTurn(page, linkTo(page, "works", ".site-nav"));
  const index = { path: new URL(page.url()).pathname, title: await page.title() };
  assert.equal(await page.evaluate(() => history.length), before + 1);
  assert.equal(await paperTop(page), 0);
  await page.evaluate(() => history.back());
  await settled(page, detail.path, detail.title);
  await page.waitForFunction(top => Math.abs(document.getElementById("content").scrollTop - top) <= 2, start);
  await page.evaluate(() => history.forward());
  await settled(page, index.path, index.title);
  assert.deepEqual(await page.evaluate(() => window.foldLog), [], "same-section history must remain direct");
  await directTurn(page, linkTo(page, project, ".sheet-content"));
  const reloadTop = await page.locator("#content").evaluate(paper => { paper.scrollTop = 110; return paper.scrollTop; });
  const reload = await page.reload();
  assert.ok([200, 304].includes(reload.status()), "refresh must serve the project detail");
  await page.waitForFunction(top => Math.abs(document.getElementById("content").scrollTop - top) <= 2, reloadTop);
  await observeMotion(page);
  const anchor = page.getByRole("navigation", { name: "本篇目录" }).getByRole("link").last();
  await anchor.scrollIntoViewIfNeeded();
  const beforeHash = await paperTop(page);
  const target = await anchor.getAttribute("href");
  await anchor.click();
  await page.waitForFunction(hash => decodeURIComponent(location.hash) === decodeURIComponent(hash), target);
  const atHash = await paperTop(page);
  assert.ok(atHash > 0);
  await page.evaluate(() => history.back());
  await page.waitForFunction(top => !location.hash && Math.abs(document.getElementById("content").scrollTop - top) <= 2, beforeHash);
  await page.evaluate(() => history.forward());
  await page.waitForFunction(top => location.hash && Math.abs(document.getElementById("content").scrollTop - top) <= 2, atHash);
  await page.locator("#content").evaluate(paper => { paper.scrollTop = 110; });
  await page.reload();
  await page.waitForFunction(() => location.hash && Math.abs(document.getElementById("content").scrollTop - 110) <= 2);
  await observeMotion(page);
}

async function checkArticleHeadings(page) {
  const article = new URL("archives/regex", base);
  const toc = page.getByRole("navigation", { name: "本篇目录" });
  const active = toc.locator('a[aria-current="location"]');
  const fragment = id => "#" + encodeURIComponent(id);
  const current = async id => {
    await toc.locator(`a[aria-current="location"][href="${fragment(id)}"]`).waitFor({ state: "attached" });
    assert.equal(await active.count(), 1);
  };
  const scrollTo = id => page.evaluate(id => document.getElementById(id).scrollIntoView({ block: "start" }), id);
  const historySize = () => page.evaluate(() => history.length);

  await page.goto(article.href);
  await page.evaluate(() => document.fonts.ready);
  const headings = page.locator("article .prose :is(h2, h3, h4)");
  const outline = await headings.evaluateAll(nodes => nodes.map(node => ({
    id: node.id, text: node.textContent.trim(), level: Number(node.tagName.slice(1)),
  })));
  const sections = outline.filter(item => item.level <= 3);
  const links = await toc.getByRole("link").evaluateAll(nodes => nodes.map(node => node.hash));
  assert.ok(sections.length >= 2, "the long article needs two sections to test reading navigation");
  assert.deepEqual(links, sections.map(item => fragment(item.id)));
  assert.ok(outline.every(item => item.id), "every heading needs a bookmark");
  assert.equal(new Set(outline.map(item => item.id)).size, outline.length, "each heading needs its own bookmark");

  // Exercise the later occurrence of a repeated title whenever the article has one.
  const bookmarkSection = sections.find((item, i) => sections.slice(0, i).some(previous => previous.text === item.text))
    ?? sections[Math.floor(sections.length / 2)];
  const detail = outline.slice(outline.indexOf(sections[0])).find(item => item.level === 4) ?? sections[1];
  const owner = outline.slice(0, outline.indexOf(detail) + 1).findLast(item => item.level <= 3);
  const last = sections.at(-1);
  await current(sections[0].id);
  const originalHistory = await historySize();
  await scrollTo(bookmarkSection.id);
  await current(bookmarkSection.id);
  await scrollTo(detail.id);
  await current(owner.id);
  assert.equal(page.url(), article.href);
  assert.equal(await historySize(), originalHistory);

  const heading = headings.nth(outline.indexOf(detail));
  const anchor = page.locator(`.prose .heading-anchor[href="${fragment(detail.id)}"]`);
  assert.equal(await anchor.getAttribute("aria-label"), `链接到「${detail.text}」`);
  await page.mouse.move(0, 0);
  assert.equal(await anchor.evaluate(node => getComputedStyle(node).opacity), "0");
  await heading.hover();
  assert.equal(await anchor.evaluate(node => getComputedStyle(node).opacity), "1");
  const headingBox = await heading.boundingBox(), linkBox = await anchor.boundingBox();
  assert.ok(linkBox.x + linkBox.width <= headingBox.x + 1, "place the permalink left of its heading");
  await anchor.click();
  const shared = new URL(fragment(detail.id), article);
  await page.waitForURL(shared.href);
  await current(owner.id);
  const linkedHistory = await historySize();
  await page.locator("#content").evaluate(paper => { paper.scrollTop = paper.scrollHeight; });
  await current(last.id);
  assert.equal(page.url(), shared.href);
  assert.equal(await historySize(), linkedHistory);

  const other = sections.find(item => item.id !== detail.id && item.id !== last.id);
  await toc.locator(`a[href="${fragment(other.id)}"]`).click();
  await page.waitForURL(new URL(fragment(other.id), article).href);
  await current(other.id);
  await page.goBack();
  await page.waitForURL(shared.href);
  await current(last.id);
  await page.goForward();
  await current(other.id);
  const bookmark = new URL("?via=bookmark" + fragment(bookmarkSection.id), article);
  await page.goto(bookmark.href);
  assert.equal(page.url(), bookmark.href);
  await current(bookmarkSection.id);
  await page.reload();
  await page.waitForURL(bookmark.href);
  await current(bookmarkSection.id);
  await linkTo(page, "archives", ".site-nav").click();
  await page.waitForURL(new URL("archives", base).href);
  await page.goBack();
  await page.waitForURL(bookmark.href);
  await current(bookmarkSection.id);
}

async function checkAuxiliaryPages(page, project) {
  const searchURL = new URL("search", base);
  const searchPhrase = await page.locator("article .prose p").first().evaluate(paragraph => {
    const words = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
    while (words.nextNode()) {
      const text = words.currentNode.textContent.trim();
      if (text.length >= 4) return text.slice(0, 12);
    }
    throw new Error("全文检索回归需要作品正文中一段可搜索的文字");
  });
  const projectTag = await page.locator("article .tag-list a").first().getAttribute("href");
  assert.equal(new URL(projectTag, base).pathname, searchURL.pathname);
  assert.ok(new URL(projectTag, base).searchParams.get("tag"));
  await directTurn(page, page.locator("article .tag-list a").first());
  await linkTo(page, project, "[data-results]").waitFor({state: "visible"});
  await directTurn(page, linkTo(page, "works", ".site-nav"));
  await directTurn(page, linkTo(page, "search", ".site-header"));
  await checkDocks(page);
  assert.equal(await page.locator("main [data-entry-url]").count(), 0, "the idle search only contains tags");
  await directTurn(page, page.locator(`.sheet-content a[href="${projectTag}"]`).first());
  await checkPageTitle(page, false);
  await checkDocks(page);
  await directTurn(page, linkTo(page, project, ".sheet-content"));
  await checkDocks(page, "works", "location");
  await directTurn(page, linkTo(page, "friends", ".paper-footer"));
  await checkDocks(page);
  await directTurn(page, linkTo(page, project, ".paper-footer"));
  await checkDocks(page, "works", "location");
  const search = linkTo(page, "search", ".site-header");
  await search.focus();
  await page.keyboard.press("Enter");
  await page.waitForURL(new URL("search", base).href);
  await page.waitForFunction(() => document.activeElement === document.querySelector("main#content"));
  await checkDocks(page);
  await page.keyboard.press("Tab");
  assert.ok(await page.getByRole("searchbox").evaluate(input => input === document.activeElement));
  const input = page.getByRole("searchbox");
  const group = page.locator("[data-tag-group]").first();
  const groupName = await group.getAttribute("data-tag-group");
  await input.fill(groupName);
  assert.ok(await group.isVisible());
  // Prefer the punctuation case for NFKC matching when that tag exists.
  const cpp = page.locator('[data-tag-name="C++"]');
  const tag = (await cpp.count()) ? cpp : group.locator("[data-tag-name]").first();
  const tagName = await tag.getAttribute("data-tag-name");
  const filterText = tagName === "C++" ? "ｃ＋＋" : tagName;
  await input.fill(filterText);
  const chip = tag.locator("a");
  await chip.waitFor({state: "visible"});
  const expectedCount = parseInt(await chip.locator("small").innerText(), 10);
  await directTurn(page, chip);
  assert.equal(new URL(page.url()).searchParams.get("tag"), tagName);
  assert.equal(await page.locator("[data-results] [data-entry-url]").count(), expectedCount);
  await page.goBack();
  await page.waitForFunction(text => document.querySelector('input[name="q"]')?.value === text, filterText);
  await page.goForward();
  await page.waitForFunction(() => !document.querySelector("[data-results]")?.hidden);
  await input.fill(searchPhrase);
  assert.equal(await page.locator("[data-results]:visible").count(), 0);
  await input.press("Enter");
  await linkTo(page, project, "[data-results]").waitFor({state: "visible"});
  assert.equal(new URL(page.url()).searchParams.get("q"), searchPhrase);
  await page.reload();
  await linkTo(page, project, "[data-results]").waitFor({state: "visible"});
  await input.fill("no-such-content-fold-qa");
  await input.press("Enter");
  await page.waitForFunction(() => document.querySelector('[role="status"]')?.textContent === "没有找到相关内容");
  assert.equal(await page.locator("[data-results] [data-entry-url]").count(), 0);
  await linkTo(page, "search", "[data-reset]").click();
  await page.waitForURL(searchURL.href);
  assert.equal(await page.locator("[data-entry-url]").count(), 0);
}

async function checkPublicBoundary(page, project) {
  const feed = await page.request.get(new URL("feed.xml", base).href);
  assert.equal(feed.status(), 200);
  const items = await page.evaluate(source => {
    const xml = new DOMParser().parseFromString(source, "application/xml");
    return [...xml.querySelectorAll("rss > channel > item > link")].map(link => new URL(link.textContent).pathname);
  }, await feed.text());
  assert.ok(items.includes(new URL(project, base).pathname));
  assert.ok(!items.some(path => path.includes("/draft/")));
  for (const privatePath of ["tags", "tags/C", "archives/draft", "archives/draft/wind-in-the-folds", "archives/wind-in-the-folds",
    "posts/wind-in-the-folds", "archives/categories/折纸手记", "categories/折纸手记"]) {
    assert.equal((await page.request.get(new URL(privatePath, base).href)).status(), 404, privatePath);
  }
}

async function run() {
  const browserType = { chrome: chromium, edge: chromium, chromium, firefox, webkit }[engine];
  assert.ok(browserType, "choose chrome, edge, chromium, firefox or webkit");
  const browser = await browserType.launch({
    channel: { chrome: "chrome", edge: "msedge" }[engine],
    ignoreDefaultArgs: ["--hide-scrollbars"],
    executablePath: process.env.ORIGAMI_BROWSER_BIN || undefined,
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 740 } });
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await checkTextureCache(page);
    const project = await page.locator('.paper-footer a[aria-label$="关于本站"]').getAttribute("href");
    await page.waitForSelector("html[data-enhanced]", { state: "attached" });
    await observeMotion(page);
    const settings = page.locator("[data-settings] summary");
    assert.equal((await settings.innerText()).trim(), "");
    assert.equal(await settings.getAttribute("aria-label"), "阅读设置");
    await settings.press("Enter");
    assert.ok(await page.getByRole("switch", { name: "深色模式" }).isVisible());
    await page.keyboard.press("Escape");
    assert.ok(await settings.evaluate(el => el === document.activeElement && !el.closest("details").open));
    await checkDocks(page, "home", "page");
    await checkLayout(page);
    const backdrop = await page.locator(".desk-backdrop").elementHandle();
    await checkHandoff(page, "home", "works", "works", false);
    await setting(page, "parallel", true);
    await checkHandoff(page, "works", "articles", "archives", true);
    await checkHandoff(page, "articles", "albums", "albums", true);
    await checkHandoff(page, "albums", "home", "", true);
    for (const [method, from, to] of [["back", "home", "albums"], ["forward", "albums", "home"]]) {
      await page.evaluate(action => {
        window.dockChecks.length = 0;
        window.foldLog.length = 0;
        history[action]();
      }, method);
      await page.waitForFunction(() => window.foldLog.at(-1)?.phase === "idle");
      await checkDockEvidence(page, from, to);
    }
    assert.ok(await backdrop.evaluate(node => node === document.querySelector(".desk-backdrop")));
    assert.ok(await cachedMasksVisible(page));
    assert.equal(await page.evaluate(() => window.tileEncodes), 0);
    await setting(page, "reduce", true);
    await directTurn(page, linkTo(page, "works", ".site-nav"));
    await setting(page, "reduce", false);
    await directTurn(page, linkTo(page, project, ".sheet-content"));
    await checkDocks(page, "works", "location");
    await page.setViewportSize({ width: 1000, height: 600 });
    await checkHistoryAndAnchors(page, project);
    await checkAuxiliaryPages(page, project);
    await checkPublicBoundary(page, project);
    await page.setViewportSize({ width: 1440, height: 900 });
    await checkArticleHeadings(page);
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 568 }]) {
      await page.setViewportSize(viewport);
      for (const dark of [false, true]) {
        await setting(page, "theme", dark);
        for (const [path, visibleTitle] of [
          ["", false], ["works", false], ["archives", false], ["albums", false],
          ["search", false], ["friends", false], ["404.html", false],
          [project, true], ["archives/learn-of-stylessp", true], ["archives/class-source-list", true],
        ]) {
          await page.goto(new URL(path, base).href);
          await page.waitForSelector("html[data-enhanced]", { state: "attached" });
          assert.equal(await page.locator("html").getAttribute("data-theme"), dark ? "dark" : "light");
          await checkPageTitle(page, visibleTitle);
          if (!visibleTitle) assert.equal(await page.locator("main").getAttribute("data-ruling"), "blank");
          await checkLayout(page);
          if (["works", "archives", "albums"].includes(path)) {
            assert.equal(await page.locator(".sheet-content .action-link").count(), 0, "the listing must start with its entries");
            const rows = await page.locator(".timeline > li").evaluateAll(entries => entries.map((entry, i) => ({
              dot: getComputedStyle(entry, "::after").content !== "none",
              line: getComputedStyle(entry, "::before").content !== "none",
              shouldConnect: !entry.hasAttribute("data-pinned") && i < entries.length - 1,
            })));
            assert.ok(rows.every(row => row.dot && row.line === row.shouldConnect), JSON.stringify(rows));
            if (!rows.length) assert.ok(await page.locator(".sheet-content .empty").isVisible());
          }
          if (path === "404.html") {
            await checkDocks(page);
            if (viewport.width === 1440) assert.equal(await page.locator("#content")
              .evaluate(paper => paper.scrollHeight - paper.clientHeight), 0, "a short page must not have a scrollable tail");
          }
        }
      }
    }
    await page.goto(new URL("works", base).href);
    await observeMotion(page);
    await checkHandoff(page, "works", "albums", "albums", true);
    const staticPage = await browser.newPage({ javaScriptEnabled: false });
    assert.equal((await staticPage.request.get(new URL("about", base).href, { maxRedirects: 0 })).status(), 404);
    await staticPage.goto(base.href);
    const defaultIcon = new URL("favicon.ico", base);
    const tabIcon = new URL(await staticPage.locator('head link[rel~="icon"]').getAttribute("href"), base);
    tabIcon.search = "";
    assert.equal(tabIcon.href, defaultIcon.href);
    const iconResponse = await staticPage.request.get(defaultIcon.href);
    assert.equal(iconResponse.status(), 200);
    assert.deepEqual((await iconResponse.body()).subarray(0, 4), Buffer.from([0, 0, 1, 0]), "expected an ICO file");
    await checkDocks(staticPage, "home", "page");
    const profile = staticPage.locator("main article .prose");
    await checkPageTitle(staticPage, false);
    assert.ok(await profile.getByRole("heading", { name: "经历" }).isVisible());
    assert.ok(await profile.getByRole("heading", { name: "联系方式" }).isVisible());
    const featured = profile.locator(`a[href^="${new URL("works/", base).pathname}"]`);
    if (await featured.count()) {
      assert.ok(await profile.getByRole("heading", { name: "代表作品" }).isVisible());
      const first = featured.first();
      const target = new URL(await first.getAttribute("href"), base);
      await first.click();
      await staticPage.waitForURL(target.href);
    }
    await staticPage.goto(new URL(project, base).href);
    await checkPageTitle(staticPage, true);
    assert.ok(await staticPage.locator("main article .prose p").first().isVisible(), "the work must be readable without scripts");
    await checkDocks(staticPage, "works", "location");
    const permalink = staticPage.locator(".prose .heading-anchor").first();
    const staticTarget = new URL(await permalink.getAttribute("href"), staticPage.url());
    await permalink.focus();
    await permalink.press("Enter");
    await staticPage.waitForURL(staticTarget.href);
    await staticPage.locator("article .tag-list li").first().getByRole("link").click();
    await linkTo(staticPage, project, "main details[open]").waitFor({state: "visible"});
    await linkTo(staticPage, "search", ".site-header").click();
    assert.equal(await staticPage.locator("main details[open]").count(), 0);
    const workLink = staticPage.locator(`a[href="${new URL(project, base).pathname}"]`);
    const tag = staticPage.locator("main details").filter({ has: workLink }).first();
    await tag.locator("summary").click();
    await linkTo(staticPage, project, "main details[open]").waitFor({state: "visible"});
    await staticPage.goto(new URL("archives", base).href);
    const inlineTag = staticPage.locator(".timeline .tag-list > li").first();
    assert.equal(await inlineTag.locator("a:visible").count(), 1, "each tag has one visible link without JavaScript");
    await inlineTag.locator("a:visible").click();
    await staticPage.locator("main details[open] :target").waitFor({state: "visible"});
    await staticPage.close();
    assert.deepEqual(errors, []);
    console.log(engine, "passed four fold docks, home profile, grouped tags, full-text search, direct routes, heading permalinks, scroll-based contents, accessibility, history, themes and draft visibility");
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
