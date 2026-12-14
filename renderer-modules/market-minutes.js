import { compactVolume } from '../niulai-android/web/market-chart-data.mjs';
import { fmt } from './desktop-ui.js';

export const minuteText = minute => String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0');

export function drawMinuteChart(ctx, width, height, result, selected, color, showVolume = true) {
  if (width < 96 || height < 94) return null;
  const { points, start, end, lunch, previousClose } = result;
  const prices = points.map(point => point.price);
  const lo = Math.min(...prices), hi = Math.max(...prices);
  const center = previousClose ?? (hi + lo) / 2;
  const spread = Math.max(center - lo, hi - center, center * .001, .001) * 1.08;
  const tickDigits = spread < .05 ? 4 : spread < .5 ? 3 : 2;
  const accent = color('--blue'), muted = color('--muted');
  const axis = color('--chart-axis'), grid = color('--chart-grid'), crosshair = color('--chart-crosshair');
  const point = points[selected ?? points.length - 1];
  const ticks = [-2, -1, 0, 1, 2].map(step => center + step * spread / 2);
  const maxVolume = showVolume ? Math.max(0, ...points.map(point => point.volume || 0)) : 0;
  const volumeLabel = maxVolume ? compactVolume(maxVolume) : '';
  const markerPrice = fmt(point.price, tickDigits);
  const labels = [volumeLabel, markerPrice, ...ticks.map(value => fmt(value, tickDigits))];
  ctx.save();
  ctx.font = '11px "Cascadia Mono", "SFMono-Regular", Consolas, monospace';
  ctx.textBaseline = 'middle';
  const gutter = Math.min(Math.ceil(Math.max(...labels.map(label => ctx.measureText(label).width))) + 15, width - 21);
  const left = 5, right = width - gutter, plotWidth = right - left, top = 7;
  const volumeBottom = height - 25;
  const volumeTop = volumeBottom - Math.max(27, Math.min(84, Math.round(height * .16)));
  const bottom = showVolume ? volumeTop - 7 : volumeBottom;
  const x = minute => left + (minute - start) / Math.max(1, end - start) * plotWidth;
  const y = value => bottom - (value - (center - spread)) / (2 * spread) * (bottom - top);
  const line = (stroke, x1, y1, x2, y2) => {
    ctx.strokeStyle = stroke;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  };
  const pill = (label, x, y, width) => {
    ctx.fillStyle = color('--chart-badge');
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, width, 18, 3);
    else ctx.rect(x, y, width, 18);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = color('--chart-badge-text');
    ctx.fillText(label, x + width / 2, y + 9, width - 4);
  };
  ctx.fillStyle = color('--chart-price-fill');
  ctx.fillRect(0, 0, width, height);
  if (showVolume) {
    ctx.fillStyle = color('--chart-volume-fill');
    ctx.fillRect(0, volumeTop - 4, width, volumeBottom - volumeTop + 4);
  }
  if (lunch) {
    ctx.fillStyle = color('--soft');
    ctx.fillRect(x(lunch[0]), top, x(lunch[1]) - x(lunch[0]), bottom - top);
    if (x(lunch[1]) - x(lunch[0]) > 36) {
      ctx.fillStyle = muted;
      ctx.textAlign = 'center';
      ctx.fillText('午休', (x(lunch[0]) + x(lunch[1])) / 2, bottom - 11);
    }
  }
  const markerY = y(point.price);
  const pillTop = Math.max(top, Math.min(bottom - 18, markerY - 9));
  ctx.lineWidth = 1;
  ctx.textAlign = 'right';
  for (const [index, value] of ticks.entries()) {
    const py = y(value);
    const baseline = index === 2 && previousClose;
    ctx.setLineDash(baseline ? [3, 4] : []);
    line(baseline ? crosshair : grid, left, py, right, py);
    if (Math.abs(py - (pillTop + 9)) > 16) {
      ctx.fillStyle = muted;
      ctx.fillText(fmt(value, tickDigits), width - 5, py, gutter - 6);
    }
  }
  ctx.setLineDash([]);
  line(axis, left, showVolume ? volumeTop - 4 : bottom, right, showVolume ? volumeTop - 4 : bottom);
  const segments = [[points[0]]];
  for (let index = 1; index < points.length; index++) {
    const point = points[index];
    if (point.minute - points[index - 1].minute > 2) segments.push([]);
    segments[segments.length - 1].push(point);
  }
  const gradient = ctx.createLinearGradient(0, top, 0, bottom);
  gradient.addColorStop(0, color('--minute-shade'));
  gradient.addColorStop(1, color('--minute-shade-end'));
  for (const segment of segments) {
    const first = segment[0], last = segment[segment.length - 1];
    if (segment.length === 1) {
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.arc(x(first.minute), y(first.price), 1.8, 0, Math.PI * 2); ctx.fill();
      continue;
    }
    ctx.beginPath(); ctx.moveTo(x(first.minute), y(first.price));
    for (const point of segment.slice(1)) ctx.lineTo(x(point.minute), y(point.price));
    ctx.strokeStyle = accent; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.lineTo(x(last.minute), bottom); ctx.lineTo(x(first.minute), bottom); ctx.closePath();
    ctx.fillStyle = gradient; ctx.fill();
  }
  const barWidth = Math.max(1, plotWidth / Math.max(1, end - start) * .74);
  if (maxVolume) {
    ctx.fillStyle = muted;
    ctx.textAlign = 'right';
    ctx.fillText(volumeLabel, width - 5, volumeTop + 7, gutter - 6);
    ctx.fillText('0', width - 5, volumeBottom - 1);
    ctx.fillStyle = accent; ctx.globalAlpha = .43;
    for (const point of points) {
      if (point.volume > 0) {
        const height = Math.max(1, point.volume / maxVolume * (volumeBottom - volumeTop));
        ctx.fillRect(x(point.minute) - barWidth / 2, volumeBottom - height, barWidth, height);
      }
    }
    ctx.globalAlpha = 1;
  }
  if (showVolume) {
    ctx.textAlign = 'left';
    ctx.fillStyle = color('--chart-volume-fill');
    ctx.fillRect(left + 2, volumeTop + 3, 43, 15);
    ctx.fillStyle = muted;
    ctx.fillText('成交量', left + 5, volumeTop + 11);
  }
  const px = x(point.minute), py = y(point.price);
  if (selected !== null) {
    ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
    line(crosshair, px, top, px, bottom);
    if (showVolume) line(crosshair, px, volumeTop, px, volumeBottom);
    line(crosshair, left, py, right, py);
    ctx.setLineDash([]);
  }
  ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill();
  pill(markerPrice, right + 3, pillTop, gutter - 5);
  const timeY = height - 12;
  const hoverTime = selected === null ? null : minuteText(point.minute);
  const hoverWidth = hoverTime ? ctx.measureText(hoverTime).width + 13 : 0;
  const hoverLeft = Math.max(left, Math.min(right - hoverWidth, px - hoverWidth / 2));
  const timeTick = (label, center) => {
    const width = ctx.measureText(label).width;
    if (hoverTime && center + width / 2 > hoverLeft - 8 && center - width / 2 < hoverLeft + hoverWidth + 8) return;
    ctx.fillStyle = muted; ctx.textAlign = 'center';
    ctx.fillText(label, center, timeY);
  };
  const firstTime = minuteText(start), lastTime = minuteText(end);
  timeTick(firstTime, left + ctx.measureText(firstTime).width / 2);
  if (plotWidth > 75) timeTick(lastTime, right - ctx.measureText(lastTime).width / 2);
  const midday = lunch ? Math.floor((lunch[0] + lunch[1]) / 2) : 720;
  if (plotWidth > 210 && midday > start && midday < end) timeTick(lunch ? minuteText(lunch[0]) + ' / ' + minuteText(lunch[1]) : minuteText(midday), x(midday));
  if (hoverTime && hoverWidth <= plotWidth) pill(hoverTime, hoverLeft, timeY - 9, hoverWidth);
  ctx.restore();
  return { width, nearest(pointer) {
    let nearest = 0;
    for (let index = 1; index < points.length; index++) {
      if (Math.abs(x(points[index].minute) - pointer) < Math.abs(x(points[nearest].minute) - pointer)) nearest = index;
    }
    return nearest;
  } };
}
