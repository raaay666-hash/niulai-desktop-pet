import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { compactVolume, loadChart } from '../niulai-android/web/market-chart-data.mjs';

const require = createRequire(import.meta.url);
const { _electron, chromium } = require('../niulai-android/node_modules/playwright');
const root = path.resolve(import.meta.dirname, '..');
const output = process.env.NIULAI_QA_OUTPUT || path.join(root, 'outputs/market-chart-20261116');
await fs.mkdir(output, { recursive: true });
const checks = [], errors = [], live = [];
const pass = name => { checks.push(name); console.log('PASS ' + name); };
const plotSelector = '#market-chart .market-plot canvas';
function chartFixture(periodIndex) {
  const base = 100 * (periodIndex + 1);
  const trend = [[0, 1], [17, 1.035], [35, 1.069], [53, 1.038], [73, 1.097], [98, 1.14], [113, 1.08], [127, 1.16], [139, 1.17]];
  let seed = 431 + periodIndex * 313;
  let previous = base;
  let phase = 0;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / (2 ** 32);
  }
  return Array.from({ length: 140 }, (_, index) => {
    const date = new Date(Date.UTC(2026, 0, index + 1)).toISOString().slice(0, 10);
    if (index > trend[phase + 1][0]) phase++;
    const [start, from] = trend[phase];
    const [end, to] = trend[phase + 1];
    const target = base * (from + (to - from) * (index - start) / (end - start));
    const volatile = phase === 2 || phase === 5 || phase === 6;
    const variation = base * (volatile ? 0.021 : 0.013);
    const open = previous + (random() - 0.5) * variation * 0.35;
    const close = open + (target - open) * 0.24 + (random() - 0.5) * variation;
    const high = Math.max(open, close) + variation * (0.12 + random() * 0.5);
    const low = Math.min(open, close) - variation * (0.12 + random() * 0.5);
    const moved = Math.abs(close - open) / open;
    const volume = Math.round((33000 + 135000 * random() ** 2 + 7500000 * moved) * (volatile ? 1.22 : 1));
    previous = close;
    return [date, ...[open, close, high, low].map(value => Number(value.toFixed(4))), volume];
  });
}

const rows = Object.fromEntries(['day', 'week', 'month'].map((period, index) => [period, chartFixture(index)]));

async function canvasTextDuring(plot, action) {
  const probe = await plot.evaluateHandle(canvas => {
    const context = canvas.getContext('2d');
    const fillText = context.fillText;
    const labels = [];
    context.fillText = function (text, ...coordinates) {
      labels.push(String(text));
      return fillText.call(this, text, ...coordinates);
    };
    return { labels, stop() { context.fillText = fillText; } };
  });
  try {
    await action();
    return await probe.evaluate(state => state.labels);
  } finally {
    await probe.evaluate(state => state.stop());
    await probe.dispose();
  }
}

async function checkChart(page, prefix) {
  await page.locator('.market-retry').click();
  await page.waitForFunction(() => document.querySelector('.market-chart-stats')?.textContent.includes('2026-05-20'));
  assert.match(await page.locator('.market-chart-basis').textContent(), /前复权.*手/);
  assert.match(await page.locator('.market-ma').textContent(), /MA5.*MA10.*MA20/);
  const pixels = await page.locator(plotSelector).evaluate(canvas => {
    const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    let count = 0;
    for (let index = 3; index < data.length; index += 4) if (data[index]) count++;
    return count;
  });
  assert.ok(pixels > 5000);
  pass(prefix + ' candles, volume, OHLC and MA5/10/20 render actual canvas pixels');
  await page.locator('[data-period=week]').click();
  await page.locator('[data-period=month]').click();
  await page.waitForFunction(() => document.querySelector('#market-chart').getAttribute('aria-busy') === 'false');
  await page.waitForTimeout(450);
  assert.match(await page.locator(plotSelector).getAttribute('aria-label'), /月 K/);
  const expectedClose = rows.month.at(-1)[2].toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  assert.ok((await page.locator('.market-chart-stats').textContent()).includes(expectedClose));
  pass(prefix + ' rapid period changes discard the slower previous response');
  await page.locator('[data-zoom=in]').click();
  const range = page.locator('.market-chart-range input');
  assert.equal(await range.getAttribute('max'), '100');
  await range.evaluate(input => { input.value = '0'; input.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.locator(plotSelector).focus();
  await page.keyboard.press('Home');
  assert.match(await page.locator('.market-chart-stats').textContent(), /2026-01-01/);
  assert.match(await page.locator('.market-ma').textContent(), /MA5 —/);
  await page.keyboard.press('End');
  assert.match(await page.locator('.market-chart-stats').textContent(), /2026-05-20/);
  pass(prefix + ' zoom, history range and keyboard navigation preserve full-history MA calculations');
  await page.locator('[data-period=day]').click();
  await page.waitForFunction(() => document.querySelector('#market-chart').getAttribute('aria-busy') === 'false');
  const area = await page.locator(plotSelector).boundingBox();
  await page.mouse.move(area.x + 45, area.y + 100);
  assert.doesNotMatch(await page.locator('.market-chart-stats').textContent(), /2026-05-20/);
  await page.mouse.move(0, 0);
  pass(prefix + ' pointer crosshair updates the selected candle metrics');
}

async function checkDesktopChartControls(page, app) {
  const chart = page.locator('#market-chart');
  const canvas = page.locator(plotSelector);
  const range = chart.locator('.market-chart-range input');
  const latest = chart.locator('.market-latest');
  const average = length => chart.locator(`[data-average="${length}"]`);
  const date = chart.locator('[data-metric=date]');
  const pixels = () => canvas.evaluate(plot => plot.toDataURL());
  const waitForPeriod = period => page.waitForFunction(value => {
    const view = document.getElementById('market-chart');
    return view.getAttribute('aria-busy') === 'false' && view.querySelector('.market-plot canvas').getAttribute('aria-label').includes(value);
  }, period);

  for (const length of [5, 10, 20]) assert.equal(await average(length).getAttribute('aria-pressed'), 'true');
  const withAverage = await pixels();
  await average(5).press('Space');
  assert.equal(await average(5).getAttribute('aria-pressed'), 'false');
  assert.notEqual(await pixels(), withAverage);
  await chart.locator('[data-period=week]').click();
  await waitForPeriod('周 K');
  assert.equal(await average(5).getAttribute('aria-pressed'), 'false');
  await chart.locator('.market-retry').click();
  await waitForPeriod('周 K');
  assert.equal(await average(5).getAttribute('aria-pressed'), 'false');
  await page.evaluate(() => window.desktopPet.settings({ theme: 'dark' }));
  await page.waitForFunction(() => document.documentElement.classList.contains('dark'));
  assert.equal(await average(5).getAttribute('aria-pressed'), 'false');
  await page.evaluate(() => window.desktopPet.settings({ theme: 'light' }));
  await page.waitForFunction(() => !document.documentElement.classList.contains('dark'));
  await average(5).press('Space');
  assert.equal(await average(5).getAttribute('aria-pressed'), 'true');
  await chart.locator('[data-period=day]').click();
  await waitForPeriod('日 K');
  assert.match((await chart.locator('.market-range-count').textContent()).trim(), /^显示 \d+ \/ 140 根$/);
  pass('desktop moving averages toggle real canvas lines and persist through period, refresh and theme changes');

  await canvas.scrollIntoViewIfNeeded();
  const plot = await canvas.boundingBox();
  const x = plot.x + plot.width * 0.26;
  const y = plot.y + plot.height * 0.34;
  const max = Number(await range.getAttribute('max'));
  assert.equal(Number(await range.inputValue()), max);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 150, y, { steps: 8 });
  assert.equal(await canvas.getAttribute('data-panning'), 'true');
  assert.ok(Number(await range.inputValue()) < max);
  await page.mouse.up();
  assert.notEqual(await canvas.getAttribute('data-panning'), 'true');

  await page.mouse.move(0, 0);
  const older = await range.inputValue();
  const endDate = await date.textContent();
  const fields = await chart.evaluateHandle(view => Array.from(view.querySelectorAll('[data-metric]')));
  await page.mouse.move(x, y);
  assert.notEqual(await date.textContent(), endDate);
  assert.equal(await chart.evaluate((view, original) => {
    const current = [...view.querySelectorAll('[data-metric]')];
    return current.length === 7 && original.every((node, index) => node === current[index]);
  }, fields), true);
  await fields.dispose();
  assert.match(await canvas.getAttribute('aria-label'), /日 K.*成交量/);
  await chart.screenshot({ path: path.join(output, 'desktop-chart-crosshair.png') });
  await canvas.press('Escape');
  assert.equal(await range.inputValue(), older);
  assert.equal(await date.textContent(), endDate);
  await latest.click();
  assert.equal(await range.inputValue(), String(max));
  assert.match(await date.textContent(), /2026-05-20/);
  pass('desktop drag pans history, crosshair keeps metric nodes and Escape clears only the selection');

  const originalViewport = await page.evaluate(() => [innerWidth, innerHeight]);
  const original = await app.evaluate(({ BrowserWindow }) => {
    const window = BrowserWindow.getAllWindows().find(item => !item.overlayKind);
    const previous = window.getSize();
    window.setSize(860, 640);
    return previous;
  });
  try {
    await page.waitForFunction(() => document.documentElement.clientWidth <= 860);
    await canvas.scrollIntoViewIfNeeded();
    const geometry = await chart.evaluate(view => {
      const plot = view.querySelector('.market-plot canvas');
      const { left, right, height: chartHeight } = view.getBoundingClientRect();
      const controls = [...view.querySelectorAll('button, input, select')].filter(control => control.getClientRects().length);
      return {
        width: plot.clientWidth,
        height: plot.clientHeight,
        backingWidth: plot.width,
        backingHeight: plot.height,
        ratio: Math.min(devicePixelRatio || 1, 3),
        pageWidth: document.documentElement.clientWidth,
        contentWidth: document.documentElement.scrollWidth,
        chartLeft: left,
        chartRight: right,
        chartHeight,
        plotRight: plot.getBoundingClientRect().right,
        rightmostControl: Math.max(...controls.map(control => control.getBoundingClientRect().right))
      };
    });
    assert.ok(geometry.width > 240 && geometry.height >= 200);
    assert.ok(geometry.height / geometry.chartHeight >= 0.60, JSON.stringify(geometry));
    assert.equal(geometry.backingWidth, Math.round(geometry.width * geometry.ratio));
    assert.equal(geometry.backingHeight, Math.round(geometry.height * geometry.ratio));
    assert.ok(geometry.chartLeft >= 0 && geometry.chartRight <= geometry.pageWidth + 1, JSON.stringify(geometry));
    assert.ok(geometry.contentWidth <= geometry.pageWidth + 1, JSON.stringify(geometry));
    assert.ok(Math.max(geometry.plotRight, geometry.rightmostControl) <= geometry.chartRight + 1, JSON.stringify(geometry));
    await page.screenshot({ path: path.join(output, 'desktop-chart-compact.png') });
  } finally {
    await app.evaluate(({ BrowserWindow }, size) => {
      BrowserWindow.getAllWindows().find(item => !item.overlayKind).setSize(...size);
    }, original);
    // Cocoa may still be applying a native resize after setSize() returns.
    // Wait for the original renderer viewport and stable layout before testing
    // that opening an overlay does not move the plot; keep the assertion strict.
    await page.waitForFunction(size => Math.abs(innerWidth - size[0]) <= 1 && Math.abs(innerHeight - size[1]) <= 1, originalViewport);
    await page.evaluate(async () => {
      await document.fonts.ready;
      let last = '', stable = 0;
      for (let frame = 0; frame < 60 && stable < 3; frame++) {
        await new Promise(requestAnimationFrame);
        const plot = document.querySelector('#market-chart .market-plot canvas');
        const chart = document.querySelector('#market-chart');
        const a = plot.getBoundingClientRect(), b = chart.getBoundingClientRect();
        const key = [innerWidth,innerHeight,a.left-b.left,a.top-b.top,a.width,a.height].join('/');
        stable = (key === last) ? stable + 1 : 0; last = key;
      }
      if (stable < 3) throw new Error('Chart layout did not stabilize after native resize');
    });
  }
  pass('desktop compact layout keeps the plot dominant and all controls within the visible width at native DPI');
}

async function checkDesktopInteractiveTools(page) {
  const chart = page.locator('#market-chart');
  const plot = page.locator(plotSelector);
  const range = chart.locator('.market-chart-range input');
  const latest = chart.locator('.market-latest');
  const navigator = chart.locator('canvas[data-navigator]');
  const tool = id => chart.locator(`[data-chart-tool=${id}]`);
  const metric = id => chart.locator(`[data-metric=${id}] b`);
  const result = id => chart.locator(`.market-measure-values [data-measure=${id}]`);
  const measurePanel = chart.locator('.market-measure');
  const pixels = () => plot.evaluate(canvas => canvas.toDataURL());
  const visibleBars = async () => Number((await chart.locator('.market-range-count').textContent()).match(/显示\s+(\d+)/)[1]);
  const waitForPeriod = isMinute => page.waitForFunction(minute => {
    const view = document.getElementById('market-chart');
    return view.getAttribute('aria-busy') === 'false' &&
      view.querySelector('.market-plot canvas').getAttribute('aria-label').startsWith('s_sh000001 ' + (minute ? '分时' : '日 K'));
  }, isMinute);
  const position = async (relativeX = 0.36, relativeY = 0.34) => {
    await plot.scrollIntoViewIfNeeded();
    const { x, y, width, height } = await plot.boundingBox();
    return { x: x + width * relativeX, y: y + height * relativeY };
  };

  const relativePlot = () => chart.evaluate(view => {
    const outer = view.getBoundingClientRect();
    const canvas = view.querySelector('.market-plot canvas').getBoundingClientRect();
    return [canvas.left - outer.left, canvas.top - outer.top, canvas.width, canvas.height];
  });
  const restingPlot = await relativePlot();
  const assertUnmoved = async () => {
    const current = await relativePlot();
    assert.ok(current.every((value, index) => Math.abs(value - restingPlot[index]) < 1),
      `Plot geometry changed from ${restingPlot.join('/')} to ${current.join('/')}`);
  };

  await tool('measure').press('Enter');
  await measurePanel.waitFor();
  assert.equal(await tool('measure').getAttribute('aria-pressed'), 'true');
  await assertUnmoved();
  await plot.press('Home');
  await plot.press('Enter');
  for (let index = 0; index < 5; index++) await plot.press('ArrowRight');
  await plot.press('Enter');
  await result('percent').waitFor();
  const change = rows.day[5][2] - rows.day[0][2];
  const percentage = 100 * change / rows.day[0][2];
  const totalVolume = rows.day.slice(0, 6).reduce((sum, bar) => sum + bar[5], 0);
  const numeric = async id => Number.parseFloat((await result(id).textContent()).replaceAll('−', '-').replaceAll(',', ''));
  assert.ok(Math.abs(await numeric('change') - change) <= 0.005);
  assert.ok(Math.abs(await numeric('percent') - percentage) <= 0.005);
  assert.equal(await numeric('bars'), 6);
  assert.equal(await result('volume').textContent(), compactVolume(totalVolume) + '手');
  assert.equal(await chart.locator('.market-measure-status').textContent(), '2026-01-01 → 2026-01-06');
  assert.equal(await measurePanel.getAttribute('data-side'), 'right');
  const measuredValues = await chart.locator('.market-measure-values [data-measure]').allTextContents();
  const scale = chart.locator('select[data-price-scale]');
  await scale.selectOption('percent');
  assert.equal(await chart.getAttribute('data-scale-mode'), 'percent');
  assert.deepEqual(await chart.locator('.market-measure-values [data-measure]').allTextContents(), measuredValues);
  await scale.selectOption('linear');
  await assertUnmoved();
  await chart.screenshot({ path: path.join(output, 'desktop-chart-measure.png') });
  await tool('reset-measure').click();
  assert.equal(await result('percent').isVisible(), false);
  const first = await position(0.68, 0.57);
  await page.mouse.click(first.x, first.y);
  assert.equal(await measurePanel.getAttribute('data-side'), 'left');
  const second = await position(0.28, 0.57);
  await page.mouse.click(second.x, second.y);
  await result('bars').waitFor();
  assert.ok(await numeric('bars') > 1);
  await plot.press('Escape');
  assert.equal(await tool('measure').getAttribute('aria-pressed'), 'false');
  await assertUnmoved();
  await latest.click();
  pass('desktop measurement reports exact fixture values and swaps overlay sides without moving the plot');

  const zoomAt = await position();
  const countBefore = await visibleBars();
  await page.mouse.move(zoomAt.x, zoomAt.y);
  const anchorDate = await metric('date').textContent();
  const scrollBefore = await page.evaluate(() => window.scrollY);
  await page.keyboard.down('Control');
  try {
    await page.mouse.wheel(0, -120);
    await page.waitForFunction(previous => Number(document.querySelector('#market-chart .market-range-count').textContent.match(/显示\s+(\d+)/)[1]) < previous, countBefore);
  } finally {
    await page.keyboard.up('Control');
  }
  await page.mouse.move(zoomAt.x + 1, zoomAt.y);
  assert.equal(await metric('date').textContent(), anchorDate);
  assert.equal(await page.evaluate(() => window.scrollY), scrollBefore);
  const zoomedBars = await visibleBars();
  await page.mouse.wheel(0, 150);
  await page.waitForFunction(previous => window.scrollY > previous, scrollBefore);
  assert.equal(await visibleBars(), zoomedBars);
  pass('desktop Ctrl+wheel zoom stays anchored to the pointed candle while plain wheel scrolls the page');

  await navigator.scrollIntoViewIfNeeded();
  const overview = await navigator.boundingBox();
  const navY = overview.y + overview.height / 2;
  const maximum = Number(await range.getAttribute('max'));
  assert.ok(await navigator.evaluate(canvas => canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.some((channel, index) => index % 4 === 3 && channel > 0)));
  await page.mouse.click(overview.x + overview.width * 0.22, navY);
  const earlier = Number(await range.inputValue());
  assert.ok(earlier > 0 && earlier < maximum / 2);
  const brushCenter = overview.x + overview.width * (earlier + zoomedBars / 2) / rows.day.length;
  await page.mouse.move(brushCenter, navY);
  await page.mouse.down();
  await page.mouse.move(brushCenter + overview.width * 0.20, navY, { steps: 8 });
  await page.mouse.up();
  const shifted = Number(await range.inputValue());
  assert.ok(shifted > earlier);
  assert.equal(await visibleBars(), zoomedBars);
  const rightEdge = overview.x + overview.width * (shifted + zoomedBars) / rows.day.length;
  await page.mouse.move(rightEdge, navY);
  await page.mouse.down();
  await page.mouse.move(rightEdge + overview.width * 0.10, navY, { steps: 6 });
  await page.mouse.up();
  assert.ok(await visibleBars() > zoomedBars);
  assert.equal(Number(await range.inputValue()), shifted);
  await latest.press('Enter');
  assert.equal(await range.inputValue(), await range.getAttribute('max'));
  pass('desktop navigator renders, jumps, pans and resizes the same viewport represented by the accessible range');

  const fullVolume = await pixels();
  await tool('volume').press('Space');
  assert.equal(await tool('volume').getAttribute('aria-pressed'), 'false');
  assert.notEqual(await pixels(), fullVolume);
  const plotIdentity = await plot.elementHandle();
  const originalWidth = await plot.evaluate(canvas => canvas.clientWidth);
  await page.evaluate(() => window.desktopPet.settings({ theme: 'dark' }));
  await page.waitForFunction(() => document.documentElement.classList.contains('dark'));
  await tool('focus').press('Enter');
  const dialog = page.locator('dialog.market-chart-focus-dialog[open]');
  await dialog.locator('#market-chart').waitFor();
  assert.equal(await page.locator('#market-chart').count(), 1);
  assert.equal(await tool('focus').getAttribute('aria-pressed'), 'true');
  assert.equal(await plot.evaluate((current, previous) => current === previous, plotIdentity), true);
  assert.ok(await plot.evaluate(canvas => canvas.clientWidth) > originalWidth);
  assert.equal(await tool('volume').getAttribute('aria-pressed'), 'false');
  await tool('volume').press('Space');
  assert.equal(await tool('volume').getAttribute('aria-pressed'), 'true');
  await dialog.screenshot({ path: path.join(output, 'desktop-chart-focus-dark.png') });
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await plot.evaluate((current, previous) => current === previous, plotIdentity), true);
  await plotIdentity.dispose();
  assert.equal(await tool('focus').getAttribute('aria-pressed'), 'false');
  assert.equal(await tool('focus').evaluate(button => button === document.activeElement), true);
  assert.equal(await tool('volume').getAttribute('aria-pressed'), 'true');
  await page.evaluate(() => window.desktopPet.settings({ theme: 'light' }));
  await page.waitForFunction(() => !document.documentElement.classList.contains('dark'));
  pass('desktop dark focus uses the same chart, retains volume controls and closes with Escape');

  await chart.locator('[data-period=minute]').click();
  await waitForPeriod(true);
  assert.ok(!await tool('measure').isVisible() || await tool('measure').isDisabled());
  assert.equal(await navigator.isVisible(), false);
  const minuteVolume = await pixels();
  await tool('volume').press('Space');
  assert.equal(await tool('volume').getAttribute('aria-pressed'), 'false');
  assert.notEqual(await pixels(), minuteVolume);
  await tool('volume').press('Space');
  await chart.locator('[data-period=day]').click();
  await waitForPeriod(false);
  pass('desktop minute chart toggles genuine volume pixels while K-line-only tools stay unavailable');
}

async function checkDesktopPriceScale(page) {
  const chart = page.locator('#market-chart');
  const plot = page.locator(plotSelector);
  const scale = chart.locator('select[data-price-scale]');
  const scope = chart.locator('.market-scale-context');
  const cursor = chart.locator('.market-cursor-price');
  const kind = cursor.locator('[data-cursor-kind]');
  const cursorValue = cursor.locator('[data-cursor-price]');
  const period = key => chart.locator(`[data-period=${key}]`);
  const range = chart.locator('.market-chart-range input');
  const metrics = chart.locator('.market-chart-stats b');
  const metric = key => chart.locator(`[data-metric=${key}] b`);
  const pixels = () => plot.evaluate(canvas => canvas.toDataURL());
  const numeric = text => Number.parseFloat(text.replaceAll('−', '-').replaceAll(',', ''));
  const priceLabel = value => value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  const waitForPeriod = text => page.waitForFunction(expected => {
    const root = document.getElementById('market-chart');
    return root.getAttribute('aria-busy') === 'false' &&
      root.querySelector('.market-plot canvas').getAttribute('aria-label').startsWith('s_sh000001 ' + expected);
  }, text);

  await page.mouse.move(0, 0);
  assert.equal(await scale.inputValue(), 'linear');
  assert.equal(await chart.getAttribute('data-scale-mode'), 'linear');
  const original = await metrics.allTextContents();
  const pricePixels = await pixels();
  const axisLabels = await canvasTextDuring(plot, () => scale.selectOption('percent'));
  assert.equal(await chart.getAttribute('data-scale-mode'), 'percent');
  assert.deepEqual(await metrics.allTextContents(), original);
  assert.notEqual(await pixels(), pricePixels);
  const first = rows.day[Number(await range.inputValue())];
  assert.ok((await scope.textContent()).includes(`基准 ${first[0]} 收 ${priceLabel(first[2])}`));
  const latestPercent = (rows.day.at(-1)[2] / first[2] - 1) * 100;
  assert.ok(axisLabels.some(label => label.endsWith('%') && Math.abs(numeric(label) - latestPercent) < 0.011));
  await range.press('Home');
  const opening = rows.day[0];
  assert.ok((await scope.textContent()).includes(`基准 ${opening[0]} 收 ${priceLabel(opening[2])}`));
  await range.press('End');
  assert.ok((await scope.textContent()).includes(`基准 ${first[0]} 收 ${priceLabel(first[2])}`));

  await plot.scrollIntoViewIfNeeded();
  const { x, y, width, height } = await plot.boundingBox();
  const crosshairX = x + width * 0.54;
  await page.mouse.move(crosshairX, y + height * 0.25);
  await cursor.waitFor();
  assert.equal(await kind.textContent(), '光标价');
  const high = numeric(await cursorValue.textContent());
  const selected = await metrics.allTextContents();
  await page.mouse.move(crosshairX, y + height * 0.50);
  assert.deepEqual(await metrics.allTextContents(), selected);
  const low = numeric(await cursorValue.textContent());
  assert.ok(Number.isFinite(high) && Number.isFinite(low) && high > low);
  assert.equal(await kind.textContent(), '光标价');
  await chart.screenshot({ path: path.join(output, 'desktop-chart-percent-cursor.png') });

  await plot.scrollIntoViewIfNeeded();
  const volumeBox = await plot.boundingBox();
  await page.mouse.move(volumeBox.x + volumeBox.width * 0.54, volumeBox.y + volumeBox.height * 0.89);
  assert.equal(await kind.textContent(), '收盘定位');
  assert.equal(numeric(await cursorValue.textContent()), numeric(await metric('close').textContent()));
  const pointerDate = await metric('date').textContent();
  await plot.press('ArrowLeft');
  assert.notEqual(await metric('date').textContent(), pointerDate);
  assert.equal(await kind.textContent(), '收盘定位');
  assert.equal(numeric(await cursorValue.textContent()), numeric(await metric('close').textContent()));
  await plot.press('Escape');
  assert.equal(await cursorValue.textContent(), '—');
  pass('desktop percent axis explains its visible opening base and the crosshair separates true cursor price from candle close');

  const percentPixels = await pixels();
  await scale.selectOption('log');
  assert.equal(await chart.getAttribute('data-scale-mode'), 'log');
  assert.deepEqual(await metrics.allTextContents(), original);
  assert.notEqual(await pixels(), percentPixels);
  const focus = chart.locator('[data-chart-tool=focus]');
  await focus.press('Enter');
  const dialog = page.locator('.market-chart-focus-dialog[open]');
  await dialog.locator('#market-chart').waitFor();
  assert.equal(await scale.inputValue(), 'log');
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await scale.inputValue(), 'log');
  await period('minute').click();
  await waitForPeriod('分时');
  assert.equal(await chart.locator('.market-scale-control').isVisible(), false);
  assert.notEqual(await chart.getAttribute('data-scale-mode'), 'log');
  await period('week').click();
  await waitForPeriod('周 K');
  assert.equal(await scale.inputValue(), 'log');
  assert.equal(await chart.getAttribute('data-scale-mode'), 'log');
  await period('day').click();
  await waitForPeriod('日 K');
  await scale.selectOption('linear');
  assert.equal(await chart.getAttribute('data-scale-mode'), 'linear');
  pass('desktop linear, percent and log axes preserve raw quotes and remain consistent across focus and K-line period switches');
}

async function checkDesktopPriceLevels(page) {
  const chart = page.locator('#market-chart');
  const plot = page.locator(plotSelector);
  const toggle = chart.locator('[data-chart-tool=levels]');
  const panel = chart.locator('.market-levels-panel');
  const priceInput = panel.locator('[data-level-price]');
  const noteInput = panel.locator('[data-level-note]');
  const action = key => panel.locator(`[data-level-action=${key}]`);
  const entries = panel.locator('.market-level-entry');
  const entry = label => entries.filter({ hasText: label });
  const scale = chart.locator('select[data-price-scale]');
  const adjustment = chart.locator('.market-adjustment');
  const designation = chart.locator('.market-chart-basis');
  const pixels = () => plot.evaluate(canvas => canvas.toDataURL());
  const numeric = text => Number.parseFloat(text.replaceAll('−', '-').replaceAll(',', ''));
  const geometry = () => chart.evaluate(view => {
    const origin = view.getBoundingClientRect();
    const rect = view.querySelector('.market-plot canvas').getBoundingClientRect();
    return [rect.left - origin.left, rect.top - origin.top, rect.width, rect.height];
  });
  const waitForStock = code => page.waitForFunction(symbol => {
    const view = document.getElementById('market-chart');
    return view?.getAttribute('aria-busy') === 'false' && view.querySelector('.market-plot canvas')?.getAttribute('aria-label')?.startsWith(symbol + ' ');
  }, code);
  const selectStock = async code => {
    await page.evaluate(symbol => window.desktopPet.stock('select', { code: symbol }), code);
    await waitForStock(code);
  };
  const open = async () => {
    if (!await panel.isVisible()) {
      await toggle.click();
      assert.equal(await priceInput.evaluate(input => input === document.activeElement), true);
    }
    await panel.waitFor();
  };
  const add = async (value, label) => {
    await priceInput.fill(String(value));
    await noteInput.fill(label);
    await action('add').click();
    await entry(label).waitFor();
  };

  const initial = '初始位';
  const manual = '前高位';
  const outside = '图外参考';
  const picked = '光标取价';
  const raw = '不复权参考位';
  const firstCode = 's_sh000001';
  await page.evaluate(() => window.desktopPet.settings({ theme: 'light' }));
  await page.waitForFunction(() => !document.documentElement.classList.contains('dark'));
  await selectStock(firstCode);
  await page.mouse.move(0, 0);
  const before = await geometry();
  const checkGeometry = async () => {
    const current = await geometry();
    assert.ok(current.every((value, index) => Math.abs(value - before[index]) < 1),
      `Price level overlay shifted the plot from ${before.join('/')} to ${current.join('/')}`);
  };
  const emptyPlot = await pixels();
  await open();
  await checkGeometry();
  assert.equal(await entries.count(), 0);
  const close = numeric(await chart.locator('[data-metric=close] b').textContent());
  const manualPrice = (close - 0.75).toFixed(3);
  await add(manualPrice, initial);
  assert.notEqual(await pixels(), emptyPlot);
  await add(manualPrice, manual);
  assert.equal(await entries.count(), 1);
  assert.equal(await entry(initial).count(), 0);
  assert.equal(await entry(manual).locator('.market-level-outside').count(), 0);
  const markedPlot = await pixels();
  await add(999999, outside);
  assert.equal(await entry(outside).locator('.market-level-outside').count(), 1);
  assert.equal(await pixels(), markedPlot);
  await checkGeometry();
  await action('close').click();
  assert.equal(await toggle.evaluate(button => button === document.activeElement), true);
  for (const mode of ['percent', 'log', 'linear']) {
    const labels = await canvasTextDuring(plot, () => scale.selectOption(mode));
    assert.ok(labels.includes(manual), `${mode} did not draw the in-range mark`);
    assert.ok(!labels.includes(outside), `${mode} drew the out-of-range mark`);
  }
  pass('desktop adds and updates named levels without shifting the plot or expanding any price scale');

  await open();
  await action('pick').click();
  assert.equal(await panel.getAttribute('data-picking'), 'true');
  assert.equal(await plot.evaluate(canvas => canvas === document.activeElement), true);
  await plot.scrollIntoViewIfNeeded();
  const box = await plot.boundingBox();
  const x = box.x + box.width * 0.49;
  await page.mouse.click(x, box.y + box.height * 0.9);
  assert.equal(await panel.getAttribute('data-picking'), 'true');
  await page.keyboard.press('Escape');
  assert.notEqual(await panel.getAttribute('data-picking'), 'true');
  assert.equal(await priceInput.inputValue(), '');
  await action('pick').click();
  const y = box.y + box.height * 0.27;
  await page.mouse.move(x, y);
  const cursor = numeric(await chart.locator('[data-cursor-price]').textContent());
  const candle = numeric(await chart.locator('[data-metric=close] b').textContent());
  assert.ok(Number.isFinite(cursor) && Math.abs(cursor - candle) > 0.01);
  await page.mouse.click(x, y);
  await priceInput.waitFor();
  assert.notEqual(await panel.getAttribute('data-picking'), 'true');
  assert.equal(await priceInput.evaluate(input => input === document.activeElement), true);
  assert.ok(Math.abs(numeric(await priceInput.inputValue()) - cursor) < 0.00011);
  await noteInput.fill(picked);
  await action('add').click();
  await entry(picked).waitFor();
  assert.equal(await entries.count(), 3);
  await checkGeometry();
  await chart.screenshot({ path: path.join(output, 'desktop-chart-price-levels.png') });
  await action('pick').click();
  await plot.press('End');
  const keyboardClose = numeric(await chart.locator('[data-metric=close] b').textContent());
  await plot.press('Enter');
  await priceInput.waitFor();
  assert.equal(numeric(await priceInput.inputValue()), keyboardClose);
  assert.equal(await priceInput.evaluate(input => input === document.activeElement), true);
  pass('desktop pointer picking is restricted to the price pane, keyboard picking uses candle close, and Escape cancels');

  await chart.locator('[data-period=week]').click();
  await page.waitForFunction(selector => document.querySelector(selector).getAttribute('aria-label').includes('周 K'), plotSelector);
  await open();
  assert.equal(await entries.count(), 3);
  assert.equal(await panel.locator('.market-level-outside').count(), 3);
  await chart.locator('[data-period=day]').click();
  await waitForStock(firstCode);

  await adjustment.selectOption('raw');
  await designation.filter({ hasText: '不复权' }).waitFor();
  await open();
  assert.equal(await entries.count(), 0);
  const unadjusted = numeric(await chart.locator('[data-metric=close] b').textContent());
  await add((unadjusted - 0.5).toFixed(3), raw);
  await adjustment.selectOption('adjusted');
  await designation.filter({ hasText: '前复权' }).waitFor();
  await open();
  assert.equal(await entry(raw).count(), 0);
  assert.equal(await entries.count(), 3);
  await selectStock('s_sz399001');
  await open();
  assert.equal(await entries.count(), 0);
  await selectStock(firstCode);
  await open();
  assert.equal(await entries.count(), 3);
  pass('desktop marks are isolated by symbol and actual adjustment basis');

  const reload = async () => {
    await page.reload();
    await page.waitForFunction(() => window.__NIULAI_RENDERER_READY__);
    await waitForStock(firstCode);
    await open();
  };
  await reload();
  for (const label of [manual, outside, picked]) await entry(label).waitFor();
  await entry(manual).locator('[data-level-action=remove]').click();
  await entry(manual).waitFor({ state: 'hidden' });
  assert.equal(await panel.evaluate(section => section.contains(document.activeElement)), true);
  await reload();
  assert.equal(await entry(manual).count(), 0);
  assert.equal(await entries.count(), 2);
  await action('close').click();
  pass('desktop price level creation and deletion both survive a renderer reload');
}

if (!process.argv.includes('--mobile-only')) {
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'niulai-chart-'));
  await fs.writeFile(path.join(profile, 'desktop-state-v2.json'), JSON.stringify({ state: { settings: { petEnabled: false, motion: false, interval: 30 } } }));
  const packaged = process.env.NIULAI_QA_EXECUTABLE;
  const app = await _electron.launch({ executablePath: packaged || require('electron'), args: [...(packaged ? [] : [root]), '--qa-user-data-dir=' + profile], env: Object.fromEntries(Object.entries(process.env).filter(([key]) => key !== 'ELECTRON_RUN_AS_NODE')) });
  try {
    const page = await app.firstWindow();
    page.on('pageerror', error => errors.push(error.message));
    await page.waitForFunction(() => window.__NIULAI_RENDERER_READY__);
    if (process.argv.includes('--live')) {
      for (const code of ['s_sh600519', 'rt_hk00700', 'gb_aapl']) {
        for (const period of ['day', 'week', 'month']) {
          const result = await loadChart(value => page.evaluate(value => window.desktopPet.chartHistory(value), value), code, period);
          assert.ok(result.bars.length > 100, code + ' ' + period + ' has complete history');
          live.push({ code, period, bars: result.bars.length, first: result.bars[0].date, last: result.bars.at(-1).date, adjusted: result.adjusted, volumeUnit: result.volumeUnit });
        }
      }
      await page.locator('.market-chart').screenshot({ path: path.join(output, 'desktop-live-history.png') });
      pass('nine live mainland, Hong Kong and US history series pass through packaged IPC');
    }
    await page.waitForFunction(() => document.querySelector('#market-chart').getAttribute('aria-busy') === 'false');
    await app.evaluate((_, rows) => {
      const original = globalThis.fetch;
      globalThis.__chartOffline = false;
      globalThis.__chartRequests = 0;
      globalThis.__chartDelay = 0;
      globalThis.fetch = async (url, ...args) => {
        const address = new URL(url);
        if (address.hostname !== 'web.ifzq.gtimg.cn') return original(url, ...args);
        globalThis.__chartRequests++;
        const minuteSymbol = address.searchParams.get('code');
        if (minuteSymbol) {
          const closing = Array(31).fill('');
          closing[4] = 100;
          closing[30] = '20260520100000';
          const samples = ['0930 100.50 100', '0931 100.60 250', '0932 101.30 750', '0933 100.20 1050', '0934 101.60 2000'];
          return Response.json({ code: 0, data: { [minuteSymbol]: { data: { date: '20260520', data: samples }, qt: { [minuteSymbol]: closing } } } });
        }
        const [symbol, period, , , , basis] = address.searchParams.get('param').split(',');
        await new Promise(resolve => setTimeout(resolve, globalThis.__chartDelay || (period === 'week' ? 350 : 30)));
        if (globalThis.__chartOffline) throw new Error('Controlled history offline');
        const adjusted = basis === 'qfq';
        const history = adjusted ? rows[period] : rows[period].map(([date, open, close, high, low, volume]) =>
          [date, open * 0.9, close * 0.9, high * 0.9, low * 0.9, volume]);
        return Response.json({ code: 0, data: { [symbol]: { [adjusted ? 'qfq' + period : period]: history } } });
      };
    }, rows);
    await checkChart(page, 'desktop');
    await checkDesktopChartControls(page, app);
    await checkDesktopInteractiveTools(page);
    await checkDesktopPriceScale(page);
    await page.locator('.market-chart').screenshot({ path: path.join(output, 'desktop-chart-light.png') });
    await page.evaluate(() => window.desktopPet.settings({ theme: 'dark' }));
    await page.locator('.market-chart').screenshot({ path: path.join(output, 'desktop-chart-dark.png') });
    await app.evaluate(() => { globalThis.__chartOffline = true; });
    await page.locator('.market-retry').click();
    await page.waitForFunction(() => document.querySelector('.market-chart-source').textContent.includes('保留上次数据'));
    const before = await app.evaluate(() => globalThis.__chartRequests);
    for (let index = 0; index < 3; index++) await page.evaluate(() => window.desktopPet.settings({ theme: 'dark' }));
    assert.equal(await app.evaluate(() => globalThis.__chartRequests), before);
    pass('desktop offline refresh retains known candles and quote repaints respect retry backoff');
    await app.evaluate(() => { globalThis.__chartOffline = false; });
    await page.locator('.market-retry').click();
    await page.waitForFunction(() => !document.querySelector('.market-chart-source').textContent.includes('保留上次数据'));
    await assert.rejects(page.evaluate(() => window.desktopPet.chartHistory('https://example.com,day')));
    pass('desktop retry recovers and history IPC rejects arbitrary destinations');
    await app.evaluate(() => { globalThis.__chartDelay = 500; });
    await page.locator('.market-retry').click();
    await page.locator('[data-tab=watchlist]').click();
    await page.evaluate(() => window.desktopPet.stock('select', { code: 's_sz399001' }));
    await page.locator('[data-tab=home]').click();
    await page.waitForFunction(selector => document.querySelector(selector).getAttribute('aria-label').startsWith('s_sz399001'), plotSelector);
    await page.waitForFunction(() => document.querySelector('#market-chart').getAttribute('aria-busy') === 'false');
    pass('desktop switching stocks while a hidden chart request is pending recovers with the selected symbol');
    await app.evaluate(() => { globalThis.__chartDelay = 0; });
    await checkDesktopPriceLevels(page);
  } finally { await app.close(); }
}

if (!process.argv.includes('--desktop-only')) {
  const web = path.join(root, 'niulai-android/build/web');
  const server = http.createServer(async (req, res) => {
    const name = new URL(req.url, 'http://localhost').pathname;
    const file = path.resolve(web, '.' + (name === '/' ? '/index.html' : name));
    if (!file.startsWith(web + path.sep)) { res.writeHead(403).end(); return; }
    try { const data = await fs.readFile(file); res.setHeader('Content-Type', ({ '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css' })[path.extname(file)] || 'application/octet-stream'); res.end(data); }
    catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    page.on('pageerror', error => errors.push(error.message));
    await page.exposeFunction('__chartRequest', async (kind, value) => {
      if (kind === 'history') {
        const [symbol, period] = value.split(',');
        await new Promise(resolve => setTimeout(resolve, period === 'week' ? 350 : 30));
        return JSON.stringify({ code: 0, data: { [symbol]: { ['qfq' + period]: rows[period] } } });
      }
      if (kind === 'quote') return value.split(',').map(code => `var hq_str_${code}="测试指数,4000,20,0.50,10000,100000";`).join('\n');
      return '';
    });
    await page.addInitScript(() => {
      window.ResizeObserver = undefined;
      Array.prototype.at = undefined;
      Array.prototype.flatMap = undefined;
      window.NiulaiNative = {
        request(id, kind, value) { window.__chartRequest(kind, value).then(text => window.__niulaiResult(id, text, null)); },
        appearance() {}, haptic() {}, configurePet() {}, publishQuote() {}, petStatus() { return 'permission'; }
      };
    });
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForFunction(() => window.__niulaiReady);
    await checkChart(page, 'Android');
    await page.locator(plotSelector).tap({ position: { x: 45, y: 100 } });
    assert.doesNotMatch(await page.locator('.market-chart-stats').textContent(), /2026-05-20/);
    pass('Android touch selects a historical candle');
    const levelsPanel = page.locator('.market-levels-panel');
    await page.locator('[data-chart-tool=levels]').tap();
    await levelsPanel.locator('[data-level-action=pick]').tap();
    await page.locator(plotSelector).tap({ position: { x: 45, y: 100 } });
    assert.ok(Number(await levelsPanel.locator('[data-level-price]').inputValue()) > 0);
    await levelsPanel.locator('[data-level-note]').fill('移动端参考价');
    await levelsPanel.locator('[data-level-action=add]').tap();
    await levelsPanel.locator('.market-level-entry').filter({ hasText: '移动端参考价' }).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await levelsPanel.locator('[data-level-action=close]').tap();
    pass('Android Web can touch-pick and save a level without horizontal overflow');
    await page.locator('.market-chart').screenshot({ path: path.join(output, 'android-chart-light.png') });
    await page.evaluate(() => document.documentElement.classList.add('dark'));
    await page.locator('.market-chart').screenshot({ path: path.join(output, 'android-chart-dark.png') });
    for (const width of [360, 390, 720]) {
      await page.setViewportSize({ width, height: 844 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    }
    pass('Android 360px, 390px and wide layouts have no horizontal overflow');
    await page.evaluate(() => window.__niulaiLifecycle(false));
    assert.equal(await page.locator('.market-chart').getAttribute('aria-busy'), 'false');
    await page.evaluate(() => window.__niulaiLifecycle(true));
    await page.waitForFunction(() => document.querySelector('#market-chart').getAttribute('aria-busy') === 'false');
    pass('Android foreground recovery reloads through the native bridge');
    pass('Android chart works without ResizeObserver, Array.at or Array.flatMap');
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
}
assert.deepEqual(errors, []);
await fs.writeFile(path.join(output, 'chart-verification.json'), JSON.stringify({ passed: true, checks, errors, live, fixture: 'Controlled historical series for interactions. Live source checks are listed separately.', platform: process.platform, arch: process.arch }, null, 2));
