const createCanvasSeal = (() => {
  // A broad window reflection and a smaller bright core, on a non-metallic pigment.
  const sheen = new Float32Array(1025);
  for (let i = 0; i < sheen.length; i++) {
    const cosine = i / 1024;
    sheen[i] = 43 * cosine ** 12 + 96 * cosine ** 61;
  }
  function rotated(x, y, z, c, s) {
    const length = Math.hypot(x, y, z);
    return [(x * c - y * s) / length, (x * s + y * c) / length, z / length];
  }

  return function createCanvasSeal(size, state) {
    const node = document.createElement("canvas");
    node.width = node.height = size;
    const ctx = node.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D 不可用");
    const { normal, tone, alpha } = makeWaxRelief(size, state);
    const pixels = ctx.createImageData(size, size);
    const data = pixels.data;
    for (let i = 0; i < alpha.length; i++) data[4 * i + 3] = alpha[i];
    return {
      node,
      paint(color, angle) {
        const a = angle * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
        const rgb = parseInt(color.slice(1), 16);
        const red = rgb >> 16, green = (rgb >> 8) & 255, blue = rgb & 255;
        const [lx, ly, lz] = rotated(-.67, .76, .83, c, s);
        const [hx, hy, hz] = rotated(-.50, .62, 1.12, c, s);
        const [fx, fy, fz] = rotated(.76, -.34, .43, c, s);
        for (let i = 0, n = 0, p = 0; i < alpha.length; i++, n += 3, p += 4) {
          if (!alpha[i]) continue;
          const x = normal[n] - 128, y = normal[n + 1] - 128, z = normal[n + 2] - 128;
          const lit = Math.max(0, (x * lx + y * ly + z * lz) / 127);
          const fill = Math.max(0, (x * fx + y * fy + z * fz) / 127);
          const h = Math.min(1024, Math.max(0, Math.round((x * hx + y * hy + z * hz) * 1024 / 127)));
          const shine = sheen[h];
          const light = (.43 + .77 * lit + .17 * fill) * tone[i] / 225;
          data[p] = red * light + shine;
          data[p + 1] = green * light + shine * .81;
          data[p + 2] = blue * light + shine * .74;
        }
        ctx.putImageData(pixels, 0, 0);
        node.style.transform = "rotate(" + angle + "deg)";
      },
    };
  };
})();
