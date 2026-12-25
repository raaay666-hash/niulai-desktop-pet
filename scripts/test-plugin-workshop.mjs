import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { _electron } = require('../niulai-android/node_modules/playwright');
const { normalizeState } = require('../main-modules/desktop-state.cjs');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const temp = await fs.realpath(os.tmpdir());
const profile = await fs.mkdtemp(path.join(temp, 'niulai-workshop-'));
const executable = process.env.NIULAI_QA_EXECUTABLE;
const output = process.env.NIULAI_QA_OUTPUT;
const manifest = path.join(root, 'plugins', 'niulai-orderbook.niulai-plugin.json');
const symbolA = 's_sh000001';
const symbolB = 's_sz399001';
const errors = [];
let app;
let page;
let fixtureStart;

const checks = [];
function pass(name) {
  checks.push(name);
  console.log('PASS ' + name);
}

async function launch() {
  app = await _electron.launch({
    executablePath: executable || require('electron'),
    args: [...(executable ? [] : [root]), '--qa-user-data-dir=' + profile],
    cwd: root,
    env: Object.fromEntries(Object.entries(process.env).filter(([key]) => key !== 'ELECTRON_RUN_AS_NODE'))
  });
  const userData = await app.evaluate(({ app }) => app.getPath('userData'));
  assert.equal(path.resolve(userData), profile);
  fixtureStart = await app.evaluate(({ dialog }, filePath) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [filePath] });
    // Use the next weekday session so these samples follow any initial startup poll in the buffer.
    const session = new Date(Date.now() + 86400000);
    session.setUTCHours(2, 0, 0, 0);
    while ([0, 6].includes(session.getUTCDay())) session.setUTCDate(session.getUTCDate() + 1);
    const marketTime = session.valueOf();
    const dateKey = session.toISOString().slice(0, 10);
    const providerDate = dateKey.replaceAll('-', '');
    const gbkNames = { s_sh000001: 'C9CFD6A4D6B8CAFD', s_sz399001: 'C9EED6A4B3C9D6B8' };
    const started = performance.now();
    let tick = 0;
    Date.now = () => marketTime + tick * 1000 + Math.floor(performance.now() - started);
    globalThis.fetch = async url => {
      const address = new URL(url);
      if (address.hostname === 'hq.sinajs.cn') {
        tick++;
        const symbols = address.pathname.slice('/list='.length).split(',');
        const body = symbols.map(code => {
          const first = code === 's_sh000001';
          const price = (first ? 100 : 150) + tick / 10;
          const change = first ? 1.25 : -0.65;
          return Buffer.concat([
            Buffer.from(`var hq_str_${code}="`),
            Buffer.from(gbkNames[code], 'hex'),
            Buffer.from(`,${price},${change},${change},100,10000";\n`)
          ]);
        });
        return new Response(Buffer.concat(body));
      }
      const minuteSymbol = address.searchParams.get('code');
      if (address.hostname === 'web.ifzq.gtimg.cn' && minuteSymbol) {
        const benchmark = minuteSymbol === 'sh000300';
        const previous = minuteSymbol === 'sz399001' ? 150 : 100;
        const quote = Array(31).fill('');
        quote[4] = previous;
        quote[30] = providerDate + '100000';
        const rows = [`0930 ${previous} 100`];
        if (!benchmark) rows.push(`0955 ${previous * 1.01} 200`);
        rows.push(`1000 ${previous * (benchmark ? 1.01 : 1.02)} 500`);
        return Response.json({ code: 0, data: { [minuteSymbol]: { data: { date: providerDate, data: rows }, qt: { [minuteSymbol]: quote } } } });
      }
      const parameter = address.searchParams.get('param');
      if (address.hostname === 'web.ifzq.gtimg.cn' && parameter) {
        const [symbol, period] = parameter.split(',');
        const base = symbol === 'sh000001' ? 100 : 150;
        const rows = Array.from({ length: 85 }, (_, index) => {
          const date = new Date(Date.UTC(2026, 10, 27 - 84 + index));
          const open = base + Math.sin(index / 6) * 4 + index / 20;
          const close = open + Math.sin(index * 1.2);
          return [date.toISOString().slice(0, 10), open, close, Math.max(open, close) + 0.7, Math.min(open, close) - 0.7,
            10000 + Math.round((1 + Math.sin(index + 13)) * 5000)];
        });
        return Response.json({ code: 0, data: { [symbol]: { ['qfq' + period]: rows } } });
      }
      if (address.hostname === 'qt.gtimg.cn') {
        const symbol = address.pathname.slice('/q='.length);
        const base = symbol === 'sh000001' ? 100 : 150;
        const fields = Array(40).fill('');
        fields[3] = fields[4] = fields[5] = base;
        fields[6] = 5000;
        fields[30] = providerDate + '100000';
        fields[33] = base + 1;
        fields[34] = base - 1;
        fields[37] = 1000;
        for (let level = 0; level < 5; level++) {
          fields[9 + level * 2] = base - (level + 1) / 100;
          fields[10 + level * 2] = (level + 1) * 10;
          fields[19 + level * 2] = base + (level + 1) / 100;
          fields[20 + level * 2] = (level + 1) * 15;
        }
        return new Response(`v_${symbol}="${fields.join('~')}";`);
      }
      return new Response(null, { status: 503 });
    };
    return marketTime;
  }, manifest);
  page = await app.firstWindow();
  page.setDefaultTimeout(8000);
  page.on('pageerror', error => errors.push(error.message));
  await page.clock.setFixedTime(new Date(fixtureStart + 60000));
  await page.waitForFunction(() => window.__NIULAI_RENDERER_READY__);
}

async function close() {
  if (!app) return;
  await app.close();
  app = null;
  page = null;
}

const snapshot = () => page.evaluate(() => window.desktopPet.bootstrap());
const catalog = () => page.locator('#plugin-workshop-catalog');
const tool = () => page.locator('#plugin-workshop-tool');
const filter = name => catalog().locator(`[data-workshop-filter=${name}][aria-pressed]`);
const action = (name, id) => catalog().locator(`[data-workshop-action=${name}][data-plugin-id=${id}]:visible`).first();

async function openCatalog() {
  await page.locator('[data-tab=orderbook]').click();
  await catalog().waitFor();
}

async function openTool(id, contents) {
  await action('open', id).click();
  await tool().locator(contents).waitFor();
  assert.equal(await catalog().isVisible(), false);
}

async function back() {
  await page.locator('#plugin-workshop-back').click();
  await catalog().waitFor();
  assert.equal(await tool().isVisible(), false);
}

async function capture(name, { fullPage = false } = {}) {
  if (!output) return;
  if (name !== 'workshop-failure.png') await page.locator('#toast').waitFor({ state: 'hidden' });
  await page.screenshot({ path: path.join(output, name), animations: 'disabled', fullPage });
}

async function collectQuotes(code) {
  const selected = (await snapshot()).state.selected;
  if (selected !== code) await page.evaluate(code => window.desktopPet.stock('select', { code }), code);
  let received = 0;
  try {
    for (let tick = 0; tick < 8; tick++) {
      await page.evaluate(() => window.desktopPet.refresh(true));
      const samples = (await snapshot()).histories[code] || [];
      received = samples.filter(sample => sample.at >= fixtureStart).length;
      if (received >= 3) return;
    }
    assert.fail(`Expected three separate fixture quote samples for ${code}, received ${received}`);
  } finally {
    if (selected !== code) await page.evaluate(code => window.desktopPet.stock('select', { code }), selected);
  }
}

async function assertLayoutFits() {
  const metrics = await page.locator('#view-orderbook').evaluate(view => {
    const viewport = document.documentElement.clientWidth;
    const bounds = view.getBoundingClientRect();
    return {
      viewport,
      pageWidth: document.documentElement.scrollWidth,
      viewWidth: view.scrollWidth,
      clientWidth: view.clientWidth,
      right: bounds.right
    };
  });
  assert.ok(metrics.pageWidth <= metrics.viewport + 1, JSON.stringify(metrics));
  assert.ok(metrics.viewWidth <= metrics.clientWidth + 1, JSON.stringify(metrics));
  assert.ok(metrics.right <= metrics.viewport + 1, JSON.stringify(metrics));
}

async function setTheme(mode, dark) {
  await page.evaluate(theme => window.desktopPet.settings({ theme }), mode);
  await page.waitForFunction(expected => document.documentElement.classList.contains('dark') === expected, dark);
  return page.locator('body').evaluate(body => getComputedStyle(body).backgroundColor);
}

async function testCatalog() {
  await openCatalog();
  await catalog().locator('#plugin-workshop-feature').waitFor();
  assert.match(await action('enable', 'pro-market').textContent(), /启用/);
  await capture('workshop-discover.png');
  await filter('enabled').click();
  assert.equal(await catalog().locator('#plugin-workshop-feature').isVisible(), false);
  assert.equal(await action('open', 'heatmap').isVisible(), true);
  assert.equal(await action('open', 'replay').isVisible(), true);
  assert.equal(await action('open', 'pro-market').isVisible(), false);
  await filter('discover').click();
  await action('enable', 'pro-market').click();
  await action('open', 'pro-market').waitFor();
  assert.equal(await catalog().isVisible(), true);
  assert.equal(await tool().isVisible(), false);
  assert.equal((await snapshot()).state.settings.workshopPlugins['pro-market'], true);
  pass('the workshop discovers tools and explicitly enables the optional professional workspace');
}

async function testProfessionalWorkspace() {
  const workspace = tool().locator('#pro-market-workspace');
  const field = name => workspace.locator(`[data-field=${name}]`);
  const control = (name, key) => workspace.locator(`[data-action=${name}]${key ? `[data-key=${key}]` : ''}`);
  const chart = field('chart');
  await action('open', 'pro-market').press('Enter');
  await workspace.waitFor();
  assert.match(await tool().locator('#plugin-workshop-tool-title').textContent(), /专业/);
  assert.equal(await control('select', symbolA).getAttribute('aria-pressed'), 'true');
  await control('filter', 'hk').click();
  await field('emptyWatch').waitFor();
  assert.equal(await control('select', symbolA).isVisible(), false);
  await control('filter', 'all').click();
  await control('select', symbolB).click();
  await page.waitForFunction(code => document.querySelector(`#pro-market-workspace [data-action=select][data-key=${code}]`)?.getAttribute('aria-pressed') === 'true', symbolB);
  assert.equal((await snapshot()).state.selected, symbolB);
  await chart.locator('.market-chart-basis').filter({ hasText: '前复权' }).waitFor();
  await field('depth').locator('.market-book-bid tbody tr').last().waitFor();
  assert.equal(await field('depth').locator('.market-book-bid tbody tr').count(), 5);
  assert.equal(await field('depth').locator('.market-book-ask tbody tr').count(), 5);
  assert.match(await field('depth').textContent(), /腾讯公开行情.*可能延迟/s);
  assert.match(await field('source').textContent(), /新浪公开行情/);
  assert.match(await field('time').textContent(), /接收.*UTC\+8/);
  assert.equal(await field('name').textContent(), '深证成指');
  await capture('workshop-professional-light.png');
  await chart.locator('[data-chart-tool=focus]').click();
  const chartDialog = page.locator('dialog.market-chart-focus-dialog[open]');
  await chartDialog.locator('#pro-market-chart-title').waitFor();
  await page.keyboard.press('Escape');
  await chartDialog.waitFor({ state: 'hidden' });
  assert.equal(await chart.locator('[data-chart-tool=focus]').getAttribute('aria-pressed'), 'false');
  assert.equal((await snapshot()).state.selected, symbolB);
  await chart.locator('[data-period=week]').click();
  await page.waitForFunction(() => document.querySelector('#pro-market-workspace [data-field=chart] canvas')?.getAttribute('aria-label').includes('周 K'));
  assert.equal(await chart.locator('[data-period=week]').getAttribute('aria-pressed'), 'true');
  await chart.locator('[data-price-scale]').selectOption('log');
  assert.equal(await chart.getAttribute('data-scale-mode'), 'log');
  pass('the professional workspace links market filters, global selection, chart periods and separately sourced five-level depth');

  await control('compare').click();
  await chart.locator('[data-price-scale]').waitFor({ state: 'hidden' });
  await field('relative').waitFor();
  assert.equal(await field('relativeStock').textContent(), '+2.00%');
  assert.equal(await field('relativeIndex').textContent(), '+1.00%');
  assert.equal(await field('relativeGap').textContent(), '+1.00 个百分点');
  assert.match(await field('compareStatus').textContent(), /10:00.*腾讯公开行情/);
  const minuteChart = chart.locator('.market-plot canvas');
  await minuteChart.press('Home');
  assert.match(await field('compareStatus').textContent(), /09:30/);
  await minuteChart.press('ArrowRight');
  assert.equal(await field('relative').isVisible(), false);
  assert.match(await field('compareStatus').textContent(), /该交易日或分钟暂无可对照/);
  pass('CSI 300 comparison uses equal session dates and minutes and hides unmatched readings');

  await control('panel', 'events').click();
  const replay = field('replay');
  await control('replay').click();
  await replay.waitFor();
  assert.equal(await chart.isVisible(), false);
  const marker = field('cursor');
  const starting = await marker.inputValue();
  await control('previous').click();
  assert.equal(await marker.inputValue(), String(Number(starting) - 1));
  await marker.press('Home');
  assert.equal(await marker.inputValue(), '0');
  assert.match(await field('sampleTime').textContent(), /本机接收/);
  await control('exit').click();
  await chart.waitFor();
  assert.equal(await replay.isVisible(), false);
  await page.evaluate(() => window.desktopPet.alerts([{ id: 'qa-workshop', type: 'price', comparator: 'gte', value: 150, presentation: 'card' }]));
  await page.evaluate(() => window.desktopPet.refresh(true));
  const alert = field('eventList').locator('li').filter({ hasText: '提醒触发' });
  await alert.getByRole('button', { name: '定位对应报价', exact: true }).click();
  await replay.waitFor();
  assert.match(await field('samplePrice').textContent(), /150\.\d+ CNY/);
  await control('exit').click();
  await page.evaluate(() => window.desktopPet.alerts([]));
  await back();
  await page.locator('[data-tab=home]').click();
  assert.match(await page.locator('#quote-code').textContent(), /399001/);
  pass('the live dashboard shares the selected symbol and an alert opens its triggering quote sample');
}

async function testSharedPriceLevels() {
  const homeChart = page.locator('#market-chart');
  const workspace = tool().locator('#pro-market-workspace');
  const proChart = workspace.locator('[data-field=chart]');
  const toggle = chart => chart.locator('[data-chart-tool=levels]');
  const panel = chart => chart.locator('.market-levels-panel');
  const rows = chart => panel(chart).locator('.market-level-entry');
  const row = (chart, note) => rows(chart).filter({ hasText: note });

  async function openDailyLevels(chart) {
    await chart.locator('[data-period=day]').click();
    await chart.locator('.market-chart-basis').filter({ hasText: '前复权' }).waitFor();
    assert.equal(await chart.locator('.market-adjustment').inputValue(), 'adjusted');
    await toggle(chart).click();
    await panel(chart).waitFor();
    assert.equal(await toggle(chart).getAttribute('aria-expanded'), 'true');
  }

  async function saveLevel(chart, price, note) {
    await panel(chart).locator('[data-level-price]').fill(price);
    await panel(chart).locator('[data-level-note]').fill(note);
    await panel(chart).locator('[data-level-action=add]').click();
    await row(chart, note).waitFor();
    assert.equal(await row(chart, note).locator('.market-level-price').textContent(), price);
  }

  const lower = '回落观察';
  const upper = '上沿参考';
  const updatedUpper = '突破观察';
  assert.equal((await snapshot()).state.selected, symbolB);
  await openDailyLevels(homeChart);
  await saveLevel(homeChart, '149', lower);
  await saveLevel(homeChart, '155', upper);
  await panel(homeChart).locator('[data-level-action=close]').click();

  await openCatalog();
  await openTool('pro-market', '#pro-market-workspace');
  assert.equal(await workspace.locator(`[data-action=select][data-key=${symbolB}]`).getAttribute('aria-pressed'), 'true');
  await workspace.locator('[data-action=panel][data-key=depth]').click();
  await openDailyLevels(proChart);
  await row(proChart, lower).waitFor();
  await row(proChart, upper).waitFor();
  assert.equal(await rows(proChart).count(), 2);
  assert.equal(await row(proChart, lower).locator('.market-level-price').textContent(), '149');
  assert.equal(await row(proChart, upper).locator('.market-level-price').textContent(), '155');
  assert.equal(await panel(proChart).locator('.market-level-outside').count(), 0);
  await saveLevel(proChart, '155', updatedUpper);
  await row(proChart, upper).waitFor({ state: 'hidden' });
  await panel(proChart).locator('[data-level-action=close]').click();
  assert.equal(await toggle(proChart).getAttribute('aria-expanded'), 'false');

  if (output) {
    const windowSize = await app.evaluate(({ BrowserWindow, screen }) => {
      const dashboard = BrowserWindow.getAllWindows().find(window => !window.overlayKind);
      const { width, height } = screen.getPrimaryDisplay().workArea;
      dashboard.setSize(Math.min(1400, width), Math.min(900, height));
      dashboard.center();
      return dashboard.getContentSize();
    });
    await page.waitForFunction(([width, height]) => window.innerWidth === width && window.innerHeight === height, windowSize);
    await setTheme('dark', true);
    await page.evaluate(() => window.scrollTo(0, 0));
    await capture('workshop-professional-levels-dark.png', { fullPage: true });
    await setTheme('light', false);
  }

  await back();
  await page.locator('[data-tab=home]').click();
  await openDailyLevels(homeChart);
  await row(homeChart, updatedUpper).waitFor();
  assert.equal(await row(homeChart, upper).count(), 0);
  assert.equal(await row(homeChart, lower).locator('.market-level-price').textContent(), '149');
  assert.equal(await row(homeChart, updatedUpper).locator('.market-level-price').textContent(), '155');
  await panel(homeChart).locator('[data-level-action=close]').click();
  pass('daily price levels are shared and editable between the live dashboard and professional chart for the same selected symbol and adjustment');
}

async function testLegacyTools() {
  await openCatalog();
  await filter('enabled').click();
  await openTool('heatmap', '#dp-heatmap-title');
  assert.equal(await tool().locator('[data-heat-stock]').count(), 2);
  assert.equal(await tool().locator(`[data-heat-stock=${symbolB}]`).getAttribute('aria-current'), 'true');
  await tool().locator(`[data-heat-stock=${symbolA}]`).click();
  await page.locator('#view-home').waitFor();
  assert.equal((await snapshot()).state.selected, symbolA);
  await page.locator('[data-tab=orderbook]').click();
  if (await tool().isVisible()) await back();
  await catalog().waitFor();
  await filter('enabled').click();
  await openTool('replay', '#dp-replay-title');
  const choice = tool().locator('#dp-replay-symbol');
  await choice.selectOption(symbolB);
  const timeline = tool().locator('#dp-replay-progress');
  await timeline.waitFor();
  await timeline.press('Home');
  assert.equal(await timeline.inputValue(), '0');
  assert.match(await tool().locator('#dp-replay-price').textContent(), /\d.*CNY/);
  assert.equal((await snapshot()).state.selected, symbolA);
  await back();
  pass('the existing heatmap and quote replay work through the new catalog');

  await filter('discover').click();
  await openTool('orderbook', '#ob-status');
  await page.waitForFunction(() => document.getElementById('ob-status').textContent.includes('未安装'));
  await back();
  await action('import', 'orderbook').click();
  await catalog().getByRole('button', { name: '打开 · 盘口模拟', exact: true }).click();
  await tool().locator('#ob-start').waitFor();
  assert.match(await tool().locator('#ob-status').textContent(), /已安装/);
  await back();
  pass('the original simulator imports through the native picker and retains its ordinary form');
}

async function testCompactThemes() {
  const windowSize = await app.evaluate(({ BrowserWindow }) => {
    const dashboard = BrowserWindow.getAllWindows().find(window => !window.overlayKind);
    dashboard.setSize(860, 640);
    return dashboard.getContentSize();
  });
  await page.waitForFunction(width => document.documentElement.clientWidth <= width, windowSize[0]);
  await assertLayoutFits();
  const light = await setTheme('light', false);
  await capture('workshop-catalog-compact-light.png');
  const dark = await setTheme('dark', true);
  assert.notEqual(light, dark);
  await capture('workshop-catalog-compact-dark.png');
  await openTool('pro-market', '#pro-market-workspace');
  await assertLayoutFits();
  await capture('workshop-professional-compact-dark.png');
  await app.evaluate(({ nativeTheme }) => { nativeTheme.themeSource = 'light'; });
  await setTheme('system', false);
  await app.evaluate(({ nativeTheme }) => { nativeTheme.themeSource = 'dark'; });
  await page.waitForFunction(() => document.documentElement.classList.contains('dark'));
  await assertLayoutFits();
  pass('catalog and professional workspace fit a compact window and follow light, dark and system themes');
}

async function testPersistence() {
  await close();
  await launch();
  assert.equal((await snapshot()).state.settings.workshopPlugins['pro-market'], true);
  assert.equal((await snapshot()).state.selected, symbolA);
  await page.evaluate(code => window.desktopPet.stock('select', { code }), symbolB);
  await page.locator('[data-tab=home]').click();
  const chart = page.locator('#market-chart');
  await chart.locator('[data-period=day]').click();
  await chart.locator('[data-chart-tool=levels]').click();
  const levels = chart.locator('.market-levels-panel');
  await levels.locator('.market-level-entry').filter({ hasText: '突破观察' }).waitFor();
  await levels.locator('.market-level-entry').filter({ hasText: '回落观察' }).waitFor();
  await levels.locator('[data-level-action=close]').click();
  await page.evaluate(code => window.desktopPet.stock('select', { code }), symbolA);
  pass('saved price levels are restored after the packaged app is closed and opened again');
  await openCatalog();
  await filter('enabled').click();
  await action('open', 'pro-market').waitFor();
  assert.equal(await action('open', 'orderbook').isVisible(), true);
  await action('disable', 'pro-market').click();
  await action('open', 'pro-market').waitFor({ state: 'hidden' });
  assert.equal((await snapshot()).state.settings.workshopPlugins['pro-market'], false);
  await close();
  await launch();
  assert.equal((await snapshot()).state.settings.workshopPlugins['pro-market'], false);
  await openCatalog();
  await filter('enabled').click();
  assert.equal(await action('open', 'pro-market').isVisible(), false);
  assert.equal(await action('open', 'orderbook').isVisible(), true);
  await action('uninstall', 'orderbook').click();
  await page.locator('#confirm-dialog[open]').waitFor();
  await page.locator('#confirm-accept').click();
  await action('open', 'orderbook').waitFor({ state: 'hidden' });
  await page.locator('#confirm-dialog').waitFor({ state: 'hidden' });
  await assert.rejects(fs.stat(path.join(profile, 'orderbook-plugin.json')), { code: 'ENOENT' });
  await filter('discover').click();
  await action('enable', 'pro-market').waitFor();
  await action('import', 'orderbook').waitFor();
  pass('professional enable and disable, shared selection and simulator import survive restart, and uninstall is confirmed');
}

try {
  if (output) await fs.mkdir(output, { recursive: true });
  const state = normalizeState({
    selected: symbolA,
    stocks: [{ code: symbolA, name: '上证指数' }, { code: symbolB, name: '深证成指' }],
    settings: { petEnabled: false, widgetEnabled: false, interval: 30, motion: false, theme: 'light' }
  });
  await fs.writeFile(path.join(profile, 'desktop-state-v2.json'), JSON.stringify({ state }));
  await launch();
  await collectQuotes(symbolB);
  await testCatalog();
  await testProfessionalWorkspace();
  await testSharedPriceLevels();
  await testLegacyTools();
  await testCompactThemes();
  await testPersistence();
  assert.deepEqual(errors, []);
  if (output) {
    await fs.writeFile(path.join(output, 'workshop-verification.json'), JSON.stringify({ checks, errors, version: (await snapshot()).version, data: 'Deterministic market-provider fixtures via desktop IPC' }, null, 2));
    await fs.rm(path.join(output, 'workshop-failure.png'), { force: true });
  }
} catch (error) {
  if (output && page) await capture('workshop-failure.png').catch(() => {});
  throw error;
} finally {
  await close();
  assert.equal(path.dirname(await fs.realpath(profile)), temp);
  await fs.rm(profile, { recursive: true, force: true, maxRetries: 4, retryDelay: 250 });
}
