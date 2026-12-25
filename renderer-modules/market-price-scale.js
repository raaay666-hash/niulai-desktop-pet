const identity = value => value;

export function niceStep(value) {
  const magnitude = 10 ** Math.floor(Math.log10(value));
  if (!(magnitude > 0)) return value;
  const step = [1, 2, 2.5, 5, 10].find(candidate => candidate * magnitude >= value);
  return (step || 10) * magnitude;
}

function decimals(step) {
  if (!(step > 0)) return 2;
  const exponent = Math.floor(Math.log10(step) + 1e-10);
  const fractionalStep = Math.abs(step / 10 ** exponent - 2.5) < 1e-6;
  return Math.max(0, -exponent + Number(fractionalStep));
}

function regularDomain(low, high, intervals, preserveNonnegative) {
  const range = high - low;
  const pad = range ? range * .07 : Math.max(Math.abs(high) * .001, 1e-8);
  const lower = preserveNonnegative && low >= 0 ? Math.max(0, low - pad) : low - pad;
  const upper = high + pad;
  const step = niceStep((upper - lower) / intervals);
  const first = Math.floor(lower / step), last = Math.ceil(upper / step);
  const ticks = Array.from({ length: last - first + 1 }, (_, index) => (first + index) * step);
  return { min: ticks[0], max: ticks[ticks.length - 1], ticks, digits: decimals(step) };
}

const logMin = Math.log10(Number.MIN_VALUE);
const logMax = Math.log10(Number.MAX_VALUE);
const inverseLog = value => Math.max(Number.MIN_VALUE, Math.min(Number.MAX_VALUE, 10 ** value));

function logarithmicDomain(low, high, intervals) {
  const pad = Math.max((high - low) * .075, .001);
  const min = Math.max(logMin, low - pad), max = Math.min(logMax, high + pad);
  const preferred = [];
  for (let exponent = Math.floor(min); exponent <= Math.ceil(max); exponent++) {
    for (const factor of [1, 2, 5]) {
      const candidate = exponent + Math.log10(factor);
      if (candidate >= min && candidate <= max) preferred.push(candidate);
    }
  }
  if (max - min < .5 || preferred.length < 3) {
    const floor = inverseLog(min), ceiling = inverseLog(max);
    const step = niceStep((ceiling - floor) / intervals);
    const first = Math.ceil(floor / step), last = Math.floor(ceiling / step);
    const ticks = Array.from({ length: last - first + 1 }, (_, index) => Math.log10((first + index) * step));
    return { min, max, ticks, digits: decimals(step) };
  }
  const spacing = (max - min) / intervals;
  const ticks = [];
  for (let index = 0; index <= intervals; index++) {
    const target = min + spacing * index;
    const nearest = preferred.reduce((best, value) => Math.abs(value - target) < Math.abs(best - target) ? value : best, Infinity);
    if (Number.isFinite(nearest) && Math.abs(nearest - target) <= spacing * .57 && (!ticks.length || nearest - ticks[ticks.length - 1] >= spacing * .57)) ticks.push(nearest);
  }
  return { min, max, ticks, digits: Math.max(0, -Math.floor(min)) };
}

export function createPriceScale(values, { mode, referencePrice, top, bottom, intervals }) {
  let low = Infinity, high = -Infinity;
  for (const value of values) {
    if (!Number.isFinite(value)) continue;
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  if (!Number.isFinite(low) || !Number.isFinite(high)) return null;
  const relative = value => (value - referencePrice) / referencePrice * 100;
  const validReference = mode !== 'percent' || (Number.isFinite(referencePrice) && referencePrice > 0 && Number.isFinite(relative(high) - relative(low)));
  const fallback = mode === 'log' && low <= 0 ? 'nonpositive-log' : !validReference ? 'invalid-reference' : null;
  const effectiveMode = !fallback && (mode === 'log' || mode === 'percent') ? mode : 'linear';
  let transform = identity, inverse = identity;
  if (effectiveMode === 'log') {
    transform = Math.log10;
    inverse = inverseLog;
  } else if (effectiveMode === 'percent') {
    transform = relative;
    inverse = value => referencePrice + referencePrice * (value / 100);
  }
  const min = transform(low), max = transform(high);
  const domain = effectiveMode === 'log' ? logarithmicDomain(min, max, intervals) : regularDomain(min, max, intervals, effectiveMode === 'linear');
  const project = value => bottom - (value - domain.min) / (domain.max - domain.min) * (bottom - top);
  const displayValue = effectiveMode === 'percent' ? transform : identity;
  return {
    effectiveMode, fallback, digits: domain.digits, displayValue,
    ticks: domain.ticks.map(value => ({ displayed: effectiveMode === 'percent' ? value : inverse(value), y: project(value) })),
    priceY(price) {
      if (!Number.isFinite(price)) return null;
      const value = transform(price);
      return Number.isFinite(value) ? project(value) : null;
    },
    priceAt(pointerY) {
      return inverse(domain.max - (pointerY - top) / (bottom - top) * (domain.max - domain.min));
    }
  };
}
