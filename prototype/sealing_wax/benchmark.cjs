// Optional local audit of one 80 px button. The HTML specimen needs no packages.
const { chromium } = require("playwright");
const { readFile, writeFile } = require("node:fs/promises");
const path = require("node:path");
const os = require("node:os");

const source = name => readFile(path.join(__dirname, name), "utf8");
const median = values => {
  const sorted = [...values].sort((a, b) => a - b);
  return (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.floor(sorted.length / 2)]) / 2;
};
const rounded = n => Math.round(n * 10) / 10;

async function trial(engine, styles, scripts) {
  const browser = await chromium.launch({ channel: process.env.WAX_BROWSER || "chrome", headless: true });
  try {
    const page = await browser.newPage({ deviceScaleFactor: 2, offline: true });
    await page.setContent('<meta charset="utf-8"><button class="wax-seal tool" aria-label="阅读设置"><span class="wax-holder"><span data-wax-art></span></span></button>');
    // Load the same sources before measuring. This isolates material setup from file I/O.
    for (const content of styles) await page.addStyleTag({ content });
    for (const content of scripts) await page.addScriptTag({ content });
    await page.bringToFront();
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    const cdp = await page.context().newCDPSession(page);
    const memory = async () => {
      await cdp.send("HeapProfiler.collectGarbage");
      return cdp.send("Runtime.getHeapUsage");
    };
    const before = await memory();
    const draw = await page.evaluate(async mode => {
      const button = document.querySelector("button");
      if (button.offsetWidth !== 80) throw new Error("Expected an 80 px button");
      const start = performance.now();
      // The live page retains the controller so it can recolor and replace the die.
      const seal = window.benchSeal = mountWaxSeal(button);
      const actual = await seal.update({ engine: mode, color: "#802632", die: "lily", text: "手记" });
      if (actual !== mode) throw new Error("Renderer unavailable: " + mode);
      const submitted = performance.now() - start;
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      return { submitted, frame: performance.now() - start };
    }, engine);
    const after = await memory();
    const system = await browser.newBrowserCDPSession();
    const { gpu } = await system.send("SystemInfo.getInfo");
    return { engine, browser: browser.version(), gpu: gpu.auxAttributes?.glRenderer || gpu.devices[0]?.deviceString,
      drawMs: rounded(draw.submitted), frameOpportunityMs: rounded(draw.frame),
      heapDeltaBytes: after.usedSize - before.usedSize, backingDeltaBytes: after.backingStorageSize - before.backingStorageSize };
  } finally { await browser.close(); }
}

async function main() {
  const styles = await Promise.all(["../../src/styles/tokens.css", "specimen.css", "wax.css"].map(source));
  const scripts = await Promise.all(["dies.js", "shape.js", "relief.js", "canvas.js", "css.js", "seal.js"].map(source));
  const samples = [];
  for (let round = 0; round < 6; round++) {
    for (const engine of (round % 2 ? ["css", "canvas"] : ["canvas", "css"])) {
      samples.push(await trial(engine, styles, scripts));
    }
  }
  const summary = {};
  for (const engine of ["canvas", "css"]) {
    const rows = samples.filter(s => s.engine === engine);
    summary[engine] = Object.fromEntries(["drawMs", "frameOpportunityMs", "heapDeltaBytes", "backingDeltaBytes"]
      .map(key => [key, rounded(median(rows.map(s => s[key])))]));
  }
  const report = { recorded: new Date().toISOString(), os: os.type() + " " + os.release(), cpu: os.cpus()[0].model,
    browser: samples[0].browser, gpu: samples[0].gpu, buttonCssPx: 80, dpr: 2, runsPerMode: 6,
    scope: "Single button after local scripts and styles load; no HTTP, no rotation, V8 memory after GC.", summary, samples };
  console.table(summary);
  if (process.argv.includes("--save")) await writeFile(path.join(__dirname, "measurements-80.json"), JSON.stringify(report, null, 2) + "\n");
}
main().catch(error => { console.error(error); process.exitCode = 1; });
