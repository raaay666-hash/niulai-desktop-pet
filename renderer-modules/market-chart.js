import { chartPeriods, loadChart, movingAverage, chartChange, compactVolume } from '../niulai-android/web/market-chart-data.mjs';
import { drawMinuteChart, minuteText } from './market-minutes.js';
import { drawCandles } from './market-candles.js';
import { drawChartNavigator } from './market-chart-navigator.js';
import { levelPanel, levelScope, MarketLevels } from './market-levels.js';
import { fmt, marketPrice as price, setText, setAttributeValue, tone } from './desktop-ui.js';

const percent = value => Number.isFinite(value) ? (value > 0 ? '+' : '') + value.toFixed(2) + '%' : '—';
const periods = { minute: '分时', ...chartPeriods };
const averageLengths = [5, 10, 20];
const candleFields = { date: '日期', open: '开', high: '高', low: '低', close: '收', change: '涨跌', volume: '成交量' };
const minuteFields = { date: '交易日', time: '时间', close: '价格', change: '较昨收', previous: '昨收', volume: '分时量' };
const volume = (value, unit) => Number.isFinite(value) ? compactVolume(value) + unit : '—';
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const minBars = 20, maxBars = 160;

export class MarketChart {
  constructor(root, { history, minutes, customSeries }) {
    this.root = root;
    this.history = history;
    this.minutes = minutes;
    this.customSeries = customSeries;
    this.period = 'day';
    this.basis = 'adjusted';
    this.code = '';
    this.epoch = 0;
    this.count = 60;
    this.offset = 0;
    this.hover = null;
    this.cursorY = null;
    this.scaleMode = 'linear';
    this.cache = new Map();
    this.hiddenAverages = new Set();
    this.showVolume = true;
    this.measureMode = false;
    root.classList.add('market-chart');
    root.innerHTML = `
      <div class="market-chart-heading">
        <h2 id="market-chart-title" tabindex="-1">行情走势</h2>
        <div class="market-periods" role="group" aria-label="行情周期">${Object.entries(periods).map(([key, label]) => `<button type="button" data-period="${key}" aria-pressed="${key === 'day'}">${label}</button>`).join('')}</div>
        <div class="market-chart-actions" role="group" aria-label="图表工具">
          <button type="button" data-chart-tool="measure" aria-pressed="false" title="测量两根 K 线之间的变化">测量区间</button>
          <button type="button" data-chart-tool="levels" aria-expanded="false" title="标记并保存价格水平">价位线</button>
          <button type="button" data-chart-tool="volume" aria-pressed="true" title="显示成交量">成交量</button>
          <button type="button" data-chart-tool="focus" aria-pressed="false" title="进入图表专注视图">专注</button>
        </div>
      </div>
      <div class="market-stage">
        <div class="market-chart-legend">
          <div class="market-chart-readout">
            <div class="market-chart-stats" aria-live="off"></div>
            <div class="market-ma" role="group" aria-label="移动平均线">${averageLengths.map((length, i) => `<button type="button" class="market-ma-${i}" data-average="${length}" aria-pressed="true" aria-label="${length} 周期移动平均线"><i aria-hidden="true"></i><span>MA${length}</span> <b>—</b></button>`).join('')}</div>
          </div>
          <div class="market-scale-control" hidden>
            <div class="market-scale-options">
              <select data-price-scale aria-label="价格轴刻度">
                <option value="linear">价格</option><option value="percent">涨跌幅</option><option value="log">对数</option>
              </select>
              <span class="market-scale-context"></span>
            </div>
            <span class="market-cursor-price" aria-live="off"><span data-cursor-kind>光标价</span> <b data-cursor-price>—</b></span>
          </div>
        </div>
        <div class="market-plot">
          <canvas tabindex="0" role="img" aria-label="股票 K 线和成交量，左右方向键查看，Home 和 End 跳至首尾"></canvas>
          <div class="market-chart-empty" role="status"></div>
          ${levelPanel}
          <div class="market-measure" hidden>
            <div class="market-measure-head"><span class="market-measure-status" role="status"></span><button type="button" data-chart-tool="reset-measure" hidden>清除</button></div>
            <div class="market-measure-values" hidden>
              <span><small>价差</small><b data-measure="change">—</b></span>
              <span><small>区间涨跌</small><b data-measure="percent">—</b></span>
              <span><small>根数</small><b data-measure="bars">—</b></span>
              <span><small>累计成交量</small><b data-measure="volume">—</b></span>
            </div>
          </div>
        </div>
      </div>
      <div class="market-chart-range">
        <div class="market-navigator">
          <canvas data-navigator aria-hidden="true" title="点击跳转、拖动选区或拉伸两端"></canvas>
          <input type="range" min="0" max="0" value="0" step="1" aria-label="浏览历史 K 线区间">
        </div>
        <span class="market-range-count"></span>
      </div>
      <div class="market-chart-toolbar">
        <div class="market-chart-caption"><span class="market-chart-basis"></span><p class="market-chart-source" role="status"></p></div>
        <div class="market-chart-controls" role="group" aria-label="图表设置">
          <select class="market-adjustment" aria-label="K 线复权方式"><option value="adjusted">前复权</option><option value="raw">不复权</option></select>
          <button type="button" data-zoom="out" aria-label="缩小 K 线" title="缩小 K 线。也可按住 Ctrl 或 ⌘ 在图上滚动">−</button>
          <button type="button" data-zoom="in" aria-label="放大 K 线" title="放大 K 线。也可按住 Ctrl 或 ⌘ 在图上滚动">＋</button>
          <button type="button" class="market-latest" aria-label="回到最新 K 线">最近</button>
          <button type="button" class="market-retry" aria-label="刷新走势">刷新</button>
        </div>
      </div>`;
    this.canvas = root.querySelector('canvas');
    this.status = root.querySelector('.market-chart-source');
    this.empty = root.querySelector('.market-chart-empty');
    this.range = root.querySelector('.market-chart-range input');
    this.rangeCount = root.querySelector('.market-range-count');
    this.navigator = root.querySelector('[data-navigator]');
    this.stats = root.querySelector('.market-chart-stats');
    this.ma = root.querySelector('.market-ma');
    this.scaleControl = root.querySelector('.market-scale-control');
    this.scaleSelect = root.querySelector('[data-price-scale]');
    this.scaleContext = root.querySelector('.market-scale-context');
    this.cursorKind = root.querySelector('[data-cursor-kind]');
    this.cursorPrice = root.querySelector('[data-cursor-price]');
    this.scaleSelect.onchange = () => { this.scaleMode = this.scaleSelect.value; this.draw(); };
    this.adjustment = root.querySelector('.market-adjustment');
    this.measurePanel = root.querySelector('.market-measure');
    this.measureStatus = root.querySelector('.market-measure-status');
    this.measureValues = root.querySelector('.market-measure-values');
    this.tools = Object.create(null);
    for (const button of root.querySelectorAll('[data-chart-tool]')) this.tools[button.dataset.chartTool] = button;
    this.levels = new MarketLevels(root, this.canvas, this.tools.levels, () => {
      this.endPan();
      this.endNavigator();
      this.measureMode = false;
      this.measurement = null;
      this.draw();
    }, () => this.draw());
    this.tools.measure.onclick = () => {
      this.measureMode = !this.measureMode;
      this.measurement = null;
      if (this.measureMode) {
        this.levels.close(false);
        this.canvas.focus({ preventScroll: true });
      }
      this.draw();
    };
    this.tools.volume.onclick = () => { this.showVolume = !this.showVolume; this.draw(); };
    this.tools.focus.hidden = typeof HTMLDialogElement === 'undefined' || typeof HTMLDialogElement.prototype.showModal !== 'function';
    this.tools.focus.onclick = () => this.toggleFocus();
    this.tools['reset-measure'].onclick = () => {
      this.measurement = null;
      this.draw();
      this.canvas.focus({ preventScroll: true });
    };
    this.averageButtons = [...this.ma.querySelectorAll('[data-average]')];
    for (const [index, button] of this.averageButtons.entries()) {
      button.onclick = () => {
        const length = averageLengths[index];
        if (!this.hiddenAverages.delete(length)) this.hiddenAverages.add(length);
        this.draw();
      };
    }
    this.adjustment.onchange = () => {
      this.basis = this.adjustment.value;
      this.hover = null;
      this.measurement = null;
      this.levels.reset();
      this.load();
    };
    root.querySelectorAll('[data-period]').forEach(button => button.onclick = () => {
      this.endPan();
      this.endNavigator();
      this.period = button.dataset.period;
      this.offset = 0;
      this.hover = null;
      this.cursorY = null;
      this.measurement = null;
      if (this.period === 'minute') this.measureMode = false;
      this.load();
    });
    root.querySelector('.market-retry').onclick = () => this.load(true);
    root.querySelector('.market-latest').onclick = () => { this.offset = 0; this.hover = null; this.draw(); };
    root.querySelectorAll('[data-zoom]').forEach(button => button.onclick = () => {
      this.zoom((this.geometry?.size || this.count) + (button.dataset.zoom === 'in' ? -20 : 20));
    });
    this.range.oninput = () => { this.offset = Number(this.range.max) - Number(this.range.value); this.hover = null; this.draw(); };
    this.navigator.addEventListener('pointerdown', event => this.startNavigator(event));
    this.navigator.addEventListener('pointermove', event => this.moveNavigator(event));
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      this.navigator.addEventListener(name, event => this.endNavigator(event));
    }
    this.canvas.addEventListener('pointermove', event => this.move(event));
    this.canvas.addEventListener('pointerdown', event => this.beginPan(event));
    this.canvas.addEventListener('wheel', event => this.wheel(event), { passive: false });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      this.canvas.addEventListener(name, event => this.endPan(event));
    }
    this.canvas.addEventListener('pointerleave', event => {
      if (!this.pan && event.pointerType !== 'touch') this.clearHover();
    });
    this.canvas.addEventListener('keydown', event => this.key(event));
    root.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || this.levels.panel.hidden ||
        !(this.levels.picking || this.levels.panel.contains(event.target) || event.target === this.canvas)) return;
      event.preventDefault();
      event.stopPropagation();
      if (this.levels.picking) this.levels.cancelPick();
      else this.levels.close();
    }, true);
    if (typeof ResizeObserver === 'function') {
      this.resize = new ResizeObserver(() => this.draw());
      this.resize.observe(root);
    } else {
      window.addEventListener('resize', () => this.draw());
    }
    this.theme = new MutationObserver(() => this.draw());
    this.theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });
  }

  update(code, active = true, source = null) {
    const changed = this.code !== code || this.source !== source;
    const resumed = active && !this.active;
    this.active = active;
    if (!active || changed) { this.endPan(); this.endNavigator(); }
    if (!active) this.levels.context(null, false, this.period === 'minute');
    if (!active && this.focusDialog?.open) this.focusDialog.close();
    if (changed) {
      this.code = code;
      this.source = source;
      this.result = null;
      this.loading = false;
      this.offset = 0;
      this.hover = null;
      this.measurement = null;
      this.levels.reset();
      this.lastAttempt = 0;
      ++this.epoch;
    }
    if (!active) return;
    if (changed || !this.loading && (resumed || Date.now() - (this.lastAttempt || 0) >= 60000)) this.load();
  }

  async load(force = false) {
    const ticket = ++this.epoch;
    const { code, period, basis, source } = this;
    const isMinute = period === 'minute';
    const key = [code, period, isMinute ? '' : basis, source].join(',');
    if (!code || !this.active) return;
    this.lastAttempt = Date.now();
    this.result = this.cache.get(key) || null;
    this.loading = force || !this.result || Date.now() - this.result.received >= 60000;
    this.error = '';
    this.draw();
    if (!this.loading) return;
    try {
      const custom = source === null ? null : await this.customSeries(code, period, isMinute || basis === 'raw' ? 'raw' : 'qfq');
      if (ticket !== this.epoch) return;
      const result = custom && !custom.fallbackFrom ? { ...custom, received: Date.now() } : isMinute
        ? { ...await this.minutes(code), received: Date.now() }
        : await loadChart(value => this.history(value + (basis === 'raw' ? ',raw' : '')), code, period);
      if (!isMinute && basis === 'raw' && result.adjusted) throw new Error('行情源未返回不复权数据');
      if (ticket !== this.epoch) return;
      if (custom?.fallbackFrom) result.fallbackFrom = custom.fallbackFrom;
      this.cache.delete(key);
      this.cache.set(key, result);
      if (this.cache.size > 40) this.cache.delete(this.cache.keys().next().value);
      this.result = result;
    } catch (error) {
      if (ticket !== this.epoch) return;
      this.error = String(error.message || '历史行情连接失败').replace(/^Error invoking remote method '[^']+': Error: /, '');
      if (error instanceof SyntaxError || /not valid JSON|Unexpected token|JSON Parse error/i.test(this.error)) {
        this.error = '行情源返回的数据格式异常';
      } else if (/ERR_|ECONN|ETIMEDOUT|ENOTFOUND|fetch failed/i.test(this.error)) {
        this.error = '暂时无法连接行情源，请检查网络';
      }
    } finally {
      if (ticket === this.epoch) { this.loading = false; this.draw(); }
    }
  }

  point(event) {
    if (!this.geometry) return;
    const { left, top, width, height } = this.canvas.getBoundingClientRect();
    if (!(width > 0 && height > 0)) return;
    const x = (event.clientX - left) * this.geometry.width / width;
    const next = this.geometry.nearest(x);
    const pointerY = this.period === 'minute' ? null : Math.round((event.clientY - top) * this.canvas.clientHeight / height);
    if (next === this.hover && pointerY === this.cursorY) return;
    this.hover = next;
    this.cursorY = pointerY;
    this.previewMeasurement(next);
    this.draw();
  }

  beginPan(event) {
    if (!event.isPrimary || event.button !== 0 || !this.geometry) return;
    this.canvas.focus({ preventScroll: true });
    const { left, top, width, height } = this.canvas.getBoundingClientRect();
    if (!(width > 0 && height > 0)) return;
    const x = (event.clientX - left) * this.geometry.width / width;
    this.point(event);
    if (this.levels.picking) {
      const y = Math.round((event.clientY - top) * this.canvas.clientHeight / height);
      if (this.geometry?.insidePrice(x, y) && this.geometry.cursorFromPointer) {
        event.preventDefault();
        const { cursorPrice, bottom, priceAt } = this.geometry;
        const pointerStep = Math.abs(priceAt(y < bottom ? y + 1 : y - 1) - cursorPrice);
        this.levels.pickPrice(cursorPrice, pointerStep);
      }
      return;
    }
    if (this.measureMode) {
      this.markMeasurement(this.hover);
      return;
    }
    if (this.period === 'minute' || !this.geometry?.step || this.range.disabled) return;
    if (x < this.geometry.left || x > this.geometry.right) return;
    this.pan = {
      id: event.pointerId, x: event.clientX, y: event.clientY, offset: this.offset,
      step: this.geometry.step * width / this.geometry.width, dragging: false
    };
    this.canvas.setPointerCapture(event.pointerId);
  }

  move(event) {
    const pan = this.pan;
    if (!pan) { this.point(event); return; }
    if (pan.id !== event.pointerId) return;
    const delta = event.clientX - pan.x;
    if (!pan.dragging) {
      if (Math.abs(delta) < 5 || Math.abs(delta) < Math.abs(event.clientY - pan.y)) return;
      pan.dragging = true;
      this.canvas.dataset.panning = 'true';
    }
    const offset = Math.max(0, Math.min(Number(this.range.max), pan.offset + Math.round(delta / pan.step)));
    if (offset === this.offset && this.hover === null) return;
    this.offset = offset;
    this.hover = null;
    this.draw();
  }

  endPan(event) {
    if (!this.pan || event && event.pointerId !== this.pan.id) return;
    const { id } = this.pan;
    this.pan = null;
    delete this.canvas.dataset.panning;
    if (this.canvas.hasPointerCapture(id)) this.canvas.releasePointerCapture(id);
  }

  clearHover() {
    if (this.hover === null) return;
    this.hover = null;
    this.cursorY = null;
    this.draw();
  }

  zoom(count, anchor = null, fraction = null) {
    const bars = this.result?.bars;
    if (!bars?.length || !this.geometry?.size) return;
    const nextCount = clamp(count, minBars, Math.max(minBars, Math.min(maxBars, bars.length)));
    if (this.count === nextCount) return;
    const size = Math.min(nextCount, bars.length);
    this.count = nextCount;
    if (anchor !== null) {
      const start = clamp(Math.round(anchor + .5 - fraction * size), 0, bars.length - size);
      this.offset = bars.length - start - size;
      this.hover = anchor;
    } else this.hover = null;
    this.draw();
  }

  wheel(event) {
    if ((!event.ctrlKey && !event.metaKey) || this.period === 'minute' || !event.deltaY || !this.geometry?.step) return;
    event.preventDefault();
    const { left, top, width, height } = this.canvas.getBoundingClientRect();
    if (!width || !height) return;
    const geometry = this.geometry;
    const x = (event.clientX - left) * geometry.width / width;
    const anchor = geometry.nearest(x);
    const fraction = (anchor + .5 - geometry.start) / geometry.size;
    this.cursorY = Math.round((event.clientY - top) * this.canvas.clientHeight / height);
    const step = Math.max(4, Math.round(geometry.size * .16));
    this.zoom(geometry.size + (event.deltaY > 0 ? step : -step), anchor, fraction);
  }

  navigatorPointer(event) {
    const bounds = this.navigator.getBoundingClientRect();
    return (event.clientX - bounds.left) * this.navigatorGeometry.width / bounds.width;
  }

  startNavigator(event) {
    const geometry = this.navigatorGeometry;
    const total = this.result?.bars?.length || 0;
    if (!geometry || !event.isPrimary || event.button !== 0 || total <= minBars) return;
    const x = this.navigatorPointer(event);
    const index = geometry.valueAt(x);
    const distanceLeft = Math.abs(x - geometry.windowLeft), distanceRight = Math.abs(x - geometry.windowRight);
    const edge = Math.min(distanceLeft, distanceRight) <= 7;
    const kind = edge ? (distanceLeft <= distanceRight ? 'start' : 'end') : 'move';
    const inside = x >= geometry.windowLeft && x <= geometry.windowRight;
    const span = geometry.end - geometry.start;
    const grip = inside ? index - geometry.start : span / 2;
    this.navigatorDrag = { id: event.pointerId, kind, grip, span, start: geometry.start, end: geometry.end };
    this.navigator.setPointerCapture(event.pointerId);
    this.navigator.dataset.dragging = 'true';
    if (!edge && !inside) this.moveNavigator(event);
  }

  moveNavigator(event) {
    const drag = this.navigatorDrag;
    if (!drag || drag.id !== event.pointerId || !this.navigatorGeometry) return;
    const total = this.result.bars.length;
    const index = this.navigatorGeometry.valueAt(this.navigatorPointer(event));
    let { start, end } = drag;
    if (drag.kind === 'start') start = clamp(Math.round(index), Math.max(0, end - maxBars), end - minBars);
    else if (drag.kind === 'end') end = clamp(Math.round(index), start + minBars, Math.min(total, start + maxBars));
    else {
      start = clamp(Math.round(index - drag.grip), 0, total - drag.span);
      end = start + drag.span;
    }
    if (end - start === this.count && total - end === this.offset) return;
    this.count = end - start;
    this.offset = total - end;
    this.hover = null;
    this.draw();
  }

  endNavigator(event) {
    const drag = this.navigatorDrag;
    if (!drag || event && event.pointerId !== drag.id) return;
    this.navigatorDrag = null;
    delete this.navigator.dataset.dragging;
    if (this.navigator.hasPointerCapture(drag.id)) this.navigator.releasePointerCapture(drag.id);
  }

  markMeasurement(index) {
    const day = this.result?.bars?.[index]?.date;
    if (!day) return;
    const previous = this.measurement;
    this.measurement = previous && !previous.locked
      ? { anchor: previous.anchor, end: day, locked: true } : { anchor: day, end: day, locked: false };
    this.draw();
  }

  previewMeasurement(index) {
    const day = this.result?.bars?.[index]?.date;
    if (day && this.measurement && !this.measurement.locked) this.measurement.end = day;
  }

  toggleFocus() {
    if (this.focusDialog) { this.closeFocus(); return; }
    this.endPan();
    this.endNavigator();
    const dialog = document.createElement('dialog');
    dialog.className = 'market-chart-focus-dialog';
    dialog.setAttribute('aria-label', '行情图表专注视图');
    const marker = document.createComment('market chart location');
    this.root.before(marker);
    this.focusMarker = marker;
    this.focusDialog = dialog;
    this.root.dataset.focus = 'true';
    document.body.append(dialog);
    dialog.append(this.root);
    dialog.addEventListener('close', () => {
      if (this.focusDialog === dialog) this.closeFocus();
    });
    dialog.showModal();
    this.tools.focus.focus({ preventScroll: true });
    this.draw();
  }

  closeFocus() {
    const dialog = this.focusDialog;
    if (!dialog) return;
    this.focusDialog = null;
    if (dialog.open) dialog.close();
    delete this.root.dataset.focus;
    this.focusMarker.replaceWith(this.root);
    this.focusMarker = null;
    dialog.remove();
    this.tools.focus.focus({ preventScroll: true });
    this.draw();
  }

  key(event) {
    if (this.levels.picking && event.key === 'Enter') {
      event.preventDefault();
      if (!this.geometry) return;
      const { start, size } = this.geometry;
      const index = clamp(this.hover ?? start + size - 1, start, start + size - 1);
      this.levels.pickPrice(this.result.bars[index].close);
      return;
    }
    if (this.measureMode && event.key === 'Escape') {
      event.preventDefault();
      this.measureMode = false;
      this.measurement = null;
      this.hover = null;
      this.draw();
      return;
    }
    if (this.measureMode && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      if (this.geometry) this.markMeasurement(this.hover ?? this.geometry.start + this.geometry.size - 1);
      return;
    }
    if (event.key === 'Escape' && this.focusDialog?.open) return;
    if (event.key === 'Escape' && this.hover !== null) {
      event.preventDefault();
      this.clearHover();
      return;
    }
    const bars = this.result?.bars || this.result?.points;
    if (!bars?.length || !this.geometry || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    let index = this.hover ?? bars.length - this.offset - 1;
    if (event.key === 'Home') index = 0;
    else if (event.key === 'End') index = bars.length - 1;
    else index += event.key === 'ArrowLeft' ? -1 : 1;
    this.hover = Math.max(0, Math.min(bars.length - 1, index));
    this.cursorY = null;
    this.previewMeasurement(this.hover);
    if (this.period !== 'minute') {
      if (this.hover < this.geometry.start) this.offset = bars.length - this.count - this.hover;
      if (this.hover >= this.geometry.start + this.geometry.size) this.offset = bars.length - this.hover - 1;
    }
    this.draw();
  }

  paintMeasurement(bars) {
    this.measurePanel.hidden = !this.measureMode;
    if (!this.measureMode) return null;
    const selection = this.measurement;
    const anchor = selection ? bars.findIndex(bar => bar.date === selection.anchor) : -1;
    const end = selection ? bars.findIndex(bar => bar.date === selection.end) : -1;
    const visible = anchor >= 0 && end >= 0;
    this.measureValues.hidden = this.tools['reset-measure'].hidden = !visible;
    if (!visible) {
      this.measurement = null;
      setText(this.measureStatus, '在图上选起点，或按回车取当前 K 线');
      return null;
    }
    const from = bars[anchor], to = bars[end];
    setText(this.measureStatus, selection.locked ? from.date + ' → ' + to.date : from.date + ' 起 · 选择终点');
    const difference = to.close - from.close;
    const change = from.close ? difference / Math.abs(from.close) * 100 : null;
    const start = Math.min(anchor, end), finish = Math.max(anchor, end);
    const range = bars.slice(start, finish + 1);
    const quantity = range.every(bar => Number.isFinite(bar.volume)) ? range.reduce((sum, bar) => sum + bar.volume, 0) : null;
    const metrics = {
      change: (difference > 0 ? '+' : difference < 0 ? '−' : '') + price(Math.abs(difference), this.code),
      percent: percent(change),
      bars: range.length + ' 根',
      volume: volume(quantity, this.result.volumeUnit)
    };
    for (const value of this.measureValues.querySelectorAll('[data-measure]')) {
      const key = value.dataset.measure;
      setText(value, metrics[key]);
      if (key === 'change' || key === 'percent') setAttributeValue(value, 'data-tone', tone(difference));
    }
    return { anchor, end };
  }

  paintNavigator(bars, start, end, color) {
    const palette = ['--chart-axis', '--chart-volume-fill', '--chart-selection', '--chart-navigator-line',
      '--chart-navigator-outside', '--chart-badge', '--blue'];
    const key = [bars, start, end, this.navigator.clientWidth, this.navigator.clientHeight,
      window.devicePixelRatio, ...palette.map(color)];
    if (key.every((value, index) => value === this.navigatorKey?.[index])) return;
    this.navigatorKey = key;
    this.navigatorGeometry = drawChartNavigator(this.navigator, bars, start, end, color);
  }

  placeMeasurement(bars, selection) {
    const { width, top, bottom, right, start, size, nearest, priceY } = this.geometry;
    const panel = this.measurePanel;
    const leftSide = selection && selection.anchor >= start + size / 2;
    setAttributeValue(panel, 'data-side', leftSide ? 'left' : 'right');
    const gutter = Math.ceil(width - right + 8);
    panel.style.setProperty('--chart-plot-gutter', gutter + 'px');
    const topEdge = top + 8;
    let position = topEdge;
    if (selection) {
      const height = panel.offsetHeight;
      const left = leftSide ? 9 : width - gutter - 7 - panel.offsetWidth;
      const first = nearest(left), last = nearest(left + panel.offsetWidth);
      const bottomEdge = bottom - height - 8;
      if (bottomEdge > topEdge) {
        let upperOverlap = 0, lowerOverlap = 0;
        for (let index = first; index <= last; index++) {
          const high = priceY(bars[index].high), low = priceY(bars[index].low);
          upperOverlap += Math.max(0, Math.min(low, topEdge + height) - Math.max(high, topEdge));
          lowerOverlap += Math.max(0, Math.min(low, bottomEdge + height) - Math.max(high, bottomEdge));
        }
        if (upperOverlap > lowerOverlap + 4) position = bottomEdge;
      }
    }
    panel.style.setProperty('--chart-measure-top', Math.round(position) + 'px');
  }

  draw() {
    const isMinute = this.period === 'minute';
    const bars = this.result?.bars || [];
    const ready = isMinute ? Boolean(this.result?.points?.length) : bars.length > 0;
    const scope = this.active && ready && !isMinute ? levelScope(this.code, this.result) : null;
    this.levels.context(scope, this.active, isMinute);
    setAttributeValue(this.root, 'aria-busy', String(Boolean(this.loading)));
    setAttributeValue(this.root, 'data-chart-period', this.period);
    for (const button of this.root.querySelectorAll('.market-periods button')) setAttributeValue(button, 'aria-pressed', String(button.dataset.period === this.period));
    this.tools.measure.hidden = isMinute;
    this.tools.measure.disabled = !ready;
    this.tools.volume.disabled = !ready;
    setAttributeValue(this.tools.measure, 'aria-pressed', String(this.measureMode));
    setAttributeValue(this.tools.volume, 'aria-pressed', String(this.showVolume));
    setAttributeValue(this.tools.volume, 'title', this.showVolume ? '隐藏成交量' : '显示成交量');
    setAttributeValue(this.tools.focus, 'aria-pressed', String(Boolean(this.focusDialog)));
    setText(this.tools.focus, this.focusDialog ? '退出专注' : '专注');
    setAttributeValue(this.tools.focus, 'title', this.focusDialog ? '退出图表专注视图' : '进入图表专注视图');
    if (this.measureMode) this.canvas.dataset.measuring = 'true';
    else delete this.canvas.dataset.measuring;
    const measurement = this.paintMeasurement(bars);
    this.root.querySelector('.market-retry').disabled = Boolean(this.loading);
    const basis = isMinute ? '常规分时' : this.result?.adjusted ? '前复权' : this.basis === 'raw' ? '不复权' : '不复权（源未提供前复权）';
    setText(this.root.querySelector('.market-chart-basis'), ready ? basis + ' · 成交量/' + this.result.volumeUnit : '');
    this.empty.hidden = ready;
    setText(this.empty, this.loading ? '正在获取走势…' : this.error || '暂无走势');
    const zone = this.code.startsWith('gb_') ? '美东时间' : this.code.startsWith('rt_hk') ? '香港时间' : '北京时间';
    const latest = isMinute && ready ? this.result.date + ' ' + minuteText(this.result.points[this.result.points.length - 1].minute) + ' ' + zone : bars[bars.length - 1]?.date;
    const source = this.result?.source || '腾讯公开行情';
    const status = ready ? [source, this.result.fallbackFrom ? '自有源回退' : '', '数据截至 ' + latest, '可能延迟'].filter(Boolean).join(' · ') : '';
    setText(this.status, [status, this.loading ? '正在更新…' : this.error ? this.error + (ready ? ' · 保留上次数据' : ' · 点击刷新重试') : ''].filter(Boolean).join(' · '));
    this.offset = Math.max(0, Math.min(Math.max(0, bars.length - this.count), this.offset));
    this.range.max = String(Math.max(0, bars.length - this.count));
    this.range.value = String(Number(this.range.max) - this.offset);
    this.range.disabled = !ready || bars.length <= this.count;
    setText(this.rangeCount, bars.length ? '显示 ' + Math.min(this.count, bars.length) + ' / ' + bars.length + ' 根' : '');
    this.root.querySelector('[data-zoom="in"]').disabled = !ready || Math.min(this.count, bars.length) <= minBars;
    this.root.querySelector('[data-zoom="out"]').disabled = !ready || this.count >= Math.min(maxBars, bars.length);
    this.root.querySelector('.market-latest').disabled = !ready || this.offset === 0;
    this.root.querySelector('.market-chart-range').hidden = isMinute || !ready;
    this.adjustment.hidden = isMinute;
    for (const button of this.root.querySelectorAll('[data-zoom], .market-latest')) button.hidden = isMinute;
    const width = this.canvas.clientWidth;
    if (!width) return;
    const height = this.canvas.clientHeight, ratio = Math.min(devicePixelRatio || 1, 3);
    const backingWidth = Math.round(width * ratio), backingHeight = Math.round(height * ratio);
    if (this.canvas.width !== backingWidth) this.canvas.width = backingWidth;
    if (this.canvas.height !== backingHeight) this.canvas.height = backingHeight;
    const ctx = this.canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    this.geometry = null;
    this.stats.hidden = !ready;
    this.ma.hidden = isMinute || !ready;
    this.scaleControl.hidden = isMinute || !ready;
    if (isMinute || !ready) this.root.removeAttribute('data-scale-mode');
    if (!ready) {
      this.navigatorKey = this.navigatorGeometry = null;
      if (this.statCells) { this.stats.replaceChildren(); this.statCells = null; }
      this.canvas.setAttribute('aria-label', '暂无' + periods[this.period] + '数据');
      return;
    }
    const style = getComputedStyle(this.root);
    const color = name => style.getPropertyValue(name).trim();
    if (isMinute) {
      const result = this.result;
      const index = Math.max(0, Math.min(this.hover ?? result.points.length - 1, result.points.length - 1));
      const point = result.points[index], timestamp = minuteText(point.minute);
      const change = result.previousClose ? (point.price / result.previousClose - 1) * 100 : null;
      this.paintStats(minuteFields, [result.date, timestamp, price(point.price, this.code), percent(change), price(result.previousClose, this.code), volume(point.volume, result.volumeUnit)], change);
      this.geometry = drawMinuteChart(ctx, width, height, result, this.hover === null ? null : index, color, this.showVolume);
      this.canvas.setAttribute('aria-label', `${this.code} 分时，${result.date} ${timestamp}，价格 ${price(point.price, this.code)}，较昨收 ${percent(change)}。左右方向键查看，Home 和 End 跳至首尾`);
      return;
    }
    const end = bars.length - this.offset, start = Math.max(0, end - this.count);
    const selected = Math.max(start, Math.min(end - 1, this.hover ?? end - 1));
    const bar = bars[selected];
    const change = chartChange(bars, selected);
    this.paintStats(candleFields, [
      bar.date, price(bar.open, this.code), price(bar.high, this.code), price(bar.low, this.code),
      price(bar.close, this.code), percent(change), volume(bar.volume, this.result.volumeUnit)
    ], change);
    setAttributeValue(this.range, 'aria-valuetext', bars[start].date + ' 至 ' + bars[end - 1].date);
    if (this.averageBars !== bars) {
      this.averageBars = bars;
      this.averages = averageLengths.map(length => bars.map((_bar, index) => movingAverage(bars, index, length)));
    }
    const averages = this.averages.map((values, index) => {
      const button = this.averageButtons[index];
      const enabled = !this.hiddenAverages.has(averageLengths[index]);
      const current = price(values[selected], this.code);
      setAttributeValue(button, 'aria-pressed', String(enabled));
      setAttributeValue(button, 'title', 'MA' + averageLengths[index] + ' ' + current);
      setAttributeValue(button, 'aria-description', '当前读数 ' + current);
      setText(button.querySelector('b'), current);
      return enabled ? values : [];
    });
    const reference = bars[start];
    const canPercent = Number.isFinite(reference.close) && reference.close > 0;
    const canLog = bars.slice(start, end).every(candle => candle.low > 0)
      && averages.every(series => series.slice(start, end).every(value => value === null || value > 0));
    this.scaleSelect.options[1].disabled = !canPercent;
    this.scaleSelect.options[2].disabled = !canLog;
    const disabledScales = [];
    if (!canPercent) disabledScales.push('涨跌幅需要正数基准价');
    if (!canLog) disabledScales.push('对数刻度只支持正价格');
    setAttributeValue(this.scaleSelect, 'title', disabledScales.join(' · ') || '选择价格轴刻度');
    const fallback = this.scaleMode === 'log' && !canLog ? '存在非正价格' :
      this.scaleMode === 'percent' && !canPercent ? '首根收盘价不可作基准' : '';
    if (fallback) this.scaleMode = 'linear';
    const colors = {
      ink: color('--chart-ink'), muted: color('--muted'), surface: color('--surface') || color('--paper'),
      grid: color('--chart-grid'), axis: color('--chart-axis'), priceFill: color('--chart-price-fill'),
      volumeFill: color('--chart-volume-fill'), selection: color('--chart-selection'),
      crosshair: color('--chart-crosshair'), measurement: color('--chart-measurement'),
      level: color('--chart-level'),
      badge: color('--chart-badge'), badgeText: color('--chart-badge-text'),
      rise: color('--chart-rise'), fall: color('--chart-fall')
    };
    const minPriceDigits = this.code.startsWith('rt_hk') ? 3 : 2;
    this.geometry = drawCandles(ctx, {
      width, height, bars, start, count: end - start, hover: this.hover === null ? null : selected,
      averages, averageColors: averageLengths.map(length => color('--chart-ma-' + length)), colors,
      formatPrice: fmt, formatMark: value => price(value, this.code),
      formatVolume: compactVolume, volumeUnit: this.result.volumeUnit, minPriceDigits,
      measurement, showVolume: this.showVolume, scaleMode: this.scaleMode, referencePrice: reference.close,
      pointerY: this.hover === null ? null : this.cursorY, priceLevels: this.levels.entries
    });
    const mode = this.geometry?.effectiveScale || this.scaleMode;
    const currency = this.code.startsWith('rt_hk') ? 'HKD' : this.code.startsWith('gb_') ? 'USD' : 'CNY';
    if (this.scaleSelect.value !== mode) this.scaleSelect.value = mode;
    setAttributeValue(this.root, 'data-scale-mode', mode);
    setText(this.scaleContext, mode === 'percent' ? '基准 ' + reference.date + ' 收 ' + price(reference.close, this.code) :
      mode === 'log' ? currency + ' · 对数' : fallback ? currency + ' · ' + fallback : currency);
    setText(this.cursorKind, this.geometry?.cursorFromPointer || this.hover === null ? '光标价' : '收盘定位');
    setText(this.cursorPrice, price(this.geometry?.cursorPrice, this.code));
    if (this.geometry && this.measureMode) this.placeMeasurement(bars, measurement);
    this.levels.paint(this.geometry);
    this.paintNavigator(bars, start, end, color);
    this.canvas.setAttribute('aria-label', `${this.code} ${chartPeriods[this.period]}，${bar.date}，开 ${price(bar.open, this.code)}，高 ${price(bar.high, this.code)}，低 ${price(bar.low, this.code)}，收 ${price(bar.close, this.code)}，成交量 ${volume(bar.volume, this.result.volumeUnit)}。左右方向键查看，Home 和 End 跳至首尾`);
  }

  paintStats(fields, values, change) {
    if (!this.statCells || this.statFields !== fields) {
      this.statFields = fields;
      this.statCells = Object.entries(fields).map(([metric, label]) => {
        const cell = document.createElement('span');
        cell.dataset.metric = metric;
        const name = document.createElement('small');
        const readout = document.createElement('b');
        name.textContent = label;
        cell.append(name, readout);
        return cell;
      });
      this.stats.replaceChildren(...this.statCells);
    }
    for (const [index, cell] of this.statCells.entries()) {
      if (cell.dataset.metric === 'close' || cell.dataset.metric === 'change') setAttributeValue(cell, 'data-tone', tone(change));
      setText(cell.lastElementChild, values[index]);
    }
  }
}
