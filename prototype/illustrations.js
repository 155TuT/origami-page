import { Paper } from '../src/fold/paper.js';

export function drawIcon(el) {
  const { ctx, w, h } = Paper.prepareCanvas(el, Math.min(devicePixelRatio || 1, 2));
  Paper.drawCrane(ctx, w / 2, h / 2, Paper.iconWidth(w, h));
}

function fillPolygon(ctx, color, points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const p of points.slice(1)) ctx.lineTo(...p);
  ctx.closePath();
  ctx.fill();
}
function line(ctx, x1, y1, x2, y2, color, width = 0.7) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}
function castShadow(ctx, x, y, w, h) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w, h);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, 'rgba(38,43,78,.17)');
  g.addColorStop(0.48, 'rgba(54,56,81,.09)');
  g.addColorStop(1, 'rgba(49,52,76,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}
function drawCranePlate(ctx) {
  ctx.beginPath();
  ctx.arc(177, 119, 90, 0, Math.PI * 2);
  ctx.fillStyle = '#dce7ef58';
  ctx.fill();
  ctx.strokeStyle = '#b6c6d0';
  ctx.lineWidth = 0.65;
  ctx.stroke();
  ctx.setLineDash([1.2, 4.3]);
  line(ctx, 20, 120, 324, 120, '#adbfca');
  line(ctx, 177, 18, 177, 212, '#adbfca');
  ctx.setLineDash([]);
  for (const [x, y] of [
    [87, 119],
    [267, 119],
    [177, 29],
    [177, 209],
  ]) {
    line(ctx, x - 2.5, y, x + 2.5, y, '#a5aca8');
    line(ctx, x, y - 2.5, x, y + 2.5, '#a5aca8');
  }
  castShadow(ctx, 183, 179, 96, 14);
  Paper.drawCrane(ctx, 170, 115, 288, true);
  line(ctx, 254, 81, 274, 52, '#858d9d');
  line(ctx, 274, 52, 291, 52, '#858d9d');
  ctx.fillStyle = '#6c7384';
  ctx.font = 'italic 11px Georgia';
  ctx.fillText('a', 294, 54);
}
function drawRiverPlate(ctx) {
  const sun = ctx.createLinearGradient(0, 39, 0, 151);
  sun.addColorStop(0, '#a8a5c0');
  sun.addColorStop(0.72, '#c8cbdc');
  sun.addColorStop(1, '#e0e7ee');
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(204, 95, 53, 0, Math.PI * 2);
  ctx.fill();
  const shore = [
    [17, 156],
    [65, 131],
    [98, 135],
    [164, 94],
    [227, 134],
    [285, 105],
    [323, 139],
    [301, 157],
    [222, 170],
    [138, 181],
    [64, 169],
  ];
  fillPolygon(ctx, '#a7bac7', shore);
  fillPolygon(ctx, '#bdcbd7', [
    [17, 156],
    [98, 135],
    [164, 94],
    [138, 153],
    [64, 169],
  ]);
  fillPolygon(ctx, '#60778a', [
    [70, 163],
    [132, 140],
    [164, 94],
    [153, 148],
    [222, 170],
    [138, 181],
  ]);
  fillPolygon(ctx, '#8c9ead', [
    [164, 94],
    [227, 134],
    [187, 154],
    [153, 148],
  ]);
  fillPolygon(ctx, '#a6adc1', [
    [187, 154],
    [285, 105],
    [263, 145],
    [222, 170],
  ]);
  fillPolygon(ctx, '#748b9a', [
    [285, 105],
    [323, 139],
    [263, 145],
  ]);
  fillPolygon(ctx, '#3f5366', [
    [26, 157],
    [84, 154],
    [124, 160],
    [174, 146],
    [233, 150],
    [301, 136],
    [325, 140],
    [280, 157],
    [180, 174],
    [102, 177],
  ]);
  fillPolygon(ctx, '#97aebc', [
    [26, 160],
    [112, 175],
    [204, 163],
    [280, 157],
    [217, 169],
    [112, 184],
  ]);
  for (let i = 0; i < 9; i++) {
    const y = 174 + i * 3.1,
      x = 178 + Math.sin(i * 4) * 7;
    line(ctx, x - 25 + i * 1.8, y, x + 26 - i * 2.1, y, '#91a0b6', i % 3 === 0 ? 1.6 : 0.7);
  }
  line(ctx, 22, 166, 68, 166, '#9aadb8');
  line(ctx, 251, 167, 301, 167, '#96a6b3');
  line(ctx, 70, 186, 130, 186, '#aab9c5');
  line(ctx, 211, 191, 246, 191, '#b5c2cd');
}
export function drawPlate(el, key) {
  const { ctx, w, h } = Paper.prepareCanvas(el, Math.min(devicePixelRatio || 1, 2));
  const scale = Math.min(w / 340, h / 230);
  ctx.translate((w - 340 * scale) / 2, (h - 230 * scale) / 2);
  ctx.scale(scale, scale);
  const crane = key === 'wind';
  const accent = '#476377';
  ctx.fillStyle = accent;
  ctx.font = '10px Consolas, monospace';
  ctx.fillText(crane ? 'FIG. 01' : 'FIG. 02', 9, 16);
  line(ctx, 58, 12, 83, 12, accent);
  if (crane) drawCranePlate(ctx);
  else drawRiverPlate(ctx);
  const swatches = crane ? ['#718697', '#b0c2d0', '#dce7ed'] : ['#647b8b', '#a8a5c0', '#cbd8e0'];
  swatches.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(10 + i * 8, 219, 6, 6);
  });
  ctx.font = '9px Consolas, monospace';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#5b6f7b';
  ctx.fillText(crane ? 'ORIZURU  /  FOLDED PAPER' : 'RIVERSIDE  /  DUSK', 332, 225);
}
