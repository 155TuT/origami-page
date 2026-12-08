/* Classic script so the specimen also runs directly from a file URL. */
(() => {
  function randomFrom(seed) {
    return () => {
      seed = seed * 16807 % 2147483647;
      return (seed - 1) / 2147483646;
    };
  }

  function longEdge(path, from, to, height, wobble, random) {
    const step = (to - from) / 6;
    for (let i = 0; i < 6; i++) {
      const x = from + i * step;
      path.quadraticCurveTo(x + step * .55, height + (random() - .5) * wobble,
        x + step, height + (random() - .5) * wobble);
    }
  }

  function silhouette(w, h, random, tape) {
    const path = new Path2D();
    const top = .72;
    const bottom = h - .76;
    const start = tape ? 1 : 1.8 + random();
    const stop = w - (tape ? .9 : 1.5 + random());
    const wobble = tape ? .55 : 1.4;
    path.moveTo(start, top);
    longEdge(path, start, stop, top, wobble, random);

    // A torn end has small bites. The cut nib instead lifts in one sloping face.
    const intervals = tape ? 8 : 5;
    for (let i = 1; i <= intervals; i++) {
      const t = i / intervals;
      const x = tape ? w - .3 - random() * 1.45 : stop + t * 1.6 + (random() - .5) * .75;
      path.lineTo(x, top + (bottom - top) * t);
    }
    longEdge(path, tape ? w - 1 : stop + 1.6, .65, bottom, wobble, random);
    for (let i = intervals - 1; i > 0; i--) {
      const t = i / intervals;
      const x = tape ? .25 + random() * 1.5 : .55 + (1 - t) * start + (random() - .5) * .6;
      path.lineTo(x, top + (bottom - top) * t);
    }
    path.closePath();
    return path;
  }

  function drawMarker(ctx, w, h, random) {
    ctx.globalAlpha = .30;
    ctx.fillRect(0, 0, w, h);

    // Ink settles in the first nib impression and in a few lengthwise bands.
    ctx.save();
    const pool = ctx.createLinearGradient(0, 0, w * .19, 0);
    pool.addColorStop(0, ctx.fillStyle);
    pool.addColorStop(1, "transparent");
    ctx.fillStyle = pool;
    ctx.globalAlpha = .23;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * .10, 0);
    ctx.quadraticCurveTo(w * .10, h * .50, w * .18, h);
    ctx.lineTo(0, h);
    ctx.fill();
    ctx.restore();
    for (let i = 0; i < 3; i++) {
      const y = h * (.12 + i * .34);
      ctx.globalAlpha = .04 + random() * .08;
      ctx.lineWidth = .55 + random() * 1.05;
      ctx.beginPath();
      ctx.moveTo(w * .12 * random(), y + random());
      ctx.bezierCurveTo(w * .25, y - .85, w * .72, y + 1.2, w * (.70 + random() * .32), y - .3);
      ctx.stroke();
    }

    // Lift pigment out of the wash. The small gaps reveal the actual paper.
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    for (let i = 0; i < 13; i++) {
      const x = w * (.29 + .66 * random());
      const y = 1 + random() * (h - 2);
      ctx.globalAlpha = .24 + random() * .45;
      ctx.lineWidth = .19 + random() * .44;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 3, y + (random() - .5) * .65, x + 2 + random() * 8, y - .16);
      ctx.stroke();
    }
    const lift = ctx.createLinearGradient(w * .73, 0, w, 0);
    lift.addColorStop(0, "transparent");
    lift.addColorStop(.78, "rgba(0, 0, 0, .08)");
    lift.addColorStop(1, "rgba(0, 0, 0, .36)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = lift;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = ctx.strokeStyle;
    for (let i = 0; i < w * 1.3; i++) {
      ctx.globalAlpha = .12 + random() * .31;
      ctx.fillRect(random() * w, random() * h, .2 + random() * .45, .16 + random() * .28);
    }
  }

  function drawTape(ctx, w, h, random, print) {
    ctx.globalAlpha = .45;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = .09;
    ctx.fillRect(0, h * .85, w, h);
    ctx.strokeStyle = print;
    // Match the CSS print pitch measured perpendicular to the diagonal.
    for (let x = -h + random() * 5; x < w; x += 11.3) {
      ctx.lineWidth = 1.25 + random() * .38;
      ctx.globalAlpha = .40 + random() * .12;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h * .98 + random() * .35, h);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "destination-out";
    for (let i = 0; i < w * .55; i++) {
      ctx.globalAlpha = .10 + random() * .18;
      ctx.fillRect(random() * w, random() * h, .35 + random() * .85, .22);
    }
  }

  window.paintJournalMark = function (canvas, material, seed, magnification) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return false;
    const style = getComputedStyle(canvas);
    const w = parseFloat(style.width);
    const h = parseFloat(style.height);
    if (!(w > 0 && h > 0)) return false;
    const density = devicePixelRatio * magnification;
    canvas.width = Math.ceil(w * density);
    canvas.height = Math.ceil(h * density);
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    const random = randomFrom(seed);
    const tape = material === "tape";
    ctx.save();
    ctx.clip(silhouette(w, h, random, tape));
    ctx.fillStyle = ctx.strokeStyle = style.color;
    if (tape) drawTape(ctx, w, h, random, style.getPropertyValue("--mark-print").trim());
    else drawMarker(ctx, w, h, random);
    ctx.restore();
    return true;
  };
})();
