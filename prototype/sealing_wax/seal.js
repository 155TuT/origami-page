// Each impression keeps its own relief and angle. Only the envelope advances its angle.
function mountWaxSeal(button) {
  const art = button.querySelector("[data-wax-art]");
  let renderer, builtFor, pigment, revision = 0;
  let angle = 0, target = 0, frame = 0;

  async function update(state) {
    const version = ++revision;
    const width = button.offsetWidth;
    // Supersample the tiny bead ring even on a 1× display.
    const density = width <= 96 ? 2 : Math.max(1.5, Math.min(devicePixelRatio || 1, 2));
    const size = Math.min(448, Math.max(1, Math.round(width * density)));
    const font = getComputedStyle(button).fontFamily;
    const key = [state.engine, state.die, state.die === "text" ? state.text : "", width, size, font].join("/");
    if (builtFor === key && pigment === state.color) return button.dataset.renderer;
    if (builtFor !== key) {
      if (state.die === "text") {
        try { await document.fonts.load("48px " + font, state.text); } catch { /* Use available glyphs. */ }
      }
      if (version !== revision) return;
      const die = { ...state, font };
      let engine = state.engine;
      if (engine === "canvas") {
        try { renderer = createCanvasSeal(size, die); }
        catch { engine = "css"; }
      }
      if (engine === "css") renderer = createCssSeal(width, die);
      art.replaceChildren(renderer.node);
      button.dataset.renderer = engine;
      builtFor = key;
    }
    pigment = state.color;
    renderer.paint(pigment, angle);
    return button.dataset.renderer;
  }

  function turn() {
    if (!renderer) return;
    cancelAnimationFrame(frame);
    target += 90;
    const from = angle, start = performance.now();
    function step(now) {
      const reduced = document.documentElement.dataset.reduce === "true";
      const t = reduced ? 1 : Math.min(1, (now - start) / 460);
      angle = from + (target - from) * (1 - (1 - t) ** 3);
      renderer.paint(pigment, angle);
      if (t < 1) frame = requestAnimationFrame(step);
      else { angle = target = target % 360; frame = 0; }
    }
    step(start);
  }
  return { update, turn };
}
