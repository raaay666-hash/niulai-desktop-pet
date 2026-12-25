import { currency, displaySymbol } from '../niulai-android/web/core.mjs';
import marketSymbols from '../main-modules/market-symbols.js';
import quoteTime from '../main-modules/quote-time.js';
import { element, marketPrice, quoteHealth, quotePresentation, setText, signed } from './desktop-ui.js';
import { MarketChart } from './market-chart.js';
import { MarketDetails } from './market-insights.js';
import { minuteText } from './market-minutes.js';
import { setMarketQuotePrice } from './live-price.js';

const { marketForSymbol, MARKET_LABEL } = marketSymbols;
const { marketClock } = quoteTime;
const markets = [['all', '全部'], ['cn', 'A 股'], ['hk', '港股'], ['us', '美股']];
const formatters = new Map();
const benchmarkCode = 's_sh000300';

class WorkspaceChart extends MarketChart {
  draw() {
    super.draw();
    this.onDraw?.();
  }
}

function timeLabel(at, code, precision = 'second', date = false) {
  if (!Number.isFinite(at)) return '未提供';
  const timeZone = code.startsWith('gb_') ? 'America/New_York' : 'Asia/Shanghai';
  const key = [timeZone, precision, date].join('/');
  if (!formatters.has(key)) {
    formatters.set(key, new Intl.DateTimeFormat('zh-CN', {
      timeZone, hourCycle: 'h23', hour: '2-digit', minute: '2-digit',
      second: precision === 'minute' ? undefined : '2-digit',
      fractionalSecondDigits: precision === 'millisecond' ? 3 : undefined,
      ...(date ? { month: '2-digit', day: '2-digit' } : {})
    }));
  }
  return formatters.get(key).format(at);
}

function sourceLabel(entry) {
  const quote = entry?.quote;
  if (!quote) return '';
  if (quote.source === 'custom') return (quote.sourceName || '自有行情源') + (entry.transport === 'ndjson' ? ' · 推送' : ' · 快照');
  return (quote.source === 'tencent' ? '腾讯公开行情' : '新浪公开行情') + (quote.fallbackFrom ? ' · 自有源回退' : '');
}

function feedState(entry, interval, suspended) {
  if (suspended) return { label: '休眠已暂停', tone: 'paused' };
  const health = quoteHealth(entry, interval);
  if (entry?.error) return { label: '更新失败', tone: 'warning', detail: health.message };
  if (!entry?.quote) return { label: '等待报价', tone: 'idle' };
  if (health.warning) return { label: health.message, tone: 'warning' };
  if (!health.actionable) return { label: health.message || '暂停', tone: 'paused' };
  return { label: entry.quote.source === 'custom' ? '已收到报价' : '公开报价', tone: 'ready' };
}

function percent(value) {
  return Number.isFinite(value) ? signed(value) + '%' : '—';
}

function setDirection(node, value) {
  node.classList.toggle('pmw-up', value > 0);
  node.classList.toggle('pmw-down', value < 0);
}

function replayWindow(samples, code) {
  const cap = samples.slice(-60);
  const newest = cap.at(-1);
  if (!newest) return [];
  const sessionKey = sample => {
    const clock = marketClock(code, sample.at);
    return [clock.dateKey, sample.session || clock.phase, clock.market !== 'us' && clock.minuteOfDay >= 780].join('/');
  };
  const key = sessionKey(newest);
  const start = cap.findLastIndex(sample => sessionKey(sample) !== key);
  return cap.slice(start + 1);
}

function renderSampleChart(canvas, samples, cursor, code) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height || !samples.length) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const theme = getComputedStyle(canvas);
  const color = name => theme.getPropertyValue(name).trim();
  const prices = samples.map(sample => sample.price);
  const low = Math.min(...prices), high = Math.max(...prices);
  const margin = Math.max((high - low) * .12, high * .0001, .0001);
  const floor = low - margin, ceiling = high + margin;
  const left = 5, right = Math.max(20, width - 76), top = 14, bottom = height - 29;
  const first = samples[0].at, span = samples.at(-1).at - first;
  const x = sample => span ? left + (sample.at - first) / span * (right - left) : (left + right) / 2;
  const y = price => bottom - (price - floor) / (ceiling - floor) * (bottom - top);
  ctx.font = '11px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  for (let tick = 0; tick <= 4; tick++) {
    const price = ceiling - (ceiling - floor) * tick / 4;
    ctx.beginPath();
    ctx.strokeStyle = color('--pmw-line');
    ctx.moveTo(left, y(price));
    ctx.lineTo(right, y(price));
    ctx.stroke();
    ctx.fillStyle = color('--pmw-muted');
    ctx.fillText(marketPrice(price, code), right + 8, y(price));
  }
  const path = (end, stroke) => {
    ctx.beginPath();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.7;
    ctx.moveTo(x(samples[0]), y(samples[0].price));
    for (const sample of samples.slice(1, end)) ctx.lineTo(x(sample), y(sample.price));
    ctx.stroke();
  };
  path(samples.length, color('--pmw-line'));
  path(cursor + 1, color('--pmw-accent'));
  const sample = samples[cursor];
  ctx.beginPath();
  ctx.strokeStyle = color('--pmw-muted');
  ctx.setLineDash([3, 4]);
  ctx.moveTo(x(sample), top);
  ctx.lineTo(x(sample), bottom);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.fillStyle = color('--pmw-accent');
  ctx.arc(x(sample), y(sample.price), 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color('--pmw-muted');
  ctx.fillText(timeLabel(first, code, samples[0].timePrecision), left, height - 11);
  ctx.textAlign = 'right';
  ctx.fillText(timeLabel(samples.at(-1).at, code, samples.at(-1).timePrecision), right, height - 11);
}

export function createProMarketWorkspace({ host, api, onSelectSymbol }) {
  host.classList.add('pro-market-workspace');
  host.innerHTML = `
    <div class="pmw-grid">
      <aside class="pmw-watch" aria-label="自选列表">
        <div class="pmw-panel-heading"><h2>自选</h2><span data-field="count"></span></div>
        <div class="pmw-filters" data-field="filters" role="group" aria-label="按市场筛选自选"></div>
        <div class="pmw-watch-labels" aria-hidden="true"><span>标的</span><span>现价 / 涨跌幅</span></div>
        <div class="pmw-watch-list" data-field="watchlist"></div>
        <p class="pmw-empty" data-field="emptyWatch" hidden>这个市场暂无自选。切换到「全部」或搜索股票添加自选。</p>
      </aside>
      <section class="pmw-center" aria-label="行情工作区">
        <div class="pmw-quote">
          <div class="pmw-instrument-line">
            <div><span class="pmw-symbol" data-field="symbol"></span><h2 data-field="name"></h2></div>
            <span class="pmw-presence" role="status" data-field="presence"></span>
          </div>
          <div class="pmw-price-line"><strong data-field="price">—</strong><span data-field="change"></span><small data-field="currency"></small></div>
          <div class="pmw-feed"><span data-field="source"></span><span data-field="time"></span><span data-field="session"></span></div>
        </div>
        <div data-field="chart"></div>
        <section class="pmw-comparison" data-field="comparison" aria-label="沪深300基准对比" hidden>
          <div class="pmw-comparison-top">
            <button type="button" data-action="compare" aria-pressed="false">对照沪深300</button>
            <span data-field="compareStatus" role="status"></span>
          </div>
          <div class="pmw-relative" data-field="relative" hidden>
            <div><span>标的较昨收</span><strong data-field="relativeStock"></strong></div>
            <div><span>沪深300较昨收</span><strong data-field="relativeIndex"></strong></div>
            <div><span>相对差</span><strong data-field="relativeGap"></strong></div>
          </div>
        </section>
        <section class="pmw-replay" data-field="replay" aria-label="报价回看" hidden>
          <div class="pmw-panel-heading"><h2>报价回看</h2><button type="button" data-action="exit">返回当前行情</button></div>
          <div class="pmw-replay-reading"><strong data-field="samplePrice"></strong><span data-field="sampleTime"></span></div>
          <canvas data-field="sampleChart" role="img" aria-label="本次运行采集的报价样本"></canvas>
          <div class="pmw-replay-controls">
            <button type="button" data-action="previous" aria-label="上一条样本">‹</button>
            <input type="range" min="0" value="0" step="1" data-field="cursor" aria-label="选择回看的报价样本">
            <button type="button" data-action="next" aria-label="下一条样本">›</button>
            <span data-field="sampleCount"></span>
          </div>
          <p class="pmw-note">本次运行的报价样本，灰线表示所选样本之后的记录。</p>
        </section>
      </section>
      <aside class="pmw-context" aria-label="标的盘口与事件">
        <div class="pmw-context-tabs" role="group" aria-label="标的详情">
          <button type="button" data-action="panel" data-key="depth" aria-pressed="true">盘口</button>
          <button type="button" data-action="panel" data-key="events" aria-pressed="false">事件</button>
        </div>
        <section class="pmw-depth" data-field="depth" aria-label="盘口与成交">
          <dl class="market-metrics"></dl><div class="market-book"></div><p class="market-detail-status" role="status"></p>
        </section>
        <p class="pmw-empty" data-field="depthReplay" hidden>当前只回看报价样本。盘口随当前行情显示。</p>
        <section class="pmw-events" data-field="events" aria-label="本次运行的行情事件" hidden>
          <div class="pmw-event-tools"><button type="button" data-action="replay">回看报价</button><span data-field="storedSamples"></span></div>
          <p class="pmw-empty" data-field="noEvents">本次运行暂无行情状态变化。</p>
          <ol class="pmw-event-list" data-field="eventList"></ol>
        </section>
      </aside>
    </div>`;
  const nodes = Object.fromEntries(Array.from(host.querySelectorAll('[data-field]'), node => [node.dataset.field, node]));
  const button = action => host.querySelector(`button[data-action="${action}"]`);
  const chart = new WorkspaceChart(nodes.chart, { history: api.chartHistory, minutes: api.chartMinutes, customSeries: api.customSeries });
  nodes.chart.querySelector('h2').id = 'pro-market-chart-title';
  const details = new MarketDetails(nodes.depth, api.marketDetails);
  const rows = new Map(), feeds = new Map(), eventRecords = new Map();
  const state = { active: false, market: 'all', panel: 'depth', data: null, code: '', replay: null, eventSerial: 0 };
  let eventListRendered = null;
  let sampleCache = { code: '', samples: [], available: [] };
  const benchmark = { enabled: false, result: null, pending: false, error: false, attempted: 0 };
  const actions = new AbortController();
  chart.onDraw = paintBenchmark;

  for (const [key, label] of markets) {
    const filter = element('button', label);
    filter.type = 'button';
    filter.dataset.action = 'filter';
    filter.dataset.key = key;
    filter.setAttribute('aria-pressed', String(key === state.market));
    nodes.filters.append(filter);
  }

  function readSamples() {
    const raw = state.data.histories?.[state.code] || [];
    const { code, samples } = sampleCache;
    if (code !== state.code || raw.length !== samples.length || raw.some((sample, index) => {
      const previous = samples[index];
      return sample.at !== previous.at || sample.price !== previous.price || sample.session !== previous.session ||
        sample.receivedTime !== previous.receivedTime || sample.timePrecision !== previous.timePrecision;
    })) {
      sampleCache = { code: state.code, samples: raw, available: replayWindow(raw, state.code) };
    }
    return sampleCache.available;
  }

  function trackFeed(code, entry) {
    const feed = feedState(entry, state.data.state.settings.interval, state.data.suspended);
    const source = sourceLabel(entry);
    const previous = feeds.get(code);
    feeds.set(code, { ...feed, source });
    if (!previous) return;
    let label = '', description = '';
    if (source && previous.source && source !== previous.source) {
      label = '行情来源切换';
      description = previous.source + ' → ' + source;
    } else if (previous.tone !== feed.tone) {
      if (feed.tone === 'warning' || feed.tone === 'idle') {
        label = feed.tone === 'warning' ? '行情更新异常' : '等待新的报价';
        description = feed.detail || feed.label;
      } else if ((previous.tone === 'warning' || previous.tone === 'idle') && feed.tone === 'ready') {
        label = '收到新的报价';
        description = source;
      } else if (state.data.suspended) {
        label = '更新暂停';
        description = '系统休眠。';
      }
    }
    if (!label) return;
    const sample = state.data.histories?.[code]?.at(-1);
    addEvent(code, { at: Date.now(), label, description, sampleAt: sample?.at, samplePrice: sample?.price });
  }

  function addEvent(code, event) {
    const record = { id: ++state.eventSerial, ...event };
    eventRecords.set(code, [record, ...(eventRecords.get(code) || [])].slice(0, 16));
  }

  function recordAlert(code, hit, label, entry) {
    addEvent(code, {
      at: hit.triggeredAt, label: '提醒触发', description: label, sensitive: hit.type === 'pnl_amount',
      sampleAt: entry?.quote?.quotedAt ?? entry?.received, samplePrice: entry?.quote?.price
    });
    if (state.active && state.panel === 'events' && state.code === code) paintEvents(readSamples());
  }

  function paintWatchlist(stocks, quotes) {
    const own = new Set(stocks.map(stock => stock.code));
    for (const [code, row] of rows) {
      if (own.has(code)) continue;
      row.root.remove();
      rows.delete(code);
      feeds.delete(code);
      eventRecords.delete(code);
    }
    let count = 0;
    for (const stock of stocks) {
      const code = stock.code, market = marketForSymbol(code);
      let row = rows.get(code);
      if (!row) {
        const root = element('button', '', 'pmw-watch-row');
        root.type = 'button';
        root.dataset.action = 'select';
        root.dataset.key = code;
        row = { root, name: element('strong'), label: element('small'), price: element('span'), change: element('span') };
        root.append(row.name, row.price, row.label, row.change);
        nodes.watchlist.append(root);
        rows.set(code, row);
      }
      const { quote, error } = quotes[code] || {};
      row.root.hidden = state.market !== 'all' && state.market !== market;
      if (!row.root.hidden) count++;
      const pressed = String(state.code === code);
      if (row.root.getAttribute('aria-pressed') !== pressed) row.root.setAttribute('aria-pressed', pressed);
      const warning = feeds.get(code);
      const issue = error ? '更新失败' : !quote ? '等待报价' : warning?.tone === 'warning' ? warning.label : '';
      row.label.classList.toggle('pmw-warning', Boolean(issue));
      setText(row.name, stock.name);
      setText(row.label, issue || [displaySymbol(code), quote?.session === 'pre' ? '盘前' : quote?.session === 'post' ? '盘后' : MARKET_LABEL[market]].join(' · '));
      const title = [stock.name, displaySymbol(code), issue, '↑ ↓ 移动，回车切换'].filter(Boolean).join(' · ');
      if (row.root.title !== title) row.root.title = title;
      setText(row.price, marketPrice(quote?.price, code));
      setText(row.change, percent(quote?.changePct));
      setDirection(row.change, quote?.changePct);
    }
    setText(nodes.count, state.market === 'all' ? String(stocks.length) : `${count} / ${stocks.length}`);
    nodes.emptyWatch.hidden = count > 0;
  }

  function paintQuote(stock, entry) {
    const code = stock.code;
    const feed = feeds.get(code);
    const quote = entry?.quote;
    const presentation = quotePresentation(entry, state.data.state.settings.interval);
    setText(nodes.symbol, `${displaySymbol(code)}  ·  ${MARKET_LABEL[marketForSymbol(code)]}`);
    setText(nodes.name, stock.name);
    setMarketQuotePrice(nodes.price, entry, code, { interval: state.data.state.settings.interval, active: state.active, motion: state.data.state.settings.motion, suspended: state.data.suspended, replay: Boolean(state.replay) });
    setText(nodes.change, quote && Number.isFinite(quote.changePct) ? [Number.isFinite(quote.change) ? signed(quote.change) : '', percent(quote.changePct)].filter(Boolean).join('  ') : '');
    setDirection(nodes.change, quote?.changePct);
    setText(nodes.currency, currency(code));
    setText(nodes.presence, state.replay ? '当前报价 · ' + feed.label : entry?.error && quote ? '更新失败 · 上次报价' : feed.label);
    nodes.presence.dataset.tone = state.replay ? 'idle' : feed.tone;
    setText(nodes.source, sourceLabel(entry));
    setText(nodes.session, presentation.session);
    const zone = code.startsWith('gb_') ? ' 美东' : ' UTC+8';
    const sourceTime = Number.isFinite(quote?.quotedAt) ? '源时间 ' + timeLabel(quote.quotedAt, code, quote.timePrecision, true) + zone : '';
    const receipt = Number.isFinite(entry?.received) ? '接收 ' + timeLabel(entry.received, code, 'second', true) + zone : '';
    setText(nodes.time, sourceTime || receipt);
    nodes.time.title = [sourceTime, receipt, presentation.basis].filter(Boolean).join('\n');
  }

  function setPanel() {
    const showDepth = state.panel === 'depth';
    nodes.depth.hidden = !showDepth || Boolean(state.replay);
    nodes.depthReplay.hidden = !showDepth || !state.replay;
    nodes.events.hidden = showDepth;
    for (const item of host.querySelectorAll('[data-action="panel"], [data-action="filter"]')) {
      const active = item.dataset.action === 'panel' ? state.panel : state.market;
      item.setAttribute('aria-pressed', String(item.dataset.key === active));
    }
  }

  function paintEvents(samples) {
    const records = eventRecords.get(state.code) || [];
    const privateMode = state.data.state.settings.private;
    button('replay').disabled = samples.length < 2;
    setText(nodes.storedSamples, `${samples.length} 条样本`);
    nodes.noEvents.hidden = records.length > 0;
    const locatable = new Set(records.filter(record => samples.length > 1 && samples.some(sample => sample.at === record.sampleAt && sample.price === record.samplePrice)).map(record => record.id));
    const key = [state.code, records[0]?.id, privateMode, ...locatable].join('/');
    if (eventListRendered === key) return;
    eventListRendered = key;
    const wasFocused = nodes.eventList.contains(document.activeElement);
    const selectedEvent = document.activeElement?.dataset?.key;
    nodes.eventList.replaceChildren();
    for (const record of records) {
      const item = element('li', '', 'pmw-event');
      const time = element('time', timeLabel(record.at, state.code, 'second', true));
      time.dateTime = new Date(record.at).toISOString();
      const description = record.sensitive && privateMode ? '持仓盈亏提醒（金额已隐藏）' : record.description;
      item.append(time, element('strong', record.label), element('p', description));
      if (locatable.has(record.id)) {
        const locate = element('button', '定位对应报价');
        locate.type = 'button';
        locate.dataset.action = 'event';
        locate.dataset.key = String(record.id);
        item.append(locate);
      }
      nodes.eventList.append(item);
    }
    if (wasFocused) (nodes.eventList.querySelector(`[data-key="${selectedEvent}"]`) || button('replay')).focus({ preventScroll: true });
  }

  function paintReplay() {
    if (!state.replay) return;
    const { samples, cursor } = state.replay;
    const sample = samples[cursor];
    const code = state.code;
    const readTime = timeLabel(sample.at, code, sample.timePrecision, true) + (code.startsWith('gb_') ? ' 美东' : ' UTC+8');
    const price = marketPrice(sample.price, code) + ' ' + currency(code);
    setText(nodes.samplePrice, price);
    setText(nodes.sampleTime, (sample.receivedTime ? '本机接收 ' : '源时间 ') + readTime);
    setText(nodes.sampleCount, `${cursor + 1} / ${samples.length}`);
    nodes.cursor.max = String(samples.length - 1);
    nodes.cursor.value = String(cursor);
    nodes.cursor.setAttribute('aria-valuetext', `${cursor + 1} / ${samples.length}，${readTime}，${price}`);
    nodes.sampleChart.setAttribute('aria-label', `本次运行采集的 ${samples.length} 条报价样本，所选 ${readTime} ${price}`);
    button('previous').disabled = cursor === 0;
    button('next').disabled = cursor === samples.length - 1;
    renderSampleChart(nodes.sampleChart, samples, cursor, code);
  }

  function requestBenchmark() {
    if (benchmark.pending || Date.now() - benchmark.attempted < 60000) return;
    benchmark.attempted = Date.now();
    benchmark.pending = true;
    benchmark.error = false;
    Promise.resolve().then(() => api.chartMinutes(benchmarkCode)).then(result => {
      benchmark.result = { ...result, byMinute: new Map(result.points.map(point => [point.minute, point.price])) };
    }).catch(() => { benchmark.error = true; }).finally(() => {
      benchmark.pending = false;
      paintBenchmark();
    });
  }

  function paintBenchmark() {
    if (!state.active) return;
    nodes.comparison.hidden = Boolean(state.replay) || marketForSymbol(state.code) !== 'cn' || state.code === benchmarkCode;
    if (nodes.comparison.hidden) return;
    const enabled = benchmark.enabled && chart.period === 'minute';
    button('compare').setAttribute('aria-pressed', String(enabled));
    nodes.relative.hidden = true;
    if (!enabled) {
      setText(nodes.compareStatus, '');
      return;
    }
    if (state.data.suspended) {
      setText(nodes.compareStatus, '休眠已暂停');
      return;
    }
    const stock = chart.result;
    const point = stock?.points?.[chart.hover ?? stock.points.length - 1];
    if (!(stock?.previousClose > 0) || !point) {
      setText(nodes.compareStatus, chart.loading ? '等待标的分时…' : '标的分时或昨收暂不可用');
      return;
    }
    requestBenchmark();
    const index = benchmark.result;
    const indexPrice = index?.byMinute.get(point.minute);
    if (!index || index.date !== stock.date || !(index.previousClose > 0) || !(indexPrice > 0)) {
      setText(nodes.compareStatus, benchmark.pending ? '正在获取指数分时…' : benchmark.error ? '指数分时连接失败' : '该交易日或分钟暂无可对照的指数报价');
      return;
    }
    const stockChange = (point.price / stock.previousClose - 1) * 100;
    const indexChange = (indexPrice / index.previousClose - 1) * 100;
    const gap = stockChange - indexChange;
    setText(nodes.compareStatus, [stock.date + ' ' + minuteText(point.minute), index.source || '腾讯公开行情', benchmark.error ? '指数保留上次采样' : '可能延迟'].join(' · '));
    setText(nodes.relativeStock, percent(stockChange));
    setText(nodes.relativeIndex, percent(indexChange));
    setText(nodes.relativeGap, signed(gap) + ' 个百分点');
    setDirection(nodes.relativeStock, stockChange);
    setDirection(nodes.relativeIndex, indexChange);
    setDirection(nodes.relativeGap, gap);
    nodes.relative.hidden = false;
  }

  function update(data, active = true) {
    state.active = active;
    if (!data?.state) return;
    state.data = data;
    const { stocks, selected, settings } = data.state;
    const quotes = data.quotes || {};
    const source = data.quoteSource || {};
    const stock = stocks.find(item => item.code === selected);
    if (!stock) return;
    if (state.code !== selected) {
      state.code = selected;
      state.replay = null;
    }
    const entry = quotes[selected];
    const custom = settings.quoteSourceMode === 'custom' && (!source.markets || source.markets.includes(marketForSymbol(selected)));
    const wantChart = active && !data.suspended && !state.replay;
    const wantDepth = wantChart && state.panel === 'depth';
    if (active) {
      nodes.chart.hidden = Boolean(state.replay);
      nodes.replay.hidden = !state.replay;
      setPanel();
    }
    chart.update(selected, wantChart, custom && source.seriesConfigured ? source.seriesRevision ?? 0 : null);
    for (const item of stocks) trackFeed(item.code, quotes[item.code]);
    const ownBook = entry?.quote?.source === 'custom' && entry.quote.details?.book;
    // The inherited quote clock is not an independent depth timestamp.
    const depthEntry = ownBook && !Number.isFinite(ownBook.snapshotAt)
      ? { ...entry, quote: { ...entry.quote, details: { ...entry.quote.details, book: { ...ownBook, quotedAt: null } } } } : entry;
    details.update(selected, wantDepth, { entry: depthEntry, custom, source: source.name, interval: settings.interval });
    if (!active) {
      setMarketQuotePrice(nodes.price, entry, selected, { active: false });
      return;
    }
    paintWatchlist(stocks, quotes);
    paintQuote(stock, entry);
    if (state.panel === 'events') paintEvents(readSamples());
    if (state.replay) paintReplay();
    paintBenchmark();
  }

  function setCursor(value) {
    if (!state.replay) return;
    state.replay.cursor = Math.max(0, Math.min(value, state.replay.samples.length - 1));
    paintReplay();
  }

  nodes.watchlist.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return;
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const visible = Array.from(nodes.watchlist.querySelectorAll('button:not([hidden])'));
    const i = visible.indexOf(event.target);
    if (i < 0) return;
    event.preventDefault();
    const last = visible.length - 1;
    const next = { ArrowDown: Math.min(last, i + 1), ArrowUp: Math.max(0, i - 1), Home: 0, End: last };
    visible[next[event.key]].focus();
  });

  host.addEventListener('click', event => {
    const control = event.target.closest('[data-action]');
    if (!control || !state.active || !state.data) return;
    const { action, key } = control.dataset;
    if (action === 'select') {
      onSelectSymbol(key);
      return;
    }
    if (action === 'filter') state.market = key;
    else if (action === 'panel') state.panel = key;
    else if (action === 'compare') {
      benchmark.enabled = chart.period !== 'minute' || !benchmark.enabled;
      if (chart.period !== 'minute') nodes.chart.querySelector('[data-period="minute"]').click();
    }
    else if (action === 'exit') {
      const trigger = state.replay?.trigger;
      state.replay = null;
      update(state.data, state.active);
      const restore = trigger?.isConnected ? trigger : trigger?.dataset.key && nodes.eventList.querySelector(`[data-key="${trigger.dataset.key}"]`);
      (restore?.isConnected && !restore.disabled ? restore : button('replay')).focus({ preventScroll: true });
      return;
    } else if (action === 'previous' || action === 'next') {
      if (!state.replay) return;
      setCursor(state.replay.cursor + (action === 'next' ? 1 : -1));
      if (control.disabled) nodes.cursor.focus({ preventScroll: true });
      return;
    } else if (action === 'event' || action === 'replay') {
      const samples = readSamples();
      if (samples.length < 2) return;
      const record = action === 'event' ? eventRecords.get(state.code)?.find(item => String(item.id) === key) : null;
      const cursor = record ? samples.findIndex(sample => sample.at === record.sampleAt && sample.price === record.samplePrice) : samples.length - 1;
      if (cursor < 0) return;
      state.replay = { samples: [...samples], cursor, trigger: control };
      update(state.data, state.active);
      nodes.cursor.focus();
      return;
    } else return;
    update(state.data, state.active);
  }, { signal: actions.signal });
  nodes.cursor.addEventListener('input', () => setCursor(nodes.cursor.valueAsNumber), { signal: actions.signal });
  const redraw = () => { if (state.active && state.replay) paintReplay(); };
  const resize = new ResizeObserver(redraw);
  resize.observe(nodes.sampleChart);
  const theme = new MutationObserver(redraw);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });

  function destroy() {
    state.active = false;
    chart.closeFocus();
    actions.abort();
    resize.disconnect();
    theme.disconnect();
    chart.resize?.disconnect();
    chart.theme.disconnect();
    chart.active = false;
    ++chart.epoch;
    details.resource.active = false;
    host.replaceChildren();
    host.classList.remove('pro-market-workspace');
  }

  return { update, recordAlert, destroy };
}
