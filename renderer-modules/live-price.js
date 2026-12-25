import { canAnimate, prefersReducedMotion } from 'number-flow';
import { marketPrice, quoteHealth } from './desktop-ui.js';

const states = new WeakMap();
const plainClass = 'live-price-exact';
const animatedClass = 'live-price-motion';
const normalFormat = { minimumFractionDigits: 2, maximumFractionDigits: 4 };
const hongKongFormat = { minimumFractionDigits: 3, maximumFractionDigits: 4 };

function showExact(host, value) {
  host.classList.remove('live-price-host');
  const existing = states.get(host);
  if (existing) {
    try { existing.flow.animated = false; } catch { /* Fall back to exact text regardless. */ }
    states.delete(host);
    host.replaceChildren(host.ownerDocument.createTextNode(value));
  } else if (host.textContent !== value || host.childElementCount) {
    host.textContent = value;
  }
}

// Never use animation as the data representation: the ordinary text node stays exact,
// including unavailable values, grouping, market-specific precision and copy/a11y text.
export function setMarketQuotePrice(host, entry, code, { interval = 10, active = true, motion = true, suspended = false, replay = false, now = Date.now() } = {}) {
  const quote = entry?.quote;
  const value = quote?.price;
  const exact = marketPrice(value, code);
  const visible = active && !host.ownerDocument.hidden;
  if (!canAnimate || prefersReducedMotion?.matches || !visible || !motion || suspended || replay ||
      !Number.isFinite(value) || value <= 0 || quote?.code !== code ||
      !quoteHealth(entry, interval, now).actionable) {
    showExact(host, exact);
    return;
  }
  // Do not animate between different symbols, providers/transports, or trading sessions.
  const identity = JSON.stringify([code, quote.source, quote.sourceName, quote.fallbackFrom, entry.transport, quote.session, quote.market]);
  const previous = states.get(host);
  if (previous?.identity === identity && previous.exact === exact) return;
  try {
    if (!previous || previous.identity !== identity) {
      if (previous) showExact(host, exact);
      const text = host.ownerDocument.createElement('span');
      text.className = plainClass;
      text.textContent = exact;
      const flow = host.ownerDocument.createElement('number-flow');
      if (typeof flow.update !== 'function') { showExact(host, exact); return; }
      flow.className = animatedClass;
      flow.setAttribute('aria-hidden', 'true');
      flow.locales = 'en-US';
      flow.format = code.startsWith('rt_hk') ? hongKongFormat : normalFormat;
      flow.respectMotionPreference = true;
      flow.transformTiming = { duration: 160, easing: 'ease-out' };
      flow.spinTiming = { duration: 160, easing: 'ease-out' };
      flow.opacityTiming = { duration: 80, easing: 'ease-out' };
      // First render and every identity switch are instantaneous.
      flow.animated = false;
      flow.update(value);
      host.classList.add('live-price-host');
      host.replaceChildren(text, flow);
      flow.animated = true;
      states.set(host, { identity, exact, text, flow });
      return;
    }
    previous.text.textContent = exact;
    previous.flow.update(value);
    previous.exact = exact;
  } catch {
    showExact(host, exact);
  }
}

// Preference changes during an in-flight transition must finish immediately,
// rather than waiting for another market tick. Re-enable on next valid refresh.
prefersReducedMotion?.addEventListener('change', event => {
  if (!event.matches) return;
  for (const host of document.querySelectorAll('.live-price-host')) showExact(host, host.textContent);
});
