import { normalizeMarketSymbol } from '../niulai-android/web/core.mjs';
import { setAttributeValue, setText } from './desktop-ui.js';

const storagePrefix = 'niulai:chart-levels:v1:';
const maxLevels = 24;
const maxNoteLength = 40;
const scopes = new Map();
const numberPattern = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;

export const levelPanel = `
  <section class="market-levels-panel" aria-label="价位线" hidden>
    <div class="market-levels-head">
      <h3>价位线</h3>
      <button type="button" data-level-action="pick">图上取价</button>
      <button type="button" data-level-action="close">关闭</button>
    </div>
    <form class="market-level-form">
      <div class="market-level-fields">
        <label>价格<input data-level-price type="text" inputmode="decimal" maxlength="32" autocomplete="off"></label>
        <label>备注（选填）<input data-level-note type="text" maxlength="${maxNoteLength}" autocomplete="off"></label>
      </div>
      <div class="market-level-actions"><button type="submit" data-level-action="add">添加</button></div>
    </form>
    <p class="market-level-status" role="status"></p>
    <p class="market-level-empty">暂无价位线</p>
    <ul class="market-level-list" aria-label="已标记价位"></ul>
  </section>`;

export function levelScope(code, result) {
  const symbol = normalizeMarketSymbol(code);
  if (!symbol) return null;
  const provider = result.seriesKey ? ['custom', result.seriesKey] : ['tencent'];
  return storagePrefix + JSON.stringify([symbol, result.adjusted ? 'qfq' : 'raw', provider]);
}

function readScope(key) {
  if (scopes.has(key)) return scopes.get(key);
  let entries = [];
  try {
    const raw = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(raw)) {
      const unique = new Map();
      for (const entry of raw) {
        if (Number.isFinite(entry?.price) && typeof entry.label === 'string') {
          unique.set(entry.price, { price: entry.price, label: entry.label.slice(0, maxNoteLength) });
        }
        if (unique.size >= maxLevels) break;
      }
      entries = [...unique.values()];
    }
  } catch {}
  const scope = { entries, saved: true, listeners: new Set() };
  scopes.set(key, scope);
  return scope;
}

export class MarketLevels {
  constructor(root, canvas, toggle, activate, redraw) {
    this.panel = root.querySelector('.market-levels-panel');
    this.form = this.panel.querySelector('form');
    this.price = this.panel.querySelector('[data-level-price]');
    this.note = this.panel.querySelector('[data-level-note]');
    this.list = this.panel.querySelector('.market-level-list');
    this.empty = this.panel.querySelector('.market-level-empty');
    this.status = this.panel.querySelector('.market-level-status');
    this.pick = this.panel.querySelector('[data-level-action=pick]');
    this.canvas = canvas;
    this.toggle = toggle;
    this.redraw = redraw;
    this.open = false;
    this.picking = false;
    this.available = false;
    this.message = '';
    this.rows = [];
    toggle.onclick = () => {
      if (this.open) this.close();
      else if (this.available) {
        this.open = true;
        this.message = '';
        activate();
        this.price.focus({ preventScroll: true });
      }
    };
    this.panel.querySelector('[data-level-action=close]').onclick = () => this.close();
    this.pick.onclick = () => {
      if (this.picking) this.cancelPick();
      else {
        this.picking = true;
        this.message = '';
        this.redraw();
        this.canvas.focus({ preventScroll: true });
      }
    };
    this.form.onsubmit = event => {
      event.preventDefault();
      if (this.available && this.open && !this.picking) this.add();
    };
    this.price.oninput = () => {
      this.price.removeAttribute('aria-invalid');
      this.message = '';
      this.paintStatus();
    };
  }

  close(restore = true) {
    if (!this.open) return;
    this.open = this.picking = false;
    this.redraw();
    if (restore) this.toggle.focus({ preventScroll: true });
  }

  reset() {
    this.scope?.listeners.delete(this.redraw);
    this.scope = null;
    this.key = null;
    this.available = false;
    this.picking = false;
    this.price.value = this.note.value = this.message = '';
    this.price.removeAttribute('aria-invalid');
  }

  context(key, active, minute) {
    if (key && key !== this.key) {
      this.reset();
      this.scope = readScope(key);
      this.key = key;
    }
    this.available = Boolean(key && active);
    if (!this.available) this.picking = false;
    if (!active || minute) this.open = false;
    this.toggle.hidden = minute;
    this.toggle.disabled = !this.available;
    if (this.available) this.scope.listeners.add(this.redraw);
    else this.scope?.listeners.delete(this.redraw);
    this.panel.hidden = !this.available || !this.open;
    setAttributeValue(this.toggle, 'aria-expanded', String(!this.panel.hidden));
    if (this.picking) {
      this.panel.dataset.picking = 'true';
      this.canvas.dataset.picking = 'true';
    } else {
      delete this.panel.dataset.picking;
      delete this.canvas.dataset.picking;
    }
    setText(this.pick, this.picking ? '取消取价' : '图上取价');
    this.paintStatus();
  }

  get entries() {
    return this.available ? this.scope.entries : [];
  }

  cancelPick() {
    this.picking = false;
    this.redraw();
    this.pick.focus({ preventScroll: true });
  }

  pickPrice(price, pointerStep = null) {
    if (!Number.isFinite(price)) return;
    let value = price;
    if (Number.isFinite(pointerStep) && pointerStep > 0) {
      const decimals = Math.max(4, 1 - Math.floor(Math.log10(pointerStep)));
      value = decimals <= 15 ? Number(price.toFixed(decimals)) : Number(price.toPrecision(15));
    }
    this.price.value = String(value);
    this.price.removeAttribute('aria-invalid');
    this.message = '';
    this.picking = false;
    this.redraw();
    this.price.focus({ preventScroll: true });
  }

  add() {
    const value = this.price.value.trim().replace(/^[−－]/, '-');
    const price = Number(value);
    if (!numberPattern.test(value) || !Number.isFinite(price)) {
      this.price.setAttribute('aria-invalid', 'true');
      this.message = '请输入有效价格';
      this.paintStatus();
      this.price.focus({ preventScroll: true });
      return;
    }
    const label = this.note.value.trim().replace(/\s+/gu, ' ').slice(0, maxNoteLength);
    const existing = this.entries.some(entry => entry.price === price);
    if (!existing && this.entries.length >= maxLevels) {
      this.message = '最多保留 ' + maxLevels + ' 条价位线';
      this.paintStatus();
      return;
    }
    this.price.value = this.note.value = '';
    this.price.removeAttribute('aria-invalid');
    this.message = existing ? '已更新' : '已添加';
    const entries = this.entries.filter(entry => entry.price !== price);
    entries.push({ price, label });
    this.save(entries.sort((first, second) => second.price - first.price));
    this.price.focus({ preventScroll: true });
  }

  save(entries) {
    this.scope.entries = entries;
    try {
      if (entries.length) localStorage.setItem(this.key, JSON.stringify(entries));
      else localStorage.removeItem(this.key);
      this.scope.saved = true;
    } catch {
      this.scope.saved = false;
    }
    for (const redraw of this.scope.listeners) redraw();
  }

  paintStatus() {
    if (this.panel.hidden) return;
    const storageStatus = this.scope?.saved === false ? '本次有效，未能写入本机' : '';
    setText(this.status, this.picking ? '点选价格区，或用方向键定位后按回车' :
      [this.message, storageStatus].filter(Boolean).join(' · '));
  }

  paint(geometry) {
    if (this.panel.hidden || !geometry) return;
    this.panel.style.setProperty('--chart-plot-gutter', Math.ceil(geometry.width - geometry.right) + 'px');
    if (this.picking) return;
    if (this.rendered !== this.entries) {
      this.rendered = this.entries;
      this.rows = this.entries.map(entry => this.createRow(entry));
      while (this.list.firstChild) this.list.removeChild(this.list.firstChild);
      for (const { row } of this.rows) this.list.appendChild(row);
      this.empty.hidden = this.entries.length > 0;
    }
    for (const { entry, summary, outside } of this.rows) {
      const visible = geometry.insidePrice(geometry.left, geometry.priceY(entry.price));
      if (visible && outside.parentNode) outside.remove();
      if (!visible && !outside.parentNode) summary.appendChild(outside);
    }
  }

  createRow(entry) {
    const row = document.createElement('li');
    row.className = 'market-level-entry';
    const marker = document.createElement('i');
    marker.setAttribute('aria-hidden', 'true');
    const summary = document.createElement('span');
    const value = document.createElement('b');
    value.className = 'market-level-price';
    value.textContent = String(entry.price);
    summary.appendChild(value);
    if (entry.label) {
      const note = document.createElement('span');
      note.className = 'market-level-note';
      note.textContent = entry.label;
      summary.appendChild(note);
    }
    const outside = document.createElement('span');
    outside.className = 'market-level-outside';
    outside.textContent = '视窗外';
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.dataset.levelAction = 'remove';
    remove.textContent = '删除';
    remove.setAttribute('aria-label', '删除价位 ' + value.textContent + (entry.label ? ' ' + entry.label : ''));
    remove.onclick = () => {
      if (!this.available) return;
      const index = this.entries.indexOf(entry);
      if (index === -1) return;
      this.message = '已删除';
      this.save(this.entries.filter(item => item !== entry));
      const next = this.rows[Math.min(index, this.rows.length - 1)]?.remove || this.price;
      next.focus({ preventScroll: true });
    };
    row.append(marker, summary, remove);
    return { entry, row, summary, outside, remove };
  }
}
