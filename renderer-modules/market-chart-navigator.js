const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

export function drawChartNavigator(canvas, bars, start, end, color) {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  if (!width || !height) return null;
  const ratio = Math.min(globalThis.devicePixelRatio || 1, 3);
  const backingWidth = Math.round(width * ratio), backingHeight = Math.round(height * ratio);
  if (canvas.width !== backingWidth) canvas.width = backingWidth;
  if (canvas.height !== backingHeight) canvas.height = backingHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(backingWidth / width, 0, 0, backingHeight / height, 0, 0);
  ctx.clearRect(0, 0, width, height);
  if (!bars?.length || width < 24 || height < 12) return null;

  const left = 6, right = width - 6, top = 4, bottom = height - 4;
  const count = bars.length, step = (right - left) / count;
  const startIndex = Number.isFinite(start) ? clamp(Math.floor(start), 0, count - 1) : 0;
  const endIndex = Number.isFinite(end) ? clamp(Math.ceil(end), startIndex + 1, count) : count;
  const xAt = value => left + clamp(value, 0, count) * step;
  const valueAt = pointer => clamp((pointer - left) / step, 0, count);
  const windowLeft = xAt(startIndex), windowRight = xAt(endIndex);
  const geometry = {
    width, left, right, start: startIndex, end: endIndex, windowLeft, windowRight, xAt, valueAt,
    indexAt(pointer) { return Math.min(count - 1, Math.floor(valueAt(pointer) + 1e-9)); }
  };

  const track = color('--chart-volume-fill') || color('--surface') || color('--paper');
  const grid = color('--chart-axis') || color('--line');
  const selection = color('--chart-selection') || color('--soft');
  const outside = color('--chart-navigator-outside') || track;
  const trace = color('--chart-navigator-line') || color('--blue') || color('--chart-ink');
  const grip = color('--chart-badge') || color('--chart-ink');

  ctx.save();
  ctx.fillStyle = track;
  ctx.fillRect(left, top, right - left, bottom - top);
  ctx.fillStyle = selection;
  ctx.fillRect(windowLeft, top, windowRight - windowLeft, bottom - top);
  ctx.strokeStyle = grid;
  ctx.lineWidth = 1;
  ctx.strokeRect(left + .5, top + .5, right - left - 1, bottom - top - 1);

  let low = Infinity, high = -Infinity;
  for (const bar of bars) {
    if (!Number.isFinite(bar?.close)) continue;
    low = Math.min(low, bar.close);
    high = Math.max(high, bar.close);
  }
  if (Number.isFinite(low)) {
    const margin = Math.min(3, (bottom - top) / 4);
    const y = value => high === low ? (top + bottom) / 2 : bottom - margin - (value - low) / (high - low) * (bottom - top - margin * 2);
    let drawing = false;
    ctx.beginPath();
    ctx.strokeStyle = trace;
    ctx.lineWidth = 1.2;
    for (const [index, bar] of bars.entries()) {
      if (!Number.isFinite(bar?.close)) { drawing = false; continue; }
      const xx = xAt(index + .5), yy = y(bar.close);
      if (drawing) ctx.lineTo(xx, yy);
      else ctx.moveTo(xx, yy);
      drawing = true;
    }
    ctx.stroke();
    if (count === 1) {
      ctx.beginPath();
      ctx.arc(xAt(.5), y(bars[0].close), 1.8, 0, Math.PI * 2);
      ctx.fillStyle = trace;
      ctx.fill();
    }
  }

  ctx.globalAlpha = .64;
  ctx.fillStyle = outside;
  ctx.fillRect(left, top, windowLeft - left, bottom - top);
  ctx.fillRect(windowRight, top, right - windowRight, bottom - top);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = grip;
  ctx.fillStyle = grip;
  ctx.beginPath();
  for (const boundary of [windowLeft, windowRight]) {
    ctx.moveTo(boundary, top + 1);
    ctx.lineTo(boundary, bottom - 1);
  }
  ctx.stroke();
  const gripHeight = Math.min(10, bottom - top - 2);
  for (const boundary of [windowLeft, windowRight]) ctx.fillRect(boundary - 1.5, (height - gripHeight) / 2, 3, gripHeight);
  ctx.restore();
  return geometry;
}
