const makeWaxRelief = (() => {
  const { icons: dies, layout: d, lettering } = WaxDie;
  const { sampleBody } = WaxShape;

  function disk(ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fill();
  }

  function dieMask(size, state) {
    const pad = document.createElement("canvas");
    pad.width = pad.height = size;
    const ctx = pad.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Canvas 2D 不可用");
    ctx.scale(size / 100, size / 100);
    ctx.translate(d.x, d.y);
    ctx.scale(1, d.aspect);
    ctx.rotate(d.tilt * Math.PI / 180);
    ctx.strokeStyle = ctx.fillStyle = "#fff";
    for (const [radius, weight] of [[d.outer, .82], [d.inner, .68]]) {
      ctx.lineWidth = weight;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, 2 * Math.PI);
      ctx.stroke();
    }
    for (let i = 0; i < d.beadCount; i++) {
      const a = 2 * Math.PI * i / d.beadCount;
      disk(ctx, d.beadRing * Math.cos(a), d.beadRing * Math.sin(a), i % 5 ? .63 : .95);
    }
    ctx.scale(d.symbol / 100, d.symbol / 100);
    if (state.die === "text") {
      const { text, em } = lettering(state.text);
      ctx.font = em + "px " + state.font;
      const metrics = ctx.measureText(text);
      ctx.textAlign = "center";
      ctx.fillText(text, 0, (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2, 119);
    } else {
      ctx.translate(-50, -50);
      ctx.fill(new Path2D(dies[state.die].path), "evenodd");
    }
    const rgba = ctx.getImageData(0, 0, size, size).data;
    const mask = new Float32Array(size * size);
    for (let i = 0; i < mask.length; i++) mask[i] = rgba[4 * i + 3] / 255;
    // A short bevel keeps fine strokes legible. A second, wider shoulder rounds
    // the tops of broad petals instead of giving them a flat extrusion.
    soften(mask, size, Math.max(1, Math.round(size * .0045)));
    const shoulders = mask.slice();
    soften(shoulders, size, Math.max(2, Math.round(size * .016)));
    for (let i = 0; i < mask.length; i++) mask[i] = .51 * mask[i] + .49 * shoulders[i];
    return mask;
  }

  function soften(mask, size, radius) {
    const temp = new Float32Array(mask.length);
    for (const stride of [1, size]) {
      const source = stride === 1 ? mask : temp, target = stride === 1 ? temp : mask;
      for (let y = radius; y < size - radius; y++) {
        for (let x = radius; x < size - radius; x++) {
          const i = y * size + x;
          let sum = 0;
          for (let k = -radius; k <= radius; k++) sum += source[i + k * stride] * (radius + 1 - Math.abs(k));
          target[i] = sum / ((radius + 1) ** 2);
        }
      }
    }
  }

  // Signed unit normals packed in RGB, pigment density in tone, coverage in alpha.
  return function makeRelief(size, state) {
    const mask = dieMask(size, state);
    const heights = new Float32Array(size * size);
    const normal = new Uint8Array(3 * mask.length);
    const tone = new Uint8Array(mask.length);
    const alpha = new Uint8Array(mask.length);
    const sample = {};
    for (let y = 0, i = 0; y < size; y++) {
      for (let x = 0; x < size; x++, i++) {
        sampleBody((x + .5) * 2 / size - 1, (y + .5) * 2 / size - 1, sample);
        heights[i] = sample.height + .054 * mask[i];
        tone[i] = Math.round(225 * sample.tone);
        alpha[i] = Math.round(255 * Math.min(1, Math.max(0, .5 + sample.edge * size / 2)));
      }
    }
    for (let y = 1; y < size - 1; y++) {
      for (let x = 1; x < size - 1; x++) {
        const i = y * size + x;
        if (!alpha[i]) continue;
        const nx = (heights[i - 1] - heights[i + 1]) * size / 4;
        const ny = (heights[i + size] - heights[i - size]) * size / 4;
        const scale = 127.5 / Math.hypot(nx, ny, 1);
        normal[3 * i] = 128 + nx * scale;
        normal[3 * i + 1] = 128 + ny * scale;
        normal[3 * i + 2] = Math.min(255, 128 + scale);
      }
    }
    return { size, normal, tone, alpha };
  };
})();
