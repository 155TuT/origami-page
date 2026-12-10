const WaxDie = (() => {
  // Every icon lives in the same 100 × 100 die. Closed subpaths cut with evenodd.
  const dies = {
    lily: {
      label: "百合纹章",
      path: [
        "M50 3 C46 14 36 23 38 35 C39 44 47 53 47 63 L53 63 C53 53 61 44 62 35 C64 23 54 14 50 3 Z",
        "M50 16 C48 24 46 30 46.8 36.5 C47.4 41 49 44 50 47 C48.6 35 50.4 25 50 16 Z",
        "M45 63 C43 49 38 34 26 30 C15 26 5 32 5 43 C5 52 12 59 21 57 C17 54 16 48 19 45 C25 39 33 44 37 51 C40 55 41 59 42 63 Z",
        "M55 63 C57 49 62 34 74 30 C85 26 95 32 95 43 C95 52 88 59 79 57 C83 54 84 48 81 45 C75 39 67 44 63 51 C60 55 59 59 58 63 Z",
        "M30 64 Q50 60 70 64 L68 73 Q50 70 32 73 Z",
        "M45 75 C43 81 39 85 32 85 C36 92 45 90 48 84 Q47 91 50 98 Q53 91 52 84 C55 90 64 92 68 85 C61 85 57 81 55 75 Z",
      ].join(" "),
    },
    compass: {
      label: "八芒罗盘",
      path: "M50 1 L57 34 L76 23 L66 43 L98 50 L66 57 L77 77 L57 66 L50 99 L43 66 L23 77 L34 57 L2 50 L34 43 L23 23 L43 34 Z M50 36 L46 47 L36 50 L47 54 L50 64 L54 53 L64 50 L53 46 Z",
    },
  };

  const dieLayout = {
    x: 47.4, y: 47.8, aspect: .943, tilt: -6,
    outer: 30.2, inner: 25.8, beadRing: 28, beadCount: 40, symbol: 41,
  };

  function sealText(value) {
    return [...value.trim()].slice(0, 4).join("") || "手记";
  }

  function lettering(value) {
    const text = sealText(value);
    const ems = [...text].reduce((sum, ch) => sum + (/[^\x00-\xff]/.test(ch) ? 1 : .71), 0);
    return { text, em: Math.min(91, 118 / ems) };
  }

  return { icons: dies, layout: dieLayout, text: sealText, lettering };
})();
