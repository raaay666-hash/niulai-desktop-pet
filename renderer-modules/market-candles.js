import { createPriceScale, niceStep } from './market-price-scale.js';

const axisFont = '11px "Cascadia Mono", "SFMono-Regular", Consolas, monospace';
const axisGap = 7;
const pillHeight = 17;

const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

function line(ctx, color, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function pill(ctx, box, label, fill, ink, opacity = 1) {
  ctx.save();
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(box.x, box.y, box.width, pillHeight, 3);
  else ctx.rect(box.x, box.y, box.width, pillHeight);
  ctx.fillStyle = fill;
  ctx.globalAlpha *= opacity;
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.fillText(label, box.x + box.width / 2, box.y + pillHeight / 2);
}

function paintLevelLabels(ctx, levels, { left, right, top, bottom, fill, color }) {
  if (!levels.length) return;
  const padding = 10, x = left + 7;
  const maxText = Math.min(144, (right - left) * .38) - padding;
  if (maxText < 16) return;
  const minCenter = top + pillHeight / 2 + 1, maxCenter = bottom - pillHeight / 2 - 1;
  if (maxCenter < minCenter) return;
  const labels = [];
  for (const level of levels) {
    const target = clamp(level.y, minCenter, maxCenter);
    const candidates = [target, target - 12, target + 12, target - 20, target + 20, target - 29, target + 29];
    const center = candidates.find(candidate => candidate >= minCenter && candidate <= maxCenter &&
      labels.every(placed => Math.abs(placed - candidate) >= pillHeight + 2));
    if (!Number.isFinite(center)) continue;
    const characters = Array.from(level.label).slice(0, 50);
    let text = characters.join('');
    while (characters.length > 1 && ctx.measureText(text).width > maxText) {
      characters.pop();
      text = characters.join('') + '…';
    }
    const width = ctx.measureText(text).width;
    if (width > maxText) continue;
    if (Math.abs(center - level.y) > 1) {
      ctx.save();
      ctx.globalAlpha = .68;
      line(ctx, color, left + 2, level.y, x, center);
      ctx.restore();
    }
    pill(ctx, { x, y: center - pillHeight / 2, width: width + padding }, text, fill, color);
    labels.push(center);
  }
}

function dateTicks(ctx, visible, left, right, x) {
  const intervals = clamp(Math.floor((right - left) / 109), 1, 5);
  const last = visible.length - 1;
  const includeYear = visible[0].date.slice(0, 4) !== visible[last].date.slice(0, 4);
  const monthStarts = [];
  for (let index = 1; index < last; index++) {
    if (visible[index].date.slice(0, 7) !== visible[index - 1].date.slice(0, 7)) monthStarts.push(index);
  }
  const indices = [last, 0];
  const gap = last / intervals;
  for (let index = 1; index < intervals; index++) {
    const nominal = index * gap;
    let nearest = Math.round(nominal), distance = gap * .29;
    for (const monthStart of monthStarts) {
      const delta = Math.abs(monthStart - nominal);
      if (delta >= distance) continue;
      nearest = monthStart;
      distance = delta;
    }
    indices.push(nearest);
  }
  const ticks = [];
  for (const index of new Set(indices)) {
    const date = visible[index].date;
    const label = includeYear ? date : date.slice(5);
    const width = ctx.measureText(label).width;
    const center = clamp(x(index), left + width / 2, right - width / 2);
    if (width > right - left || ticks.some(tick => Math.abs(center - tick.center) < (width + tick.width) / 2 + 11)) continue;
    ticks.push({ center, width, label, at: x(index), interior: index > 0 && index < last });
  }
  return ticks;
}

export function drawCandles(ctx, {
  width, height, bars, start, count, hover, averages = [], averageColors = [], colors,
  formatPrice, formatMark, formatVolume, volumeUnit, minPriceDigits = 2, measurement = null, showVolume = true,
  scaleMode = 'linear', referencePrice, pointerY = null, priceLevels = []
}) {
  const visible = bars.slice(start, start + count), size = visible.length;
  if (!size || width < 96 || height < 94) return null;
  const { ink, muted, grid, rise, fall, surface } = colors;
  const axis = colors.axis || grid, neutral = colors.neutral || muted;
  const crosshair = colors.crosshair || muted;
  const priceFill = colors.priceFill || surface, volumeFill = colors.volumeFill || surface;
  const nextVolumeHeight = clamp(Math.round(height * .16), 28, 126);
  const top = 7, left = 5;
  const axisBottom = height - 25;
  const volumeBottom = showVolume ? axisBottom : null;
  const volumeTop = showVolume ? Math.max(top + 20, axisBottom - nextVolumeHeight) : null;
  const bottom = showVolume ? Math.max(top + 7, volumeTop - 7) : axisBottom;
  const scaleValues = [];
  for (const bar of visible) scaleValues.push(bar.low, bar.high);
  for (const series of averages) scaleValues.push(...series.slice(start, start + size));
  const scale = createPriceScale(scaleValues, {
    mode: scaleMode, referencePrice, top, bottom, intervals: clamp(Math.round((bottom - top) / 63), 2, 6)
  });
  if (!scale) return null;
  const { priceY: y, displayValue, effectiveMode, fallback } = scale;
  const isPercent = effectiveMode === 'percent';
  const digits = Math.min(8, Math.max(scale.digits, minPriceDigits));
  const selected = hover == null ? null : clamp(hover - start, 0, size - 1);
  const selectedBar = selected === null ? null : visible[selected];
  const cursorFromPointer = Boolean(selectedBar && Number.isFinite(pointerY) && pointerY >= top && pointerY <= bottom);
  const cursorPrice = cursorFromPointer ? scale.priceAt(pointerY) : selectedBar?.close ?? null;
  const lastBar = visible[size - 1];
  const hasVolume = showVolume && visible.some(bar => Number.isFinite(bar.volume) && bar.volume >= 0);
  const rawVolume = hasVolume ? Math.max(0, ...visible.map(bar => Number.isFinite(bar.volume) ? bar.volume : 0)) : 0;
  const maxVolume = rawVolume > 0 ? niceStep(rawVolume) : 0;
  const candleColor = bar => bar.close > bar.open ? rise : bar.close < bar.open ? fall : neutral;

  ctx.save();
  ctx.font = axisFont;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 1;
  const labelWidth = Math.min(132, width * .42);
  const priceLabel = (value, mark = false) => {
    const small = value !== 0 && Math.abs(value) < 10 ** -digits / 2;
    const sign = value < 0 ? '−' : value > 0 ? '+' : '';
    const magnitude = isPercent ? Math.abs(value) : value;
    const numericLabel = mark && !isPercent && formatMark && digits <= 4 ? formatMark(value) : formatPrice(magnitude, digits);
    const label = isPercent ? sign + numericLabel + '%' : numericLabel;
    if (!small && ctx.measureText(label).width <= labelWidth) return label;
    return isPercent ? sign + magnitude.toExponential(1) + '%' : magnitude.toExponential(1);
  };
  const ticks = scale.ticks.map(tick => ({ ...tick, label: priceLabel(tick.displayed) }));
  const volumeLabel = maxVolume ? formatVolume(maxVolume) : hasVolume ? '0' : '';
  const latestLabel = priceLabel(displayValue(lastBar.close), true);
  const selectedLabel = selectedBar ? priceLabel(displayValue(cursorPrice), true) : '';
  const outerLabels = [top, bottom].map(edge => priceLabel(displayValue(scale.priceAt(edge)), true));
  const rightLabels = [...ticks.map(tick => tick.label), ...outerLabels, volumeLabel, latestLabel, selectedLabel];
  const gutter = Math.min(Math.max(26, Math.ceil(Math.max(...rightLabels.map(label => ctx.measureText(label).width))) + 15), width - left - 15);
  const right = width - gutter, plotWidth = right - left, step = plotWidth / size;
  const x = index => left + (index + .5) * step;
  const insidePrice = (pointerX, pointerY) => Number.isFinite(pointerX) && Number.isFinite(pointerY) &&
    pointerX >= left && pointerX <= right && pointerY >= top && pointerY <= bottom;
  const levels = [];
  const levelColor = colors.level || crosshair;
  for (const level of Array.isArray(priceLevels) ? priceLevels : []) {
    const levelY = y(level?.price);
    if (!insidePrice(left, levelY)) continue;
    const name = typeof level.label === 'string' ? level.label.replace(/\s+/gu, ' ').trim() : '';
    levels.push({ y: levelY, label: name || priceLabel(displayValue(level.price), true) });
  }
  levels.sort((first, second) => first.y - second.y);
  const dateY = height - 12;
  const dates = dateTicks(ctx, visible, left, right, x);
  const volumeLabelText = hasVolume ? '成交量' + (volumeUnit ? ' / ' + volumeUnit : '') : '暂无成交量';
  const showVolumeLabel = showVolume && ctx.measureText(volumeLabelText).width + 12 <= plotWidth;
  const volumeInset = showVolumeLabel ? 13 : 0;
  const endpoints = measurement ? [...new Set([measurement.anchor, measurement.end])] : [];
  const validMeasurement = endpoints.every(index => Number.isInteger(index) && index >= 0 && index < bars.length);
  if (!validMeasurement) endpoints.length = 0;
  endpoints.sort((a, b) => a - b);
  const [measureFirst, measureLast = measureFirst] = endpoints;
  const visibleEndpoints = endpoints.filter(index => index >= start && index < start + size);
  const measurementColor = colors.measurement || crosshair;

  ctx.fillStyle = priceFill;
  ctx.fillRect(0, 0, width, height);
  if (showVolume) {
    ctx.save();
    ctx.globalAlpha = .52;
    ctx.fillStyle = volumeFill;
    ctx.fillRect(0, volumeTop - 4, width, volumeBottom - volumeTop + 4);
    ctx.restore();
  }
  if (measureFirst < measureLast && measureFirst < start + size && measureLast >= start) {
    const rangeLeft = Math.max(left, x(measureFirst - start));
    const rangeRight = Math.min(right, x(measureLast - start));
    ctx.save();
    ctx.fillStyle = measurementColor;
    ctx.globalAlpha = .13;
    ctx.fillRect(rangeLeft, top, rangeRight - rangeLeft, bottom - top);
    ctx.globalAlpha = .09;
    if (showVolume) ctx.fillRect(rangeLeft, volumeTop, rangeRight - rangeLeft, volumeBottom - volumeTop);
    ctx.restore();
  }
  if (selected !== null && colors.selection) {
    ctx.fillStyle = colors.selection;
    const width = Math.max(1, step);
    ctx.fillRect(x(selected) - width / 2, top, width, bottom - top);
    if (showVolume) ctx.fillRect(x(selected) - width / 2, volumeTop, width, volumeBottom - volumeTop);
  }

  ctx.save();
  ctx.globalAlpha = .88;
  for (const tick of ticks) {
    const yy = Math.round(tick.y) + .5;
    const baseline = effectiveMode === 'percent' && tick.displayed === 0;
    if (yy <= top + 4 || yy >= bottom - 4) continue;
    if (baseline) ctx.setLineDash([3, 4]);
    line(ctx, baseline ? axis : grid, left, yy, right, yy);
    if (baseline) ctx.setLineDash([]);
  }
  ctx.globalAlpha = .52;
  for (const date of dates.filter(tick => tick.interior)) {
    const xx = Math.round(date.at) + .5;
    line(ctx, grid, xx, top, xx, bottom);
  }
  if (showVolume) line(ctx, axis, left, Math.round(volumeTop - 4) + .5, right, Math.round(volumeTop - 4) + .5);
  ctx.restore();

  const bodyWidth = clamp(step * .63, .72, 15);
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, plotWidth, bottom - top);
  ctx.clip();
  if (levels.length) {
    ctx.globalAlpha = .68;
    ctx.setLineDash([5, 4]);
    let lastY = -Infinity;
    for (const level of levels) {
      if (level.y < lastY + .5) continue;
      line(ctx, levelColor, left, level.y, right, level.y);
      lastY = level.y;
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }
  for (const [index, bar] of visible.entries()) {
    const xx = x(index), stroke = candleColor(bar);
    line(ctx, stroke, Math.round(xx) + .5, y(bar.high), Math.round(xx) + .5, y(bar.low));
    ctx.fillStyle = stroke;
    const bodyTop = Math.min(y(bar.open), y(bar.close));
    const bodyHeight = Math.abs(y(bar.close) - y(bar.open));
    const markHeight = Math.max(1.3, bodyHeight);
    ctx.fillRect(xx - bodyWidth / 2, bodyTop - (markHeight - bodyHeight) / 2, bodyWidth, markHeight);
  }
  for (const [index, series] of averages.entries()) {
    const stroke = averageColors[index];
    if (!stroke) continue;
    ctx.beginPath();
    let started = false;
    for (let local = 0; local < size; local++) {
      const value = series[start + local];
      if (!Number.isFinite(value)) { started = false; continue; }
      if (started) ctx.lineTo(x(local), y(value));
      else ctx.moveTo(x(local), y(value));
      started = true;
    }
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.05;
    ctx.stroke();
  }
  ctx.restore();

  if (maxVolume) {
    const span = volumeBottom - volumeTop - volumeInset;
    for (const [index, bar] of visible.entries()) {
      if (!(bar.volume > 0)) continue;
      ctx.fillStyle = candleColor(bar);
      ctx.globalAlpha = selected === index ? .74 : .44;
      const height = clamp(bar.volume / maxVolume * span, .75, span);
      ctx.fillRect(x(index) - bodyWidth / 2, volumeBottom - height, bodyWidth, height);
    }
    ctx.globalAlpha = 1;
  }
  if (showVolumeLabel) {
    ctx.textAlign = 'left';
    ctx.fillStyle = muted;
    ctx.fillText(volumeLabelText, left, volumeTop + 6);
  }

  const latestY = y(lastBar.close);
  const latestCenter = clamp(latestY, top + pillHeight / 2, bottom - pillHeight / 2);
  const selectedY = selectedBar ? cursorFromPointer ? pointerY : y(cursorPrice) : null;
  const positionLimit = [top + pillHeight / 2, bottom - pillHeight / 2];
  let selectedCenter = selectedBar ? clamp(selectedY, ...positionLimit) : null;
  let latestVisible = true;
  if (selectedBar && Math.abs(latestCenter - selectedCenter) < pillHeight + 2) {
    if (selectedLabel === latestLabel) latestVisible = false;
    else {
      const above = latestCenter - pillHeight - 2, below = latestCenter + pillHeight + 2;
      const options = [above, below].filter(value => value >= positionLimit[0] && value <= positionLimit[1]);
      latestVisible = options.length > 0;
      if (latestVisible) selectedCenter = options.reduce((closest, value) => Math.abs(value - selectedY) < Math.abs(closest - selectedY) ? value : closest);
    }
  }
  ctx.save();
  ctx.globalAlpha = .68;
  ctx.setLineDash([2, 5]);
  line(ctx, colors.latest || axis, left, latestY, right, latestY);
  ctx.restore();
  if (selectedBar) {
    ctx.setLineDash([3, 4]);
    line(ctx, crosshair, x(selected), top, x(selected), bottom);
    if (showVolume) line(ctx, crosshair, x(selected), volumeTop, x(selected), volumeBottom);
    line(ctx, crosshair, left, selectedY, right, selectedY);
  }
  ctx.setLineDash([]);
  for (const endpoint of visibleEndpoints) {
    const xx = x(endpoint - start), yy = y(bars[endpoint].close);
    ctx.save();
    ctx.globalAlpha = .72;
    line(ctx, measurementColor, xx, top, xx, bottom);
    if (showVolume) line(ctx, measurementColor, xx, volumeTop, xx, volumeBottom);
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(xx, yy, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = priceFill;
    ctx.fill();
    ctx.strokeStyle = measurementColor;
    ctx.lineWidth = 1.45;
    ctx.stroke();
    ctx.restore();
  }

  paintLevelLabels(ctx, levels, { left, right, top, bottom, fill: priceFill, color: levelColor });

  ctx.textAlign = 'right';
  ctx.fillStyle = muted;
  for (const tick of ticks) {
    const position = tick.y;
    if ((latestVisible && Math.abs(position - latestCenter) < 16) || (selectedBar && Math.abs(position - selectedCenter) < 16)) continue;
    ctx.fillText(tick.label, width - 5, position);
  }
  if (volumeLabel) ctx.fillText(volumeLabel, width - 5, volumeTop + Math.max(6, volumeInset));

  const paintRightPill = (label, center, priceY, fill, fg, opacity = 1) => {
    if (Math.abs(priceY - center) > 1) line(ctx, crosshair, right, priceY, right + axisGap, center);
    pill(ctx, { x: right + 3, y: center - pillHeight / 2, width: gutter - 5 }, label, fill, fg, opacity);
  };
  if (latestVisible) {
    const stroke = candleColor(lastBar);
    paintRightPill(latestLabel, latestCenter, latestY, stroke, stroke, .13);
  }

  let selectedDay = null;
  if (selectedBar) {
    const fill = colors.badge || ink, fg = colors.badgeText || surface;
    paintRightPill(selectedLabel, selectedCenter, selectedY, fill, fg);
    const label = ctx.measureText(selectedBar.date).width + 14 <= plotWidth ? selectedBar.date : selectedBar.date.slice(5);
    const width = ctx.measureText(label).width + 13;
    if (width <= plotWidth) {
      const boxX = clamp(x(selected) - width / 2, left, right - width);
      selectedDay = { x: boxX, width };
      pill(ctx, { x: boxX, y: dateY - pillHeight / 2, width }, label, fill, fg);
    }
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = muted;
  for (const date of dates) {
    if (selectedDay && date.center + date.width / 2 + 5 >= selectedDay.x && date.center - date.width / 2 - 5 <= selectedDay.x + selectedDay.width) continue;
    ctx.fillText(date.label, date.center, dateY);
  }
  ctx.restore();

  return {
    width, left, right, top, bottom, volumeTop, volumeBottom, plotWidth, step, start, size, priceY: y,
    insidePrice, priceAt: scale.priceAt, cursorPrice, cursorFromPointer, effectiveScale: effectiveMode, scaleFallback: fallback,
    nearest(pointer) { return start + clamp(Math.floor((pointer - left) / step), 0, size - 1); }
  };
}
