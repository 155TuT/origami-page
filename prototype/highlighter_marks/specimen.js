(() => {
  const cssStrip = document.querySelector("#css-strip");
  const cssInputs = [...cssStrip.querySelectorAll("input")];
  const supplies = document.querySelector(".supplies");
  const redraw = document.querySelector("#redraw");
  const systemTheme = matchMedia("(prefers-color-scheme: dark)");
  const samples = [{ strip: cssStrip, detail: document.querySelector("#css-detail") }];
  let selected = cssInputs.findIndex(input => input.checked);
  let take = 0;
  let manualTheme = false;
  let canvasSample;

  if (document.createElement("canvas").getContext("2d")) {
    const strip = cssStrip.cloneNode(true);
    strip.id = "canvas-strip";
    strip.querySelector("legend").textContent = "Canvas 2D 栏目";
    for (const input of strip.querySelectorAll("input")) input.name = "canvas-section";
    for (const mark of strip.querySelectorAll(".css-ink")) {
      const canvas = document.createElement("canvas");
      canvas.className = "imprint";
      canvas.setAttribute("aria-hidden", "true");
      mark.replaceWith(canvas);
    }
    document.querySelector("#canvas-mat").replaceChildren(strip);
    canvasSample = { strip, detail: document.querySelector("#canvas-detail") };
    samples.push(canvasSample);
  } else {
    document.querySelector("#canvas-status").textContent = "此浏览器无法绘制 Canvas，可在纯 CSS 样张中试笔。";
  }

  function paintCanvas() {
    if (!canvasSample) return;
    const material = supplies.elements.material.value;
    const seed = 7817 + selected * 1031 + take * 1877;
    paintJournalMark(canvasSample.strip.querySelector("input:checked + .word canvas"), material, seed, 1);
    paintJournalMark(canvasSample.detail.querySelector("canvas"), material, seed, 3);
  }

  function placeMarks() {
    for (const { strip, detail } of samples) {
      const input = strip.querySelectorAll("input")[selected];
      input.checked = true;
      const word = input.nextElementSibling;
      word.dataset.hand = String((selected + take) % 4);
      detail.hidden = false;
      detail.querySelector(".closeup").replaceChildren(word.cloneNode(true));
    }
    paintCanvas();
  }

  function setTheme(dark) {
    const theme = dark ? "dark" : "light";
    const changed = document.documentElement.dataset.theme !== theme;
    document.documentElement.dataset.theme = theme;
    const label = dark ? "切换到浅色纸面" : "切换到深色纸面";
    for (const button of document.querySelectorAll(".paper-theme")) {
      button.title = label;
      button.setAttribute("aria-label", label);
    }
    if (changed) paintCanvas();
  }

  for (const { strip } of samples) {
    strip.addEventListener("change", event => {
      selected = cssInputs.findIndex(input => input.value === event.target.value);
      placeMarks();
    });
    const themeButton = strip.querySelector(".paper-theme");
    themeButton.hidden = false;
    themeButton.addEventListener("click", () => {
      manualTheme = true;
      setTheme(document.documentElement.dataset.theme !== "dark");
    });
  }
  redraw.hidden = false;
  redraw.addEventListener("click", () => {
    take++;
    placeMarks();
  });
  supplies.addEventListener("change", paintCanvas);
  systemTheme.addEventListener("change", event => {
    if (!manualTheme) setTheme(event.matches);
  });

  placeMarks();
  setTheme(systemTheme.matches);
  if (canvasSample) {
    // Late font swaps and monitor/viewport changes can alter the bitmap dimensions.
    document.fonts.ready.then(paintCanvas);
    window.addEventListener("resize", paintCanvas);
  }
})();
