const createCssSeal = (() => {
  const { icons: dies, layout: d, lettering } = WaxDie;

  function layer(className, parent) {
    const node = document.createElement("span");
    node.className = className;
    parent?.append(node);
    return node;
  }

  return function createCssSeal(width, state) {
    const polygon = "polygon(" + WaxShape.outlinePolygon() + ")";
    const root = layer("css-wax");
    const plane = layer("css-wax-plane", root);
    plane.style.transform = "scale(" + width / 100 + ")";
    const pool = layer("css-wax-pool", plane);
    pool.style.setProperty("--wax-outline", polygon);
    layer("css-wax-skin", pool);
    layer("css-wax-bank", pool);
    const face = layer("css-wax-face", pool);
    face.style.left = d.x + "px";
    face.style.top = d.y + "px";
    face.style.transform = "scaleY(" + d.aspect + ") rotate(" + d.tilt + "deg)";
    for (const [radius, weight] of [[d.outer, .82], [d.inner, .68]]) {
      const ring = layer("css-wax-ring", face);
      ring.style.setProperty("--radius", radius + "px");
      ring.style.borderWidth = weight + "px";
    }
    for (let i = 0; i < d.beadCount; i++) {
      const a = 2 * Math.PI * i / d.beadCount;
      const bead = layer("css-wax-bead", face);
      bead.style.left = (d.beadRing * Math.cos(a)) + "px";
      bead.style.top = (d.beadRing * Math.sin(a)) + "px";
      bead.style.width = bead.style.height = (i % 5 ? 1.26 : 1.9) + "px";
    }
    const holder = layer("css-wax-symbol", face);
    holder.style.transform = "scale(" + d.symbol / 100 + ")";
    for (const name of ["low", "high", "face"]) {
      const mark = layer("css-wax-print mark-" + name, holder);
      if (state.die === "text") {
        const { text, em } = lettering(state.text);
        mark.textContent = text;
        mark.style.fontSize = em + "px";
        mark.style.fontFamily = state.font;
      } else {
        mark.style.clipPath = 'path(evenodd, "' + dies[state.die].path + '")';
        mark.classList.add("cut");
      }
    }
    return {
      node: root,
      paint(color, angle) {
        root.style.setProperty("--pigment", color);
        root.style.transform = "rotate(" + angle + "deg)";
      },
    };
  };
})();
