const WaxShape = (() => {
  // Coordinates are centered on the button. One unit is half its width; y points down.
  const dieLayout = WaxDie.layout;
  const tau = 2 * Math.PI;
  const width = .886, depth = .794;
  const centerX = dieLayout.x / 50 - 1, centerY = dieLayout.y / 50 - 1;
  const lobe = (a, center, width) => Math.exp((Math.cos(a - center) - 1) * width);
  function outline(angle) {
    return 1 + .037 * Math.sin(3 * angle + .65) + .028 * Math.sin(5 * angle - 1.2)
      + .016 * Math.cos(8 * angle + .35) + .009 * Math.sin(11 * angle + .7)
      + .005 * Math.cos(17 * angle - .9)
      + .073 * lobe(angle, 2.35, 18) + .046 * lobe(angle, .46, 23) - .035 * lobe(angle, -1.24, 15);
  }

  function outlinePolygon() {
    return Array.from({ length: 144 }, (_, i) => {
      const a = tau * i / 144, r = outline(a);
      return (50 + 50 * width * r * Math.cos(a)).toFixed(2) + "% "
        + (50 + 50 * depth * r * Math.sin(a)).toFixed(2) + "%";
    }).join(",");
  }

  const clamp = t => Math.max(0, Math.min(1, t));
  const bell = v => Math.exp(-v * v);

  // A flat die, a steep inner bank, a wandering ridge, then the cooled meniscus.
  // The die relief is added separately from the cooling wax profile.
  function sampleBody(x, y, out) {
    const u = x / width, v = y / depth;
    const a = Math.atan2(v, u);
    const edge = (outline(a) - Math.sqrt(u * u + v * v)) * depth;
    out.edge = edge;
    if (edge < -.025) { out.height = 0; out.tone = 0; return; }
    const r = Math.hypot(x - centerX, (y - centerY) / dieLayout.aspect);
    const face = r - .613 + .006 * Math.sin(3 * a - .4);
    const t = face > 0 ? clamp(face / Math.max(.001, face + edge)) : 0;
    const spill = lobe(a, 2.28, 5) + .81 * lobe(a, -.42, 8);
    const peak = .48 + .12 * Math.sin(2 * a - .2) - .15 * spill;
    const side = t < peak ? t / peak : (1 - t) / (1 - peak);
    const rim = side * side * (3 - 2 * side);
    const swell = .134 + .043 * Math.sin(3 * a + .6) + .020 * Math.cos(5 * a - .4);
    const streak = .69 + .11 * Math.sin(3 * a + 1.5) + .036 * Math.sin(7 * a);
    const flow = spill * (.047 * bell((t - streak) / .19) - .014 * bell((t - streak + .14) / .074));
    const wall = Math.sqrt(Math.max(0, 1 - Math.pow(1 - clamp(edge / .045), 2)));
    const drift = Math.sin(x * 11 + y * 4) * Math.cos(y * 9 - x * 2);
    const fine = Math.sin(x * 39 - y * 17 + 1.3 * drift) * Math.sin(y * 31 + x * 7);
    // A few trapped pinholes and a broader, shallow dent in the cooling overflow.
    const pinholes = .009 * Math.exp(-((x + .62) ** 2 + (y - .47) ** 2) / .00011)
      + .007 * Math.exp(-((x - .67) ** 2 + (y - .25) ** 2) / .00015);
    out.height = .025 + .062 * wall + swell * rim + flow - pinholes
      + .006 * drift + .0013 * fine + .007 * Math.min(1, r * r * 2.4) + .003 * (x - y);
    out.tone = .94 + .034 * drift + .009 * fine
      + .033 * Math.sin(x * 17 + y * 11 + drift * 2) - .17 * (1 - wall)
      - .075 * bell((face + .006) / .027);
  }

  return { outlinePolygon, sampleBody };
})();
