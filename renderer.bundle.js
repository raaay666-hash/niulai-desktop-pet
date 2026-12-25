(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // main-modules/market-symbols.js
  var require_market_symbols = __commonJS({
    "main-modules/market-symbols.js"(exports, module) {
      var MARKET = Object.freeze({
        CN: "cn",
        HK: "hk",
        US: "us"
      });
      var MARKET_LABEL2 = Object.freeze({
        [MARKET.CN]: "A\u80A1",
        [MARKET.HK]: "\u6E2F\u80A1",
        [MARKET.US]: "\u7F8E\u80A1"
      });
      function marketForSymbol4(symbol) {
        const value = String(symbol || "").toLowerCase();
        if (value.startsWith("rt_hk")) return MARKET.HK;
        if (value.startsWith("gb_")) return MARKET.US;
        return MARKET.CN;
      }
      function normalizeMarketList(markets2) {
        const values = Array.isArray(markets2) ? markets2 : [MARKET.CN, MARKET.HK, MARKET.US];
        const normalized = [...new Set(values.map((value) => String(value).toLowerCase()))].filter((value) => Object.values(MARKET).includes(value));
        return normalized.length ? normalized : [MARKET.CN, MARKET.HK, MARKET.US];
      }
      function normalizeMarketSymbol2(input, markets2) {
        const allowed = normalizeMarketList(markets2);
        let value = String(input || "").trim().replace(/\s+/g, "");
        const lower = value.toLowerCase();
        if (lower === "\u4E0A\u8BC1\u6307\u6570" || lower === "\u4E0A\u8BC1") return allowed.includes(MARKET.CN) ? "s_sh000001" : null;
        if (/^s_(sh|sz)\d{6}$/.test(lower)) return allowed.includes(MARKET.CN) ? lower : null;
        if (/^(sh|sz)\d{6}$/.test(lower)) return allowed.includes(MARKET.CN) ? `s_${lower}` : null;
        if (/^\d{6}$/.test(lower)) {
          if (!allowed.includes(MARKET.CN)) return null;
          const exchange = /^(5|6|9)/.test(lower) ? "sh" : "sz";
          return `s_${exchange}${lower}`;
        }
        const hkMatch = lower.match(/^(?:rt_)?hk(\d{1,5})$/) || lower.match(/^(\d{1,5})\.hk$/);
        if (hkMatch) {
          return allowed.includes(MARKET.HK) ? `rt_hk${hkMatch[1].padStart(5, "0")}` : null;
        }
        if (/^\d{5}$/.test(lower)) {
          return allowed.includes(MARKET.HK) ? `rt_hk${lower}` : null;
        }
        if (/^gb_[a-z][a-z0-9.-]{0,11}$/.test(lower)) {
          return allowed.includes(MARKET.US) ? lower : null;
        }
        value = value.replace(/^\$/, "").replace(/\.us$/i, "").replace(/^us[:._-]/i, "").replace(/^us(?=[A-Z][A-Z0-9.-]*$)/, "");
        if (/^[a-z][a-z0-9.-]{0,11}$/i.test(value) && /[a-z]/i.test(value)) {
          const ticker = value.replace(/[^a-z0-9.-]/gi, "").toLowerCase();
          return ticker && allowed.includes(MARKET.US) ? `gb_${ticker}` : null;
        }
        return null;
      }
      function displaySymbol3(symbol) {
        const value = String(symbol || "s_sh000001");
        if (value.startsWith("rt_hk")) return `HK ${value.slice(5)}`;
        if (value.startsWith("gb_")) return value.slice(3).toUpperCase();
        return value.replace(/^s_/, "");
      }
      function quoteProviderSymbol2(symbol, provider = "sina") {
        const market = marketForSymbol4(symbol);
        if (provider === "sina") return String(symbol);
        if (market === MARKET.HK) return `hk${String(symbol).slice(5)}`;
        if (market === MARKET.US) return `us${String(symbol).slice(3).toUpperCase()}`;
        return String(symbol);
      }
      function decodeJavascriptString(value) {
        return String(value || "").replace(/\\u([0-9a-f]{4})/gi, (_match, hex2) => String.fromCharCode(Number.parseInt(hex2, 16))).replace(/\\"/g, '"').replace(/\\\\/g, "\\");
      }
      function parseTencentSuggestions2(text, markets2) {
        const allowed = normalizeMarketList(markets2);
        const match = String(text || "").match(/v_hint="([\s\S]*?)"\s*;?/);
        if (!match) return [];
        const seen = /* @__PURE__ */ new Set();
        const results = [];
        for (const row of decodeJavascriptString(match[1]).split("^")) {
          const [prefix, rawCode, name, , type] = row.split("~");
          if (!prefix || !rawCode || !/^(?:GP(?:-[AB])?|ZS|JJ|ETF|LOF)$/.test(type || "")) continue;
          let code = null;
          if ((prefix === "sh" || prefix === "sz") && /^\d{6}$/.test(rawCode)) code = `s_${prefix}${rawCode}`;
          else if (prefix === "hk" && /^\d{1,5}$/.test(rawCode)) code = `rt_hk${String(rawCode).padStart(5, "0")}`;
          else if (prefix === "us") {
            const ticker = String(rawCode).replace(/\.(oq|o|n|a|ps|k)$/i, "").toLowerCase();
            if (/^[a-z][a-z0-9.-]{0,11}$/.test(ticker)) code = `gb_${ticker}`;
          }
          if (!code || !allowed.includes(marketForSymbol4(code)) || seen.has(code)) continue;
          seen.add(code);
          results.push({
            code,
            name: name || displaySymbol3(code),
            market: marketForSymbol4(code),
            marketLabel: MARKET_LABEL2[marketForSymbol4(code)],
            displayCode: displaySymbol3(code)
          });
          if (results.length >= 12) break;
        }
        return results;
      }
      function externalQuoteUrl(symbol) {
        const code = normalizeMarketSymbol2(symbol);
        if (!code) return null;
        const market = marketForSymbol4(code);
        if (market === MARKET.HK) return `https://gu.qq.com/hk${code.slice(5)}/gp`;
        if (market === MARKET.US) return `https://gu.qq.com/us${code.slice(3).toUpperCase()}/gp`;
        return `https://gu.qq.com/${code.replace(/^s_/, "")}/gp`;
      }
      module.exports = {
        MARKET,
        MARKET_LABEL: MARKET_LABEL2,
        normalizeMarketList,
        normalizeMarketSymbol: normalizeMarketSymbol2,
        marketForSymbol: marketForSymbol4,
        displaySymbol: displaySymbol3,
        quoteProviderSymbol: quoteProviderSymbol2,
        parseTencentSuggestions: parseTencentSuggestions2,
        externalQuoteUrl
      };
    }
  });

  // main-modules/quote-time.js
  var require_quote_time = __commonJS({
    "main-modules/quote-time.js"(exports, module) {
      var { marketForSymbol: marketForSymbol4 } = require_market_symbols();
      var US_ZONE = "America/New_York";
      var MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
      var clockFormats2 = /* @__PURE__ */ new Map();
      function marketClock4(code, now = Date.now()) {
        const market = marketForSymbol4(code);
        const zone = market === "us" ? US_ZONE : "Asia/Shanghai";
        if (!clockFormats2.has(zone)) {
          clockFormats2.set(zone, new Intl.DateTimeFormat("en-US", {
            timeZone: zone,
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            weekday: "short",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
            hourCycle: "h23"
          }));
        }
        const parts = Object.fromEntries(clockFormats2.get(zone).formatToParts(new Date(now)).map((part) => [part.type, part.value]));
        const hour = Number(parts.hour) % 24;
        parts.hour = String(hour).padStart(2, "0");
        const minute = hour * 60 + Number(parts.minute);
        const dateKey = `${parts.year}-${parts.month}-${parts.day}`;
        let phase = "closed";
        if (["Sat", "Sun"].includes(parts.weekday)) phase = "weekend";
        else if (market === "us") {
          if (minute >= 240 && minute < 570) phase = "pre";
          else if (minute >= 570 && minute < 960) phase = "regular";
          else if (minute >= 960 && minute < 1200) phase = "post";
        } else {
          const lunch = market === "hk" ? 720 : 690;
          const close = market === "hk" ? 960 : 900;
          if (minute >= lunch && minute < 780) phase = "lunch";
          else if (minute >= 570 && minute < close) phase = "regular";
        }
        return { ...parts, market, zone, dateKey, minuteOfDay: minute, phase };
      }
      function wallTime(year, month, day, hour, minute, second, code) {
        const wanted = Date.UTC(year, month, day, hour, minute, second);
        if (!Number.isFinite(wanted)) return null;
        let timestamp = wanted;
        for (let attempt = 0; attempt < 2; attempt++) {
          const actual2 = marketClock4(code, timestamp);
          const represented = Date.UTC(Number(actual2.year), Number(actual2.month) - 1, Number(actual2.day), Number(actual2.hour), Number(actual2.minute), Number(actual2.second));
          timestamp += wanted - represented;
        }
        const actual = marketClock4(code, timestamp);
        return Number(actual.year) === year && Number(actual.month) - 1 === month && Number(actual.day) === day && Number(actual.hour) === hour && Number(actual.minute) === minute ? timestamp : null;
      }
      function parseQuoteTime(value, code, reference = Date.now()) {
        const text = String(value || "").trim();
        const numeric = /^(\d{4})[-/](\d{2})[-/](\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/.exec(text);
        if (numeric) {
          const [, year2, month2, day2, hour2, minute2, second] = numeric.map(Number);
          return wallTime(year2, month2 - 1, day2, hour2, minute2, second, code);
        }
        if (marketForSymbol4(code) !== "us") return null;
        const american = /^([a-z]{3})\s+(\d{1,2})\s+(\d{1,2}):(\d{2})(AM|PM)(?:\s+(EST|EDT))?$/i.exec(text);
        if (!american) return null;
        const month = MONTHS.indexOf(american[1].toLowerCase());
        const day = Number(american[2]), rawHour = Number(american[3]), minute = Number(american[4]);
        if (month < 0 || rawHour < 1 || rawHour > 12 || minute > 59 || day < 1 || day > 31) return null;
        const hour = rawHour % 12 + (american[5].toUpperCase() === "PM" ? 12 : 0);
        const year = Number(marketClock4(code, reference).year);
        const candidates = [year - 1, year, year + 1].map((candidate) => {
          if (american[6]) {
            const offset = american[6].toUpperCase() === "EDT" ? 4 : 5;
            const timestamp = Date.UTC(candidate, month, day, hour + offset, minute);
            const clock = marketClock4(code, timestamp);
            return Number(clock.month) - 1 === month && Number(clock.day) === day && Number(clock.hour) === hour ? timestamp : null;
          }
          return wallTime(candidate, month, day, hour, minute, 0, code);
        }).filter(Number.isFinite);
        candidates.sort((a, b2) => Math.abs(a - reference) - Math.abs(b2 - reference));
        return candidates[0] ?? null;
      }
      function quoteHealth2(record, interval = 10, now = Date.now()) {
        const quote = record?.quote;
        const maxReceiveAge = Math.max(45e3, interval * 2500);
        if (!quote || !(quote.price > 0)) return { warning: true, actionable: false, message: record?.error || "\u7B49\u5F85\u884C\u60C5" };
        if (record.error || !record.received || now - record.received > maxReceiveAge || record.received > now + 5e3) {
          return { warning: true, actionable: false, message: record.error ? "\u66F4\u65B0\u5EF6\u8FDF \xB7 " + record.error : "\u8FDE\u63A5\u66F4\u65B0\u5EF6\u8FDF" };
        }
        if (marketForSymbol4(quote.code) !== "us" && quote.source !== "custom") return { warning: false, actionable: true, message: "" };
        if (!Number.isFinite(quote.quotedAt) || quote.quotedAt > now + 9e4) {
          return { warning: true, actionable: false, message: "\u62A5\u4EF7\u65F6\u95F4\u672A\u786E\u8BA4" };
        }
        const clock = marketClock4(quote.code, now);
        const active = ["pre", "regular", "post"].includes(clock.phase);
        if (!active) return { warning: false, actionable: false, message: "\u4F11\u5E02" };
        if (quote.session !== clock.phase || marketClock4(quote.code, quote.quotedAt).dateKey !== clock.dateKey) {
          return { warning: true, actionable: false, message: { pre: "\u76D8\u524D\u62A5\u4EF7\u5F85\u66F4\u65B0", regular: "\u5E38\u89C4\u62A5\u4EF7\u5F85\u66F4\u65B0", post: "\u76D8\u540E\u62A5\u4EF7\u5F85\u66F4\u65B0" }[clock.phase] };
        }
        if (now - quote.quotedAt > Math.max(12e4, interval * 3e3)) {
          return { warning: true, actionable: false, message: "\u62A5\u4EF7\u8F83\u65E9" };
        }
        return { warning: false, actionable: true, message: "" };
      }
      function newestQuote(candidates, now = Date.now()) {
        let latest = null;
        const timed = (quote) => Number.isFinite(quote?.quotedAt) && quote.quotedAt <= now + 9e4;
        const current = (quote) => timed(quote) && !quoteHealth2({ quote, received: now }, 10, now).warning;
        for (const candidate of candidates) {
          if (!(candidate?.price > 0)) continue;
          const candidateCurrent = current(candidate), latestCurrent = current(latest);
          if (!latest || candidateCurrent && !latestCurrent || candidateCurrent === latestCurrent && timed(candidate) && (!timed(latest) || candidate.quotedAt > latest.quotedAt)) latest = candidate;
        }
        return latest;
      }
      module.exports = { marketClock: marketClock4, parseQuoteTime, quoteHealth: quoteHealth2, newestQuote };
    }
  });

  // main-modules/quote-parsers.js
  var require_quote_parsers = __commonJS({
    "main-modules/quote-parsers.js"(exports, module) {
      var {
        MARKET,
        marketForSymbol: marketForSymbol4,
        quoteProviderSymbol: quoteProviderSymbol2
      } = require_market_symbols();
      var { marketClock: marketClock4, parseQuoteTime } = require_quote_time();
      function parseSinaQuote2(text, symbol, now = Date.now()) {
        const escaped = String(symbol).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const match = String(text || "").match(new RegExp(`var hq_str_${escaped}="([^"]*)"`));
        if (!match || !match[1]) return null;
        const parts = match[1].split(",");
        const market = marketForSymbol4(symbol);
        const layout = market === MARKET.HK ? { name: 1, price: 6, change: 7, changePct: 8, prevClose: 3, volume: 12, amount: 11, date: 17, time: 18 } : market === MARKET.US ? { name: 0, price: 1, change: 4, changePct: 2, prevClose: 26, volume: 10, amount: 12, time: 3 } : { name: 0, price: 1, change: 2, changePct: 3, volume: 4, amount: 5, time: 31 };
        const price = Number.parseFloat(parts[layout.price]);
        const change = Number.parseFloat(parts[layout.change]);
        const changePct = Number.parseFloat(parts[layout.changePct]);
        if (!(price > 0) || ![price, change, changePct].every(Number.isFinite)) return null;
        const providedPrevClose = Number.parseFloat(parts[layout.prevClose]);
        const quote = {
          code: symbol,
          name: parts[layout.name] || String(symbol).replace(/^(s_|rt_hk|gb_)/, ""),
          price,
          change,
          prevClose: Number.isFinite(providedPrevClose) && providedPrevClose > 0 ? providedPrevClose : price - change,
          changePct,
          volume: parts[layout.volume] || "",
          amount: parts[layout.amount] || "",
          time: [parts[layout.date], parts[layout.time]].filter(Boolean).join(" "),
          market,
          source: "sina"
        };
        if (market !== MARKET.US) return quote;
        const providerUpdatedAt = parseQuoteTime(parts[3], "s_sh000001", now);
        const reference = providerUpdatedAt ?? now;
        const regular = {
          price,
          change,
          changePct,
          prevClose: quote.prevClose,
          time: parts[25] || "",
          quotedAt: parseQuoteTime(parts[25], symbol, reference)
        };
        Object.assign(quote, {
          time: regular.time,
          quotedAt: regular.quotedAt,
          session: "regular",
          dayPrevClose: regular.prevClose,
          providerUpdatedAt,
          timePrecision: "minute",
          regular
        });
        const extendedPrice = Number.parseFloat(parts[21]);
        const extendedAt = parseQuoteTime(parts[24], symbol, reference);
        if (!(extendedPrice > 0) || !Number.isFinite(extendedAt) || extendedAt > now + 9e4) return quote;
        const phase = marketClock4(symbol, extendedAt).phase;
        if (!["pre", "post"].includes(phase) || Number.isFinite(regular.quotedAt) && extendedAt <= regular.quotedAt) return quote;
        const extendedChange = extendedPrice - regular.price;
        return {
          ...quote,
          price: extendedPrice,
          change: extendedChange,
          changePct: extendedChange / regular.price * 100,
          prevClose: regular.price,
          dayPrevClose: phase === "pre" ? regular.price : regular.prevClose,
          time: parts[24],
          quotedAt: extendedAt,
          session: phase,
          volume: parts[27] || "",
          amount: ""
        };
      }
      function tencentQuoteParts(text, providerSymbol) {
        const escaped = providerSymbol.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const match = String(text || "").match(new RegExp(`v_${escaped}="([^"]*)"`));
        return match?.[1]?.split("~") || null;
      }
      function parseTencentQuote2(text, symbol) {
        const parts = tencentQuoteParts(text, quoteProviderSymbol2(symbol, "tencent"));
        if (!parts) return null;
        const market = marketForSymbol4(symbol);
        const detailed = market !== MARKET.CN;
        const price = Number.parseFloat(parts[3]);
        const change = Number.parseFloat(parts[detailed ? 31 : 4]);
        const changePct = Number.parseFloat(parts[detailed ? 32 : 5]);
        if (!(price > 0) || ![price, change, changePct].every(Number.isFinite)) return null;
        const providedPrevClose = Number.parseFloat(parts[4]);
        const quote = {
          code: symbol,
          name: parts[1] || String(symbol).replace(/^(s_|rt_hk|gb_)/, ""),
          price,
          change,
          prevClose: detailed && Number.isFinite(providedPrevClose) && providedPrevClose > 0 ? providedPrevClose : price - change,
          changePct,
          volume: parts[6] || "",
          amount: parts[detailed ? 37 : 7] || "",
          time: detailed ? parts[30] || "" : "",
          source: "tencent",
          market
        };
        if (market === MARKET.US) {
          quote.session = "regular";
          quote.quotedAt = parseQuoteTime(quote.time, symbol);
          quote.dayPrevClose = quote.prevClose;
          quote.regular = { price, change, changePct, prevClose: quote.prevClose, time: quote.time, quotedAt: quote.quotedAt };
        }
        return quote;
      }
      module.exports = { parseSinaQuote: parseSinaQuote2, parseTencentQuote: parseTencentQuote2, tencentQuoteParts };
    }
  });

  // main-modules/desktop-state.cjs
  var require_desktop_state = __commonJS({
    "main-modules/desktop-state.cjs"(exports, module) {
      var { normalizeMarketSymbol: normalizeMarketSymbol2, displaySymbol: displaySymbol3 } = require_market_symbols();
      var DEFAULT_WORKSHOP_PLUGINS = Object.freeze({ "pro-market": false, heatmap: true, replay: true });
      var DEFAULTS = Object.freeze({
        theme: "system",
        sound: false,
        muted: false,
        mamaSound: false,
        volume: 0.9,
        motion: true,
        interval: 0.5,
        private: true,
        scene: 0,
        smartScene: true,
        autoActions: true,
        updateNotifications: true,
        petEnabled: true,
        petMode: "market",
        petQuote: true,
        petHideInApp: false,
        petScale: 100,
        muyuSound: false,
        muyuEffects: true,
        muyuCount: true,
        widgetEnabled: false,
        widgetTheme: "system",
        widgetSparkline: true,
        widgetBull: true,
        emotionMemory: false,
        closeSummary: false,
        quoteSourceMode: "public",
        quoteSourceFallback: false,
        workshopPlugins: DEFAULT_WORKSHOP_PLUGINS,
        quietOffice: { enabled: false, start: "09:30", end: "11:30" }
      });
      var DEFAULT_STOCKS = [
        { code: "s_sh000001", name: "\u4E0A\u8BC1\u6307\u6570", cost: 0, shares: 0 },
        { code: "s_sz399001", name: "\u6DF1\u8BC1\u6210\u6307", cost: 0, shares: 0 },
        { code: "s_sz399006", name: "\u521B\u4E1A\u677F\u6307", cost: 0, shares: 0 }
      ];
      var MAX_NEWS_FOLLOWS = 12;
      var positive = (value) => Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : 0;
      var clamp5 = (value, min, max, fallback) => Number.isFinite(Number(value)) ? Math.max(min, Math.min(max, Number(value))) : fallback;
      function normalizeSettings(raw = {}) {
        if (!raw || typeof raw !== "object") raw = {};
        const result = { ...DEFAULTS };
        result.quoteSourceMode = raw.quoteSourceMode === "custom" ? "custom" : "public";
        for (const [key, fallback] of Object.entries(DEFAULTS)) {
          if (typeof fallback === "boolean" && typeof raw[key] === "boolean") result[key] = raw[key];
        }
        result.workshopPlugins = Object.fromEntries(Object.entries(DEFAULT_WORKSHOP_PLUGINS).map(([id, fallback]) => {
          const enabled = raw.workshopPlugins?.[id];
          return [id, typeof enabled === "boolean" ? enabled : fallback];
        }));
        for (const key of ["theme", "widgetTheme"]) {
          if (["system", "light", "dark"].includes(raw[key])) result[key] = raw[key];
        }
        result.petMode = raw.petMode === "muyu" ? "muyu" : "market";
        const interval = Number(raw.interval);
        result.interval = [0.2, 0.5, 1, 2, 5, 10, 30].includes(interval) ? interval : DEFAULTS.interval;
        result.volume = clamp5(raw.volume, 0, 1, DEFAULTS.volume);
        result.petScale = clamp5(raw.petScale, 75, 125, DEFAULTS.petScale);
        result.scene = [0, 1, 2, 3].includes(Number(raw.scene)) ? Number(raw.scene) : 0;
        const quiet2 = raw.quietOffice || {};
        const validTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value));
        result.quietOffice = {
          enabled: quiet2.enabled === true,
          start: validTime(quiet2.start) ? quiet2.start : "09:30",
          end: validTime(quiet2.end) ? quiet2.end : "11:30"
        };
        return result;
      }
      function normalizeState(raw = {}) {
        if (!raw || typeof raw !== "object") raw = {};
        const seen = /* @__PURE__ */ new Set();
        const stocks = [];
        for (const item of Array.isArray(raw.stocks) ? raw.stocks : []) {
          const code = normalizeMarketSymbol2(item?.code || item?.symbol);
          if (!code || seen.has(code) || stocks.length >= 50) continue;
          seen.add(code);
          stocks.push({ code, name: String(item.name || displaySymbol3(code)).slice(0, 50), cost: positive(item.cost), shares: positive(item.shares) });
        }
        if (!stocks.length) stocks.push(...DEFAULT_STOCKS.map((stock) => ({ ...stock })));
        const selected = normalizeMarketSymbol2(raw.selected);
        const alerts2 = (Array.isArray(raw.alerts) ? raw.alerts : []).slice(0, 20).filter((item) => item && typeof item === "object").map((item) => ({
          ...item,
          presentation: item.presentation === "3d" ? "2d" : item.presentation
        }));
        const settings2 = normalizeSettings(raw.settings);
        if (raw.version === 2 && settings2.interval === 10) settings2.interval = DEFAULTS.interval;
        return {
          version: 3,
          stocks,
          selected: stocks.some((stock) => stock.code === selected) ? selected : stocks[0].code,
          settings: settings2,
          alerts: alerts2,
          news: {
            followed: [...new Set(Array.isArray(raw.news?.followed) ? raw.news.followed.filter((code) => stocks.some((stock) => stock.code === code)) : [])].slice(0, MAX_NEWS_FOLLOWS),
            notifications: raw.news?.notifications === true,
            autoTranslate: raw.news?.autoTranslate !== false
          }
        };
      }
      function migrateLegacy(values = {}) {
        const parse2 = (key, fallback) => {
          try {
            return JSON.parse(values[key] || "null") || fallback;
          } catch {
            return fallback;
          }
        };
        const old = parse2("niulai:pet-settings", {});
        const portfolio = parse2("niulai:portfolio", {});
        const stocks = parse2("niulai:saved-stocks-v1", []);
        const candidates = Array.isArray(stocks) ? [...stocks] : [];
        const selected = normalizeMarketSymbol2(values["niulai:selected-symbol"] || portfolio.symbol) || "s_sh000001";
        const existing = candidates.find((stock) => normalizeMarketSymbol2(stock?.symbol) === normalizeMarketSymbol2(portfolio.symbol));
        if (portfolio.cost > 0 && portfolio.shares > 0 && !existing) candidates.push(portfolio);
        if (!candidates.some((stock) => normalizeMarketSymbol2(stock?.symbol) === selected) && candidates.length < 50) candidates.unshift({ symbol: selected });
        if (!values["niulai:pet-settings"] && !values["niulai:saved-stocks-v1"] && !values["niulai:portfolio"] && !values["niulai:selected-symbol"]) return normalizeState();
        return normalizeState({
          stocks: candidates,
          selected,
          settings: {
            ...old,
            sound: old.muted === false && Number(old.volume) > 0,
            motion: old.motion === void 0 || Number(old.motion) > 0,
            interval: old.powerSave === false ? 5 : DEFAULTS.interval,
            petQuote: old.showQuote !== false,
            petScale: old.modelScale ? Number(old.modelScale) * 100 : 100
          },
          alerts: parse2("niulai:alert-triggers-v1", [])
        });
      }
      function dayKey(now = /* @__PURE__ */ new Date()) {
        return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
      }
      function normalizeCounts(raw = {}, now = /* @__PURE__ */ new Date()) {
        if (!raw || typeof raw !== "object") raw = {};
        const valid = (value) => Number.isSafeInteger(value) && value >= 0 ? value : 0;
        return { day: dayKey(now), total: valid(raw.total), today: raw.day === dayKey(now) ? valid(raw.today) : 0, session: valid(raw.session) };
      }
      function tapCounts(raw, reset = false, now = /* @__PURE__ */ new Date()) {
        const counts = normalizeCounts(raw, now);
        if (reset) return { ...counts, session: 0 };
        for (const key of ["total", "today", "session"]) counts[key] = Math.min(Number.MAX_SAFE_INTEGER, counts[key] + 1);
        return counts;
      }
      module.exports = { DEFAULTS, DEFAULT_STOCKS, MAX_NEWS_FOLLOWS, normalizeSettings, normalizeState, migrateLegacy, normalizeCounts, tapCounts };
    }
  });

  // niulai-android/web/bull-frames.json
  var bull_frames_default = {
    columns: 6,
    rows: 4,
    count: 24,
    sheets: {
      muyu: {
        file: "muyu-v1.webp",
        duration: 400
      },
      scratch: {
        file: "scratch-v1.webp",
        duration: 1e3
      },
      incense: {
        file: "incense-v1.webp",
        duration: 1600
      },
      clap: {
        file: "clap-v1.webp",
        duration: 800
      },
      celebrate: {
        file: "celebrate-v1.webp",
        duration: 1e3
      },
      thumb: {
        file: "thumb-v1.webp",
        duration: 1200
      },
      cheek: {
        file: "cheek-v1.webp",
        duration: 1400
      },
      cover: {
        file: "cover-v1.webp",
        duration: 1400
      },
      sleep: {
        file: "sleep-v2.webp",
        duration: 2e3
      },
      look: {
        file: "look-v1.webp",
        duration: 1600
      },
      wave: {
        file: "wave-v1.webp",
        duration: 1e3
      },
      nod: {
        file: "nod-v1.webp",
        duration: 1e3
      },
      stretch: {
        file: "stretch-v1.webp",
        duration: 1600
      },
      lean: {
        file: "lean-v1.webp",
        duration: 1200
      },
      idle: {
        file: "idle-v1.webp",
        duration: 2400
      }
    },
    clips: {
      loading: {
        sheet: "look",
        rest: 1200
      },
      offline: {
        sheet: "cheek",
        rest: 1200
      },
      preopen: {
        sheet: "stretch",
        rest: 1200
      },
      opening: {
        sheet: "lean",
        rest: 1200
      },
      rise: {
        sheet: "thumb",
        rest: 1200
      },
      rally: {
        sheet: "celebrate",
        rest: 1200
      },
      fall: {
        sheet: "cheek",
        rest: 1200
      },
      slump: {
        sheet: "sleep",
        rest: 1200
      },
      surge: {
        sheet: "celebrate",
        rest: 1200
      },
      drop: {
        sheet: "cover",
        rest: 1200
      },
      rebound: {
        sheet: "lean",
        rest: 1200
      },
      pullback: {
        sheet: "nod",
        rest: 1200
      },
      near: {
        sheet: "scratch",
        rest: 1200
      },
      flat: {
        sheet: "look",
        rest: 1200
      },
      lunch: {
        sheet: "sleep",
        rest: 1600
      },
      closed: {
        sheet: "sleep",
        rest: 1600
      },
      weekend: {
        sheet: "sleep",
        rest: 1600
      },
      wave: {
        sheet: "wave",
        rest: 1200
      },
      nod: {
        sheet: "nod",
        rest: 1200
      },
      happy: {
        sheet: "celebrate",
        rest: 1200
      },
      annoyed: {
        sheet: "look",
        rest: 1200
      },
      clap: {
        sheet: "clap",
        rest: 1200
      },
      incense: {
        sheet: "incense",
        rest: 1200
      },
      cover: {
        sheet: "cover",
        rest: 1200
      },
      scratch: {
        sheet: "scratch",
        rest: 1200
      },
      muyu: {
        sheet: "muyu",
        rest: 0
      },
      idle: {
        sheet: "idle",
        rest: 1600
      }
    }
  };

  // niulai-android/web/frame-player.mjs
  var FramePlayer = class {
    constructor() {
      this.id = "idle";
      this.started = 0;
      this.knocking = false;
      this.queuedKnock = false;
      this.pausedAt = null;
      this.strokeDuration = 400;
      this.lastKnock = -Infinity;
    }
    state(id, now = performance.now(), replay = false) {
      if (!bull_frames_default.clips[id]) id = "loading";
      if (id === this.id && !replay) return;
      if (id === "muyu" && this.id === id && replay && this.knocking && now - this.started < this.strokeDuration) {
        this.queuedKnock = true;
        this.lastKnock = now;
        return;
      }
      this.id = id;
      this.started = this.pausedAt ?? now;
      this.knocking = id === "muyu" && replay;
      if (this.knocking) {
        this.lastKnock = now;
        this.strokeDuration = 400;
      }
      this.queuedKnock = false;
    }
    pause(value, now = performance.now()) {
      if (value && this.pausedAt === null) this.pausedAt = now;
      if (!value && this.pausedAt !== null) {
        this.started += now - this.pausedAt;
        this.pausedAt = null;
      }
      if (value) this.queuedKnock = false;
    }
    frame(now = performance.now(), moving = true) {
      const clip = bull_frames_default.clips[this.id];
      const sheet = bull_frames_default.sheets[clip.sheet];
      let duration = this.id === "muyu" ? this.strokeDuration : sheet.duration;
      let elapsed = Math.max(0, (this.pausedAt ?? now) - this.started);
      if (!moving || this.id === "muyu" && !this.knocking) return { sheet: clip.sheet, index: 0, elapsed: 0 };
      if (this.id === "muyu" && elapsed >= duration) {
        if (this.queuedKnock && elapsed < duration * 2) {
          this.started += duration;
          elapsed -= duration;
          duration = this.strokeDuration = now - this.lastKnock < 180 ? 300 : 400;
          this.queuedKnock = false;
        } else {
          this.knocking = false;
          this.queuedKnock = false;
          return { sheet: clip.sheet, index: 0, elapsed: 0 };
        }
      }
      const time2 = elapsed % (duration + clip.rest);
      const index = time2 >= duration ? 23 : Math.min(23, Math.floor(time2 * 24 / duration));
      return { sheet: clip.sheet, index, elapsed: time2 };
    }
  };

  // niulai-android/web/motion-catalog.json
  var motion_catalog_default = [
    {
      id: "loading",
      label: "\u7B49\u5F85\u884C\u60C5",
      action: "\u62AC\u5934\u5F20\u671B",
      tone: "neutral",
      effect: "dots",
      sprite: 0
    },
    {
      id: "offline",
      label: "\u66F4\u65B0\u5EF6\u8FDF",
      action: "\u6258\u816E\u7B49\u5019",
      tone: "neutral",
      effect: "dots",
      sprite: 0
    },
    {
      id: "preopen",
      label: "\u5F00\u76D8\u524D",
      action: "\u4F38\u5C55\u524D\u8E44",
      tone: "neutral",
      effect: "none",
      sprite: 4
    },
    {
      id: "opening",
      label: "\u5F00\u76D8\u65F6\u6BB5",
      action: "\u63A2\u5934\u770B\u76D8",
      tone: "neutral",
      effect: "spark",
      sprite: 4
    },
    {
      id: "rise",
      label: "\u4E0A\u6DA8",
      action: "\u7AD6\u8E44\u70B9\u5934",
      tone: "rise",
      effect: "up",
      sprite: 4
    },
    {
      id: "rally",
      label: "\u660E\u663E\u4E0A\u6DA8",
      action: "\u4E3E\u8E44\u5E86\u795D",
      tone: "rise",
      effect: "spark",
      sprite: 2
    },
    {
      id: "fall",
      label: "\u4E0B\u8DCC",
      action: "\u6258\u816E\u8F7B\u6643",
      tone: "fall",
      effect: "down",
      sprite: 5
    },
    {
      id: "slump",
      label: "\u660E\u663E\u4E0B\u8DCC",
      action: "\u4F4E\u5934\u7F13\u4E00\u7F13",
      tone: "fall",
      effect: "none",
      sprite: 7
    },
    {
      id: "surge",
      label: "\u77ED\u65F6\u4E0A\u884C",
      action: "\u8F7B\u8DC3\u518D\u7AD9\u7A33",
      tone: "rise",
      effect: "up",
      sprite: 2
    },
    {
      id: "drop",
      label: "\u77ED\u65F6\u56DE\u843D",
      action: "\u62AC\u8E44\u6342\u773C",
      tone: "fall",
      effect: "down",
      sprite: 6
    },
    {
      id: "rebound",
      label: "\u4F4E\u4F4D\u56DE\u5347",
      action: "\u63A2\u5934\u518D\u770B\u770B",
      tone: "rise",
      effect: "up",
      sprite: 4
    },
    {
      id: "pullback",
      label: "\u9AD8\u4F4D\u56DE\u843D",
      action: "\u4F4E\u5934\u770B\u770B",
      tone: "fall",
      effect: "down",
      sprite: 5
    },
    {
      id: "near",
      label: "\u6628\u6536\u9644\u8FD1",
      action: "\u6320\u5934\u770B\u770B",
      tone: "neutral",
      effect: "none",
      sprite: 0
    },
    {
      id: "flat",
      label: "\u7A84\u5E45\u6CE2\u52A8",
      action: "\u5DE6\u53F3\u770B\u770B",
      tone: "neutral",
      effect: "none",
      sprite: 0
    },
    {
      id: "lunch",
      label: "\u5348\u95F4\u4F11\u5E02",
      action: "\u772F\u773C\u6253\u76F9",
      tone: "neutral",
      effect: "sleep",
      sprite: 7
    },
    {
      id: "closed",
      label: "\u5E38\u89C4\u65F6\u6BB5\u5916",
      action: "\u4F4E\u5934\u4F11\u606F",
      tone: "neutral",
      effect: "none",
      sprite: 7
    },
    {
      id: "weekend",
      label: "\u5468\u672B\u4F11\u5E02",
      action: "\u8DB4\u4F4E\u6253\u76F9",
      tone: "neutral",
      effect: "sleep",
      sprite: 7
    },
    {
      id: "wave",
      label: "\u62DB\u624B",
      action: "\u62AC\u8D77\u4E00\u53EA\u524D\u8E44",
      tone: "neutral",
      effect: "spark",
      manual: true,
      sprite: 4
    },
    {
      id: "nod",
      label: "\u70B9\u5934",
      action: "\u8F7B\u8F7B\u70B9\u4E24\u4E0B",
      tone: "neutral",
      effect: "none",
      manual: true,
      sprite: 4
    },
    {
      id: "happy",
      label: "\u5F00\u5FC3",
      action: "\u4E3E\u8E44\u8F7B\u8DC3",
      tone: "rise",
      effect: "spark",
      manual: true,
      sprite: 2
    },
    {
      id: "annoyed",
      label: "\u522B\u6320\u4E86",
      action: "\u8F6C\u5934\u8EB2\u4E00\u4E0B",
      tone: "neutral",
      effect: "none",
      manual: true,
      sprite: 0
    },
    {
      id: "clap",
      label: "\u4E0A\u6DA8",
      action: "\u62CD\u8E44\u9F13\u638C",
      tone: "rise",
      effect: "spark",
      sprite: 3
    },
    {
      id: "incense",
      label: "\u4E0B\u8DCC",
      action: "\u4E0A\u9999\u8F7B\u70B9\u5934",
      tone: "fall",
      effect: "smoke",
      sprite: 1
    },
    {
      id: "cover",
      label: "\u660E\u663E\u4E0B\u8DCC",
      action: "\u62AC\u8E44\u6342\u773C",
      tone: "fall",
      effect: "none",
      sprite: 6
    },
    {
      id: "scratch",
      label: "\u6320\u5934",
      action: "\u524D\u8E44\u6320\u6320\u5934",
      tone: "neutral",
      effect: "none",
      sprite: 0,
      manual: true
    },
    {
      id: "muyu",
      label: "\u6572\u6728\u9C7C",
      action: "\u6728\u69CC\u6572\u51FB",
      tone: "neutral",
      effect: "knock",
      sprite: 8,
      manual: true
    },
    {
      id: "idle",
      label: "\u725B\u6765",
      action: "\u547C\u5438\u7728\u773C",
      tone: "neutral",
      effect: "none",
      sprite: 4,
      manual: true
    }
  ];

  // niulai-android/web/bull-motion.mjs
  var sheets = /* @__PURE__ */ new Map();
  var preparedCaches = /* @__PURE__ */ new WeakMap();
  function loadSheet(name, assetBase, prepareSheet) {
    let cache = sheets;
    if (prepareSheet) {
      if (!preparedCaches.has(prepareSheet)) preparedCaches.set(prepareSheet, /* @__PURE__ */ new Map());
      cache = preparedCaches.get(prepareSheet);
    }
    const key = assetBase + name;
    if (cache.has(key)) {
      const promise2 = cache.get(key);
      cache.delete(key);
      cache.set(key, promise2);
      return promise2;
    }
    const promise = new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = async () => {
        try {
          resolve(prepareSheet ? await prepareSheet(image, name) : image);
        } catch (error) {
          cache.delete(key);
          reject(error);
        }
      };
      image.onerror = () => {
        cache.delete(key);
        reject(new Error("\u52A8\u753B\u52A0\u8F7D\u5931\u8D25"));
      };
      image.src = assetBase + bull_frames_default.sheets[name].file;
    });
    cache.set(key, promise);
    if (cache.size > 4) cache.delete(cache.keys().next().value);
    return promise;
  }
  var BullMotion = class {
    constructor(canvas, fallback, { assetBase = "assets/frames/", player = new FramePlayer(), fps = 60, miniFps = 30, transitionMs = 0, breathing = false, prepareSheet = null, highQuality = false, active = true, initialState = "idle" } = {}) {
      this.canvas = canvas;
      this.fallback = fallback;
      this.assetBase = assetBase;
      this.player = player;
      this.fps = fps;
      this.miniFps = miniFps;
      this.transitionMs = transitionMs;
      this.breathing = breathing;
      this.prepareSheet = prepareSheet;
      this.highQuality = highQuality;
      this.active = active;
      this.motion = true;
      this.mini = false;
      this.raf = 0;
      this.last = 0;
      this.requested = 0;
      this.sheet = null;
      this.draw = this.draw.bind(this);
      if (initialState) this.state(initialState);
    }
    async select(id, replay, options) {
      if (!bull_frames_default.clips[id]) id = "loading";
      const name = bull_frames_default.clips[id].sheet;
      const request = ++this.requested;
      try {
        const image = this.sheetName === name ? this.sheet : await this.loadMotionSheet(name);
        if (request !== this.requested) return;
        const now = performance.now();
        if (this.transitionMs && this.sheet && this.sheetName !== name && this.active && this.motion) {
          const snapshot = document.createElement("canvas");
          snapshot.width = this.canvas.width;
          snapshot.height = this.canvas.height;
          snapshot.getContext("2d").drawImage(this.canvas, 0, 0);
          this.transition = { image: snapshot, started: this.player.pausedAt ?? now };
        } else if (this.sheetName !== name) this.transition = null;
        this.sheet = image;
        this.sheetName = name;
        this.player.state(id, now, replay, options);
        this.renderKey = null;
        this.wake();
      } catch (error) {
        if (request === this.requested) this.target = null;
        console.error(error);
      }
    }
    state(id) {
      if (this.target === id) return this.pending;
      this.target = id;
      return this.pending = this.select(id, false);
    }
    replay(id, options) {
      this.target = id;
      return this.pending = this.select(id, true, options);
    }
    loadMotionSheet(name) {
      return loadSheet(name, this.assetBase, this.prepareSheet);
    }
    getDrawing(frame) {
      return { image: this.sheet, index: frame.index, columns: bull_frames_default.columns, rows: bull_frames_default.rows, key: frame.index };
    }
    configure(active, motion) {
      if (this.active === active && this.motion === motion) return;
      this.active = active;
      this.motion = motion;
      const now = performance.now();
      if (active && motion && this.player.pausedAt !== null && this.transition) this.transition.started += now - this.player.pausedAt;
      this.player.pause(!active || !motion, now);
      if (!motion) this.transition = null;
      this.renderKey = null;
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      if (active) {
        this.last = -Infinity;
        this.draw(now);
      }
    }
    wake() {
      if (this.active && !this.raf) this.draw();
    }
    draw(now = performance.now()) {
      this.raf = 0;
      if (!this.active) return;
      const rate = this.player.id === "muyu" && this.player.knocking ? this.mini ? 30 : 60 : this.mini ? this.miniFps : this.fps;
      const interval = 1e3 / rate;
      const elapsed = now - this.last;
      if (this.motion && elapsed < interval - 0.5) {
        this.raf = requestAnimationFrame(this.draw);
        return;
      }
      this.last = this.motion && elapsed >= interval && elapsed < interval * 3 ? now - elapsed % interval : now;
      const w = this.canvas.width, h3 = this.canvas.height;
      const size = this.mini ? Math.min(w * 1.04, h3 * 1.08) : Math.min(w * 0.94, h3 * 0.96);
      const frame = this.player.frame(now, this.motion);
      const drawing = this.getDrawing(frame);
      const clock = this.player.pausedAt ?? now;
      const clip = bull_frames_default.clips[this.player.id];
      const duration = bull_frames_default.sheets[clip.sheet].duration;
      const smooth2 = (value) => {
        const t2 = Math.min(1, Math.max(0, value));
        return t2 * t2 * (3 - 2 * t2);
      };
      const restWeight = this.player.id === "idle" ? 1 : smooth2((frame.elapsed - duration) / 180) * smooth2((duration + clip.rest - frame.elapsed) / 180);
      const breath = this.breathing && this.motion && this.player.id !== "muyu" ? (1 - Math.cos((clock - this.player.started) * Math.PI * 2 / 4200)) * 0.5 * restWeight : 0;
      const width = size * (1 + breath * 3e-3), height = size * (1 + breath * 8e-3);
      const x3 = (w - width) / 2, y3 = h3 - height - h3 * 0.01;
      const blend = this.transition ? smooth2((clock - this.transition.started) / this.transitionMs) : 1;
      if (blend >= 1) this.transition = null;
      const continuous = breath > 0 || this.transition || this.hasContinuousEffects(frame);
      const key = [this.sheetName, frame.index, w, h3, this.mini, this.motion, continuous ? clock : 0, drawing.key].join(":");
      const ticking = this.motion && (this.player.id !== "muyu" || this.player.knocking || this.transition);
      if (key === this.renderKey) {
        if (ticking) this.raf = requestAnimationFrame(this.draw);
        return;
      }
      this.renderKey = key;
      const ctx = this.canvas.getContext("2d");
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = this.highQuality ? "high" : "low";
      ctx.clearRect(0, 0, w, h3);
      let target = ctx;
      if (this.transition) {
        this.layer ||= document.createElement("canvas");
        if (this.layer.width !== w) this.layer.width = w;
        if (this.layer.height !== h3) this.layer.height = h3;
        target = this.layer.getContext("2d");
        target.clearRect(0, 0, w, h3);
      }
      if (drawing.image) {
        const sw = (drawing.image.naturalWidth || drawing.image.width) / drawing.columns, sh = (drawing.image.naturalHeight || drawing.image.height) / drawing.rows;
        target.drawImage(drawing.image, drawing.index % drawing.columns * sw, Math.floor(drawing.index / drawing.columns) * sh, sw, sh, x3, y3, width, height);
        this.drawEffects(target, { frame, clock, x: x3, y: y3, width, height });
      } else if (this.fallback) target.drawImage(this.fallback, x3, y3, width, height);
      if (this.transition) {
        ctx.save();
        ctx.globalAlpha = 1 - blend;
        ctx.drawImage(this.transition.image, 0, 0, w, h3);
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = blend;
        ctx.drawImage(this.layer, 0, 0);
        ctx.restore();
      }
      if (ticking) this.raf = requestAnimationFrame(this.draw);
    }
    hasContinuousEffects() {
      return false;
    }
    drawEffects() {
    }
    close() {
      this.active = false;
      this.requested++;
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.sheet = null;
      this.transition = null;
      this.layer = null;
    }
  };

  // renderer-modules/desktop-frame-player.js
  var DesktopFramePlayer = class extends FramePlayer {
    state(id, now = performance.now(), replay = false, { finishCurrent = false } = {}) {
      if (!bull_frames_default.clips[id]) id = "loading";
      const clock = this.pausedAt ?? now;
      if (!replay && id !== "muyu" && bull_frames_default.clips[id].sheet === bull_frames_default.clips[this.id].sheet) {
        if (id !== this.id) this.pendingGesture = null;
        this.id = id;
        return;
      }
      if (finishCurrent && replay && id === this.id && id !== "muyu") {
        const duration = bull_frames_default.sheets[bull_frames_default.clips[id].sheet].duration;
        const elapsed = clock - this.started;
        const cycle = duration + bull_frames_default.clips[id].rest;
        if (elapsed >= 0 && elapsed % cycle < duration) {
          this.pendingGesture = { id, at: this.started + Math.floor(elapsed / cycle) * cycle + duration };
          return;
        }
      }
      this.pendingGesture = null;
      super.state(id, now, replay);
    }
    frame(now = performance.now(), moving = true) {
      const clock = this.pausedAt ?? now;
      if (moving && this.pendingGesture && clock >= this.pendingGesture.at) {
        const pending = this.pendingGesture;
        this.pendingGesture = null;
        if (clock - pending.at < 250) super.state(pending.id, pending.at, true);
      }
      return super.frame(now, moving);
    }
    pause(value, now = performance.now()) {
      if (value) this.pendingGesture = null;
      super.pause(value, now);
    }
  };

  // renderer-modules/desktop-frame-colors.json
  var desktop_frame_colors_default = {
    reference: "idle-v1.webp: median of 24 opaque-material frame medians",
    sourceHashes: {
      muyu: "1802307826ad2b1ef86aa1d484a928ccaa7aab86a5fe409dc69ed7f22f438bc1",
      scratch: "b8c290633073235152b15c1fcbc454be21322bedcc39a971f57bded677b42fe5",
      incense: "81603d55db271fd6d7754474d1e216b9caf73cda7392d80861255ac08c0c03e3",
      clap: "3a0e193c938b3b65dfb1370c510d7917a56bfb187473991c803b06f107d38c91",
      celebrate: "b0e2394e4a818aa62d845df3c4492c1e964036616c162f7c57bdfade9b2302a7",
      thumb: "617ab3092f8e1529f933c7835fb17324900410f1a6fd10f628b0dc183dba4c58",
      cheek: "e65523a40923cf6c05d668d4d00197cb5277f8dd0d92791c9b68c9bda988f111",
      cover: "5a802c0cd8c55a81637bf63a7a5578da78ac825f2c129656456e1d35860633e7",
      sleep: "aea442cab83b3d63c762be8367bbb6481b2248bd89e9af45ca256b2b36e97711",
      look: "5bc6b49e1a61adc0010270e2b053678f949f73422e2bcc9e0466b319eeddea16",
      wave: "68482e1464450e5f7cc63c1d0da3f9f9f9cd108dbdc1d7a4268768bc0d0bab24",
      nod: "324a9ef0583558173d3b67855ff5ba0751a4a49f8449364a04f5684065703543",
      stretch: "26894fc1459d240cb65680607f80fc4eeb23c48b01ca5405ef5c5505ff26fecd",
      lean: "ec487dcd25b29055a12562cd5fef764bd2cf90fbedd706db05f34e56d7bb4d1c",
      idle: "72d5b43ec10c866c54531195d329bb84fbde768f8773c29d688bc2dddbfe5f15"
    },
    target: {
      gold: [
        237,
        149,
        60
      ],
      pink: [
        218,
        151,
        150
      ]
    },
    sheets: {
      muyu: [
        {
          gold: [
            237,
            149,
            65
          ],
          pink: [
            224,
            158,
            158
          ]
        },
        {
          gold: [
            238,
            150,
            65
          ],
          pink: [
            227,
            161,
            162
          ]
        },
        {
          gold: [
            237,
            150,
            65
          ],
          pink: [
            228,
            162,
            164
          ]
        },
        {
          gold: [
            236,
            148,
            62
          ],
          pink: [
            226,
            160,
            162
          ]
        },
        {
          gold: [
            235,
            147,
            62
          ],
          pink: [
            227,
            162,
            164
          ]
        },
        {
          gold: [
            234,
            146,
            60
          ],
          pink: [
            226,
            159,
            160
          ]
        },
        {
          gold: [
            232,
            145,
            59
          ],
          pink: [
            224,
            158,
            159
          ]
        },
        {
          gold: [
            232,
            144,
            58
          ],
          pink: [
            225,
            158,
            159
          ]
        },
        {
          gold: [
            232,
            145,
            58
          ],
          pink: [
            225,
            159,
            160
          ]
        },
        {
          gold: [
            233,
            145,
            58
          ],
          pink: [
            224,
            157,
            158
          ]
        },
        {
          gold: [
            234,
            146,
            61
          ],
          pink: [
            225,
            158,
            160
          ]
        },
        {
          gold: [
            236,
            148,
            62
          ],
          pink: [
            224,
            158,
            159
          ]
        },
        {
          gold: [
            237,
            149,
            62
          ],
          pink: [
            225,
            158,
            159
          ]
        },
        {
          gold: [
            236,
            147,
            63
          ],
          pink: [
            224,
            158,
            159
          ]
        },
        {
          gold: [
            232,
            144,
            59
          ],
          pink: [
            223,
            156,
            157
          ]
        },
        {
          gold: [
            230,
            142,
            56
          ],
          pink: [
            221,
            154,
            155
          ]
        },
        {
          gold: [
            233,
            145,
            59
          ],
          pink: [
            224,
            158,
            159
          ]
        },
        {
          gold: [
            232,
            144,
            58
          ],
          pink: [
            224,
            157,
            159
          ]
        },
        {
          gold: [
            233,
            145,
            59
          ],
          pink: [
            225,
            159,
            160
          ]
        },
        {
          gold: [
            233,
            146,
            60
          ],
          pink: [
            225,
            158,
            160
          ]
        },
        {
          gold: [
            235,
            147,
            62
          ],
          pink: [
            224,
            157,
            158
          ]
        },
        {
          gold: [
            236,
            148,
            64
          ],
          pink: [
            224,
            157,
            158
          ]
        },
        {
          gold: [
            237,
            149,
            65
          ],
          pink: [
            225,
            159,
            160
          ]
        },
        {
          gold: [
            236,
            149,
            65
          ],
          pink: [
            224,
            157,
            159
          ]
        }
      ],
      scratch: [
        {
          gold: [
            239,
            155,
            66
          ],
          pink: [
            217,
            154,
            155
          ]
        },
        {
          gold: [
            238,
            155,
            67
          ],
          pink: [
            219,
            155,
            154
          ]
        },
        {
          gold: [
            238,
            155,
            66
          ],
          pink: [
            219,
            154,
            155
          ]
        },
        {
          gold: [
            237,
            152,
            63
          ],
          pink: [
            218,
            154,
            155
          ]
        },
        {
          gold: [
            235,
            150,
            61
          ],
          pink: [
            218,
            154,
            154
          ]
        },
        {
          gold: [
            233,
            148,
            59
          ],
          pink: [
            216,
            153,
            152
          ]
        },
        {
          gold: [
            233,
            148,
            60
          ],
          pink: [
            217,
            153,
            154
          ]
        },
        {
          gold: [
            233,
            148,
            59
          ],
          pink: [
            219,
            155,
            156
          ]
        },
        {
          gold: [
            233,
            148,
            59
          ],
          pink: [
            219,
            154,
            155
          ]
        },
        {
          gold: [
            233,
            147,
            58
          ],
          pink: [
            219,
            155,
            154
          ]
        },
        {
          gold: [
            233,
            147,
            59
          ],
          pink: [
            218,
            154,
            153
          ]
        },
        {
          gold: [
            233,
            147,
            58
          ],
          pink: [
            220,
            156,
            156
          ]
        },
        {
          gold: [
            233,
            147,
            58
          ],
          pink: [
            219,
            156,
            157
          ]
        },
        {
          gold: [
            233,
            147,
            59
          ],
          pink: [
            217,
            154,
            153
          ]
        },
        {
          gold: [
            232,
            147,
            59
          ],
          pink: [
            218,
            155,
            154
          ]
        },
        {
          gold: [
            232,
            146,
            57
          ],
          pink: [
            217,
            155,
            154
          ]
        },
        {
          gold: [
            233,
            148,
            59
          ],
          pink: [
            217,
            153,
            152
          ]
        },
        {
          gold: [
            232,
            147,
            59
          ],
          pink: [
            217,
            154,
            153
          ]
        },
        {
          gold: [
            233,
            148,
            60
          ],
          pink: [
            217,
            154,
            153
          ]
        },
        {
          gold: [
            237,
            153,
            66
          ],
          pink: [
            217,
            153,
            152
          ]
        },
        {
          gold: [
            238,
            153,
            65
          ],
          pink: [
            217,
            152,
            152
          ]
        },
        {
          gold: [
            238,
            154,
            65
          ],
          pink: [
            217,
            153,
            153
          ]
        },
        {
          gold: [
            238,
            154,
            66
          ],
          pink: [
            217,
            153,
            153
          ]
        },
        {
          gold: [
            238,
            153,
            65
          ],
          pink: [
            218,
            153,
            153
          ]
        }
      ],
      incense: [
        {
          gold: [
            240,
            153,
            66
          ],
          pink: [
            224,
            161,
            160
          ]
        },
        {
          gold: [
            240,
            153,
            67
          ],
          pink: [
            222,
            157,
            156
          ]
        },
        {
          gold: [
            237,
            149,
            63
          ],
          pink: [
            224,
            161,
            160
          ]
        },
        {
          gold: [
            235,
            145,
            61
          ],
          pink: [
            225,
            162,
            160
          ]
        },
        {
          gold: [
            228,
            138,
            57
          ],
          pink: [
            226,
            163,
            161
          ]
        },
        {
          gold: [
            227,
            137,
            55
          ],
          pink: [
            226,
            164,
            162
          ]
        },
        {
          gold: [
            223,
            134,
            54
          ],
          pink: [
            226,
            164,
            162
          ]
        },
        {
          gold: [
            222,
            133,
            52
          ],
          pink: [
            225,
            162,
            159
          ]
        },
        {
          gold: [
            221,
            132,
            52
          ],
          pink: [
            225,
            161,
            158
          ]
        },
        {
          gold: [
            220,
            131,
            51
          ],
          pink: [
            225,
            161,
            158
          ]
        },
        {
          gold: [
            230,
            139,
            56
          ],
          pink: [
            224,
            162,
            158
          ]
        },
        {
          gold: [
            232,
            142,
            59
          ],
          pink: [
            223,
            162,
            158
          ]
        },
        {
          gold: [
            233,
            144,
            60
          ],
          pink: [
            223,
            161,
            159
          ]
        },
        {
          gold: [
            234,
            144,
            60
          ],
          pink: [
            223,
            161,
            158
          ]
        },
        {
          gold: [
            232,
            142,
            59
          ],
          pink: [
            226,
            164,
            161
          ]
        },
        {
          gold: [
            232,
            141,
            58
          ],
          pink: [
            225,
            162,
            160
          ]
        },
        {
          gold: [
            232,
            142,
            59
          ],
          pink: [
            225,
            161,
            159
          ]
        },
        {
          gold: [
            232,
            141,
            58
          ],
          pink: [
            225,
            164,
            162
          ]
        },
        {
          gold: [
            234,
            144,
            60
          ],
          pink: [
            228,
            165,
            164
          ]
        },
        {
          gold: [
            235,
            145,
            61
          ],
          pink: [
            224,
            162,
            160
          ]
        },
        {
          gold: [
            237,
            148,
            63
          ],
          pink: [
            226,
            162,
            160
          ]
        },
        {
          gold: [
            238,
            149,
            65
          ],
          pink: [
            225,
            160,
            159
          ]
        },
        {
          gold: [
            240,
            152,
            67
          ],
          pink: [
            224,
            158,
            158
          ]
        },
        {
          gold: [
            240,
            152,
            67
          ],
          pink: [
            221,
            155,
            153
          ]
        }
      ],
      clap: [
        {
          gold: [
            238,
            153,
            61
          ],
          pink: [
            225,
            158,
            156
          ]
        },
        {
          gold: [
            239,
            153,
            61
          ],
          pink: [
            227,
            161,
            158
          ]
        },
        {
          gold: [
            238,
            153,
            61
          ],
          pink: [
            228,
            161,
            158
          ]
        },
        {
          gold: [
            238,
            152,
            61
          ],
          pink: [
            227,
            160,
            157
          ]
        },
        {
          gold: [
            235,
            149,
            58
          ],
          pink: [
            228,
            162,
            158
          ]
        },
        {
          gold: [
            231,
            144,
            55
          ],
          pink: [
            228,
            161,
            157
          ]
        },
        {
          gold: [
            231,
            145,
            56
          ],
          pink: [
            226,
            162,
            158
          ]
        },
        {
          gold: [
            233,
            146,
            57
          ],
          pink: [
            228,
            163,
            159
          ]
        },
        {
          gold: [
            233,
            144,
            56
          ],
          pink: [
            230,
            164,
            161
          ]
        },
        {
          gold: [
            234,
            146,
            57
          ],
          pink: [
            231,
            164,
            161
          ]
        },
        {
          gold: [
            237,
            150,
            60
          ],
          pink: [
            231,
            165,
            161
          ]
        },
        {
          gold: [
            234,
            147,
            57
          ],
          pink: [
            231,
            163,
            161
          ]
        },
        {
          gold: [
            230,
            144,
            56
          ],
          pink: [
            230,
            166,
            163
          ]
        },
        {
          gold: [
            229,
            143,
            55
          ],
          pink: [
            230,
            165,
            161
          ]
        },
        {
          gold: [
            230,
            143,
            56
          ],
          pink: [
            230,
            164,
            161
          ]
        },
        {
          gold: [
            231,
            143,
            55
          ],
          pink: [
            230,
            165,
            161
          ]
        },
        {
          gold: [
            236,
            150,
            60
          ],
          pink: [
            230,
            164,
            161
          ]
        },
        {
          gold: [
            231,
            143,
            55
          ],
          pink: [
            232,
            168,
            165
          ]
        },
        {
          gold: [
            230,
            143,
            56
          ],
          pink: [
            230,
            164,
            161
          ]
        },
        {
          gold: [
            234,
            148,
            58
          ],
          pink: [
            228,
            163,
            159
          ]
        },
        {
          gold: [
            237,
            151,
            60
          ],
          pink: [
            227,
            159,
            156
          ]
        },
        {
          gold: [
            237,
            150,
            58
          ],
          pink: [
            226,
            158,
            156
          ]
        },
        {
          gold: [
            237,
            150,
            59
          ],
          pink: [
            227,
            159,
            156
          ]
        },
        {
          gold: [
            236,
            150,
            59
          ],
          pink: [
            227,
            159,
            156
          ]
        }
      ],
      celebrate: [
        {
          gold: [
            235,
            151,
            65
          ],
          pink: [
            218,
            153,
            153
          ]
        },
        {
          gold: [
            236,
            151,
            64
          ],
          pink: [
            220,
            154,
            155
          ]
        },
        {
          gold: [
            236,
            151,
            65
          ],
          pink: [
            220,
            155,
            155
          ]
        },
        {
          gold: [
            235,
            150,
            63
          ],
          pink: [
            219,
            155,
            154
          ]
        },
        {
          gold: [
            234,
            148,
            62
          ],
          pink: [
            219,
            154,
            154
          ]
        },
        {
          gold: [
            230,
            144,
            60
          ],
          pink: [
            219,
            155,
            153
          ]
        },
        {
          gold: [
            228,
            141,
            58
          ],
          pink: [
            220,
            156,
            155
          ]
        },
        {
          gold: [
            225,
            138,
            55
          ],
          pink: [
            220,
            156,
            155
          ]
        },
        {
          gold: [
            223,
            134,
            53
          ],
          pink: [
            221,
            156,
            156
          ]
        },
        {
          gold: [
            226,
            139,
            56
          ],
          pink: [
            221,
            155,
            155
          ]
        },
        {
          gold: [
            227,
            140,
            56
          ],
          pink: [
            222,
            156,
            157
          ]
        },
        {
          gold: [
            228,
            142,
            57
          ],
          pink: [
            220,
            154,
            154
          ]
        },
        {
          gold: [
            228,
            142,
            58
          ],
          pink: [
            220,
            155,
            156
          ]
        },
        {
          gold: [
            227,
            140,
            56
          ],
          pink: [
            220,
            154,
            155
          ]
        },
        {
          gold: [
            227,
            139,
            56
          ],
          pink: [
            222,
            156,
            155
          ]
        },
        {
          gold: [
            226,
            137,
            54
          ],
          pink: [
            221,
            156,
            156
          ]
        },
        {
          gold: [
            224,
            137,
            54
          ],
          pink: [
            220,
            156,
            155
          ]
        },
        {
          gold: [
            227,
            140,
            57
          ],
          pink: [
            219,
            154,
            153
          ]
        },
        {
          gold: [
            232,
            146,
            61
          ],
          pink: [
            220,
            156,
            155
          ]
        },
        {
          gold: [
            235,
            149,
            63
          ],
          pink: [
            220,
            155,
            155
          ]
        },
        {
          gold: [
            235,
            150,
            63
          ],
          pink: [
            220,
            155,
            156
          ]
        },
        {
          gold: [
            235,
            150,
            63
          ],
          pink: [
            219,
            154,
            154
          ]
        },
        {
          gold: [
            236,
            150,
            63
          ],
          pink: [
            221,
            154,
            154
          ]
        },
        {
          gold: [
            235,
            150,
            63
          ],
          pink: [
            220,
            153,
            153
          ]
        }
      ],
      thumb: [
        {
          gold: [
            237,
            153,
            68
          ],
          pink: [
            215,
            152,
            151
          ]
        },
        {
          gold: [
            237,
            152,
            67
          ],
          pink: [
            216,
            153,
            153
          ]
        },
        {
          gold: [
            237,
            152,
            67
          ],
          pink: [
            216,
            153,
            152
          ]
        },
        {
          gold: [
            235,
            150,
            66
          ],
          pink: [
            216,
            153,
            152
          ]
        },
        {
          gold: [
            233,
            148,
            64
          ],
          pink: [
            214,
            152,
            150
          ]
        },
        {
          gold: [
            232,
            147,
            63
          ],
          pink: [
            215,
            151,
            149
          ]
        },
        {
          gold: [
            233,
            148,
            63
          ],
          pink: [
            215,
            152,
            152
          ]
        },
        {
          gold: [
            232,
            147,
            63
          ],
          pink: [
            216,
            152,
            152
          ]
        },
        {
          gold: [
            232,
            147,
            63
          ],
          pink: [
            215,
            151,
            150
          ]
        },
        {
          gold: [
            230,
            144,
            61
          ],
          pink: [
            210,
            148,
            146
          ]
        },
        {
          gold: [
            228,
            142,
            59
          ],
          pink: [
            211,
            148,
            146
          ]
        },
        {
          gold: [
            227,
            141,
            59
          ],
          pink: [
            211,
            147,
            145
          ]
        },
        {
          gold: [
            228,
            141,
            59
          ],
          pink: [
            210,
            148,
            146
          ]
        },
        {
          gold: [
            231,
            144,
            61
          ],
          pink: [
            212,
            149,
            148
          ]
        },
        {
          gold: [
            231,
            145,
            61
          ],
          pink: [
            214,
            151,
            149
          ]
        },
        {
          gold: [
            232,
            146,
            62
          ],
          pink: [
            214,
            150,
            149
          ]
        },
        {
          gold: [
            233,
            148,
            63
          ],
          pink: [
            215,
            152,
            151
          ]
        },
        {
          gold: [
            233,
            148,
            65
          ],
          pink: [
            216,
            152,
            151
          ]
        },
        {
          gold: [
            234,
            149,
            66
          ],
          pink: [
            215,
            151,
            151
          ]
        },
        {
          gold: [
            236,
            151,
            67
          ],
          pink: [
            217,
            153,
            152
          ]
        },
        {
          gold: [
            238,
            154,
            69
          ],
          pink: [
            218,
            155,
            154
          ]
        },
        {
          gold: [
            238,
            153,
            68
          ],
          pink: [
            217,
            155,
            154
          ]
        },
        {
          gold: [
            238,
            154,
            69
          ],
          pink: [
            217,
            153,
            152
          ]
        },
        {
          gold: [
            238,
            154,
            69
          ],
          pink: [
            216,
            153,
            153
          ]
        }
      ],
      cheek: [
        {
          gold: [
            241,
            157,
            70
          ],
          pink: [
            224,
            157,
            154
          ]
        },
        {
          gold: [
            238,
            155,
            69
          ],
          pink: [
            222,
            157,
            155
          ]
        },
        {
          gold: [
            238,
            153,
            67
          ],
          pink: [
            223,
            156,
            153
          ]
        },
        {
          gold: [
            238,
            153,
            67
          ],
          pink: [
            224,
            158,
            155
          ]
        },
        {
          gold: [
            234,
            148,
            65
          ],
          pink: [
            222,
            156,
            153
          ]
        },
        {
          gold: [
            231,
            145,
            62
          ],
          pink: [
            221,
            154,
            152
          ]
        },
        {
          gold: [
            232,
            146,
            63
          ],
          pink: [
            222,
            158,
            156
          ]
        },
        {
          gold: [
            232,
            146,
            63
          ],
          pink: [
            224,
            159,
            158
          ]
        },
        {
          gold: [
            233,
            146,
            62
          ],
          pink: [
            223,
            159,
            157
          ]
        },
        {
          gold: [
            234,
            148,
            63
          ],
          pink: [
            223,
            158,
            156
          ]
        },
        {
          gold: [
            234,
            148,
            63
          ],
          pink: [
            224,
            160,
            158
          ]
        },
        {
          gold: [
            234,
            149,
            64
          ],
          pink: [
            224,
            158,
            155
          ]
        },
        {
          gold: [
            234,
            148,
            63
          ],
          pink: [
            220,
            156,
            153
          ]
        },
        {
          gold: [
            234,
            148,
            63
          ],
          pink: [
            220,
            156,
            152
          ]
        },
        {
          gold: [
            234,
            148,
            63
          ],
          pink: [
            221,
            156,
            153
          ]
        },
        {
          gold: [
            234,
            148,
            63
          ],
          pink: [
            221,
            157,
            154
          ]
        },
        {
          gold: [
            234,
            148,
            63
          ],
          pink: [
            222,
            155,
            153
          ]
        },
        {
          gold: [
            235,
            148,
            64
          ],
          pink: [
            223,
            157,
            154
          ]
        },
        {
          gold: [
            235,
            149,
            66
          ],
          pink: [
            222,
            156,
            154
          ]
        },
        {
          gold: [
            233,
            147,
            64
          ],
          pink: [
            224,
            158,
            156
          ]
        },
        {
          gold: [
            232,
            146,
            63
          ],
          pink: [
            223,
            157,
            154
          ]
        },
        {
          gold: [
            236,
            151,
            67
          ],
          pink: [
            222,
            156,
            153
          ]
        },
        {
          gold: [
            239,
            154,
            69
          ],
          pink: [
            222,
            155,
            152
          ]
        },
        {
          gold: [
            238,
            154,
            70
          ],
          pink: [
            221,
            155,
            152
          ]
        }
      ],
      cover: [
        {
          gold: [
            238,
            153,
            65
          ],
          pink: [
            223,
            157,
            153
          ]
        },
        {
          gold: [
            239,
            153,
            65
          ],
          pink: [
            222,
            157,
            154
          ]
        },
        {
          gold: [
            239,
            153,
            65
          ],
          pink: [
            223,
            157,
            154
          ]
        },
        {
          gold: [
            237,
            151,
            62
          ],
          pink: [
            223,
            157,
            154
          ]
        },
        {
          gold: [
            230,
            142,
            56
          ],
          pink: [
            224,
            158,
            155
          ]
        },
        {
          gold: [
            224,
            136,
            50
          ],
          pink: [
            223,
            156,
            152
          ]
        },
        {
          gold: [
            223,
            136,
            49
          ],
          pink: [
            222,
            155,
            152
          ]
        },
        {
          gold: [
            224,
            136,
            49
          ],
          pink: [
            222,
            157,
            153
          ]
        },
        {
          gold: [
            223,
            136,
            49
          ],
          pink: [
            219,
            151,
            149
          ]
        },
        {
          gold: [
            225,
            138,
            50
          ],
          pink: [
            218,
            151,
            147
          ]
        },
        {
          gold: [
            226,
            139,
            51
          ],
          pink: [
            217,
            147,
            143
          ]
        },
        {
          gold: [
            225,
            140,
            52
          ],
          pink: [
            218,
            149,
            145
          ]
        },
        {
          gold: [
            225,
            140,
            52
          ],
          pink: [
            218,
            150,
            146
          ]
        },
        {
          gold: [
            225,
            140,
            52
          ],
          pink: [
            217,
            149,
            145
          ]
        },
        {
          gold: [
            225,
            139,
            51
          ],
          pink: [
            217,
            148,
            143
          ]
        },
        {
          gold: [
            224,
            138,
            50
          ],
          pink: [
            218,
            148,
            143
          ]
        },
        {
          gold: [
            225,
            139,
            51
          ],
          pink: [
            219,
            149,
            146
          ]
        },
        {
          gold: [
            225,
            138,
            50
          ],
          pink: [
            219,
            151,
            147
          ]
        },
        {
          gold: [
            223,
            136,
            49
          ],
          pink: [
            221,
            154,
            151
          ]
        },
        {
          gold: [
            222,
            135,
            48
          ],
          pink: [
            222,
            156,
            152
          ]
        },
        {
          gold: [
            225,
            137,
            51
          ],
          pink: [
            222,
            156,
            153
          ]
        },
        {
          gold: [
            235,
            148,
            60
          ],
          pink: [
            221,
            153,
            151
          ]
        },
        {
          gold: [
            238,
            153,
            63
          ],
          pink: [
            222,
            156,
            153
          ]
        },
        {
          gold: [
            239,
            154,
            65
          ],
          pink: [
            221,
            155,
            151
          ]
        }
      ],
      sleep: [
        {
          gold: [
            243,
            154,
            67
          ],
          pink: [
            221,
            154,
            155
          ]
        },
        {
          gold: [
            243,
            153,
            67
          ],
          pink: [
            221,
            152,
            153
          ]
        },
        {
          gold: [
            242,
            152,
            66
          ],
          pink: [
            219,
            150,
            150
          ]
        },
        {
          gold: [
            241,
            150,
            63
          ],
          pink: [
            219,
            150,
            151
          ]
        },
        {
          gold: [
            242,
            152,
            63
          ],
          pink: [
            219,
            149,
            151
          ]
        },
        {
          gold: [
            242,
            152,
            63
          ],
          pink: [
            220,
            151,
            151
          ]
        },
        {
          gold: [
            242,
            152,
            65
          ],
          pink: [
            219,
            150,
            153
          ]
        },
        {
          gold: [
            242,
            153,
            65
          ],
          pink: [
            219,
            149,
            151
          ]
        },
        {
          gold: [
            243,
            154,
            66
          ],
          pink: [
            215,
            148,
            148
          ]
        },
        {
          gold: [
            243,
            154,
            66
          ],
          pink: [
            215,
            150,
            149
          ]
        },
        {
          gold: [
            243,
            153,
            65
          ],
          pink: [
            212,
            147,
            149
          ]
        },
        {
          gold: [
            244,
            154,
            66
          ],
          pink: [
            210,
            144,
            143
          ]
        },
        {
          gold: [
            243,
            154,
            66
          ],
          pink: [
            206,
            141,
            142
          ]
        },
        {
          gold: [
            243,
            154,
            66
          ],
          pink: [
            210,
            145,
            146
          ]
        },
        {
          gold: [
            243,
            154,
            66
          ],
          pink: [
            217,
            150,
            152
          ]
        },
        {
          gold: [
            245,
            155,
            66
          ],
          pink: [
            217,
            150,
            152
          ]
        },
        {
          gold: [
            244,
            155,
            66
          ],
          pink: [
            215,
            146,
            148
          ]
        },
        {
          gold: [
            244,
            154,
            65
          ],
          pink: [
            218,
            149,
            151
          ]
        },
        {
          gold: [
            243,
            154,
            65
          ],
          pink: [
            215,
            148,
            148
          ]
        },
        {
          gold: [
            242,
            151,
            63
          ],
          pink: [
            217,
            151,
            151
          ]
        },
        {
          gold: [
            241,
            150,
            61
          ],
          pink: [
            217,
            147,
            147
          ]
        },
        {
          gold: [
            242,
            151,
            63
          ],
          pink: [
            217,
            149,
            150
          ]
        },
        {
          gold: [
            242,
            152,
            65
          ],
          pink: [
            220,
            150,
            151
          ]
        },
        {
          gold: [
            242,
            151,
            64
          ],
          pink: [
            217,
            149,
            149
          ]
        }
      ],
      look: [
        {
          gold: [
            238,
            156,
            70
          ],
          pink: [
            221,
            159,
            161
          ]
        },
        {
          gold: [
            238,
            156,
            71
          ],
          pink: [
            221,
            161,
            163
          ]
        },
        {
          gold: [
            239,
            157,
            71
          ],
          pink: [
            223,
            161,
            163
          ]
        },
        {
          gold: [
            238,
            156,
            70
          ],
          pink: [
            221,
            160,
            162
          ]
        },
        {
          gold: [
            238,
            156,
            70
          ],
          pink: [
            220,
            160,
            161
          ]
        },
        {
          gold: [
            237,
            156,
            69
          ],
          pink: [
            221,
            160,
            162
          ]
        },
        {
          gold: [
            237,
            156,
            69
          ],
          pink: [
            220,
            161,
            163
          ]
        },
        {
          gold: [
            238,
            156,
            69
          ],
          pink: [
            221,
            161,
            162
          ]
        },
        {
          gold: [
            238,
            156,
            70
          ],
          pink: [
            222,
            161,
            162
          ]
        },
        {
          gold: [
            238,
            156,
            70
          ],
          pink: [
            222,
            162,
            162
          ]
        },
        {
          gold: [
            238,
            156,
            70
          ],
          pink: [
            222,
            162,
            163
          ]
        },
        {
          gold: [
            238,
            157,
            71
          ],
          pink: [
            220,
            161,
            162
          ]
        },
        {
          gold: [
            237,
            156,
            70
          ],
          pink: [
            221,
            161,
            162
          ]
        },
        {
          gold: [
            237,
            154,
            68
          ],
          pink: [
            221,
            162,
            163
          ]
        },
        {
          gold: [
            235,
            153,
            67
          ],
          pink: [
            223,
            163,
            165
          ]
        },
        {
          gold: [
            236,
            153,
            67
          ],
          pink: [
            222,
            163,
            166
          ]
        },
        {
          gold: [
            235,
            153,
            67
          ],
          pink: [
            223,
            163,
            164
          ]
        },
        {
          gold: [
            236,
            154,
            67
          ],
          pink: [
            222,
            161,
            163
          ]
        },
        {
          gold: [
            236,
            155,
            68
          ],
          pink: [
            221,
            161,
            163
          ]
        },
        {
          gold: [
            237,
            155,
            68
          ],
          pink: [
            221,
            162,
            164
          ]
        },
        {
          gold: [
            237,
            155,
            69
          ],
          pink: [
            221,
            161,
            162
          ]
        },
        {
          gold: [
            237,
            155,
            69
          ],
          pink: [
            221,
            161,
            162
          ]
        },
        {
          gold: [
            238,
            156,
            70
          ],
          pink: [
            222,
            162,
            164
          ]
        },
        {
          gold: [
            238,
            156,
            70
          ],
          pink: [
            220,
            160,
            161
          ]
        }
      ],
      wave: [
        {
          gold: [
            237,
            150,
            63
          ],
          pink: [
            218,
            151,
            150
          ]
        },
        {
          gold: [
            238,
            150,
            62
          ],
          pink: [
            220,
            151,
            152
          ]
        },
        {
          gold: [
            237,
            150,
            63
          ],
          pink: [
            219,
            150,
            150
          ]
        },
        {
          gold: [
            237,
            150,
            62
          ],
          pink: [
            220,
            152,
            151
          ]
        },
        {
          gold: [
            234,
            146,
            60
          ],
          pink: [
            219,
            151,
            151
          ]
        },
        {
          gold: [
            233,
            145,
            59
          ],
          pink: [
            217,
            150,
            149
          ]
        },
        {
          gold: [
            231,
            143,
            57
          ],
          pink: [
            219,
            151,
            151
          ]
        },
        {
          gold: [
            231,
            143,
            57
          ],
          pink: [
            218,
            150,
            151
          ]
        },
        {
          gold: [
            231,
            143,
            57
          ],
          pink: [
            220,
            151,
            152
          ]
        },
        {
          gold: [
            232,
            144,
            57
          ],
          pink: [
            219,
            149,
            151
          ]
        },
        {
          gold: [
            232,
            144,
            58
          ],
          pink: [
            218,
            149,
            149
          ]
        },
        {
          gold: [
            230,
            143,
            58
          ],
          pink: [
            217,
            149,
            150
          ]
        },
        {
          gold: [
            231,
            143,
            57
          ],
          pink: [
            218,
            150,
            151
          ]
        },
        {
          gold: [
            232,
            145,
            58
          ],
          pink: [
            217,
            148,
            149
          ]
        },
        {
          gold: [
            230,
            143,
            58
          ],
          pink: [
            218,
            150,
            151
          ]
        },
        {
          gold: [
            230,
            142,
            57
          ],
          pink: [
            217,
            149,
            149
          ]
        },
        {
          gold: [
            232,
            145,
            59
          ],
          pink: [
            218,
            150,
            150
          ]
        },
        {
          gold: [
            236,
            149,
            62
          ],
          pink: [
            219,
            149,
            149
          ]
        },
        {
          gold: [
            237,
            150,
            63
          ],
          pink: [
            218,
            149,
            151
          ]
        },
        {
          gold: [
            237,
            149,
            62
          ],
          pink: [
            219,
            150,
            150
          ]
        },
        {
          gold: [
            237,
            150,
            63
          ],
          pink: [
            218,
            148,
            150
          ]
        },
        {
          gold: [
            236,
            149,
            63
          ],
          pink: [
            218,
            149,
            150
          ]
        },
        {
          gold: [
            237,
            151,
            63
          ],
          pink: [
            219,
            152,
            153
          ]
        },
        {
          gold: [
            238,
            152,
            65
          ],
          pink: [
            218,
            148,
            149
          ]
        }
      ],
      nod: [
        {
          gold: [
            239,
            149,
            61
          ],
          pink: [
            221,
            155,
            156
          ]
        },
        {
          gold: [
            239,
            149,
            61
          ],
          pink: [
            222,
            157,
            158
          ]
        },
        {
          gold: [
            238,
            148,
            60
          ],
          pink: [
            221,
            155,
            156
          ]
        },
        {
          gold: [
            236,
            144,
            56
          ],
          pink: [
            218,
            154,
            152
          ]
        },
        {
          gold: [
            235,
            144,
            57
          ],
          pink: [
            217,
            154,
            152
          ]
        },
        {
          gold: [
            235,
            144,
            58
          ],
          pink: [
            214,
            151,
            147
          ]
        },
        {
          gold: [
            235,
            145,
            58
          ],
          pink: [
            213,
            151,
            149
          ]
        },
        {
          gold: [
            236,
            144,
            57
          ],
          pink: [
            217,
            153,
            150
          ]
        },
        {
          gold: [
            236,
            145,
            57
          ],
          pink: [
            220,
            155,
            155
          ]
        },
        {
          gold: [
            237,
            147,
            59
          ],
          pink: [
            221,
            156,
            156
          ]
        },
        {
          gold: [
            238,
            147,
            59
          ],
          pink: [
            218,
            155,
            154
          ]
        },
        {
          gold: [
            236,
            145,
            57
          ],
          pink: [
            217,
            153,
            153
          ]
        },
        {
          gold: [
            235,
            144,
            56
          ],
          pink: [
            217,
            153,
            152
          ]
        },
        {
          gold: [
            235,
            143,
            55
          ],
          pink: [
            219,
            155,
            154
          ]
        },
        {
          gold: [
            236,
            145,
            57
          ],
          pink: [
            217,
            153,
            152
          ]
        },
        {
          gold: [
            237,
            146,
            59
          ],
          pink: [
            219,
            156,
            155
          ]
        },
        {
          gold: [
            238,
            148,
            60
          ],
          pink: [
            221,
            156,
            156
          ]
        },
        {
          gold: [
            237,
            147,
            59
          ],
          pink: [
            221,
            157,
            157
          ]
        },
        {
          gold: [
            238,
            148,
            60
          ],
          pink: [
            219,
            155,
            156
          ]
        },
        {
          gold: [
            238,
            148,
            59
          ],
          pink: [
            222,
            155,
            157
          ]
        },
        {
          gold: [
            238,
            149,
            61
          ],
          pink: [
            222,
            155,
            157
          ]
        },
        {
          gold: [
            238,
            148,
            60
          ],
          pink: [
            219,
            154,
            154
          ]
        },
        {
          gold: [
            238,
            148,
            60
          ],
          pink: [
            220,
            155,
            155
          ]
        },
        {
          gold: [
            238,
            149,
            61
          ],
          pink: [
            221,
            156,
            156
          ]
        }
      ],
      stretch: [
        {
          gold: [
            240,
            153,
            62
          ],
          pink: [
            222,
            156,
            155
          ]
        },
        {
          gold: [
            240,
            154,
            63
          ],
          pink: [
            222,
            155,
            154
          ]
        },
        {
          gold: [
            240,
            153,
            62
          ],
          pink: [
            224,
            157,
            155
          ]
        },
        {
          gold: [
            238,
            151,
            61
          ],
          pink: [
            220,
            156,
            153
          ]
        },
        {
          gold: [
            235,
            148,
            59
          ],
          pink: [
            221,
            157,
            154
          ]
        },
        {
          gold: [
            234,
            146,
            57
          ],
          pink: [
            221,
            156,
            153
          ]
        },
        {
          gold: [
            233,
            145,
            57
          ],
          pink: [
            220,
            157,
            154
          ]
        },
        {
          gold: [
            230,
            141,
            54
          ],
          pink: [
            220,
            156,
            155
          ]
        },
        {
          gold: [
            229,
            139,
            53
          ],
          pink: [
            219,
            155,
            153
          ]
        },
        {
          gold: [
            227,
            138,
            52
          ],
          pink: [
            218,
            155,
            152
          ]
        },
        {
          gold: [
            227,
            138,
            52
          ],
          pink: [
            220,
            154,
            153
          ]
        },
        {
          gold: [
            227,
            139,
            52
          ],
          pink: [
            220,
            154,
            153
          ]
        },
        {
          gold: [
            230,
            141,
            53
          ],
          pink: [
            220,
            156,
            155
          ]
        },
        {
          gold: [
            230,
            141,
            53
          ],
          pink: [
            220,
            156,
            154
          ]
        },
        {
          gold: [
            231,
            142,
            53
          ],
          pink: [
            219,
            153,
            152
          ]
        },
        {
          gold: [
            230,
            141,
            52
          ],
          pink: [
            219,
            154,
            152
          ]
        },
        {
          gold: [
            230,
            141,
            52
          ],
          pink: [
            219,
            155,
            154
          ]
        },
        {
          gold: [
            228,
            139,
            52
          ],
          pink: [
            220,
            155,
            153
          ]
        },
        {
          gold: [
            228,
            139,
            52
          ],
          pink: [
            220,
            155,
            154
          ]
        },
        {
          gold: [
            229,
            139,
            52
          ],
          pink: [
            221,
            156,
            154
          ]
        },
        {
          gold: [
            230,
            140,
            53
          ],
          pink: [
            221,
            156,
            155
          ]
        },
        {
          gold: [
            235,
            146,
            58
          ],
          pink: [
            219,
            154,
            152
          ]
        },
        {
          gold: [
            238,
            151,
            61
          ],
          pink: [
            222,
            154,
            153
          ]
        },
        {
          gold: [
            240,
            153,
            62
          ],
          pink: [
            220,
            153,
            153
          ]
        }
      ],
      lean: [
        {
          gold: [
            237,
            153,
            67
          ],
          pink: [
            223,
            155,
            157
          ]
        },
        {
          gold: [
            238,
            153,
            66
          ],
          pink: [
            225,
            157,
            158
          ]
        },
        {
          gold: [
            236,
            150,
            62
          ],
          pink: [
            224,
            156,
            158
          ]
        },
        {
          gold: [
            235,
            147,
            61
          ],
          pink: [
            224,
            155,
            158
          ]
        },
        {
          gold: [
            234,
            145,
            59
          ],
          pink: [
            223,
            154,
            156
          ]
        },
        {
          gold: [
            234,
            145,
            58
          ],
          pink: [
            221,
            154,
            154
          ]
        },
        {
          gold: [
            235,
            146,
            60
          ],
          pink: [
            220,
            155,
            155
          ]
        },
        {
          gold: [
            237,
            147,
            61
          ],
          pink: [
            217,
            151,
            152
          ]
        },
        {
          gold: [
            237,
            149,
            62
          ],
          pink: [
            218,
            153,
            153
          ]
        },
        {
          gold: [
            240,
            153,
            67
          ],
          pink: [
            216,
            152,
            153
          ]
        },
        {
          gold: [
            240,
            153,
            67
          ],
          pink: [
            216,
            152,
            152
          ]
        },
        {
          gold: [
            238,
            152,
            65
          ],
          pink: [
            216,
            152,
            152
          ]
        },
        {
          gold: [
            241,
            154,
            67
          ],
          pink: [
            216,
            153,
            153
          ]
        },
        {
          gold: [
            242,
            155,
            68
          ],
          pink: [
            217,
            154,
            154
          ]
        },
        {
          gold: [
            241,
            155,
            68
          ],
          pink: [
            218,
            153,
            154
          ]
        },
        {
          gold: [
            240,
            153,
            66
          ],
          pink: [
            219,
            154,
            156
          ]
        },
        {
          gold: [
            238,
            150,
            63
          ],
          pink: [
            219,
            153,
            155
          ]
        },
        {
          gold: [
            237,
            148,
            62
          ],
          pink: [
            219,
            154,
            155
          ]
        },
        {
          gold: [
            235,
            145,
            58
          ],
          pink: [
            219,
            153,
            155
          ]
        },
        {
          gold: [
            234,
            144,
            59
          ],
          pink: [
            221,
            154,
            157
          ]
        },
        {
          gold: [
            234,
            146,
            60
          ],
          pink: [
            220,
            153,
            155
          ]
        },
        {
          gold: [
            235,
            148,
            62
          ],
          pink: [
            222,
            153,
            155
          ]
        },
        {
          gold: [
            236,
            151,
            63
          ],
          pink: [
            223,
            155,
            157
          ]
        },
        {
          gold: [
            237,
            152,
            65
          ],
          pink: [
            223,
            156,
            158
          ]
        }
      ],
      idle: [
        {
          gold: [
            237,
            151,
            62
          ],
          pink: [
            217,
            152,
            151
          ]
        },
        {
          gold: [
            238,
            151,
            62
          ],
          pink: [
            220,
            153,
            152
          ]
        },
        {
          gold: [
            237,
            150,
            61
          ],
          pink: [
            220,
            153,
            152
          ]
        },
        {
          gold: [
            237,
            150,
            61
          ],
          pink: [
            218,
            151,
            149
          ]
        },
        {
          gold: [
            237,
            150,
            61
          ],
          pink: [
            218,
            151,
            149
          ]
        },
        {
          gold: [
            237,
            150,
            61
          ],
          pink: [
            219,
            151,
            150
          ]
        },
        {
          gold: [
            237,
            150,
            60
          ],
          pink: [
            217,
            150,
            149
          ]
        },
        {
          gold: [
            237,
            149,
            60
          ],
          pink: [
            219,
            153,
            152
          ]
        },
        {
          gold: [
            237,
            149,
            60
          ],
          pink: [
            218,
            150,
            149
          ]
        },
        {
          gold: [
            237,
            149,
            60
          ],
          pink: [
            217,
            152,
            150
          ]
        },
        {
          gold: [
            237,
            149,
            60
          ],
          pink: [
            218,
            152,
            150
          ]
        },
        {
          gold: [
            237,
            150,
            61
          ],
          pink: [
            217,
            151,
            149
          ]
        },
        {
          gold: [
            237,
            149,
            59
          ],
          pink: [
            218,
            152,
            151
          ]
        },
        {
          gold: [
            237,
            149,
            60
          ],
          pink: [
            218,
            152,
            151
          ]
        },
        {
          gold: [
            237,
            148,
            59
          ],
          pink: [
            218,
            150,
            150
          ]
        },
        {
          gold: [
            236,
            147,
            59
          ],
          pink: [
            217,
            151,
            149
          ]
        },
        {
          gold: [
            237,
            149,
            60
          ],
          pink: [
            220,
            152,
            151
          ]
        },
        {
          gold: [
            237,
            148,
            60
          ],
          pink: [
            217,
            150,
            149
          ]
        },
        {
          gold: [
            237,
            149,
            60
          ],
          pink: [
            218,
            151,
            151
          ]
        },
        {
          gold: [
            237,
            149,
            60
          ],
          pink: [
            220,
            151,
            150
          ]
        },
        {
          gold: [
            237,
            149,
            60
          ],
          pink: [
            219,
            151,
            150
          ]
        },
        {
          gold: [
            237,
            148,
            59
          ],
          pink: [
            219,
            152,
            151
          ]
        },
        {
          gold: [
            237,
            149,
            60
          ],
          pink: [
            219,
            151,
            150
          ]
        },
        {
          gold: [
            237,
            149,
            60
          ],
          pink: [
            219,
            152,
            150
          ]
        }
      ]
    }
  };

  // renderer-modules/desktop-frame-colors.js
  var smooth = (value, low, high) => {
    const t2 = Math.max(0, Math.min(1, (value - low) / (high - low)));
    return t2 * t2 * (3 - 2 * t2);
  };
  function channelMap(pivot, target) {
    return Float32Array.from({ length: 256 }, (_2, value) => value <= pivot ? value * target / pivot : target + (value - pivot) * (255 - target) / (255 - pivot));
  }
  var lookups = /* @__PURE__ */ new Map();
  function correctFramePixels(pixels, width, frameWidth, frameHeight, name, rowStart = 0, rowEnd = frameHeight * 4) {
    const frames = desktop_frame_colors_default.sheets[name];
    if (!frames) return;
    if (!lookups.has(name)) lookups.set(name, frames.map((frame) => Object.fromEntries(["gold", "pink"].map((material) => [
      material,
      frame[material].map((pivot, channel) => channelMap(pivot, desktop_frame_colors_default.target[material][channel]))
    ]))));
    const maps = lookups.get(name);
    for (let y3 = rowStart; y3 < rowEnd; y3++) for (let x3 = 0; x3 < width; x3++) {
      const offset = (y3 * width + x3) * 4;
      if (!pixels[offset + 3]) continue;
      const r3 = pixels[offset], g2 = pixels[offset + 1], b2 = pixels[offset + 2];
      const gold = smooth(g2 - b2, 15, 35) * smooth(r3 - g2, 5, 16) * smooth(r3, 80, 125);
      const pink = (1 - gold) * smooth(r3 - g2, 15, 25) * (1 - smooth(Math.abs(g2 - b2), 15, 30)) * smooth(r3, 110, 150) * smooth(g2, 60, 85);
      if (gold + pink < 1e-3) continue;
      const map = maps[Math.floor(y3 / frameHeight) * 6 + Math.floor(x3 / frameWidth)];
      for (let channel = 0; channel < 3; channel++) {
        const value = pixels[offset + channel];
        pixels[offset + channel] = Math.round(value + (map.gold[channel][value] - value) * gold + (map.pink[channel][value] - value) * pink);
      }
    }
  }
  async function prepareDesktopSheet(image, name) {
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(image, 0, 0);
    const data2 = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const frameWidth = canvas.width / 6, frameHeight = canvas.height / 4;
    for (let row = 0; row < 4; row++) {
      correctFramePixels(data2.data, canvas.width, frameWidth, frameHeight, name, row * frameHeight, (row + 1) * frameHeight);
      if (row < 3) await new Promise((resolve) => setTimeout(resolve, 0));
    }
    ctx.putImageData(data2, 0, 0);
    return canvas;
  }

  // assets/2d/frames/hq/manifest.json
  var manifest_default = {
    version: 1,
    frameSize: 512,
    columns: 4,
    rows: 4,
    pageFrames: 16,
    sheets: {
      cover: {
        duration: 1400,
        count: 84,
        pages: [
          "cover-00.webp",
          "cover-01.webp",
          "cover-02.webp",
          "cover-03.webp",
          "cover-04.webp",
          "cover-05.webp"
        ]
      },
      wave: {
        duration: 1e3,
        count: 60,
        pages: [
          "wave-00.webp",
          "wave-01.webp",
          "wave-02.webp",
          "wave-03.webp"
        ]
      },
      muyu: {
        duration: 400,
        count: 24,
        pages: [
          "muyu-00.webp",
          "muyu-01.webp"
        ]
      },
      scratch: {
        duration: 1e3,
        count: 60,
        pages: [
          "scratch-00.webp",
          "scratch-01.webp",
          "scratch-02.webp",
          "scratch-03.webp"
        ]
      },
      incense: {
        duration: 1600,
        count: 96,
        pages: [
          "incense-00.webp",
          "incense-01.webp",
          "incense-02.webp",
          "incense-03.webp",
          "incense-04.webp",
          "incense-05.webp"
        ]
      },
      clap: {
        duration: 800,
        count: 48,
        pages: [
          "clap-00.webp",
          "clap-01.webp",
          "clap-02.webp"
        ]
      },
      celebrate: {
        duration: 1e3,
        count: 60,
        pages: [
          "celebrate-00.webp",
          "celebrate-01.webp",
          "celebrate-02.webp",
          "celebrate-03.webp"
        ]
      },
      thumb: {
        duration: 1200,
        count: 72,
        pages: [
          "thumb-00.webp",
          "thumb-01.webp",
          "thumb-02.webp",
          "thumb-03.webp",
          "thumb-04.webp"
        ]
      },
      cheek: {
        duration: 1400,
        count: 84,
        pages: [
          "cheek-00.webp",
          "cheek-01.webp",
          "cheek-02.webp",
          "cheek-03.webp",
          "cheek-04.webp",
          "cheek-05.webp"
        ]
      },
      sleep: {
        duration: 2e3,
        count: 120,
        pages: [
          "sleep-00.webp",
          "sleep-01.webp",
          "sleep-02.webp",
          "sleep-03.webp",
          "sleep-04.webp",
          "sleep-05.webp",
          "sleep-06.webp",
          "sleep-07.webp"
        ]
      },
      look: {
        duration: 1600,
        count: 96,
        pages: [
          "look-00.webp",
          "look-01.webp",
          "look-02.webp",
          "look-03.webp",
          "look-04.webp",
          "look-05.webp"
        ]
      },
      nod: {
        duration: 1e3,
        count: 60,
        pages: [
          "nod-00.webp",
          "nod-01.webp",
          "nod-02.webp",
          "nod-03.webp"
        ]
      },
      stretch: {
        duration: 1600,
        count: 96,
        pages: [
          "stretch-00.webp",
          "stretch-01.webp",
          "stretch-02.webp",
          "stretch-03.webp",
          "stretch-04.webp",
          "stretch-05.webp"
        ]
      },
      lean: {
        duration: 1200,
        count: 72,
        pages: [
          "lean-00.webp",
          "lean-01.webp",
          "lean-02.webp",
          "lean-03.webp",
          "lean-04.webp"
        ]
      },
      idle: {
        duration: 2400,
        count: 144,
        pages: [
          "idle-00.webp",
          "idle-01.webp",
          "idle-02.webp",
          "idle-03.webp",
          "idle-04.webp",
          "idle-05.webp",
          "idle-06.webp",
          "idle-07.webp",
          "idle-08.webp"
        ]
      }
    },
    encoding: "lossless-webp"
  };

  // renderer-modules/desktop-hq-frames.js
  var pages = /* @__PURE__ */ new Map();
  var imageMetadata = /* @__PURE__ */ new WeakMap();
  var LIMIT = 4;
  function pageRecord(name, index, assetBase) {
    const spec = manifest_default.sheets[name];
    const url = new URL("../hq/" + spec.pages[index], new URL(assetBase, location.href)).href;
    let record = pages.get(url);
    if (record && (!record.failedAt || performance.now() - record.failedAt < 5e3)) {
      pages.delete(url);
      pages.set(url, record);
      return record;
    }
    record = { image: null, failedAt: 0 };
    record.promise = new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = async () => {
        try {
          if (image.decode) await image.decode();
          record.image = image;
          imageMetadata.set(image, { name, page: index });
          resolve(image);
        } catch (error) {
          record.failedAt = performance.now() || 1;
          reject(error);
        }
      };
      image.onerror = () => {
        record.failedAt = performance.now() || 1;
        reject(new Error("\u9AD8\u6E05\u52A8\u753B\u52A0\u8F7D\u5931\u8D25"));
      };
      image.src = url;
    });
    record.promise.catch(() => {
    });
    pages.set(url, record);
    while (pages.size > LIMIT) pages.delete(pages.keys().next().value);
    return record;
  }
  function loadFirstHQPage(name, assetBase) {
    if (!manifest_default.sheets[name]) return null;
    const first = pageRecord(name, 0, assetBase);
    if (manifest_default.sheets[name].pages.length > 1) pageRecord(name, 1, assetBase);
    return first.promise;
  }
  function resolveHQDrawing(motion, frame) {
    const spec = manifest_default.sheets[frame.sheet];
    if (!spec || imageMetadata.get(motion.sheet)?.name !== frame.sheet) return null;
    const duration = motion.player.id === "muyu" ? motion.player.strokeDuration : spec.duration;
    const index = Math.min(spec.count - 1, Math.floor(frame.elapsed * spec.count / duration));
    const page = Math.floor(index / manifest_default.pageFrames);
    const record = pageRecord(frame.sheet, page, motion.assetBase);
    pageRecord(frame.sheet, (page + 1) % spec.pages.length, motion.assetBase);
    if (record.image) {
      motion.sheet = record.image;
      motion.lastHQDrawing = { image: record.image, index: index % manifest_default.pageFrames, columns: manifest_default.columns, rows: manifest_default.rows, key: "hq-" + index, name: frame.sheet };
    }
    if (motion.lastHQDrawing?.name === frame.sheet) return motion.lastHQDrawing;
    return { image: motion.sheet, index: 0, columns: manifest_default.columns, rows: manifest_default.rows, key: "hq-wait" };
  }

  // renderer-modules/desktop-crying-motion.js
  var DesktopBullMotion = class extends BullMotion {
    constructor(canvas, fallback, options = {}) {
      super(canvas, fallback, { ...options, player: new DesktopFramePlayer(), fps: 60, miniFps: 30, transitionMs: 0, breathing: false, prepareSheet: prepareDesktopSheet, highQuality: options.highQuality !== false });
      this.resizeBacking = () => {
        const rect = canvas.getBoundingClientRect();
        if (rect.width < 1 || rect.height < 1) return;
        const ratio = Math.min(2, window.devicePixelRatio || 1);
        const width = Math.min(1024, Math.max(1, Math.round(rect.width * ratio)));
        const height = Math.min(1024, Math.max(1, Math.round(rect.height * ratio)));
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
          this.renderKey = null;
          this.wake();
        }
      };
      if (typeof ResizeObserver !== "undefined") {
        this.resizeObserver = new ResizeObserver(this.resizeBacking);
        this.resizeObserver.observe(canvas);
      }
      this.resizeBacking();
      window.addEventListener("resize", this.resizeBacking);
    }
    async loadMotionSheet(name) {
      if (this.highQuality) {
        try {
          const first = loadFirstHQPage(name, this.assetBase);
          if (first) return await first;
        } catch {
        }
      }
      return super.loadMotionSheet(name);
    }
    getDrawing(frame) {
      return this.highQuality && resolveHQDrawing(this, frame) || super.getDrawing(frame);
    }
    close() {
      this.resizeObserver?.disconnect();
      window.removeEventListener("resize", this.resizeBacking);
      this.lastHQDrawing = null;
      super.close();
    }
    state(id) {
      this.desktopMood = id;
      return super.state(id === "slump" ? "cover" : id);
    }
    replay(id, options) {
      this.desktopMood = id;
      return super.replay(id === "slump" ? "cover" : id, options);
    }
    interact(id) {
      return this.replay(id, { finishCurrent: true });
    }
    hasContinuousEffects(frame) {
      return this.motion && this.player.id === "cover" && (!frame || frame.elapsed >= 280 && frame.elapsed < 1400);
    }
    drawEffects(context, { frame, clock, x: left, y: top, width, height }) {
      if (!this.hasContinuousEffects(frame)) return;
      const onset = Math.min(1, Math.max(0, (frame.elapsed - 280) / 180));
      const release = Math.min(1, Math.max(0, (1400 - frame.elapsed) / 200));
      context.save();
      for (const [index, x3] of [0.38, 0.63].entries()) {
        const phase = ((clock - this.player.started) / 1e3 + index * 0.4) % 1;
        const y3 = top + height * (0.4 + phase * 0.15);
        const radius = width * 0.013;
        context.globalAlpha = Math.sin(phase * Math.PI) * 0.8 * onset * release;
        context.fillStyle = "#79c7ed";
        context.beginPath();
        context.moveTo(left + width * x3, y3 - radius * 1.8);
        context.bezierCurveTo(left + width * x3 + radius * 2, y3, left + width * x3 + radius, y3 + radius * 1.5, left + width * x3, y3 + radius * 1.5);
        context.bezierCurveTo(left + width * x3 - radius, y3 + radius * 1.5, left + width * x3 - radius * 2, y3, left + width * x3, y3 - radius * 1.8);
        context.fill();
      }
      context.restore();
    }
  };

  // niulai-android/web/features.mjs
  var import_market_symbols = __toESM(require_market_symbols(), 1);

  // niulai-android/web/core.mjs
  var import_market_symbols2 = __toESM(require_market_symbols(), 1);
  var import_quote_parsers = __toESM(require_quote_parsers(), 1);
  var import_quote_time = __toESM(require_quote_time(), 1);
  var { normalizeMarketSymbol, marketForSymbol, displaySymbol, quoteProviderSymbol, parseTencentSuggestions } = import_market_symbols2.default;
  var { parseSinaQuote, parseTencentQuote } = import_quote_parsers.default;
  var { marketClock } = import_quote_time.default;
  function position(stock, quote) {
    if (!stock?.cost || !stock?.shares || !quote || quote.code !== stock.code) return null;
    const dayPrevClose = Object.hasOwn(quote, "dayPrevClose") ? quote.dayPrevClose : quote.prevClose;
    return {
      today: Number.isFinite(dayPrevClose) ? (quote.price - dayPrevClose) * stock.shares : null,
      total: (quote.price - stock.cost) * stock.shares,
      percent: (quote.price / stock.cost - 1) * 100,
      value: quote.price * stock.shares
    };
  }
  function currency(code) {
    return { cn: "CNY", hk: "HKD", us: "USD" }[marketForSymbol(code)];
  }
  var sessionFormats = /* @__PURE__ */ new Map();
  function marketSession(code, now = /* @__PURE__ */ new Date()) {
    const market = marketForSymbol(code);
    const zone = market === "us" ? "America/New_York" : "Asia/Shanghai";
    if (!sessionFormats.has(zone)) {
      sessionFormats.set(zone, new Intl.DateTimeFormat("en-US", { timeZone: zone, weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }));
    }
    const parts = Object.fromEntries(sessionFormats.get(zone).formatToParts(now).map((p2) => [p2.type, p2.value]));
    const minute = Number(parts.hour) % 24 * 60 + Number(parts.minute);
    if (parts.weekday === "Sat" || parts.weekday === "Sun") return "\u5468\u672B\u4F11\u5E02";
    if (market === "us") return minute >= 570 && minute < 960 ? "\u5E38\u89C4\u4EA4\u6613\u65F6\u6BB5" : "\u5E38\u89C4\u65F6\u6BB5\u5916";
    const close = market === "hk" ? 960 : 900;
    const lunch = market === "hk" ? 720 : 690;
    if (minute >= lunch && minute < 780) return "\u5348\u95F4\u4F11\u5E02";
    return minute >= 570 && minute < close ? "\u5E38\u89C4\u4EA4\u6613\u65F6\u6BB5" : "\u5E38\u89C4\u65F6\u6BB5\u5916";
  }

  // renderer-modules/desktop-ui.js
  var import_quote_time2 = __toESM(require_quote_time());
  var { quoteHealth } = import_quote_time2.default;
  var catalog = motion_catalog_default.map((spec) => ["cover", "slump"].includes(spec.id) ? { ...spec, action: "\u6342\u773C\u54ED\u6CE3" } : spec);
  var $ = (id) => document.getElementById(id);
  var api = window.desktopPet;
  var numberFormats = /* @__PURE__ */ new Map();
  var priceFormat = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  var hkPriceFormat = new Intl.NumberFormat("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 4 });
  var localClock = new Intl.DateTimeFormat("zh-CN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, hourCycle: "h23" });
  var receiptClock = new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    fractionalSecondDigits: 3,
    hour12: false,
    hourCycle: "h23"
  });
  var sourceClocks = /* @__PURE__ */ new Map();
  function fmt(value, digits = 2) {
    if (!Number.isFinite(value)) return "\u2014";
    if (!numberFormats.has(digits)) numberFormats.set(digits, new Intl.NumberFormat("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }));
    return numberFormats.get(digits).format(value);
  }
  var marketPrice = (value, code = "") => Number.isFinite(value) ? (code.startsWith("rt_hk") ? hkPriceFormat : priceFormat).format(value) : "\u2014";
  var signed = (value, digits = 2) => Number.isFinite(value) ? `${value > 0 ? "+" : value < 0 ? "\u2212" : ""}${fmt(Math.abs(value), digits)}` : "\u2014";
  var tone = (value) => value > 0 ? "rise" : value < 0 ? "fall" : "neutral";
  var time = (value) => Number.isFinite(value) ? localClock.format(value) : "\u2014";
  function setText(node, value) {
    const text = String(value);
    if (node.textContent !== text) node.textContent = text;
  }
  function setAttributeValue(node, name, value) {
    if (node.getAttribute(name) !== value) node.setAttribute(name, value);
  }
  function sourceReceiptTiming(delay) {
    if (!Number.isFinite(delay)) return "";
    if (delay < 0) return "\u6E90\u65F6\u95F4\u665A\u4E8E\u672C\u673A\u63A5\u6536\u65F6\u95F4";
    return `\u6E90\u65F6\u95F4\u81F3\u63A5\u6536 ${delay < 1e4 ? Math.round(delay) + " \u6BEB\u79D2" : fmt(delay / 1e3, 1) + " \u79D2"}`;
  }
  function streamStatusText(source) {
    if (!source?.streamConfigured) return "";
    return { connecting: "\u6B63\u5728\u8FDE\u63A5\u63A8\u9001", live: "\u63A8\u9001\u5DF2\u8FDE\u63A5", reconnecting: "\u63A8\u9001\u5DF2\u65AD\u5F00\uFF0C\u6B63\u5728\u91CD\u8FDE" }[source.streamStatus] || "\u7B49\u5F85\u63A8\u9001\u8FDE\u63A5";
  }
  function sourceTimestamp(quote, us, isPush) {
    if (!Number.isFinite(quote.quotedAt)) return quote.time || "\u65F6\u95F4\u672A\u63D0\u4F9B";
    const zone = us ? "America/New_York" : "Asia/Shanghai";
    const precision = quote.timePrecision === "minute" ? "minute" : isPush && quote.timePrecision === "millisecond" ? "millisecond" : "second";
    const key = `${zone}/${precision}`;
    if (!sourceClocks.has(key)) sourceClocks.set(key, new Intl.DateTimeFormat("zh-CN", {
      timeZone: zone,
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      hourCycle: "h23",
      second: precision === "minute" ? void 0 : "2-digit",
      fractionalSecondDigits: precision === "millisecond" ? 3 : void 0
    }));
    return sourceClocks.get(key).format(quote.quotedAt) + (us ? " \u7F8E\u4E1C" : "");
  }
  function quotePresentation(record, interval = 10, now = Date.now()) {
    const quote = record?.quote;
    const health = quoteHealth(record, interval, now);
    if (!quote) return { ...health, session: "", label: "", summary: health.message, compact: health.message, detail: health.message, basis: "" };
    const us = quote.market === "us" || quote.code.startsWith("gb_");
    const clock = import_quote_time2.default.marketClock(quote.code, now);
    const label = us ? { pre: "\u76D8\u524D", regular: "\u5E38\u89C4", post: "\u76D8\u540E" }[quote.session] || "\u5E38\u89C4" : "";
    const custom = quote.source === "custom", isPush = custom && record.transport === "ndjson";
    const provider = custom ? (quote.sourceName || "\u81EA\u6709\u6E90") + " \xB7 " + (isPush ? "\u63A8\u9001" : "HTTP \u5FEB\u7167") : (quote.source === "tencent" ? "\u817E\u8BAF" : "\u65B0\u6D6A") + (quote.fallbackFrom ? "\uFF08\u81EA\u6709\u6E90\u56DE\u9000\uFF09" : "");
    const stamp = sourceTimestamp(quote, us, isPush);
    const prefix = health.message ? health.message + " \xB7 " : "";
    const quoteText = us || custom ? `${label ? label + " \xB7 " : ""}\u62A5\u4EF7 ${stamp}` : `\u83B7\u53D6\u4E8E ${time(record.received)}`;
    const currentSession = { pre: "\u76D8\u524D", regular: "\u5E38\u89C4\u4EA4\u6613\u65F6\u6BB5", post: "\u76D8\u540E", closed: "\u5E38\u89C4\u65F6\u6BB5\u5916", weekend: "\u5468\u672B\u4F11\u5E02", lunch: "\u5348\u95F4\u4F11\u5E02" }[clock.phase];
    const basis = quote.session === "pre" ? "\u76D8\u524D\u6DA8\u8DCC\u8F83\u4E0A\u4E00\u5E38\u89C4\u6536\u76D8" : quote.session === "post" ? "\u76D8\u540E\u6DA8\u8DCC\u8F83\u5F53\u65E5\u5E38\u89C4\u6536\u76D8" : "\u6DA8\u8DCC\u8F83\u524D\u6536\u76D8";
    const reference = quote.regular && quote.session !== "regular" ? ` \xB7 \u5E38\u89C4\u6536\u76D8 ${fmt(quote.regular.price)}` : "";
    const timing = custom && quote.timePrecision !== "minute" && Number.isFinite(quote.quotedAt) && Number.isFinite(record.received) ? sourceReceiptTiming(record.received - quote.quotedAt) : "";
    const receipt = Number.isFinite(record.received) ? receiptClock.format(record.received) : "\u2014";
    return {
      ...health,
      label,
      provider,
      stamp,
      session: us ? currentSession + (label && quote.session !== clock.phase ? ` \xB7 \u6700\u8FD1${label}\u62A5\u4EF7` : "") : marketSession(quote.code),
      summary: isPush ? `${prefix}${provider}${label ? " \xB7 " + label : ""}` : `${prefix}${provider} \xB7 ${quoteText}`,
      compact: `${prefix}${custom || quote.fallbackFrom ? provider + " \xB7 " : ""}${quoteText}`,
      detail: [
        `${provider} \xB7 ${label || "\u5E38\u89C4"}\u62A5\u4EF7`,
        `\u62A5\u4EF7\u65F6\u95F4 ${stamp}`,
        `\u672C\u673A\u63A5\u6536 ${receipt}`,
        timing,
        basis + reference,
        custom ? "\u65F6\u95F4\u5DEE\u53D6\u51B3\u4E8E\u6E90\u65F6\u95F4\u6233\u4E0E\u4E24\u7AEF\u65F6\u949F\u3002\u4EA4\u6613\u8303\u56F4\u4EE5\u81EA\u6709\u63A5\u53E3\u4E3A\u51C6\u3002" : "\u516C\u5F00\u884C\u60C5\u53EF\u80FD\u5EF6\u8FDF\uFF0C\u4E0D\u540C\u6765\u6E90\u7684\u6210\u4EA4\u8303\u56F4\u53EF\u80FD\u4E0D\u540C"
      ].filter(Boolean).join("\n"),
      basis: basis + reference,
      timing,
      receipt
    };
  }
  function element(tag, value = "", className = "") {
    const node = document.createElement(tag);
    node.textContent = value;
    node.className = className;
    return node;
  }
  function makeMotion(canvas) {
    return new DesktopBullMotion(canvas, null, { assetBase: "assets/2d/frames/webp/" });
  }
  function desktopMood(base, data2, code) {
    if (!data2.state.settings.autoActions || data2.suspended || ["offline", "loading", "preopen", "closed", "weekend", "lunch"].includes(base)) return base;
    if (data2.reactions?.[code]?.crying && marketSession(code) === "\u5E38\u89C4\u4EA4\u6613\u65F6\u6BB5") return data2.quotes[code]?.quote?.changePct <= -5 ? "slump" : "cover";
    return ["cover", "slump"].includes(base) ? "incense" : base;
  }
  var sparklines = /* @__PURE__ */ new WeakMap();
  function drawSparkline(canvas, samples, color) {
    const previous = sparklines.get(canvas);
    const width = canvas.width, height = canvas.height;
    if (previous?.color === color && previous.width === width && previous.height === height && previous.samples.length === samples.length && samples.every((sample, index) => sample.at === previous.samples[index].at && sample.price === previous.samples[index].price)) return;
    sparklines.set(canvas, { color, width, height, samples });
    const context = canvas.getContext("2d");
    context.clearRect(0, 0, width, height);
    context.strokeStyle = color;
    context.lineWidth = 2.5;
    if (samples.length < 2) return;
    const prices = samples.map((sample) => sample.price);
    const min = Math.min(...prices), max = Math.max(...prices);
    const span = max - min || Math.max(1, min * 1e-3);
    context.beginPath();
    samples.forEach((sample, index) => {
      const x3 = 5 + index / (samples.length - 1) * (width - 10);
      const y3 = max === min ? height / 2 : height - 9 - (sample.price - min) / span * (height - 18);
      if (index) context.lineTo(x3, y3);
      else context.moveTo(x3, y3);
    });
    context.stroke();
  }
  var paths = {
    feedback: '<path d="M5 4h14a2 2 0 012 2v10a2 2 0 01-2 2h-7l-5 3v-3H5a2 2 0 01-2-2V6a2 2 0 012-2zM7 9h10M7 13h7"/>',
    home: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    chart: '<path d="M3 17l6-6 4 3 8-9M16 5h5v5M3 21h18"/>',
    wallet: '<rect x="3" y="6" width="18" height="15" rx="2"/><path d="M8 6V3h8v3M3 12h18M10 12v3h4v-3"/>',
    wood: '<path d="M4 16c0-4 3-7 8-7s8 3 8 7c0 3-16 3-16 0zM8 14l8-2M6 4l7 5"/>',
    desktop: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    settings: '<path d="M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1z"/><circle cx="12" cy="12" r="3"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    refresh: '<path d="M20 10a8 8 0 10-1 7M20 3v7h-7"/>',
    pet: '<path d="M5 9L3 4l6 3m10 2 2-5-6 3M5 11c0-4 14-4 14 0v6c0 6-14 6-14 0zM8 13v1m8-1v1M9 18h6"/>',
    card: '<rect x="3" y="3" width="18" height="16" rx="3"/><path d="M7 7h5M7 12h10M7 22h10"/>',
    workshop: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><path d="M17.5 3v7M14 6.5h7"/>',
    search: '<circle cx="10" cy="10" r="6"/><path d="M15 15l6 6"/>'
  };
  function paintIcons(root = document) {
    for (const node of root.querySelectorAll("[data-icon]")) {
      node.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[node.dataset.icon] || ""}</svg>`;
    }
  }

  // niulai-android/web/market-mood.mjs
  var moodFormats = /* @__PURE__ */ new Map();
  function sessionPhase(code, now) {
    const us = marketForSymbol(code) === "us", hk = marketForSymbol(code) === "hk";
    const zone = us ? "America/New_York" : "Asia/Shanghai";
    if (!moodFormats.has(zone)) {
      moodFormats.set(zone, new Intl.DateTimeFormat("en-US", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }));
    }
    const p2 = Object.fromEntries(moodFormats.get(zone).formatToParts(new Date(now)).map((p3) => [p3.type, p3.value]));
    const m2 = Number(p2.hour) % 24 * 60 + Number(p2.minute), day = `${p2.year}-${p2.month}-${p2.day}`;
    let phase = "closed";
    if (p2.weekday === "Sat" || p2.weekday === "Sun") phase = "weekend";
    else if (m2 >= 555 && m2 < 570) phase = "preopen";
    else if (!us && m2 >= (hk ? 720 : 690) && m2 < 780) phase = "lunch";
    else if (m2 >= 570 && m2 < (us || hk ? 960 : 900)) phase = m2 < 573 ? "opening" : "trading";
    return { phase, key: day + ":" + phase };
  }
  var MarketMood = class {
    constructor() {
      this.reset();
    }
    reset() {
      this.key = "";
      this.samples = [];
      this.mood = "loading";
      this.since = 0;
      this.lastSample = 0;
    }
    update(q, error, now = Date.now(), interval = 10, code = q?.code || "s_sh000001") {
      const session2 = sessionPhase(code, now), key = code + ":" + session2.key;
      if (key !== this.key) {
        this.samples = [];
        this.lastSample = 0;
        this.key = key;
        this.since = 0;
      }
      let next;
      const valid = q && q.code === code && Number.isFinite(q.price) && q.price > 0 && Number.isFinite(q.changePct);
      if (error || valid && (now - q.received > Math.max(45e3, interval * 2500) || q.received > now + 5e3)) next = "offline";
      else if (session2.phase !== "trading" && session2.phase !== "opening") next = session2.phase;
      else if (!valid) next = "loading";
      else {
        const fresh = q.received > this.lastSample;
        this.samples = this.samples.filter((s2) => now - s2.at <= 9e4);
        if (fresh) {
          this.samples.push({ at: q.received, price: q.price });
          this.lastSample = q.received;
          if (this.samples.length > 24) this.samples.shift();
        }
        const a = this.samples, first = a[0], span = first ? now - first.at : 0, base = first?.price || q.price;
        const min = a.reduce((v3, s2) => Math.min(v3, s2.price), q.price), max = a.reduce((v3, s2) => Math.max(v3, s2.price), q.price);
        const move = (q.price / base - 1) * 100, fromLow = (q.price / min - 1) * 100, fromHigh = (q.price / max - 1) * 100;
        if (a.length >= 3 && span >= 1e4 && (min / base - 1) * 100 <= -0.5 && fromLow >= 0.45) next = "rebound";
        else if (a.length >= 3 && span >= 1e4 && (max / base - 1) * 100 >= 0.5 && fromHigh <= -0.45) next = "pullback";
        else if (a.length >= 2 && span >= 5e3 && move >= 0.6) next = "surge";
        else if (a.length >= 2 && span >= 5e3 && move <= -0.6) next = "drop";
        else if (session2.phase === "opening") next = "opening";
        else if (a.length >= 3 && span >= 2e4 && (max / min - 1) * 100 <= 0.12) next = "flat";
        else next = q.changePct >= 5 ? "rally" : q.changePct >= 2 ? "clap" : q.changePct > 0.15 ? "rise" : q.changePct >= -0.15 ? "near" : q.changePct > -1 ? "fall" : q.changePct > -3 ? "incense" : q.changePct > -5 ? "cover" : "slump";
      }
      const immediate = ["offline", "loading", "preopen", "opening", "lunch", "closed", "weekend"].includes(next);
      if (next !== this.mood && (immediate || !this.since || now - this.since >= 8e3)) {
        this.mood = next;
        this.since = now;
      }
      return this.mood;
    }
  };

  // niulai-android/web/tap-voice.mjs
  var TapVoice = class {
    constructor(url) {
      this.url = url;
      this.volume = 0.65;
      this.lastPlayed = -Infinity;
      this.sources = /* @__PURE__ */ new Set();
    }
    async play() {
      const now = performance.now();
      if (now - this.lastPlayed < 480) return;
      this.lastPlayed = now;
      const epoch = this.epoch || 0;
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.context ??= new AudioContext();
      const context = this.context;
      await context.resume();
      if (epoch !== (this.epoch || 0)) return;
      this.loading ??= fetch(this.url).then((response) => {
        if (!response.ok) throw new Error("\u58F0\u97F3\u52A0\u8F7D\u5931\u8D25");
        return response.arrayBuffer();
      }).then((buffer2) => context.decodeAudioData(buffer2)).catch((error) => {
        this.loading = null;
        this.lastPlayed = -Infinity;
        throw error;
      });
      const buffer = await this.loading;
      if (epoch !== (this.epoch || 0)) return;
      for (const voice3 of this.sources) voice3.gain.gain.setTargetAtTime(this.volume * 0.4, context.currentTime, 0.02);
      if (this.sources.size >= 2) this.sources.values().next().value.source.stop();
      const source = context.createBufferSource(), gain = context.createGain();
      source.buffer = buffer;
      gain.gain.value = this.volume;
      source.connect(gain);
      gain.connect(context.destination);
      const voice2 = { source, gain };
      this.sources.add(voice2);
      source.onended = () => {
        this.sources.delete(voice2);
        source.disconnect();
        gain.disconnect();
      };
      source.start();
    }
    stop() {
      this.epoch = (this.epoch || 0) + 1;
      for (const voice2 of this.sources) {
        try {
          voice2.source.stop();
        } catch {
        }
      }
      this.sources.clear();
      if (this.context && this.context.state === "running") {
        try {
          this.context.suspend().catch(() => {
          });
        } catch {
        }
      }
    }
  };

  // renderer-modules/mama-voice.js
  var MamaVoice = class {
    constructor() {
      this.audio = new Audio("assets/audio/mama.mp3");
      this.epoch = 0;
    }
    async play(volume2) {
      this.stop();
      const epoch = this.epoch;
      const target = Math.max(0, Math.min(1, volume2)) * 0.2;
      this.audio.volume = 0;
      await this.audio.play();
      const started = performance.now();
      const fade = (now) => {
        if (epoch !== this.epoch || this.audio.paused) return;
        this.audio.volume = target * Math.min(1, (now - started) / 300);
        if (now - started < 300) this.frame = requestAnimationFrame(fade);
      };
      this.frame = requestAnimationFrame(fade);
    }
    stop() {
      this.epoch++;
      cancelAnimationFrame(this.frame);
      this.audio.pause();
      this.audio.currentTime = 0;
    }
  };

  // renderer.js
  var import_desktop_state = __toESM(require_desktop_state());

  // renderer-modules/emotion-memory.js
  var EMOTION = Object.freeze({
    EXCITED: "excited",
    CAUTIOUS: "cautious",
    TIRED: "tired",
    FRUSTRATED: "frustrated",
    SMUG: "smug"
  });
  var EMOTION_LABELS = Object.freeze({
    [EMOTION.EXCITED]: "\u5174\u594B",
    [EMOTION.CAUTIOUS]: "\u8C28\u614E",
    [EMOTION.TIRED]: "\u75B2\u60EB",
    [EMOTION.FRUSTRATED]: "\u6CAE\u4E27",
    [EMOTION.SMUG]: "\u5F97\u610F"
  });
  var EVENT_IMPULSE = Object.freeze({
    RAPID_RISE: { excited: 18, smug: 8 },
    LIMIT_UP: { excited: 24, smug: 22 },
    RAPID_FALL: { cautious: 12, frustrated: 18 },
    LIMIT_DOWN: { cautious: 14, frustrated: 25 },
    POSITION_RECOVERED: { excited: 12, smug: 18 },
    PROFIT_EXPANDED: { smug: 13 },
    PROFIT_PULLBACK: { cautious: 11, frustrated: 10 }
  });
  function clamp(value, min = 0, max = 100) {
    return Math.min(max, Math.max(min, Number(value) || 0));
  }
  function shanghaiDayKey(date = /* @__PURE__ */ new Date()) {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(date);
  }
  function freshState(day = shanghaiDayKey()) {
    return {
      day,
      values: { excited: 18, cautious: 28, tired: 12, frustrated: 10, smug: 10 },
      mood: EMOTION.CAUTIOUS,
      updatedAt: 0
    };
  }
  var EmotionMemory = class {
    constructor({ enabled = false, state, now = () => Date.now() } = {}) {
      this.enabled = enabled === true;
      this.now = now;
      this.state = this.normalizeState(state);
    }
    normalizeState(state) {
      const day = shanghaiDayKey(new Date(this.now()));
      if (!state || state.day !== day) return freshState(day);
      const next = freshState(day);
      for (const key of Object.values(EMOTION)) {
        next.values[key] = clamp(state.values?.[key] ?? next.values[key]);
      }
      next.mood = Object.values(EMOTION).includes(state.mood) ? state.mood : EMOTION.CAUTIOUS;
      next.updatedAt = Number(state.updatedAt) || 0;
      return next;
    }
    configure({ enabled } = {}) {
      if (typeof enabled === "boolean") this.enabled = enabled;
    }
    ensureToday() {
      const day = shanghaiDayKey(new Date(this.now()));
      if (this.state.day !== day) this.state = freshState(day);
    }
    update({ quote, position: position2, marketOpen = false, events = [] } = {}) {
      this.ensureToday();
      if (!this.enabled) return this.snapshot();
      const values = this.state.values;
      const changePct = Number(quote?.changePct) || 0;
      const totalPct = Number(position2?.totalPct) || 0;
      const todayPnl = Number(position2?.todayPnl) || 0;
      const hour = Number(new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Shanghai",
        hour: "2-digit",
        hour12: false,
        hourCycle: "h23"
      }).format(new Date(this.now()))) || 0;
      for (const key of Object.keys(values)) values[key] = clamp(values[key] * 0.965);
      values.excited = clamp(values.excited + Math.max(0, changePct) * 4.2 + Math.max(0, totalPct) * 0.8);
      values.smug = clamp(values.smug + Math.max(0, totalPct) * 2.2 + (todayPnl > 0 ? 1.2 : 0));
      values.cautious = clamp(values.cautious + Math.min(18, Math.abs(changePct) * 2.4) + (quote ? 0 : 4));
      values.frustrated = clamp(values.frustrated + Math.max(0, -changePct) * 4.5 + Math.max(0, -totalPct) * 1.4);
      values.tired = clamp(values.tired + (!marketOpen || hour >= 14 ? 2.4 : 0.35));
      for (const event of events) {
        const impulse = EVENT_IMPULSE[event?.type];
        if (!impulse) continue;
        for (const [key, amount2] of Object.entries(impulse)) values[key] = clamp(values[key] + amount2);
      }
      this.state.mood = Object.entries(values).sort((a, b2) => b2[1] - a[1])[0][0];
      this.state.updatedAt = this.now();
      return this.snapshot();
    }
    quips(context = "flat") {
      const mood = this.state.mood;
      const bank = {
        excited: ["\u4ECA\u5929\u725B\u8E44\u6709\u70B9\u70EB\uFF0C\u5148\u522B\u7728\u773C\uFF01", "\u884C\u60C5\u4E00\u62AC\u5934\uFF0C\u672C\u725B\u5C31\u7CBE\u795E\u4E86\u3002"],
        cautious: ["\u724C\u5B50\u770B\u6E05\u695A\uFF0C\u522B\u8BA9\u4E00\u6839\u7EBF\u9A97\u4E86\u3002", "\u5148\u89C2\u5BDF\uFF0C\u725B\u4E5F\u8BB2\u7A76\u786E\u8BA4\u4FE1\u53F7\u3002"],
        tired: ["\u76EF\u4E86\u4E00\u5929\uFF0C\u773C\u76AE\u6BD4\u6210\u4EA4\u91CF\u8FD8\u6C89\u3002", "\u6162\u4E00\u70B9\uFF0C\u672C\u725B\u6B63\u5728\u7701\u7535\u3002"],
        frustrated: ["\u8FD9\u6839\u7EFF\u7EBF\uFF0C\u672C\u725B\u8BB0\u4F4F\u4E86\u3002", "\u5148\u4F4E\u5934\uFF0C\u4E0D\u4EE3\u8868\u8BA4\u8F93\u3002"],
        smug: ["\u8FD9\u70B9\u6D6E\u76C8\uFF0C\u591F\u672C\u725B\u5F97\u610F\u4E00\u4F1A\u513F\u3002", "\u522B\u5938\uFF0C\u4E3B\u8981\u662F\u725B\u6C14\u6BD4\u8F83\u7A33\u3002"]
      };
      const fallback = context === "closed" ? ["\u6536\u5DE5\uFF0C\u660E\u5929\u518D\u548CK\u7EBF\u8BB2\u9053\u7406\u3002"] : ["\u6A2A\u76D8\u5982\u7EC7\uFF0C\u4E0D\u5982\u6478\u9C7C\u3002"];
      return bank[mood] || fallback;
    }
    idleProfile() {
      const profiles = {
        excited: { idleActions: ["idle_tail", "idle_look", "idle_scratch"], idleMultiplier: 0.72, motionScale: 1.12 },
        cautious: { idleActions: ["idle_look", "idle_breathe", "idle_tail"], idleMultiplier: 1.18, motionScale: 0.9 },
        tired: { idleActions: ["idle_yawn", "idle_breathe", "idle_look"], idleMultiplier: 1.65, motionScale: 0.72 },
        frustrated: { idleActions: ["idle_breathe", "idle_look", "idle_scratch"], idleMultiplier: 1.38, motionScale: 0.86 },
        smug: { idleActions: ["idle_tail", "idle_scratch", "idle_breathe"], idleMultiplier: 0.92, motionScale: 1.04 }
      };
      return profiles[this.state.mood] || profiles.cautious;
    }
    reactionScale(direction = 0) {
      if (!this.enabled) return 1;
      if (direction > 0 && [EMOTION.EXCITED, EMOTION.SMUG].includes(this.state.mood)) return 1.14;
      if (direction < 0 && this.state.mood === EMOTION.FRUSTRATED) return 1.12;
      if ([EMOTION.CAUTIOUS, EMOTION.TIRED].includes(this.state.mood)) return 0.82;
      return 1;
    }
    snapshot() {
      return {
        enabled: this.enabled,
        day: this.state.day,
        mood: this.state.mood,
        label: EMOTION_LABELS[this.state.mood],
        values: { ...this.state.values },
        updatedAt: this.state.updatedAt,
        profile: this.idleProfile()
      };
    }
  };

  // renderer-modules/daily-session.js
  function finite(value, fallback = 0) {
    return Number.isFinite(Number(value)) ? Number(value) : fallback;
  }
  function freshSession(day) {
    return {
      day,
      samples: 0,
      lastChangePct: 0,
      todayPnl: null,
      maxFloatingProfit: null,
      maxDrawdown: 0,
      peakTodayPnl: null,
      strongestMove: null,
      lastUpdatedAt: 0,
      closedAt: 0,
      shown: false
    };
  }
  var DailySessionTracker = class {
    constructor({ state, now = () => Date.now() } = {}) {
      this.now = now;
      this.state = this.normalize(state);
    }
    normalize(state) {
      const day = shanghaiDayKey(new Date(this.now()));
      if (!state || state.day !== day) return freshSession(day);
      return { ...freshSession(day), ...state, day };
    }
    ensureToday() {
      const day = shanghaiDayKey(new Date(this.now()));
      if (this.state.day !== day) this.state = freshSession(day);
    }
    reset() {
      this.state = freshSession(shanghaiDayKey(new Date(this.now())));
      return this.snapshot();
    }
    update({ quote, position: position2, marketOpen } = {}) {
      this.ensureToday();
      if (!marketOpen || !quote || quote.changePct == null || !Number.isFinite(Number(quote.changePct))) return this.snapshot();
      const nextPct = finite(quote.changePct);
      if (this.state.samples > 0) {
        const deltaPct = nextPct - this.state.lastChangePct;
        if (!this.state.strongestMove || Math.abs(deltaPct) > Math.abs(this.state.strongestMove.deltaPct)) {
          this.state.strongestMove = {
            direction: deltaPct >= 0 ? "rise" : "fall",
            deltaPct,
            at: this.now()
          };
        }
      }
      this.state.samples += 1;
      this.state.lastChangePct = nextPct;
      if (position2) {
        const pnl = finite(position2.todayPnl);
        this.state.todayPnl = pnl;
        this.state.maxFloatingProfit = this.state.maxFloatingProfit === null ? pnl : Math.max(this.state.maxFloatingProfit, pnl);
        this.state.peakTodayPnl = this.state.peakTodayPnl === null ? pnl : Math.max(this.state.peakTodayPnl, pnl);
        this.state.maxDrawdown = Math.max(this.state.maxDrawdown, this.state.peakTodayPnl - pnl);
      }
      this.state.lastUpdatedAt = this.now();
      return this.snapshot();
    }
    close() {
      this.ensureToday();
      if (this.state.samples < 1) return null;
      this.state.closedAt = this.now();
      return this.snapshot();
    }
    markShown() {
      this.state.shown = true;
    }
    summary(moodLabel = "\u8C28\u614E") {
      if (this.state.samples < 1) return null;
      const move = this.state.strongestMove;
      const comments = {
        \u5174\u594B: "\u4ECA\u5929\u7684\u7EBF\u6709\u70B9\u7CBE\u795E\uFF0C\u660E\u5929\u4E5F\u522B\u5FD8\u4E86\u770B\u98CE\u9669\u3002",
        \u8C28\u614E: "\u6536\u76D8\u5148\u8BB0\u8D26\uFF0C\u660E\u5929\u4E0D\u8DDF\u7B2C\u4E00\u6839\u7EBF\u51B2\u52A8\u3002",
        \u75B2\u60EB: "\u949F\u58F0\u4E00\u54CD\uFF0C\u672C\u725B\u548CCPU\u4E00\u8D77\u4E0B\u73ED\u3002",
        \u6CAE\u4E27: "\u4ECA\u5929\u5148\u8BA4\u8D26\uFF0C\u4E0D\u8BA4\u8F93\u3002",
        \u5F97\u610F: "\u6D6E\u76C8\u5148\u88C5\u8FDB\u53E3\u888B\uFF0C\u5F97\u610F\u53EA\u7559\u4E09\u5206\u949F\u3002"
      };
      return {
        day: this.state.day,
        changePct: this.state.lastChangePct,
        todayPnl: this.state.todayPnl,
        maxFloatingProfit: this.state.maxFloatingProfit,
        maxDrawdown: this.state.todayPnl === null ? null : this.state.maxDrawdown,
        strongestMove: move ? { ...move } : null,
        comment: comments[moodLabel] || comments.\u8C28\u614E
      };
    }
    snapshot() {
      return { ...this.state, strongestMove: this.state.strongestMove ? { ...this.state.strongestMove } : null };
    }
  };

  // renderer-modules/alert-trigger-engine.js
  var ALERT_TRIGGER_TYPE = Object.freeze({
    PRICE: "price",
    CHANGE_PCT: "change_pct",
    COST_RETURN: "cost_return",
    PNL_AMOUNT: "pnl_amount",
    RAPID_RISE: "rapid_rise",
    RAPID_FALL: "rapid_fall"
  });
  var ALERT_PRESENTATION = Object.freeze({
    CARD: "card",
    TWO_D: "2d",
    THREE_D: "3d"
  });
  var EVENT_TYPES = Object.freeze({
    [ALERT_TRIGGER_TYPE.RAPID_RISE]: "RAPID_RISE",
    [ALERT_TRIGGER_TYPE.RAPID_FALL]: "RAPID_FALL"
  });
  function normalizedComparator(value) {
    return value === "lte" ? "lte" : "gte";
  }
  function normalizeAlertTrigger(trigger = {}, index = 0) {
    const type = Object.values(ALERT_TRIGGER_TYPE).includes(trigger.type) ? trigger.type : ALERT_TRIGGER_TYPE.PRICE;
    return {
      id: String(trigger.id || `alert-${Date.now()}-${index}`),
      enabled: trigger.enabled !== false,
      type,
      comparator: normalizedComparator(trigger.comparator),
      value: Number.isFinite(Number(trigger.value)) ? Number(trigger.value) : 0,
      presentation: Object.values(ALERT_PRESENTATION).includes(trigger.presentation) ? trigger.presentation : ALERT_PRESENTATION.CARD,
      sound: trigger.sound === true,
      cooldownMs: Math.max(15e3, Number(trigger.cooldownMs) || 6e4)
    };
  }
  function normalizeAlertTriggers(value) {
    if (!Array.isArray(value)) return [];
    return value.slice(0, 20).map(normalizeAlertTrigger);
  }
  function crossed(current, previous, comparator, threshold) {
    if (!Number.isFinite(current)) return false;
    if (!Number.isFinite(previous)) return comparator === "gte" ? current >= threshold : current <= threshold;
    return comparator === "gte" ? previous < threshold && current >= threshold : previous > threshold && current <= threshold;
  }
  var AlertTriggerEngine = class {
    constructor({ triggers = [], now = () => Date.now() } = {}) {
      this.now = now;
      this.triggers = normalizeAlertTriggers(triggers);
      this.previous = /* @__PURE__ */ new Map();
      this.lastTriggered = /* @__PURE__ */ new Map();
    }
    configure(triggers) {
      this.triggers = normalizeAlertTriggers(triggers);
      const ids = new Set(this.triggers.map((trigger) => trigger.id));
      for (const key of this.previous.keys()) if (!ids.has(key)) this.previous.delete(key);
      for (const key of this.lastTriggered.keys()) if (!ids.has(key)) this.lastTriggered.delete(key);
      return this.snapshot();
    }
    valueFor(trigger, { quote, position: position2 } = {}) {
      if (trigger.type === ALERT_TRIGGER_TYPE.PRICE) return Number(quote?.price);
      if (trigger.type === ALERT_TRIGGER_TYPE.CHANGE_PCT) return quote?.changePct == null ? NaN : Number(quote.changePct);
      if (trigger.type === ALERT_TRIGGER_TYPE.PNL_AMOUNT) return Number(position2?.totalPnl);
      if (trigger.type === ALERT_TRIGGER_TYPE.COST_RETURN) return Number(position2?.totalPnl);
      return NaN;
    }
    label(trigger, current) {
      const sign = trigger.comparator === "gte" ? "\u8FBE\u5230" : "\u8DCC\u81F3";
      if (trigger.type === ALERT_TRIGGER_TYPE.PRICE) return `\u4EF7\u683C${sign} ${trigger.value.toFixed(2)}`;
      if (trigger.type === ALERT_TRIGGER_TYPE.CHANGE_PCT) return `\u6DA8\u8DCC\u5E45${sign} ${trigger.value.toFixed(2)}%`;
      if (trigger.type === ALERT_TRIGGER_TYPE.PNL_AMOUNT) return `\u7D2F\u8BA1\u76C8\u4E8F${sign} \xA5${trigger.value.toFixed(0)}`;
      if (trigger.type === ALERT_TRIGGER_TYPE.COST_RETURN) return "\u4EF7\u683C\u56DE\u5230\u6301\u4ED3\u6210\u672C\u9644\u8FD1";
      if (trigger.type === ALERT_TRIGGER_TYPE.RAPID_RISE) return "\u68C0\u6D4B\u5230\u5FEB\u901F\u62C9\u5347";
      if (trigger.type === ALERT_TRIGGER_TYPE.RAPID_FALL) return "\u68C0\u6D4B\u5230\u5FEB\u901F\u8DF3\u6C34";
      return `\u63D0\u9192\u89E6\u53D1 ${current}`;
    }
    evaluate(context = {}) {
      const now = this.now();
      const eventTypes = new Set((context.events || []).map((event) => event?.type));
      const hits = [];
      for (const trigger of this.triggers) {
        if (!trigger.enabled) continue;
        let hit = false;
        let current = this.valueFor(trigger, context);
        if (EVENT_TYPES[trigger.type]) {
          hit = eventTypes.has(EVENT_TYPES[trigger.type]);
        } else if (trigger.type === ALERT_TRIGGER_TYPE.COST_RETURN) {
          const previous = this.previous.get(trigger.id);
          const tolerance = Math.max(1, Math.abs(Number(context.quote?.price) || 0) * 1e-3);
          hit = Number.isFinite(current) && Math.abs(current) <= tolerance * Math.max(1, Number(context.position?.shares) || 1) && (!Number.isFinite(previous) || Math.abs(previous) > Math.abs(current));
        } else {
          hit = crossed(current, this.previous.get(trigger.id), trigger.comparator, trigger.value);
        }
        if (Number.isFinite(current)) this.previous.set(trigger.id, current);
        const lastAt = this.lastTriggered.get(trigger.id) || 0;
        if (!hit || now - lastAt < trigger.cooldownMs) continue;
        this.lastTriggered.set(trigger.id, now);
        const direction = trigger.type === ALERT_TRIGGER_TYPE.RAPID_FALL || trigger.comparator === "lte" ? -1 : 1;
        hits.push({ ...trigger, current, direction, label: this.label(trigger, current), triggeredAt: now });
      }
      return hits;
    }
    snapshot() {
      return this.triggers.map((trigger) => ({ ...trigger }));
    }
  };

  // renderer-modules/quiet-office.js
  function parseMinutes(value, fallback) {
    const match = /^(\d{1,2}):(\d{2})$/.exec(String(value || ""));
    if (!match) return fallback;
    const hour = Math.min(23, Math.max(0, Number(match[1])));
    const minute = Math.min(59, Math.max(0, Number(match[2])));
    return hour * 60 + minute;
  }
  function normalizeQuietOffice(value = {}) {
    return {
      enabled: value.enabled === true,
      start: /^\d{2}:\d{2}$/.test(String(value.start || "")) ? value.start : "09:30",
      end: /^\d{2}:\d{2}$/.test(String(value.end || "")) ? value.end : "11:30"
    };
  }
  function isQuietOfficeActive(config, date = /* @__PURE__ */ new Date()) {
    const normalized = normalizeQuietOffice(config);
    if (!normalized.enabled) return false;
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Shanghai",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      hourCycle: "h23"
    }).formatToParts(date);
    const hour = Number(parts.find((part) => part.type === "hour")?.value) || 0;
    const minute = Number(parts.find((part) => part.type === "minute")?.value) || 0;
    const nowMinutes = hour * 60 + minute;
    const start = parseMinutes(normalized.start, 570);
    const end = parseMinutes(normalized.end, 690);
    if (start === end) return true;
    return start < end ? nowMinutes >= start && nowMinutes < end : nowMinutes >= start || nowMinutes < end;
  }

  // renderer-modules/quote-source-settings.js
  var import_market_symbols3 = __toESM(require_market_symbols());
  async function buildQuoteSourceSettings(container, { api: api2, toast: toast2, onSaved, isCurrent }) {
    container.append(element("p", "\u6B63\u5728\u8BFB\u53D6\u884C\u60C5\u914D\u7F6E\u2026", "muted"));
    let config;
    try {
      config = await api2.quoteSource("get");
    } catch (error) {
      if (isCurrent()) container.replaceChildren(element("p", error.message, "footnote"));
      return;
    }
    if (!isCurrent()) return;
    container.replaceChildren();
    const form = element("form", "", "source-form");
    form.noValidate = true;
    const controls = {};
    function input(parent, key, label, value = "", type = "text") {
      const row = element("label", "", "source-field");
      const control = document.createElement("input");
      control.type = type;
      control.id = "source-" + key;
      control.value = value;
      control.autocomplete = "off";
      control.spellcheck = false;
      row.append(element("span", label), control);
      parent.append(row);
      controls[key] = control;
      return control;
    }
    function select(parent, key, label, value, options) {
      const row = element("label", "", "source-field");
      const control = document.createElement("select");
      control.id = "source-" + key;
      for (const [id, text] of options) {
        const option = element("option", text);
        option.value = id;
        control.append(option);
      }
      control.value = value;
      row.append(element("span", label), control);
      parent.append(row);
      controls[key] = control;
      return control;
    }
    select(form, "mode", "\u884C\u60C5\u6765\u6E90", config.mode, [["public", "\u516C\u5171\u884C\u60C5 \xB7 \u65B0\u6D6A / \u817E\u8BAF"], ["custom", "\u4F7F\u7528\u81EA\u6709\u884C\u60C5\u63A5\u53E3"]]);
    const fields2 = element("fieldset", "", "source-options");
    function group(label) {
      const section = element("section", "", "source-group");
      section.append(element("h3", label));
      fields2.append(section);
      return section;
    }
    const endpoints = group("\u63A5\u53E3\u5730\u5740");
    input(endpoints, "name", "\u6765\u6E90\u540D\u79F0", config.name);
    const address = input(endpoints, "url", "HTTP \u5FEB\u7167\u63A5\u53E3\u5730\u5740", config.url);
    address.placeholder = "https://example.com/quote?symbol={symbol}";
    endpoints.append(element("p", "\u652F\u6301 {symbol}\u3001{ticker}\u3001{code}\u3001{market}\u3001{exchange}\u3002\u5FEB\u7167\u7528\u4E8E\u542F\u52A8\u3001\u624B\u52A8\u5237\u65B0\u548C\u63A8\u9001\u65AD\u7EBF\u65F6\u7684\u8F6E\u8BE2\u3002", "footnote"));
    input(endpoints, "streamUrl", "NDJSON \u63A8\u9001\u5730\u5740\uFF08\u9009\u586B\uFF09", config.streamUrl || "").placeholder = "https://example.com/stream?codes={codes}";
    endpoints.append(element("p", "\u4F7F\u7528\u540C\u6E90 HTTPS \u6216\u672C\u673A HTTP\uFF0C\u6CBF\u7528\u9274\u6743\u3002{codes} \u66FF\u6362\u4E3A\u9017\u53F7\u5206\u9694\u7684\u725B\u6765\u4EE3\u7801\u3002\u6BCF\u884C\u987B\u542B\u6807\u7684\u4EE3\u7801\u548C\u62A5\u4EF7\u65F6\u95F4\u3002", "footnote"));
    input(endpoints, "seriesUrl", "\u5206\u65F6\u4E0E K \u7EBF\u63A5\u53E3\u5730\u5740\uFF08\u9009\u586B\uFF09", config.seriesUrl).placeholder = "https://example.com/series?symbol={symbol}&period={period}&adjustment={adjustment}";
    endpoints.append(element("p", "\u4E0E\u62A5\u4EF7\u63A5\u53E3\u5171\u7528\u57DF\u540D\u3001\u7AEF\u53E3\u548C\u9274\u6743\u3002\u7559\u7A7A\u65F6\u663E\u793A\u516C\u5F00\u7684\u5206\u65F6\u548C K \u7EBF\u3002", "footnote"));
    const connection = group("\u5E02\u573A\u3001\u5237\u65B0\u4E0E\u9274\u6743");
    const marketGroup = element("div", "", "source-markets");
    const marketLabel = element("span", "\u9002\u7528\u5E02\u573A");
    marketLabel.id = "source-markets-label";
    marketGroup.setAttribute("role", "group");
    marketGroup.setAttribute("aria-labelledby", marketLabel.id);
    marketGroup.append(marketLabel);
    const markets2 = [];
    for (const [id, label] of [["cn", "A \u80A1"], ["hk", "\u6E2F\u80A1"], ["us", "\u7F8E\u80A1"]]) {
      const row = element("label"), control = document.createElement("input");
      control.type = "checkbox";
      control.value = id;
      control.checked = config.markets.includes(id);
      row.append(control, label);
      marketGroup.append(row);
      markets2.push(control);
    }
    connection.append(marketGroup, element("p", "\u6240\u9009\u5E02\u573A\u4F7F\u7528\u81EA\u6709\u63A5\u53E3\uFF0C\u5176\u4F59\u5E02\u573A\u7EE7\u7EED\u4F7F\u7528\u516C\u5171\u884C\u60C5\u3002", "footnote"));
    const connectionGrid = element("div", "", "source-grid");
    select(connectionGrid, "symbolFormat", "\u80A1\u7968\u4EE3\u7801\u683C\u5F0F", config.symbolFormat, [["ticker", "\u539F\u59CB\u4EE3\u7801 \xB7 MP / 00700 / 600519"], ["yahoo", "Yahoo \u683C\u5F0F \xB7 MP / 0700.HK / 600519.SS"], ["niulai", "\u725B\u6765\u4EE3\u7801 \xB7 gb_mp / rt_hk00700"]]);
    select(connectionGrid, "interval", "\u5FEB\u7167\u6700\u77ED\u8F6E\u8BE2\u95F4\u9694", String(config.interval), [[0.2, "200 \u6BEB\u79D2"], [0.5, "500 \u6BEB\u79D2"], [1, "1 \u79D2"], [2, "2 \u79D2"], [5, "5 \u79D2"], [10, "10 \u79D2"], [30, "30 \u79D2"], [60, "60 \u79D2"]]);
    select(connectionGrid, "authType", "\u9274\u6743\u65B9\u5F0F", config.authType, [["none", "\u65E0\u9700\u9274\u6743"], ["bearer", "Authorization \xB7 Bearer"], ["header", "\u81EA\u5B9A\u4E49\u8BF7\u6C42\u5934"], ["query", "URL \u67E5\u8BE2\u53C2\u6570"]]);
    input(connectionGrid, "authName", "\u8BF7\u6C42\u5934 / \u53C2\u6570\u540D\u79F0", config.authName);
    connection.append(connectionGrid, element("p", "\u6309\u4F9B\u5E94\u5546\u5141\u8BB8\u7684\u9891\u7387\u8F6E\u8BE2\uFF0C\u9650\u6D41\u65F6\u4F1A\u81EA\u52A8\u51CF\u6162\u3002\u63A8\u9001\u9891\u7387\u7531\u4F9B\u5E94\u5546\u51B3\u5B9A\u3002", "footnote"));
    const token = input(connection, "token", "API \u5BC6\u94A5 / Token", "", "password");
    token.placeholder = config.hasToken ? "\u5DF2\u4FDD\u5B58\uFF0C\u7559\u7A7A\u4FDD\u7559\u73B0\u6709\u5BC6\u94A5" : "\u4EC5\u4FDD\u5B58\u5728\u8FD9\u53F0\u7535\u8111";
    const mapping = element("details", "", "source-mapping");
    mapping.append(element("summary", "JSON \u5B57\u6BB5\u4E0E\u65F6\u95F4\u8BBE\u7F6E"));
    input(mapping, "dataPath", "\u62A5\u4EF7\u5BF9\u8C61\u8DEF\u5F84\uFF0C\u9876\u5C42\u5BF9\u8C61\u7559\u7A7A", config.dataPath).placeholder = "\u4F8B\u5982 data.quote \u6216 data[0]";
    mapping.append(element("p", "\u5B57\u6BB5\u652F\u6301 price\u3001quote.price\u3001data[0].price \u6216 /Global Quote/05. price\u3002\u53EF\u9009\u5B57\u6BB5\u7559\u7A7A\u8868\u793A\u4E0D\u8BFB\u53D6\u3002", "footnote"));
    const mappingGrid = element("div", "", "source-grid");
    const labels = {
      price: "\u73B0\u4EF7",
      prevClose: "\u6DA8\u8DCC\u6BD4\u8F83\u57FA\u51C6\u4EF7",
      change: "\u6DA8\u8DCC\u989D",
      changePct: "\u6DA8\u8DCC\u5E45\uFF0C\u767E\u5206\u6570",
      timestamp: "\u62A5\u4EF7\u65F6\u95F4",
      session: "\u4EA4\u6613\u65F6\u6BB5",
      name: "\u80A1\u7968\u540D\u79F0",
      symbol: "\u80A1\u7968\u4EE3\u7801",
      regularPrice: "\u5E38\u89C4\u6536\u76D8\u4EF7",
      dayPrevClose: "\u4ECA\u65E5\u76C8\u4E8F\u57FA\u51C6\u4EF7",
      open: "\u5F00\u76D8\u4EF7",
      high: "\u6700\u9AD8\u4EF7",
      low: "\u6700\u4F4E\u4EF7",
      volume: "\u6210\u4EA4\u91CF",
      volumeUnit: "\u6210\u4EA4\u91CF\u5355\u4F4D\uFF08\u80A1/\u624B\uFF09",
      amount: "\u6210\u4EA4\u989D\uFF08\u539F\u5E01\uFF09",
      book: "\u59D4\u6258\u6863\u4F4D\u5BF9\u8C61"
    };
    for (const [key, label] of Object.entries(labels)) input(mappingGrid, "field-" + key, label, config.fields[key]);
    mapping.append(mappingGrid);
    const timeGrid = element("div", "", "source-grid");
    select(timeGrid, "timeZone", "\u65E0\u65F6\u533A\u65E5\u671F\u4F7F\u7528", config.timeZone, [["market", "\u80A1\u7968\u6240\u5C5E\u5E02\u573A\u65F6\u533A"], ["America/New_York", "\u7F8E\u4E1C\u65F6\u95F4"], ["Asia/Shanghai", "\u5317\u4EAC\u65F6\u95F4"], ["UTC", "UTC"]]);
    select(timeGrid, "defaultSession", "\u63A5\u53E3\u7F3A\u5C11\u4EA4\u6613\u65F6\u6BB5\u65F6", config.defaultSession, [["regular", "\u4F5C\u4E3A\u5E38\u89C4\u62A5\u4EF7"], ["auto", "\u6309\u62A5\u4EF7\u65F6\u95F4\u5224\u65AD\u76D8\u524D / \u76D8\u540E"]]);
    mapping.append(
      timeGrid,
      element("p", "\u65F6\u95F4\u652F\u6301 Unix \u79D2\u3001Unix \u6BEB\u79D2\u3001ISO 8601 \u6216\u5E74\u6708\u65E5\u65F6\u5206\u79D2\u3002\u4EA4\u6613\u65F6\u6BB5\u586B\u5199 pre\u3001regular\u3001post\u3002\u76D8\u540E\u4ECA\u65E5\u76C8\u4E8F\u57FA\u51C6\u4EF7\u5E94\u4E3A\u8BE5\u4EA4\u6613\u65E5\u7684\u524D\u6536\u76D8\u4EF7\u3002", "footnote"),
      element("p", "\u59D4\u6258\u6863\u4F4D\u5305\u542B unit\uFF08\u624B\u6216\u80A1\uFF09\u3001bids\u3001asks\uFF0C\u53EF\u9009 timestamp\u3002\u6BCF\u6863\u5305\u542B price \u548C size\u3002", "footnote")
    );
    const example = element("pre", '{\n  "symbol": "MP", "price": 37.88,\n  "previousClose": 36.73,\n  "timestamp": "2026-11-12T13:47:00Z",\n  "session": "pre"\n}', "source-example");
    mapping.append(example);
    fields2.append(mapping);
    const validation = group("\u56DE\u9000\u4E0E\u6D4B\u8BD5");
    const fallback = element("label", "", "setting-row"), fallbackInput = document.createElement("input");
    fallbackInput.type = "checkbox";
    fallbackInput.id = "source-fallback";
    fallbackInput.checked = config.fallback;
    fallbackInput.setAttribute("role", "switch");
    fallback.append(element("span", "\u81EA\u6709\u6E90\u5931\u8D25\u6216\u62A5\u4EF7\u8FC7\u671F\u65F6\uFF0C\u5141\u8BB8\u56DE\u9000\u516C\u5171\u884C\u60C5"), fallbackInput);
    validation.append(fallback, element("p", "\u56DE\u9000\u65F6\u663E\u793A\u5B9E\u9645\u91C7\u7528\u7684\u6765\u6E90\u3002\u5207\u6362\u6765\u6E90\u4F1A\u91CD\u65B0\u91C7\u6837\u3002", "footnote"));
    input(validation, "testCode", "\u6D4B\u8BD5\u80A1\u7968", config.markets.includes("us") ? "MP" : config.markets.includes("hk") ? "00700.HK" : "600519");
    form.append(fields2);
    const status = element("p", config.error || "", "source-status footnote");
    status.id = "source-status";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    const actions = element("div", "", "source-actions");
    const test = element("button", "\u6D4B\u8BD5\u8FDE\u63A5", "button secondary");
    test.type = "button";
    test.id = "source-test";
    const save = element("button", "\u4FDD\u5B58\u5E76\u4F7F\u7528", "button primary");
    save.type = "submit";
    save.id = "source-save";
    actions.append(test, save);
    if (config.url) {
      const clear = element("button", "\u6E05\u9664\u81EA\u6709\u6E90\u914D\u7F6E", "link-button");
      clear.type = "button";
      clear.id = "source-clear";
      clear.onclick = () => run(async () => {
        await api2.quoteSource("clear");
        toast2("\u5DF2\u6E05\u9664\u81EA\u6709\u6E90\u914D\u7F6E");
        if (isCurrent()) onSaved();
      });
      actions.append(clear);
    }
    form.append(status, actions);
    container.append(form);
    function updateVisibility() {
      fields2.hidden = controls.mode.value !== "custom";
      test.hidden = fields2.hidden;
      controls.authName.disabled = !["header", "query"].includes(controls.authType.value);
      token.disabled = controls.authType.value === "none";
    }
    controls.mode.onchange = updateVisibility;
    controls.authType.onchange = updateVisibility;
    updateVisibility();
    function payload() {
      return {
        ...Object.fromEntries(Object.entries(controls).filter(([key]) => !key.startsWith("field-")).map(([key, control]) => [key, control.value])),
        fields: Object.fromEntries(Object.keys(labels).map((key) => [key, controls["field-" + key].value])),
        markets: markets2.filter((control) => control.checked).map((control) => control.value),
        fallback: fallbackInput.checked,
        testCode: import_market_symbols3.default.normalizeMarketSymbol(controls.testCode.value)
      };
    }
    let working = false;
    async function run(task) {
      if (working) return;
      working = true;
      for (const button2 of actions.querySelectorAll("button")) button2.disabled = true;
      status.textContent = "\u6B63\u5728\u5904\u7406\u2026";
      try {
        await task();
      } catch (error) {
        if (isCurrent()) status.textContent = error.message.replace(/^Error invoking remote method '[^']+': Error: /, "");
        else toast2(error.message);
      } finally {
        working = false;
        for (const button2 of actions.querySelectorAll("button")) button2.disabled = false;
      }
    }
    test.onclick = () => run(async () => {
      const config2 = payload();
      const result = await api2.quoteSource("test", config2);
      const presentation = quotePresentation(result, Number(config2.interval));
      const percent3 = Number.isFinite(result.quote.changePct) ? signed(result.quote.changePct) + "%" : "\u6DA8\u8DCC\u5E45\u672A\u63D0\u4F9B";
      const book = result.quote.details?.book;
      const series = result.series ? result.series.bars ? " \xB7 \u65E5 K " + result.series.bars + " \u6839" : " \xB7 \u8D70\u52BF\uFF1A" + result.series.error : "";
      const stream = result.stream?.error ? `\u63A8\u9001\u6D4B\u8BD5\u5931\u8D25 \xB7 ${result.stream.error}` : result.stream ? ["\u63A8\u9001\u5DF2\u6536\u5230", result.stream.symbol, sourceReceiptTiming(result.stream.latencyMs)].filter(Boolean).join(" \xB7 ") : "";
      status.textContent = `\u8FDE\u63A5\u6210\u529F \xB7 ${result.quote.name} ${fmt(result.quote.price)} \xB7 ${percent3} \xB7 ${presentation.summary}` + (book ? ` \xB7 \u4E70 ${book.bids.length} \u6863 / \u5356 ${book.asks.length} \u6863` : "") + series + (stream ? ` \xB7 ${stream}` : "");
    });
    form.onsubmit = (event) => {
      event.preventDefault();
      run(async () => {
        const result = await api2.quoteSource("save", payload());
        toast2(result.mode === "public" ? "\u5DF2\u4F7F\u7528\u516C\u5171\u884C\u60C5" : result.storedSecurely ? "\u5DF2\u542F\u7528\u81EA\u6709\u6E90\uFF0C\u914D\u7F6E\u5DF2\u52A0\u5BC6\u4FDD\u5B58\u5728\u672C\u673A" : "\u5DF2\u542F\u7528\u81EA\u6709\u6E90\uFF0C\u672C\u673A\u5B89\u5168\u5B58\u50A8\u4E0D\u53EF\u7528\uFF0C\u672C\u6B21\u8FD0\u884C\u6709\u6548");
        if (isCurrent()) {
          token.value = "";
          onSaved();
        }
      });
    };
  }

  // niulai-android/web/market-chart-data.mjs
  var chartPeriods = { day: "\u65E5 K", week: "\u5468 K", month: "\u6708 K" };
  function chartSymbol(code) {
    const normalized = normalizeMarketSymbol(code);
    if (!normalized) throw new Error("\u80A1\u7968\u4EE3\u7801\u65E0\u6548");
    if (normalized.startsWith("s_")) return normalized.slice(2);
    if (normalized.startsWith("rt_")) return normalized.slice(3);
    return "us" + normalized.slice(3).toUpperCase();
  }
  function parseChartResponse(text, symbol, period) {
    if (!Object.prototype.hasOwnProperty.call(chartPeriods, period)) throw new Error("K \u7EBF\u5468\u671F\u65E0\u6548");
    const response = JSON.parse(text);
    const data2 = response?.data?.[symbol];
    if (response.code !== 0 || !data2) throw new Error("\u5386\u53F2\u884C\u60C5\u6682\u4E0D\u53EF\u7528");
    const adjusted = Array.isArray(data2["qfq" + period]);
    const rows = adjusted ? data2["qfq" + period] : data2[period];
    const unique = /* @__PURE__ */ new Map();
    for (const row of Array.isArray(rows) ? rows : []) {
      if (!Array.isArray(row) || !/^\d{4}-\d{2}-\d{2}$/.test(row[0])) continue;
      const [date, ...values] = row;
      const dateAt = Date.parse(date + "T00:00:00Z");
      if (!Number.isFinite(dateAt) || new Date(dateAt).toISOString().slice(0, 10) !== date) continue;
      const [open, close, high, low] = values.slice(0, 4).map((value) => value === "" || value == null ? NaN : Number(value));
      if (![open, close, high, low].every(Number.isFinite) || low > Math.min(open, close) || high < Math.max(open, close)) continue;
      const volume2 = values[4] === "" || values[4] == null ? NaN : Number(values[4]);
      unique.set(date, { date, open, close, high, low, volume: Number.isFinite(volume2) && volume2 >= 0 ? volume2 : null });
    }
    const bars = [...unique.values()].sort((a, b2) => a.date.localeCompare(b2.date));
    const exchangeSymbol = data2.qt?.[symbol]?.[2];
    const resolved = symbol.startsWith("us") && typeof exchangeSymbol === "string" && /^[A-Z][A-Z0-9.-]{0,20}\.(?:OQ|O|N|A|AMEX|PS|K)$/.test(exchangeSymbol) ? "us" + exchangeSymbol : symbol;
    return { bars, adjusted, resolved, volumeUnit: /^(sh|sz)/.test(symbol) ? "\u624B" : "\u80A1" };
  }
  async function loadChart(request, code, period) {
    const symbol = chartSymbol(code);
    let result = parseChartResponse(await request(symbol + "," + period), symbol, period);
    if (result.resolved !== symbol) {
      result = parseChartResponse(await request(result.resolved + "," + period), result.resolved, period);
    }
    if (!result.bars.length) throw new Error("\u884C\u60C5\u6E90\u6682\u672A\u63D0\u4F9B\u8BE5\u6807\u7684\u7684\u5386\u53F2 K \u7EBF");
    return { ...result, received: Date.now(), code, period };
  }
  function movingAverage(bars, index, size) {
    if (index + 1 < size) return null;
    let sum = 0;
    for (let cursor = index - size + 1; cursor <= index; cursor++) sum += bars[cursor].close;
    return sum / size;
  }
  function chartChange(bars, index) {
    const previous = bars[index - 1]?.close;
    return Number.isFinite(previous) && previous !== 0 ? (bars[index].close - previous) / Math.abs(previous) * 100 : null;
  }
  function compactVolume(value) {
    if (!Number.isFinite(value)) return "\u2014";
    if (value >= 1e8) return (value / 1e8).toFixed(2) + "\u4EBF";
    if (value >= 1e4) return (value / 1e4).toFixed(2) + "\u4E07";
    return value.toLocaleString("zh-CN", { maximumFractionDigits: 2 });
  }

  // renderer-modules/market-minutes.js
  var minuteText = (minute) => String(Math.floor(minute / 60)).padStart(2, "0") + ":" + String(minute % 60).padStart(2, "0");
  function drawMinuteChart(ctx, width, height, result, selected, color, showVolume = true) {
    if (width < 96 || height < 94) return null;
    const { points, start, end, lunch, previousClose } = result;
    const prices = points.map((point2) => point2.price);
    const lo = Math.min(...prices), hi = Math.max(...prices);
    const center = previousClose ?? (hi + lo) / 2;
    const spread = Math.max(center - lo, hi - center, center * 1e-3, 1e-3) * 1.08;
    const tickDigits = spread < 0.05 ? 4 : spread < 0.5 ? 3 : 2;
    const accent = color("--blue"), muted = color("--muted");
    const axis = color("--chart-axis"), grid = color("--chart-grid"), crosshair = color("--chart-crosshair");
    const point = points[selected ?? points.length - 1];
    const ticks = [-2, -1, 0, 1, 2].map((step) => center + step * spread / 2);
    const maxVolume = showVolume ? Math.max(0, ...points.map((point2) => point2.volume || 0)) : 0;
    const volumeLabel = maxVolume ? compactVolume(maxVolume) : "";
    const markerPrice = fmt(point.price, tickDigits);
    const labels = [volumeLabel, markerPrice, ...ticks.map((value) => fmt(value, tickDigits))];
    ctx.save();
    ctx.font = '11px "Cascadia Mono", "SFMono-Regular", Consolas, monospace';
    ctx.textBaseline = "middle";
    const gutter = Math.min(Math.ceil(Math.max(...labels.map((label) => ctx.measureText(label).width))) + 15, width - 21);
    const left = 5, right = width - gutter, plotWidth = right - left, top = 7;
    const volumeBottom = height - 25;
    const volumeTop = volumeBottom - Math.max(27, Math.min(84, Math.round(height * 0.16)));
    const bottom = showVolume ? volumeTop - 7 : volumeBottom;
    const x3 = (minute) => left + (minute - start) / Math.max(1, end - start) * plotWidth;
    const y3 = (value) => bottom - (value - (center - spread)) / (2 * spread) * (bottom - top);
    const line2 = (stroke, x1, y1, x22, y22) => {
      ctx.strokeStyle = stroke;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x22, y22);
      ctx.stroke();
    };
    const pill2 = (label, x4, y4, width2) => {
      ctx.fillStyle = color("--chart-badge");
      ctx.beginPath();
      if (typeof ctx.roundRect === "function") ctx.roundRect(x4, y4, width2, 18, 3);
      else ctx.rect(x4, y4, width2, 18);
      ctx.fill();
      ctx.textAlign = "center";
      ctx.fillStyle = color("--chart-badge-text");
      ctx.fillText(label, x4 + width2 / 2, y4 + 9, width2 - 4);
    };
    ctx.fillStyle = color("--chart-price-fill");
    ctx.fillRect(0, 0, width, height);
    if (showVolume) {
      ctx.fillStyle = color("--chart-volume-fill");
      ctx.fillRect(0, volumeTop - 4, width, volumeBottom - volumeTop + 4);
    }
    if (lunch) {
      ctx.fillStyle = color("--soft");
      ctx.fillRect(x3(lunch[0]), top, x3(lunch[1]) - x3(lunch[0]), bottom - top);
      if (x3(lunch[1]) - x3(lunch[0]) > 36) {
        ctx.fillStyle = muted;
        ctx.textAlign = "center";
        ctx.fillText("\u5348\u4F11", (x3(lunch[0]) + x3(lunch[1])) / 2, bottom - 11);
      }
    }
    const markerY = y3(point.price);
    const pillTop = Math.max(top, Math.min(bottom - 18, markerY - 9));
    ctx.lineWidth = 1;
    ctx.textAlign = "right";
    for (const [index, value] of ticks.entries()) {
      const py2 = y3(value);
      const baseline = index === 2 && previousClose;
      ctx.setLineDash(baseline ? [3, 4] : []);
      line2(baseline ? crosshair : grid, left, py2, right, py2);
      if (Math.abs(py2 - (pillTop + 9)) > 16) {
        ctx.fillStyle = muted;
        ctx.fillText(fmt(value, tickDigits), width - 5, py2, gutter - 6);
      }
    }
    ctx.setLineDash([]);
    line2(axis, left, showVolume ? volumeTop - 4 : bottom, right, showVolume ? volumeTop - 4 : bottom);
    const segments = [[points[0]]];
    for (let index = 1; index < points.length; index++) {
      const point2 = points[index];
      if (point2.minute - points[index - 1].minute > 2) segments.push([]);
      segments[segments.length - 1].push(point2);
    }
    const gradient = ctx.createLinearGradient(0, top, 0, bottom);
    gradient.addColorStop(0, color("--minute-shade"));
    gradient.addColorStop(1, color("--minute-shade-end"));
    for (const segment of segments) {
      const first = segment[0], last = segment[segment.length - 1];
      if (segment.length === 1) {
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(x3(first.minute), y3(first.price), 1.8, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(x3(first.minute), y3(first.price));
      for (const point2 of segment.slice(1)) ctx.lineTo(x3(point2.minute), y3(point2.price));
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.lineTo(x3(last.minute), bottom);
      ctx.lineTo(x3(first.minute), bottom);
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();
    }
    const barWidth = Math.max(1, plotWidth / Math.max(1, end - start) * 0.74);
    if (maxVolume) {
      ctx.fillStyle = muted;
      ctx.textAlign = "right";
      ctx.fillText(volumeLabel, width - 5, volumeTop + 7, gutter - 6);
      ctx.fillText("0", width - 5, volumeBottom - 1);
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.43;
      for (const point2 of points) {
        if (point2.volume > 0) {
          const height2 = Math.max(1, point2.volume / maxVolume * (volumeBottom - volumeTop));
          ctx.fillRect(x3(point2.minute) - barWidth / 2, volumeBottom - height2, barWidth, height2);
        }
      }
      ctx.globalAlpha = 1;
    }
    if (showVolume) {
      ctx.textAlign = "left";
      ctx.fillStyle = color("--chart-volume-fill");
      ctx.fillRect(left + 2, volumeTop + 3, 43, 15);
      ctx.fillStyle = muted;
      ctx.fillText("\u6210\u4EA4\u91CF", left + 5, volumeTop + 11);
    }
    const px = x3(point.minute), py = y3(point.price);
    if (selected !== null) {
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      line2(crosshair, px, top, px, bottom);
      if (showVolume) line2(crosshair, px, volumeTop, px, volumeBottom);
      line2(crosshair, left, py, right, py);
      ctx.setLineDash([]);
    }
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(px, py, 3, 0, Math.PI * 2);
    ctx.fill();
    pill2(markerPrice, right + 3, pillTop, gutter - 5);
    const timeY = height - 12;
    const hoverTime = selected === null ? null : minuteText(point.minute);
    const hoverWidth = hoverTime ? ctx.measureText(hoverTime).width + 13 : 0;
    const hoverLeft = Math.max(left, Math.min(right - hoverWidth, px - hoverWidth / 2));
    const timeTick = (label, center2) => {
      const width2 = ctx.measureText(label).width;
      if (hoverTime && center2 + width2 / 2 > hoverLeft - 8 && center2 - width2 / 2 < hoverLeft + hoverWidth + 8) return;
      ctx.fillStyle = muted;
      ctx.textAlign = "center";
      ctx.fillText(label, center2, timeY);
    };
    const firstTime = minuteText(start), lastTime = minuteText(end);
    timeTick(firstTime, left + ctx.measureText(firstTime).width / 2);
    if (plotWidth > 75) timeTick(lastTime, right - ctx.measureText(lastTime).width / 2);
    const midday = lunch ? Math.floor((lunch[0] + lunch[1]) / 2) : 720;
    if (plotWidth > 210 && midday > start && midday < end) timeTick(lunch ? minuteText(lunch[0]) + " / " + minuteText(lunch[1]) : minuteText(midday), x3(midday));
    if (hoverTime && hoverWidth <= plotWidth) pill2(hoverTime, hoverLeft, timeY - 9, hoverWidth);
    ctx.restore();
    return { width, nearest(pointer) {
      let nearest = 0;
      for (let index = 1; index < points.length; index++) {
        if (Math.abs(x3(points[index].minute) - pointer) < Math.abs(x3(points[nearest].minute) - pointer)) nearest = index;
      }
      return nearest;
    } };
  }

  // renderer-modules/market-price-scale.js
  var identity = (value) => value;
  function niceStep(value) {
    const magnitude = 10 ** Math.floor(Math.log10(value));
    if (!(magnitude > 0)) return value;
    const step = [1, 2, 2.5, 5, 10].find((candidate) => candidate * magnitude >= value);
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
    const pad = range ? range * 0.07 : Math.max(Math.abs(high) * 1e-3, 1e-8);
    const lower = preserveNonnegative && low >= 0 ? Math.max(0, low - pad) : low - pad;
    const upper = high + pad;
    const step = niceStep((upper - lower) / intervals);
    const first = Math.floor(lower / step), last = Math.ceil(upper / step);
    const ticks = Array.from({ length: last - first + 1 }, (_2, index) => (first + index) * step);
    return { min: ticks[0], max: ticks[ticks.length - 1], ticks, digits: decimals(step) };
  }
  var logMin = Math.log10(Number.MIN_VALUE);
  var logMax = Math.log10(Number.MAX_VALUE);
  var inverseLog = (value) => Math.max(Number.MIN_VALUE, Math.min(Number.MAX_VALUE, 10 ** value));
  function logarithmicDomain(low, high, intervals) {
    const pad = Math.max((high - low) * 0.075, 1e-3);
    const min = Math.max(logMin, low - pad), max = Math.min(logMax, high + pad);
    const preferred = [];
    for (let exponent = Math.floor(min); exponent <= Math.ceil(max); exponent++) {
      for (const factor of [1, 2, 5]) {
        const candidate = exponent + Math.log10(factor);
        if (candidate >= min && candidate <= max) preferred.push(candidate);
      }
    }
    if (max - min < 0.5 || preferred.length < 3) {
      const floor = inverseLog(min), ceiling = inverseLog(max);
      const step = niceStep((ceiling - floor) / intervals);
      const first = Math.ceil(floor / step), last = Math.floor(ceiling / step);
      const ticks2 = Array.from({ length: last - first + 1 }, (_2, index) => Math.log10((first + index) * step));
      return { min, max, ticks: ticks2, digits: decimals(step) };
    }
    const spacing = (max - min) / intervals;
    const ticks = [];
    for (let index = 0; index <= intervals; index++) {
      const target = min + spacing * index;
      const nearest = preferred.reduce((best, value) => Math.abs(value - target) < Math.abs(best - target) ? value : best, Infinity);
      if (Number.isFinite(nearest) && Math.abs(nearest - target) <= spacing * 0.57 && (!ticks.length || nearest - ticks[ticks.length - 1] >= spacing * 0.57)) ticks.push(nearest);
    }
    return { min, max, ticks, digits: Math.max(0, -Math.floor(min)) };
  }
  function createPriceScale(values, { mode, referencePrice, top, bottom, intervals }) {
    let low = Infinity, high = -Infinity;
    for (const value of values) {
      if (!Number.isFinite(value)) continue;
      low = Math.min(low, value);
      high = Math.max(high, value);
    }
    if (!Number.isFinite(low) || !Number.isFinite(high)) return null;
    const relative = (value) => (value - referencePrice) / referencePrice * 100;
    const validReference = mode !== "percent" || Number.isFinite(referencePrice) && referencePrice > 0 && Number.isFinite(relative(high) - relative(low));
    const fallback = mode === "log" && low <= 0 ? "nonpositive-log" : !validReference ? "invalid-reference" : null;
    const effectiveMode = !fallback && (mode === "log" || mode === "percent") ? mode : "linear";
    let transform = identity, inverse = identity;
    if (effectiveMode === "log") {
      transform = Math.log10;
      inverse = inverseLog;
    } else if (effectiveMode === "percent") {
      transform = relative;
      inverse = (value) => referencePrice + referencePrice * (value / 100);
    }
    const min = transform(low), max = transform(high);
    const domain = effectiveMode === "log" ? logarithmicDomain(min, max, intervals) : regularDomain(min, max, intervals, effectiveMode === "linear");
    const project = (value) => bottom - (value - domain.min) / (domain.max - domain.min) * (bottom - top);
    const displayValue = effectiveMode === "percent" ? transform : identity;
    return {
      effectiveMode,
      fallback,
      digits: domain.digits,
      displayValue,
      ticks: domain.ticks.map((value) => ({ displayed: effectiveMode === "percent" ? value : inverse(value), y: project(value) })),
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

  // renderer-modules/market-candles.js
  var axisFont = '11px "Cascadia Mono", "SFMono-Regular", Consolas, monospace';
  var axisGap = 7;
  var pillHeight = 17;
  var clamp2 = (value, min, max) => Math.max(min, Math.min(value, max));
  function line(ctx, color, x1, y1, x22, y22) {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.moveTo(x1, y1);
    ctx.lineTo(x22, y22);
    ctx.stroke();
  }
  function pill(ctx, box, label, fill, ink, opacity = 1) {
    ctx.save();
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") ctx.roundRect(box.x, box.y, box.width, pillHeight, 3);
    else ctx.rect(box.x, box.y, box.width, pillHeight);
    ctx.fillStyle = fill;
    ctx.globalAlpha *= opacity;
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.fillText(label, box.x + box.width / 2, box.y + pillHeight / 2);
  }
  function paintLevelLabels(ctx, levels, { left, right, top, bottom, fill, color }) {
    if (!levels.length) return;
    const padding = 10, x3 = left + 7;
    const maxText = Math.min(144, (right - left) * 0.38) - padding;
    if (maxText < 16) return;
    const minCenter = top + pillHeight / 2 + 1, maxCenter = bottom - pillHeight / 2 - 1;
    if (maxCenter < minCenter) return;
    const labels = [];
    for (const level of levels) {
      const target = clamp2(level.y, minCenter, maxCenter);
      const candidates = [target, target - 12, target + 12, target - 20, target + 20, target - 29, target + 29];
      const center = candidates.find((candidate) => candidate >= minCenter && candidate <= maxCenter && labels.every((placed) => Math.abs(placed - candidate) >= pillHeight + 2));
      if (!Number.isFinite(center)) continue;
      const characters = Array.from(level.label).slice(0, 50);
      let text = characters.join("");
      while (characters.length > 1 && ctx.measureText(text).width > maxText) {
        characters.pop();
        text = characters.join("") + "\u2026";
      }
      const width = ctx.measureText(text).width;
      if (width > maxText) continue;
      if (Math.abs(center - level.y) > 1) {
        ctx.save();
        ctx.globalAlpha = 0.68;
        line(ctx, color, left + 2, level.y, x3, center);
        ctx.restore();
      }
      pill(ctx, { x: x3, y: center - pillHeight / 2, width: width + padding }, text, fill, color);
      labels.push(center);
    }
  }
  function dateTicks(ctx, visible, left, right, x3) {
    const intervals = clamp2(Math.floor((right - left) / 109), 1, 5);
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
      let nearest = Math.round(nominal), distance = gap * 0.29;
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
      const center = clamp2(x3(index), left + width / 2, right - width / 2);
      if (width > right - left || ticks.some((tick) => Math.abs(center - tick.center) < (width + tick.width) / 2 + 11)) continue;
      ticks.push({ center, width, label, at: x3(index), interior: index > 0 && index < last });
    }
    return ticks;
  }
  function drawCandles(ctx, {
    width,
    height,
    bars,
    start,
    count,
    hover,
    averages = [],
    averageColors = [],
    colors,
    formatPrice,
    formatMark,
    formatVolume,
    volumeUnit,
    minPriceDigits = 2,
    measurement = null,
    showVolume = true,
    scaleMode = "linear",
    referencePrice,
    pointerY = null,
    priceLevels = []
  }) {
    const visible = bars.slice(start, start + count), size = visible.length;
    if (!size || width < 96 || height < 94) return null;
    const { ink, muted, grid, rise, fall, surface } = colors;
    const axis = colors.axis || grid, neutral = colors.neutral || muted;
    const crosshair = colors.crosshair || muted;
    const priceFill = colors.priceFill || surface, volumeFill = colors.volumeFill || surface;
    const nextVolumeHeight = clamp2(Math.round(height * 0.16), 28, 126);
    const top = 7, left = 5;
    const axisBottom = height - 25;
    const volumeBottom = showVolume ? axisBottom : null;
    const volumeTop = showVolume ? Math.max(top + 20, axisBottom - nextVolumeHeight) : null;
    const bottom = showVolume ? Math.max(top + 7, volumeTop - 7) : axisBottom;
    const scaleValues = [];
    for (const bar of visible) scaleValues.push(bar.low, bar.high);
    for (const series of averages) scaleValues.push(...series.slice(start, start + size));
    const scale = createPriceScale(scaleValues, {
      mode: scaleMode,
      referencePrice,
      top,
      bottom,
      intervals: clamp2(Math.round((bottom - top) / 63), 2, 6)
    });
    if (!scale) return null;
    const { priceY: y3, displayValue, effectiveMode, fallback } = scale;
    const isPercent = effectiveMode === "percent";
    const digits = Math.min(8, Math.max(scale.digits, minPriceDigits));
    const selected = hover == null ? null : clamp2(hover - start, 0, size - 1);
    const selectedBar = selected === null ? null : visible[selected];
    const cursorFromPointer = Boolean(selectedBar && Number.isFinite(pointerY) && pointerY >= top && pointerY <= bottom);
    const cursorPrice = cursorFromPointer ? scale.priceAt(pointerY) : selectedBar?.close ?? null;
    const lastBar = visible[size - 1];
    const hasVolume = showVolume && visible.some((bar) => Number.isFinite(bar.volume) && bar.volume >= 0);
    const rawVolume = hasVolume ? Math.max(0, ...visible.map((bar) => Number.isFinite(bar.volume) ? bar.volume : 0)) : 0;
    const maxVolume = rawVolume > 0 ? niceStep(rawVolume) : 0;
    const candleColor = (bar) => bar.close > bar.open ? rise : bar.close < bar.open ? fall : neutral;
    ctx.save();
    ctx.font = axisFont;
    ctx.textBaseline = "middle";
    ctx.lineWidth = 1;
    const labelWidth = Math.min(132, width * 0.42);
    const priceLabel = (value, mark = false) => {
      const small = value !== 0 && Math.abs(value) < 10 ** -digits / 2;
      const sign = value < 0 ? "\u2212" : value > 0 ? "+" : "";
      const magnitude = isPercent ? Math.abs(value) : value;
      const numericLabel = mark && !isPercent && formatMark && digits <= 4 ? formatMark(value) : formatPrice(magnitude, digits);
      const label = isPercent ? sign + numericLabel + "%" : numericLabel;
      if (!small && ctx.measureText(label).width <= labelWidth) return label;
      return isPercent ? sign + magnitude.toExponential(1) + "%" : magnitude.toExponential(1);
    };
    const ticks = scale.ticks.map((tick) => ({ ...tick, label: priceLabel(tick.displayed) }));
    const volumeLabel = maxVolume ? formatVolume(maxVolume) : hasVolume ? "0" : "";
    const latestLabel = priceLabel(displayValue(lastBar.close), true);
    const selectedLabel = selectedBar ? priceLabel(displayValue(cursorPrice), true) : "";
    const outerLabels = [top, bottom].map((edge) => priceLabel(displayValue(scale.priceAt(edge)), true));
    const rightLabels = [...ticks.map((tick) => tick.label), ...outerLabels, volumeLabel, latestLabel, selectedLabel];
    const gutter = Math.min(Math.max(26, Math.ceil(Math.max(...rightLabels.map((label) => ctx.measureText(label).width))) + 15), width - left - 15);
    const right = width - gutter, plotWidth = right - left, step = plotWidth / size;
    const x3 = (index) => left + (index + 0.5) * step;
    const insidePrice = (pointerX, pointerY2) => Number.isFinite(pointerX) && Number.isFinite(pointerY2) && pointerX >= left && pointerX <= right && pointerY2 >= top && pointerY2 <= bottom;
    const levels = [];
    const levelColor = colors.level || crosshair;
    for (const level of Array.isArray(priceLevels) ? priceLevels : []) {
      const levelY = y3(level?.price);
      if (!insidePrice(left, levelY)) continue;
      const name = typeof level.label === "string" ? level.label.replace(/\s+/gu, " ").trim() : "";
      levels.push({ y: levelY, label: name || priceLabel(displayValue(level.price), true) });
    }
    levels.sort((first, second) => first.y - second.y);
    const dateY = height - 12;
    const dates = dateTicks(ctx, visible, left, right, x3);
    const volumeLabelText = hasVolume ? "\u6210\u4EA4\u91CF" + (volumeUnit ? " / " + volumeUnit : "") : "\u6682\u65E0\u6210\u4EA4\u91CF";
    const showVolumeLabel = showVolume && ctx.measureText(volumeLabelText).width + 12 <= plotWidth;
    const volumeInset = showVolumeLabel ? 13 : 0;
    const endpoints = measurement ? [.../* @__PURE__ */ new Set([measurement.anchor, measurement.end])] : [];
    const validMeasurement = endpoints.every((index) => Number.isInteger(index) && index >= 0 && index < bars.length);
    if (!validMeasurement) endpoints.length = 0;
    endpoints.sort((a, b2) => a - b2);
    const [measureFirst, measureLast = measureFirst] = endpoints;
    const visibleEndpoints = endpoints.filter((index) => index >= start && index < start + size);
    const measurementColor = colors.measurement || crosshair;
    ctx.fillStyle = priceFill;
    ctx.fillRect(0, 0, width, height);
    if (showVolume) {
      ctx.save();
      ctx.globalAlpha = 0.52;
      ctx.fillStyle = volumeFill;
      ctx.fillRect(0, volumeTop - 4, width, volumeBottom - volumeTop + 4);
      ctx.restore();
    }
    if (measureFirst < measureLast && measureFirst < start + size && measureLast >= start) {
      const rangeLeft = Math.max(left, x3(measureFirst - start));
      const rangeRight = Math.min(right, x3(measureLast - start));
      ctx.save();
      ctx.fillStyle = measurementColor;
      ctx.globalAlpha = 0.13;
      ctx.fillRect(rangeLeft, top, rangeRight - rangeLeft, bottom - top);
      ctx.globalAlpha = 0.09;
      if (showVolume) ctx.fillRect(rangeLeft, volumeTop, rangeRight - rangeLeft, volumeBottom - volumeTop);
      ctx.restore();
    }
    if (selected !== null && colors.selection) {
      ctx.fillStyle = colors.selection;
      const width2 = Math.max(1, step);
      ctx.fillRect(x3(selected) - width2 / 2, top, width2, bottom - top);
      if (showVolume) ctx.fillRect(x3(selected) - width2 / 2, volumeTop, width2, volumeBottom - volumeTop);
    }
    ctx.save();
    ctx.globalAlpha = 0.88;
    for (const tick of ticks) {
      const yy = Math.round(tick.y) + 0.5;
      const baseline = effectiveMode === "percent" && tick.displayed === 0;
      if (yy <= top + 4 || yy >= bottom - 4) continue;
      if (baseline) ctx.setLineDash([3, 4]);
      line(ctx, baseline ? axis : grid, left, yy, right, yy);
      if (baseline) ctx.setLineDash([]);
    }
    ctx.globalAlpha = 0.52;
    for (const date of dates.filter((tick) => tick.interior)) {
      const xx = Math.round(date.at) + 0.5;
      line(ctx, grid, xx, top, xx, bottom);
    }
    if (showVolume) line(ctx, axis, left, Math.round(volumeTop - 4) + 0.5, right, Math.round(volumeTop - 4) + 0.5);
    ctx.restore();
    const bodyWidth = clamp2(step * 0.63, 0.72, 15);
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, plotWidth, bottom - top);
    ctx.clip();
    if (levels.length) {
      ctx.globalAlpha = 0.68;
      ctx.setLineDash([5, 4]);
      let lastY = -Infinity;
      for (const level of levels) {
        if (level.y < lastY + 0.5) continue;
        line(ctx, levelColor, left, level.y, right, level.y);
        lastY = level.y;
      }
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
    for (const [index, bar] of visible.entries()) {
      const xx = x3(index), stroke = candleColor(bar);
      line(ctx, stroke, Math.round(xx) + 0.5, y3(bar.high), Math.round(xx) + 0.5, y3(bar.low));
      ctx.fillStyle = stroke;
      const bodyTop = Math.min(y3(bar.open), y3(bar.close));
      const bodyHeight = Math.abs(y3(bar.close) - y3(bar.open));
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
        if (!Number.isFinite(value)) {
          started = false;
          continue;
        }
        if (started) ctx.lineTo(x3(local), y3(value));
        else ctx.moveTo(x3(local), y3(value));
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
        ctx.globalAlpha = selected === index ? 0.74 : 0.44;
        const height2 = clamp2(bar.volume / maxVolume * span, 0.75, span);
        ctx.fillRect(x3(index) - bodyWidth / 2, volumeBottom - height2, bodyWidth, height2);
      }
      ctx.globalAlpha = 1;
    }
    if (showVolumeLabel) {
      ctx.textAlign = "left";
      ctx.fillStyle = muted;
      ctx.fillText(volumeLabelText, left, volumeTop + 6);
    }
    const latestY = y3(lastBar.close);
    const latestCenter = clamp2(latestY, top + pillHeight / 2, bottom - pillHeight / 2);
    const selectedY = selectedBar ? cursorFromPointer ? pointerY : y3(cursorPrice) : null;
    const positionLimit = [top + pillHeight / 2, bottom - pillHeight / 2];
    let selectedCenter = selectedBar ? clamp2(selectedY, ...positionLimit) : null;
    let latestVisible = true;
    if (selectedBar && Math.abs(latestCenter - selectedCenter) < pillHeight + 2) {
      if (selectedLabel === latestLabel) latestVisible = false;
      else {
        const above = latestCenter - pillHeight - 2, below = latestCenter + pillHeight + 2;
        const options = [above, below].filter((value) => value >= positionLimit[0] && value <= positionLimit[1]);
        latestVisible = options.length > 0;
        if (latestVisible) selectedCenter = options.reduce((closest, value) => Math.abs(value - selectedY) < Math.abs(closest - selectedY) ? value : closest);
      }
    }
    ctx.save();
    ctx.globalAlpha = 0.68;
    ctx.setLineDash([2, 5]);
    line(ctx, colors.latest || axis, left, latestY, right, latestY);
    ctx.restore();
    if (selectedBar) {
      ctx.setLineDash([3, 4]);
      line(ctx, crosshair, x3(selected), top, x3(selected), bottom);
      if (showVolume) line(ctx, crosshair, x3(selected), volumeTop, x3(selected), volumeBottom);
      line(ctx, crosshair, left, selectedY, right, selectedY);
    }
    ctx.setLineDash([]);
    for (const endpoint of visibleEndpoints) {
      const xx = x3(endpoint - start), yy = y3(bars[endpoint].close);
      ctx.save();
      ctx.globalAlpha = 0.72;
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
    ctx.textAlign = "right";
    ctx.fillStyle = muted;
    for (const tick of ticks) {
      const position2 = tick.y;
      if (latestVisible && Math.abs(position2 - latestCenter) < 16 || selectedBar && Math.abs(position2 - selectedCenter) < 16) continue;
      ctx.fillText(tick.label, width - 5, position2);
    }
    if (volumeLabel) ctx.fillText(volumeLabel, width - 5, volumeTop + Math.max(6, volumeInset));
    const paintRightPill = (label, center, priceY, fill, fg, opacity = 1) => {
      if (Math.abs(priceY - center) > 1) line(ctx, crosshair, right, priceY, right + axisGap, center);
      pill(ctx, { x: right + 3, y: center - pillHeight / 2, width: gutter - 5 }, label, fill, fg, opacity);
    };
    if (latestVisible) {
      const stroke = candleColor(lastBar);
      paintRightPill(latestLabel, latestCenter, latestY, stroke, stroke, 0.13);
    }
    let selectedDay = null;
    if (selectedBar) {
      const fill = colors.badge || ink, fg = colors.badgeText || surface;
      paintRightPill(selectedLabel, selectedCenter, selectedY, fill, fg);
      const label = ctx.measureText(selectedBar.date).width + 14 <= plotWidth ? selectedBar.date : selectedBar.date.slice(5);
      const width2 = ctx.measureText(label).width + 13;
      if (width2 <= plotWidth) {
        const boxX = clamp2(x3(selected) - width2 / 2, left, right - width2);
        selectedDay = { x: boxX, width: width2 };
        pill(ctx, { x: boxX, y: dateY - pillHeight / 2, width: width2 }, label, fill, fg);
      }
    }
    ctx.textAlign = "center";
    ctx.fillStyle = muted;
    for (const date of dates) {
      if (selectedDay && date.center + date.width / 2 + 5 >= selectedDay.x && date.center - date.width / 2 - 5 <= selectedDay.x + selectedDay.width) continue;
      ctx.fillText(date.label, date.center, dateY);
    }
    ctx.restore();
    return {
      width,
      left,
      right,
      top,
      bottom,
      volumeTop,
      volumeBottom,
      plotWidth,
      step,
      start,
      size,
      priceY: y3,
      insidePrice,
      priceAt: scale.priceAt,
      cursorPrice,
      cursorFromPointer,
      effectiveScale: effectiveMode,
      scaleFallback: fallback,
      nearest(pointer) {
        return start + clamp2(Math.floor((pointer - left) / step), 0, size - 1);
      }
    };
  }

  // renderer-modules/market-chart-navigator.js
  var clamp3 = (value, min, max) => Math.max(min, Math.min(value, max));
  function drawChartNavigator(canvas, bars, start, end, color) {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return null;
    const ratio = Math.min(globalThis.devicePixelRatio || 1, 3);
    const backingWidth = Math.round(width * ratio), backingHeight = Math.round(height * ratio);
    if (canvas.width !== backingWidth) canvas.width = backingWidth;
    if (canvas.height !== backingHeight) canvas.height = backingHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.setTransform(backingWidth / width, 0, 0, backingHeight / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (!bars?.length || width < 24 || height < 12) return null;
    const left = 6, right = width - 6, top = 4, bottom = height - 4;
    const count = bars.length, step = (right - left) / count;
    const startIndex = Number.isFinite(start) ? clamp3(Math.floor(start), 0, count - 1) : 0;
    const endIndex = Number.isFinite(end) ? clamp3(Math.ceil(end), startIndex + 1, count) : count;
    const xAt = (value) => left + clamp3(value, 0, count) * step;
    const valueAt = (pointer) => clamp3((pointer - left) / step, 0, count);
    const windowLeft = xAt(startIndex), windowRight = xAt(endIndex);
    const geometry = {
      width,
      left,
      right,
      start: startIndex,
      end: endIndex,
      windowLeft,
      windowRight,
      xAt,
      valueAt,
      indexAt(pointer) {
        return Math.min(count - 1, Math.floor(valueAt(pointer) + 1e-9));
      }
    };
    const track = color("--chart-volume-fill") || color("--surface") || color("--paper");
    const grid = color("--chart-axis") || color("--line");
    const selection = color("--chart-selection") || color("--soft");
    const outside = color("--chart-navigator-outside") || track;
    const trace = color("--chart-navigator-line") || color("--blue") || color("--chart-ink");
    const grip = color("--chart-badge") || color("--chart-ink");
    ctx.save();
    ctx.fillStyle = track;
    ctx.fillRect(left, top, right - left, bottom - top);
    ctx.fillStyle = selection;
    ctx.fillRect(windowLeft, top, windowRight - windowLeft, bottom - top);
    ctx.strokeStyle = grid;
    ctx.lineWidth = 1;
    ctx.strokeRect(left + 0.5, top + 0.5, right - left - 1, bottom - top - 1);
    let low = Infinity, high = -Infinity;
    for (const bar of bars) {
      if (!Number.isFinite(bar?.close)) continue;
      low = Math.min(low, bar.close);
      high = Math.max(high, bar.close);
    }
    if (Number.isFinite(low)) {
      const margin = Math.min(3, (bottom - top) / 4);
      const y3 = (value) => high === low ? (top + bottom) / 2 : bottom - margin - (value - low) / (high - low) * (bottom - top - margin * 2);
      let drawing = false;
      ctx.beginPath();
      ctx.strokeStyle = trace;
      ctx.lineWidth = 1.2;
      for (const [index, bar] of bars.entries()) {
        if (!Number.isFinite(bar?.close)) {
          drawing = false;
          continue;
        }
        const xx = xAt(index + 0.5), yy = y3(bar.close);
        if (drawing) ctx.lineTo(xx, yy);
        else ctx.moveTo(xx, yy);
        drawing = true;
      }
      ctx.stroke();
      if (count === 1) {
        ctx.beginPath();
        ctx.arc(xAt(0.5), y3(bars[0].close), 1.8, 0, Math.PI * 2);
        ctx.fillStyle = trace;
        ctx.fill();
      }
    }
    ctx.globalAlpha = 0.64;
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

  // renderer-modules/market-levels.js
  var storagePrefix = "niulai:chart-levels:v1:";
  var maxLevels = 24;
  var maxNoteLength = 40;
  var scopes = /* @__PURE__ */ new Map();
  var numberPattern = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
  var levelPanel = `
  <section class="market-levels-panel" aria-label="\u4EF7\u4F4D\u7EBF" hidden>
    <div class="market-levels-head">
      <h3>\u4EF7\u4F4D\u7EBF</h3>
      <button type="button" data-level-action="pick">\u56FE\u4E0A\u53D6\u4EF7</button>
      <button type="button" data-level-action="close">\u5173\u95ED</button>
    </div>
    <form class="market-level-form">
      <div class="market-level-fields">
        <label>\u4EF7\u683C<input data-level-price type="text" inputmode="decimal" maxlength="32" autocomplete="off"></label>
        <label>\u5907\u6CE8\uFF08\u9009\u586B\uFF09<input data-level-note type="text" maxlength="${maxNoteLength}" autocomplete="off"></label>
      </div>
      <div class="market-level-actions"><button type="submit" data-level-action="add">\u6DFB\u52A0</button></div>
    </form>
    <p class="market-level-status" role="status"></p>
    <p class="market-level-empty">\u6682\u65E0\u4EF7\u4F4D\u7EBF</p>
    <ul class="market-level-list" aria-label="\u5DF2\u6807\u8BB0\u4EF7\u4F4D"></ul>
  </section>`;
  function levelScope(code, result) {
    const symbol = normalizeMarketSymbol(code);
    if (!symbol) return null;
    const provider = result.seriesKey ? ["custom", result.seriesKey] : ["tencent"];
    return storagePrefix + JSON.stringify([symbol, result.adjusted ? "qfq" : "raw", provider]);
  }
  function readScope(key) {
    if (scopes.has(key)) return scopes.get(key);
    let entries = [];
    try {
      const raw = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(raw)) {
        const unique = /* @__PURE__ */ new Map();
        for (const entry of raw) {
          if (Number.isFinite(entry?.price) && typeof entry.label === "string") {
            unique.set(entry.price, { price: entry.price, label: entry.label.slice(0, maxNoteLength) });
          }
          if (unique.size >= maxLevels) break;
        }
        entries = [...unique.values()];
      }
    } catch {
    }
    const scope = { entries, saved: true, listeners: /* @__PURE__ */ new Set() };
    scopes.set(key, scope);
    return scope;
  }
  var MarketLevels = class {
    constructor(root, canvas, toggle, activate, redraw) {
      this.panel = root.querySelector(".market-levels-panel");
      this.form = this.panel.querySelector("form");
      this.price = this.panel.querySelector("[data-level-price]");
      this.note = this.panel.querySelector("[data-level-note]");
      this.list = this.panel.querySelector(".market-level-list");
      this.empty = this.panel.querySelector(".market-level-empty");
      this.status = this.panel.querySelector(".market-level-status");
      this.pick = this.panel.querySelector("[data-level-action=pick]");
      this.canvas = canvas;
      this.toggle = toggle;
      this.redraw = redraw;
      this.open = false;
      this.picking = false;
      this.available = false;
      this.message = "";
      this.rows = [];
      toggle.onclick = () => {
        if (this.open) this.close();
        else if (this.available) {
          this.open = true;
          this.message = "";
          activate();
          this.price.focus({ preventScroll: true });
        }
      };
      this.panel.querySelector("[data-level-action=close]").onclick = () => this.close();
      this.pick.onclick = () => {
        if (this.picking) this.cancelPick();
        else {
          this.picking = true;
          this.message = "";
          this.redraw();
          this.canvas.focus({ preventScroll: true });
        }
      };
      this.form.onsubmit = (event) => {
        event.preventDefault();
        if (this.available && this.open && !this.picking) this.add();
      };
      this.price.oninput = () => {
        this.price.removeAttribute("aria-invalid");
        this.message = "";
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
      this.price.value = this.note.value = this.message = "";
      this.price.removeAttribute("aria-invalid");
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
      setAttributeValue(this.toggle, "aria-expanded", String(!this.panel.hidden));
      if (this.picking) {
        this.panel.dataset.picking = "true";
        this.canvas.dataset.picking = "true";
      } else {
        delete this.panel.dataset.picking;
        delete this.canvas.dataset.picking;
      }
      setText(this.pick, this.picking ? "\u53D6\u6D88\u53D6\u4EF7" : "\u56FE\u4E0A\u53D6\u4EF7");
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
        const decimals2 = Math.max(4, 1 - Math.floor(Math.log10(pointerStep)));
        value = decimals2 <= 15 ? Number(price.toFixed(decimals2)) : Number(price.toPrecision(15));
      }
      this.price.value = String(value);
      this.price.removeAttribute("aria-invalid");
      this.message = "";
      this.picking = false;
      this.redraw();
      this.price.focus({ preventScroll: true });
    }
    add() {
      const value = this.price.value.trim().replace(/^[−－]/, "-");
      const price = Number(value);
      if (!numberPattern.test(value) || !Number.isFinite(price)) {
        this.price.setAttribute("aria-invalid", "true");
        this.message = "\u8BF7\u8F93\u5165\u6709\u6548\u4EF7\u683C";
        this.paintStatus();
        this.price.focus({ preventScroll: true });
        return;
      }
      const label = this.note.value.trim().replace(/\s+/gu, " ").slice(0, maxNoteLength);
      const existing = this.entries.some((entry) => entry.price === price);
      if (!existing && this.entries.length >= maxLevels) {
        this.message = "\u6700\u591A\u4FDD\u7559 " + maxLevels + " \u6761\u4EF7\u4F4D\u7EBF";
        this.paintStatus();
        return;
      }
      this.price.value = this.note.value = "";
      this.price.removeAttribute("aria-invalid");
      this.message = existing ? "\u5DF2\u66F4\u65B0" : "\u5DF2\u6DFB\u52A0";
      const entries = this.entries.filter((entry) => entry.price !== price);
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
      const storageStatus = this.scope?.saved === false ? "\u672C\u6B21\u6709\u6548\uFF0C\u672A\u80FD\u5199\u5165\u672C\u673A" : "";
      setText(this.status, this.picking ? "\u70B9\u9009\u4EF7\u683C\u533A\uFF0C\u6216\u7528\u65B9\u5411\u952E\u5B9A\u4F4D\u540E\u6309\u56DE\u8F66" : [this.message, storageStatus].filter(Boolean).join(" \xB7 "));
    }
    paint(geometry) {
      if (this.panel.hidden || !geometry) return;
      this.panel.style.setProperty("--chart-plot-gutter", Math.ceil(geometry.width - geometry.right) + "px");
      if (this.picking) return;
      if (this.rendered !== this.entries) {
        this.rendered = this.entries;
        this.rows = this.entries.map((entry) => this.createRow(entry));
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
      const row = document.createElement("li");
      row.className = "market-level-entry";
      const marker = document.createElement("i");
      marker.setAttribute("aria-hidden", "true");
      const summary = document.createElement("span");
      const value = document.createElement("b");
      value.className = "market-level-price";
      value.textContent = String(entry.price);
      summary.appendChild(value);
      if (entry.label) {
        const note = document.createElement("span");
        note.className = "market-level-note";
        note.textContent = entry.label;
        summary.appendChild(note);
      }
      const outside = document.createElement("span");
      outside.className = "market-level-outside";
      outside.textContent = "\u89C6\u7A97\u5916";
      const remove = document.createElement("button");
      remove.type = "button";
      remove.dataset.levelAction = "remove";
      remove.textContent = "\u5220\u9664";
      remove.setAttribute("aria-label", "\u5220\u9664\u4EF7\u4F4D " + value.textContent + (entry.label ? " " + entry.label : ""));
      remove.onclick = () => {
        if (!this.available) return;
        const index = this.entries.indexOf(entry);
        if (index === -1) return;
        this.message = "\u5DF2\u5220\u9664";
        this.save(this.entries.filter((item) => item !== entry));
        const next = this.rows[Math.min(index, this.rows.length - 1)]?.remove || this.price;
        next.focus({ preventScroll: true });
      };
      row.append(marker, summary, remove);
      return { entry, row, summary, outside, remove };
    }
  };

  // renderer-modules/market-chart.js
  var percent = (value) => Number.isFinite(value) ? (value > 0 ? "+" : "") + value.toFixed(2) + "%" : "\u2014";
  var periods = { minute: "\u5206\u65F6", ...chartPeriods };
  var averageLengths = [5, 10, 20];
  var candleFields = { date: "\u65E5\u671F", open: "\u5F00", high: "\u9AD8", low: "\u4F4E", close: "\u6536", change: "\u6DA8\u8DCC", volume: "\u6210\u4EA4\u91CF" };
  var minuteFields = { date: "\u4EA4\u6613\u65E5", time: "\u65F6\u95F4", close: "\u4EF7\u683C", change: "\u8F83\u6628\u6536", previous: "\u6628\u6536", volume: "\u5206\u65F6\u91CF" };
  var volume = (value, unit) => Number.isFinite(value) ? compactVolume(value) + unit : "\u2014";
  var clamp4 = (value, min, max) => Math.max(min, Math.min(max, value));
  var minBars = 20;
  var maxBars = 160;
  var MarketChart = class {
    constructor(root, { history, minutes, customSeries }) {
      this.root = root;
      this.history = history;
      this.minutes = minutes;
      this.customSeries = customSeries;
      this.period = "day";
      this.basis = "adjusted";
      this.code = "";
      this.epoch = 0;
      this.count = 60;
      this.offset = 0;
      this.hover = null;
      this.cursorY = null;
      this.scaleMode = "linear";
      this.cache = /* @__PURE__ */ new Map();
      this.hiddenAverages = /* @__PURE__ */ new Set();
      this.showVolume = true;
      this.measureMode = false;
      root.classList.add("market-chart");
      root.innerHTML = `
      <div class="market-chart-heading">
        <h2 id="market-chart-title" tabindex="-1">\u884C\u60C5\u8D70\u52BF</h2>
        <div class="market-periods" role="group" aria-label="\u884C\u60C5\u5468\u671F">${Object.entries(periods).map(([key, label]) => `<button type="button" data-period="${key}" aria-pressed="${key === "day"}">${label}</button>`).join("")}</div>
        <div class="market-chart-actions" role="group" aria-label="\u56FE\u8868\u5DE5\u5177">
          <button type="button" data-chart-tool="measure" aria-pressed="false" title="\u6D4B\u91CF\u4E24\u6839 K \u7EBF\u4E4B\u95F4\u7684\u53D8\u5316">\u6D4B\u91CF\u533A\u95F4</button>
          <button type="button" data-chart-tool="levels" aria-expanded="false" title="\u6807\u8BB0\u5E76\u4FDD\u5B58\u4EF7\u683C\u6C34\u5E73">\u4EF7\u4F4D\u7EBF</button>
          <button type="button" data-chart-tool="volume" aria-pressed="true" title="\u663E\u793A\u6210\u4EA4\u91CF">\u6210\u4EA4\u91CF</button>
          <button type="button" data-chart-tool="focus" aria-pressed="false" title="\u8FDB\u5165\u56FE\u8868\u4E13\u6CE8\u89C6\u56FE">\u4E13\u6CE8</button>
        </div>
      </div>
      <div class="market-stage">
        <div class="market-chart-legend">
          <div class="market-chart-readout">
            <div class="market-chart-stats" aria-live="off"></div>
            <div class="market-ma" role="group" aria-label="\u79FB\u52A8\u5E73\u5747\u7EBF">${averageLengths.map((length, i) => `<button type="button" class="market-ma-${i}" data-average="${length}" aria-pressed="true" aria-label="${length} \u5468\u671F\u79FB\u52A8\u5E73\u5747\u7EBF"><i aria-hidden="true"></i><span>MA${length}</span> <b>\u2014</b></button>`).join("")}</div>
          </div>
          <div class="market-scale-control" hidden>
            <div class="market-scale-options">
              <select data-price-scale aria-label="\u4EF7\u683C\u8F74\u523B\u5EA6">
                <option value="linear">\u4EF7\u683C</option><option value="percent">\u6DA8\u8DCC\u5E45</option><option value="log">\u5BF9\u6570</option>
              </select>
              <span class="market-scale-context"></span>
            </div>
            <span class="market-cursor-price" aria-live="off"><span data-cursor-kind>\u5149\u6807\u4EF7</span> <b data-cursor-price>\u2014</b></span>
          </div>
        </div>
        <div class="market-plot">
          <canvas tabindex="0" role="img" aria-label="\u80A1\u7968 K \u7EBF\u548C\u6210\u4EA4\u91CF\uFF0C\u5DE6\u53F3\u65B9\u5411\u952E\u67E5\u770B\uFF0CHome \u548C End \u8DF3\u81F3\u9996\u5C3E"></canvas>
          <div class="market-chart-empty" role="status"></div>
          ${levelPanel}
          <div class="market-measure" hidden>
            <div class="market-measure-head"><span class="market-measure-status" role="status"></span><button type="button" data-chart-tool="reset-measure" hidden>\u6E05\u9664</button></div>
            <div class="market-measure-values" hidden>
              <span><small>\u4EF7\u5DEE</small><b data-measure="change">\u2014</b></span>
              <span><small>\u533A\u95F4\u6DA8\u8DCC</small><b data-measure="percent">\u2014</b></span>
              <span><small>\u6839\u6570</small><b data-measure="bars">\u2014</b></span>
              <span><small>\u7D2F\u8BA1\u6210\u4EA4\u91CF</small><b data-measure="volume">\u2014</b></span>
            </div>
          </div>
        </div>
      </div>
      <div class="market-chart-range">
        <div class="market-navigator">
          <canvas data-navigator aria-hidden="true" title="\u70B9\u51FB\u8DF3\u8F6C\u3001\u62D6\u52A8\u9009\u533A\u6216\u62C9\u4F38\u4E24\u7AEF"></canvas>
          <input type="range" min="0" max="0" value="0" step="1" aria-label="\u6D4F\u89C8\u5386\u53F2 K \u7EBF\u533A\u95F4">
        </div>
        <span class="market-range-count"></span>
      </div>
      <div class="market-chart-toolbar">
        <div class="market-chart-caption"><span class="market-chart-basis"></span><p class="market-chart-source" role="status"></p></div>
        <div class="market-chart-controls" role="group" aria-label="\u56FE\u8868\u8BBE\u7F6E">
          <select class="market-adjustment" aria-label="K \u7EBF\u590D\u6743\u65B9\u5F0F"><option value="adjusted">\u524D\u590D\u6743</option><option value="raw">\u4E0D\u590D\u6743</option></select>
          <button type="button" data-zoom="out" aria-label="\u7F29\u5C0F K \u7EBF" title="\u7F29\u5C0F K \u7EBF\u3002\u4E5F\u53EF\u6309\u4F4F Ctrl \u6216 \u2318 \u5728\u56FE\u4E0A\u6EDA\u52A8">\u2212</button>
          <button type="button" data-zoom="in" aria-label="\u653E\u5927 K \u7EBF" title="\u653E\u5927 K \u7EBF\u3002\u4E5F\u53EF\u6309\u4F4F Ctrl \u6216 \u2318 \u5728\u56FE\u4E0A\u6EDA\u52A8">\uFF0B</button>
          <button type="button" class="market-latest" aria-label="\u56DE\u5230\u6700\u65B0 K \u7EBF">\u6700\u8FD1</button>
          <button type="button" class="market-retry" aria-label="\u5237\u65B0\u8D70\u52BF">\u5237\u65B0</button>
        </div>
      </div>`;
      this.canvas = root.querySelector("canvas");
      this.status = root.querySelector(".market-chart-source");
      this.empty = root.querySelector(".market-chart-empty");
      this.range = root.querySelector(".market-chart-range input");
      this.rangeCount = root.querySelector(".market-range-count");
      this.navigator = root.querySelector("[data-navigator]");
      this.stats = root.querySelector(".market-chart-stats");
      this.ma = root.querySelector(".market-ma");
      this.scaleControl = root.querySelector(".market-scale-control");
      this.scaleSelect = root.querySelector("[data-price-scale]");
      this.scaleContext = root.querySelector(".market-scale-context");
      this.cursorKind = root.querySelector("[data-cursor-kind]");
      this.cursorPrice = root.querySelector("[data-cursor-price]");
      this.scaleSelect.onchange = () => {
        this.scaleMode = this.scaleSelect.value;
        this.draw();
      };
      this.adjustment = root.querySelector(".market-adjustment");
      this.measurePanel = root.querySelector(".market-measure");
      this.measureStatus = root.querySelector(".market-measure-status");
      this.measureValues = root.querySelector(".market-measure-values");
      this.tools = /* @__PURE__ */ Object.create(null);
      for (const button2 of root.querySelectorAll("[data-chart-tool]")) this.tools[button2.dataset.chartTool] = button2;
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
      this.tools.volume.onclick = () => {
        this.showVolume = !this.showVolume;
        this.draw();
      };
      this.tools.focus.hidden = typeof HTMLDialogElement === "undefined" || typeof HTMLDialogElement.prototype.showModal !== "function";
      this.tools.focus.onclick = () => this.toggleFocus();
      this.tools["reset-measure"].onclick = () => {
        this.measurement = null;
        this.draw();
        this.canvas.focus({ preventScroll: true });
      };
      this.averageButtons = [...this.ma.querySelectorAll("[data-average]")];
      for (const [index, button2] of this.averageButtons.entries()) {
        button2.onclick = () => {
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
      root.querySelectorAll("[data-period]").forEach((button2) => button2.onclick = () => {
        this.endPan();
        this.endNavigator();
        this.period = button2.dataset.period;
        this.offset = 0;
        this.hover = null;
        this.cursorY = null;
        this.measurement = null;
        if (this.period === "minute") this.measureMode = false;
        this.load();
      });
      root.querySelector(".market-retry").onclick = () => this.load(true);
      root.querySelector(".market-latest").onclick = () => {
        this.offset = 0;
        this.hover = null;
        this.draw();
      };
      root.querySelectorAll("[data-zoom]").forEach((button2) => button2.onclick = () => {
        this.zoom((this.geometry?.size || this.count) + (button2.dataset.zoom === "in" ? -20 : 20));
      });
      this.range.oninput = () => {
        this.offset = Number(this.range.max) - Number(this.range.value);
        this.hover = null;
        this.draw();
      };
      this.navigator.addEventListener("pointerdown", (event) => this.startNavigator(event));
      this.navigator.addEventListener("pointermove", (event) => this.moveNavigator(event));
      for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
        this.navigator.addEventListener(name, (event) => this.endNavigator(event));
      }
      this.canvas.addEventListener("pointermove", (event) => this.move(event));
      this.canvas.addEventListener("pointerdown", (event) => this.beginPan(event));
      this.canvas.addEventListener("wheel", (event) => this.wheel(event), { passive: false });
      for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
        this.canvas.addEventListener(name, (event) => this.endPan(event));
      }
      this.canvas.addEventListener("pointerleave", (event) => {
        if (!this.pan && event.pointerType !== "touch") this.clearHover();
      });
      this.canvas.addEventListener("keydown", (event) => this.key(event));
      root.addEventListener("keydown", (event) => {
        if (event.key !== "Escape" || this.levels.panel.hidden || !(this.levels.picking || this.levels.panel.contains(event.target) || event.target === this.canvas)) return;
        event.preventDefault();
        event.stopPropagation();
        if (this.levels.picking) this.levels.cancelPick();
        else this.levels.close();
      }, true);
      if (typeof ResizeObserver === "function") {
        this.resize = new ResizeObserver(() => this.draw());
        this.resize.observe(root);
      } else {
        window.addEventListener("resize", () => this.draw());
      }
      this.theme = new MutationObserver(() => this.draw());
      this.theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] });
    }
    update(code, active = true, source = null) {
      const changed = this.code !== code || this.source !== source;
      const resumed = active && !this.active;
      this.active = active;
      if (!active || changed) {
        this.endPan();
        this.endNavigator();
      }
      if (!active) this.levels.context(null, false, this.period === "minute");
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
      if (changed || !this.loading && (resumed || Date.now() - (this.lastAttempt || 0) >= 6e4)) this.load();
    }
    async load(force = false) {
      const ticket = ++this.epoch;
      const { code, period, basis, source } = this;
      const isMinute = period === "minute";
      const key = [code, period, isMinute ? "" : basis, source].join(",");
      if (!code || !this.active) return;
      this.lastAttempt = Date.now();
      this.result = this.cache.get(key) || null;
      this.loading = force || !this.result || Date.now() - this.result.received >= 6e4;
      this.error = "";
      this.draw();
      if (!this.loading) return;
      try {
        const custom = source === null ? null : await this.customSeries(code, period, isMinute || basis === "raw" ? "raw" : "qfq");
        if (ticket !== this.epoch) return;
        const result = custom && !custom.fallbackFrom ? { ...custom, received: Date.now() } : isMinute ? { ...await this.minutes(code), received: Date.now() } : await loadChart((value) => this.history(value + (basis === "raw" ? ",raw" : "")), code, period);
        if (!isMinute && basis === "raw" && result.adjusted) throw new Error("\u884C\u60C5\u6E90\u672A\u8FD4\u56DE\u4E0D\u590D\u6743\u6570\u636E");
        if (ticket !== this.epoch) return;
        if (custom?.fallbackFrom) result.fallbackFrom = custom.fallbackFrom;
        this.cache.delete(key);
        this.cache.set(key, result);
        if (this.cache.size > 40) this.cache.delete(this.cache.keys().next().value);
        this.result = result;
      } catch (error) {
        if (ticket !== this.epoch) return;
        this.error = String(error.message || "\u5386\u53F2\u884C\u60C5\u8FDE\u63A5\u5931\u8D25").replace(/^Error invoking remote method '[^']+': Error: /, "");
        if (error instanceof SyntaxError || /not valid JSON|Unexpected token|JSON Parse error/i.test(this.error)) {
          this.error = "\u884C\u60C5\u6E90\u8FD4\u56DE\u7684\u6570\u636E\u683C\u5F0F\u5F02\u5E38";
        } else if (/ERR_|ECONN|ETIMEDOUT|ENOTFOUND|fetch failed/i.test(this.error)) {
          this.error = "\u6682\u65F6\u65E0\u6CD5\u8FDE\u63A5\u884C\u60C5\u6E90\uFF0C\u8BF7\u68C0\u67E5\u7F51\u7EDC";
        }
      } finally {
        if (ticket === this.epoch) {
          this.loading = false;
          this.draw();
        }
      }
    }
    point(event) {
      if (!this.geometry) return;
      const { left, top, width, height } = this.canvas.getBoundingClientRect();
      if (!(width > 0 && height > 0)) return;
      const x3 = (event.clientX - left) * this.geometry.width / width;
      const next = this.geometry.nearest(x3);
      const pointerY = this.period === "minute" ? null : Math.round((event.clientY - top) * this.canvas.clientHeight / height);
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
      const x3 = (event.clientX - left) * this.geometry.width / width;
      this.point(event);
      if (this.levels.picking) {
        const y3 = Math.round((event.clientY - top) * this.canvas.clientHeight / height);
        if (this.geometry?.insidePrice(x3, y3) && this.geometry.cursorFromPointer) {
          event.preventDefault();
          const { cursorPrice, bottom, priceAt } = this.geometry;
          const pointerStep = Math.abs(priceAt(y3 < bottom ? y3 + 1 : y3 - 1) - cursorPrice);
          this.levels.pickPrice(cursorPrice, pointerStep);
        }
        return;
      }
      if (this.measureMode) {
        this.markMeasurement(this.hover);
        return;
      }
      if (this.period === "minute" || !this.geometry?.step || this.range.disabled) return;
      if (x3 < this.geometry.left || x3 > this.geometry.right) return;
      this.pan = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        offset: this.offset,
        step: this.geometry.step * width / this.geometry.width,
        dragging: false
      };
      this.canvas.setPointerCapture(event.pointerId);
    }
    move(event) {
      const pan = this.pan;
      if (!pan) {
        this.point(event);
        return;
      }
      if (pan.id !== event.pointerId) return;
      const delta = event.clientX - pan.x;
      if (!pan.dragging) {
        if (Math.abs(delta) < 5 || Math.abs(delta) < Math.abs(event.clientY - pan.y)) return;
        pan.dragging = true;
        this.canvas.dataset.panning = "true";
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
      const nextCount = clamp4(count, minBars, Math.max(minBars, Math.min(maxBars, bars.length)));
      if (this.count === nextCount) return;
      const size = Math.min(nextCount, bars.length);
      this.count = nextCount;
      if (anchor !== null) {
        const start = clamp4(Math.round(anchor + 0.5 - fraction * size), 0, bars.length - size);
        this.offset = bars.length - start - size;
        this.hover = anchor;
      } else this.hover = null;
      this.draw();
    }
    wheel(event) {
      if (!event.ctrlKey && !event.metaKey || this.period === "minute" || !event.deltaY || !this.geometry?.step) return;
      event.preventDefault();
      const { left, top, width, height } = this.canvas.getBoundingClientRect();
      if (!width || !height) return;
      const geometry = this.geometry;
      const x3 = (event.clientX - left) * geometry.width / width;
      const anchor = geometry.nearest(x3);
      const fraction = (anchor + 0.5 - geometry.start) / geometry.size;
      this.cursorY = Math.round((event.clientY - top) * this.canvas.clientHeight / height);
      const step = Math.max(4, Math.round(geometry.size * 0.16));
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
      const x3 = this.navigatorPointer(event);
      const index = geometry.valueAt(x3);
      const distanceLeft = Math.abs(x3 - geometry.windowLeft), distanceRight = Math.abs(x3 - geometry.windowRight);
      const edge = Math.min(distanceLeft, distanceRight) <= 7;
      const kind = edge ? distanceLeft <= distanceRight ? "start" : "end" : "move";
      const inside = x3 >= geometry.windowLeft && x3 <= geometry.windowRight;
      const span = geometry.end - geometry.start;
      const grip = inside ? index - geometry.start : span / 2;
      this.navigatorDrag = { id: event.pointerId, kind, grip, span, start: geometry.start, end: geometry.end };
      this.navigator.setPointerCapture(event.pointerId);
      this.navigator.dataset.dragging = "true";
      if (!edge && !inside) this.moveNavigator(event);
    }
    moveNavigator(event) {
      const drag = this.navigatorDrag;
      if (!drag || drag.id !== event.pointerId || !this.navigatorGeometry) return;
      const total = this.result.bars.length;
      const index = this.navigatorGeometry.valueAt(this.navigatorPointer(event));
      let { start, end } = drag;
      if (drag.kind === "start") start = clamp4(Math.round(index), Math.max(0, end - maxBars), end - minBars);
      else if (drag.kind === "end") end = clamp4(Math.round(index), start + minBars, Math.min(total, start + maxBars));
      else {
        start = clamp4(Math.round(index - drag.grip), 0, total - drag.span);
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
      this.measurement = previous && !previous.locked ? { anchor: previous.anchor, end: day, locked: true } : { anchor: day, end: day, locked: false };
      this.draw();
    }
    previewMeasurement(index) {
      const day = this.result?.bars?.[index]?.date;
      if (day && this.measurement && !this.measurement.locked) this.measurement.end = day;
    }
    toggleFocus() {
      if (this.focusDialog) {
        this.closeFocus();
        return;
      }
      this.endPan();
      this.endNavigator();
      const dialog = document.createElement("dialog");
      dialog.className = "market-chart-focus-dialog";
      dialog.setAttribute("aria-label", "\u884C\u60C5\u56FE\u8868\u4E13\u6CE8\u89C6\u56FE");
      const marker = document.createComment("market chart location");
      this.root.before(marker);
      this.focusMarker = marker;
      this.focusDialog = dialog;
      this.root.dataset.focus = "true";
      document.body.append(dialog);
      dialog.append(this.root);
      dialog.addEventListener("close", () => {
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
      if (this.levels.picking && event.key === "Enter") {
        event.preventDefault();
        if (!this.geometry) return;
        const { start, size } = this.geometry;
        const index2 = clamp4(this.hover ?? start + size - 1, start, start + size - 1);
        this.levels.pickPrice(this.result.bars[index2].close);
        return;
      }
      if (this.measureMode && event.key === "Escape") {
        event.preventDefault();
        this.measureMode = false;
        this.measurement = null;
        this.hover = null;
        this.draw();
        return;
      }
      if (this.measureMode && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        if (this.geometry) this.markMeasurement(this.hover ?? this.geometry.start + this.geometry.size - 1);
        return;
      }
      if (event.key === "Escape" && this.focusDialog?.open) return;
      if (event.key === "Escape" && this.hover !== null) {
        event.preventDefault();
        this.clearHover();
        return;
      }
      const bars = this.result?.bars || this.result?.points;
      if (!bars?.length || !this.geometry || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      let index = this.hover ?? bars.length - this.offset - 1;
      if (event.key === "Home") index = 0;
      else if (event.key === "End") index = bars.length - 1;
      else index += event.key === "ArrowLeft" ? -1 : 1;
      this.hover = Math.max(0, Math.min(bars.length - 1, index));
      this.cursorY = null;
      this.previewMeasurement(this.hover);
      if (this.period !== "minute") {
        if (this.hover < this.geometry.start) this.offset = bars.length - this.count - this.hover;
        if (this.hover >= this.geometry.start + this.geometry.size) this.offset = bars.length - this.hover - 1;
      }
      this.draw();
    }
    paintMeasurement(bars) {
      this.measurePanel.hidden = !this.measureMode;
      if (!this.measureMode) return null;
      const selection = this.measurement;
      const anchor = selection ? bars.findIndex((bar) => bar.date === selection.anchor) : -1;
      const end = selection ? bars.findIndex((bar) => bar.date === selection.end) : -1;
      const visible = anchor >= 0 && end >= 0;
      this.measureValues.hidden = this.tools["reset-measure"].hidden = !visible;
      if (!visible) {
        this.measurement = null;
        setText(this.measureStatus, "\u5728\u56FE\u4E0A\u9009\u8D77\u70B9\uFF0C\u6216\u6309\u56DE\u8F66\u53D6\u5F53\u524D K \u7EBF");
        return null;
      }
      const from = bars[anchor], to = bars[end];
      setText(this.measureStatus, selection.locked ? from.date + " \u2192 " + to.date : from.date + " \u8D77 \xB7 \u9009\u62E9\u7EC8\u70B9");
      const difference = to.close - from.close;
      const change = from.close ? difference / Math.abs(from.close) * 100 : null;
      const start = Math.min(anchor, end), finish = Math.max(anchor, end);
      const range = bars.slice(start, finish + 1);
      const quantity = range.every((bar) => Number.isFinite(bar.volume)) ? range.reduce((sum, bar) => sum + bar.volume, 0) : null;
      const metrics = {
        change: (difference > 0 ? "+" : difference < 0 ? "\u2212" : "") + marketPrice(Math.abs(difference), this.code),
        percent: percent(change),
        bars: range.length + " \u6839",
        volume: volume(quantity, this.result.volumeUnit)
      };
      for (const value of this.measureValues.querySelectorAll("[data-measure]")) {
        const key = value.dataset.measure;
        setText(value, metrics[key]);
        if (key === "change" || key === "percent") setAttributeValue(value, "data-tone", tone(difference));
      }
      return { anchor, end };
    }
    paintNavigator(bars, start, end, color) {
      const palette = [
        "--chart-axis",
        "--chart-volume-fill",
        "--chart-selection",
        "--chart-navigator-line",
        "--chart-navigator-outside",
        "--chart-badge",
        "--blue"
      ];
      const key = [
        bars,
        start,
        end,
        this.navigator.clientWidth,
        this.navigator.clientHeight,
        window.devicePixelRatio,
        ...palette.map(color)
      ];
      if (key.every((value, index) => value === this.navigatorKey?.[index])) return;
      this.navigatorKey = key;
      this.navigatorGeometry = drawChartNavigator(this.navigator, bars, start, end, color);
    }
    placeMeasurement(bars, selection) {
      const { width, top, bottom, right, start, size, nearest, priceY } = this.geometry;
      const panel = this.measurePanel;
      const leftSide = selection && selection.anchor >= start + size / 2;
      setAttributeValue(panel, "data-side", leftSide ? "left" : "right");
      const gutter = Math.ceil(width - right + 8);
      panel.style.setProperty("--chart-plot-gutter", gutter + "px");
      const topEdge = top + 8;
      let position2 = topEdge;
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
          if (upperOverlap > lowerOverlap + 4) position2 = bottomEdge;
        }
      }
      panel.style.setProperty("--chart-measure-top", Math.round(position2) + "px");
    }
    draw() {
      const isMinute = this.period === "minute";
      const bars = this.result?.bars || [];
      const ready = isMinute ? Boolean(this.result?.points?.length) : bars.length > 0;
      const scope = this.active && ready && !isMinute ? levelScope(this.code, this.result) : null;
      this.levels.context(scope, this.active, isMinute);
      setAttributeValue(this.root, "aria-busy", String(Boolean(this.loading)));
      setAttributeValue(this.root, "data-chart-period", this.period);
      for (const button2 of this.root.querySelectorAll(".market-periods button")) setAttributeValue(button2, "aria-pressed", String(button2.dataset.period === this.period));
      this.tools.measure.hidden = isMinute;
      this.tools.measure.disabled = !ready;
      this.tools.volume.disabled = !ready;
      setAttributeValue(this.tools.measure, "aria-pressed", String(this.measureMode));
      setAttributeValue(this.tools.volume, "aria-pressed", String(this.showVolume));
      setAttributeValue(this.tools.volume, "title", this.showVolume ? "\u9690\u85CF\u6210\u4EA4\u91CF" : "\u663E\u793A\u6210\u4EA4\u91CF");
      setAttributeValue(this.tools.focus, "aria-pressed", String(Boolean(this.focusDialog)));
      setText(this.tools.focus, this.focusDialog ? "\u9000\u51FA\u4E13\u6CE8" : "\u4E13\u6CE8");
      setAttributeValue(this.tools.focus, "title", this.focusDialog ? "\u9000\u51FA\u56FE\u8868\u4E13\u6CE8\u89C6\u56FE" : "\u8FDB\u5165\u56FE\u8868\u4E13\u6CE8\u89C6\u56FE");
      if (this.measureMode) this.canvas.dataset.measuring = "true";
      else delete this.canvas.dataset.measuring;
      const measurement = this.paintMeasurement(bars);
      this.root.querySelector(".market-retry").disabled = Boolean(this.loading);
      const basis = isMinute ? "\u5E38\u89C4\u5206\u65F6" : this.result?.adjusted ? "\u524D\u590D\u6743" : this.basis === "raw" ? "\u4E0D\u590D\u6743" : "\u4E0D\u590D\u6743\uFF08\u6E90\u672A\u63D0\u4F9B\u524D\u590D\u6743\uFF09";
      setText(this.root.querySelector(".market-chart-basis"), ready ? basis + " \xB7 \u6210\u4EA4\u91CF/" + this.result.volumeUnit : "");
      this.empty.hidden = ready;
      setText(this.empty, this.loading ? "\u6B63\u5728\u83B7\u53D6\u8D70\u52BF\u2026" : this.error || "\u6682\u65E0\u8D70\u52BF");
      const zone = this.code.startsWith("gb_") ? "\u7F8E\u4E1C\u65F6\u95F4" : this.code.startsWith("rt_hk") ? "\u9999\u6E2F\u65F6\u95F4" : "\u5317\u4EAC\u65F6\u95F4";
      const latest = isMinute && ready ? this.result.date + " " + minuteText(this.result.points[this.result.points.length - 1].minute) + " " + zone : bars[bars.length - 1]?.date;
      const source = this.result?.source || "\u817E\u8BAF\u516C\u5F00\u884C\u60C5";
      const status = ready ? [source, this.result.fallbackFrom ? "\u81EA\u6709\u6E90\u56DE\u9000" : "", "\u6570\u636E\u622A\u81F3 " + latest, "\u53EF\u80FD\u5EF6\u8FDF"].filter(Boolean).join(" \xB7 ") : "";
      setText(this.status, [status, this.loading ? "\u6B63\u5728\u66F4\u65B0\u2026" : this.error ? this.error + (ready ? " \xB7 \u4FDD\u7559\u4E0A\u6B21\u6570\u636E" : " \xB7 \u70B9\u51FB\u5237\u65B0\u91CD\u8BD5") : ""].filter(Boolean).join(" \xB7 "));
      this.offset = Math.max(0, Math.min(Math.max(0, bars.length - this.count), this.offset));
      this.range.max = String(Math.max(0, bars.length - this.count));
      this.range.value = String(Number(this.range.max) - this.offset);
      this.range.disabled = !ready || bars.length <= this.count;
      setText(this.rangeCount, bars.length ? "\u663E\u793A " + Math.min(this.count, bars.length) + " / " + bars.length + " \u6839" : "");
      this.root.querySelector('[data-zoom="in"]').disabled = !ready || Math.min(this.count, bars.length) <= minBars;
      this.root.querySelector('[data-zoom="out"]').disabled = !ready || this.count >= Math.min(maxBars, bars.length);
      this.root.querySelector(".market-latest").disabled = !ready || this.offset === 0;
      this.root.querySelector(".market-chart-range").hidden = isMinute || !ready;
      this.adjustment.hidden = isMinute;
      for (const button2 of this.root.querySelectorAll("[data-zoom], .market-latest")) button2.hidden = isMinute;
      const width = this.canvas.clientWidth;
      if (!width) return;
      const height = this.canvas.clientHeight, ratio = Math.min(devicePixelRatio || 1, 3);
      const backingWidth = Math.round(width * ratio), backingHeight = Math.round(height * ratio);
      if (this.canvas.width !== backingWidth) this.canvas.width = backingWidth;
      if (this.canvas.height !== backingHeight) this.canvas.height = backingHeight;
      const ctx = this.canvas.getContext("2d");
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      this.geometry = null;
      this.stats.hidden = !ready;
      this.ma.hidden = isMinute || !ready;
      this.scaleControl.hidden = isMinute || !ready;
      if (isMinute || !ready) this.root.removeAttribute("data-scale-mode");
      if (!ready) {
        this.navigatorKey = this.navigatorGeometry = null;
        if (this.statCells) {
          this.stats.replaceChildren();
          this.statCells = null;
        }
        this.canvas.setAttribute("aria-label", "\u6682\u65E0" + periods[this.period] + "\u6570\u636E");
        return;
      }
      const style = getComputedStyle(this.root);
      const color = (name) => style.getPropertyValue(name).trim();
      if (isMinute) {
        const result = this.result;
        const index = Math.max(0, Math.min(this.hover ?? result.points.length - 1, result.points.length - 1));
        const point = result.points[index], timestamp = minuteText(point.minute);
        const change2 = result.previousClose ? (point.price / result.previousClose - 1) * 100 : null;
        this.paintStats(minuteFields, [result.date, timestamp, marketPrice(point.price, this.code), percent(change2), marketPrice(result.previousClose, this.code), volume(point.volume, result.volumeUnit)], change2);
        this.geometry = drawMinuteChart(ctx, width, height, result, this.hover === null ? null : index, color, this.showVolume);
        this.canvas.setAttribute("aria-label", `${this.code} \u5206\u65F6\uFF0C${result.date} ${timestamp}\uFF0C\u4EF7\u683C ${marketPrice(point.price, this.code)}\uFF0C\u8F83\u6628\u6536 ${percent(change2)}\u3002\u5DE6\u53F3\u65B9\u5411\u952E\u67E5\u770B\uFF0CHome \u548C End \u8DF3\u81F3\u9996\u5C3E`);
        return;
      }
      const end = bars.length - this.offset, start = Math.max(0, end - this.count);
      const selected = Math.max(start, Math.min(end - 1, this.hover ?? end - 1));
      const bar = bars[selected];
      const change = chartChange(bars, selected);
      this.paintStats(candleFields, [
        bar.date,
        marketPrice(bar.open, this.code),
        marketPrice(bar.high, this.code),
        marketPrice(bar.low, this.code),
        marketPrice(bar.close, this.code),
        percent(change),
        volume(bar.volume, this.result.volumeUnit)
      ], change);
      setAttributeValue(this.range, "aria-valuetext", bars[start].date + " \u81F3 " + bars[end - 1].date);
      if (this.averageBars !== bars) {
        this.averageBars = bars;
        this.averages = averageLengths.map((length) => bars.map((_bar, index) => movingAverage(bars, index, length)));
      }
      const averages = this.averages.map((values, index) => {
        const button2 = this.averageButtons[index];
        const enabled = !this.hiddenAverages.has(averageLengths[index]);
        const current = marketPrice(values[selected], this.code);
        setAttributeValue(button2, "aria-pressed", String(enabled));
        setAttributeValue(button2, "title", "MA" + averageLengths[index] + " " + current);
        setAttributeValue(button2, "aria-description", "\u5F53\u524D\u8BFB\u6570 " + current);
        setText(button2.querySelector("b"), current);
        return enabled ? values : [];
      });
      const reference = bars[start];
      const canPercent = Number.isFinite(reference.close) && reference.close > 0;
      const canLog = bars.slice(start, end).every((candle) => candle.low > 0) && averages.every((series) => series.slice(start, end).every((value) => value === null || value > 0));
      this.scaleSelect.options[1].disabled = !canPercent;
      this.scaleSelect.options[2].disabled = !canLog;
      const disabledScales = [];
      if (!canPercent) disabledScales.push("\u6DA8\u8DCC\u5E45\u9700\u8981\u6B63\u6570\u57FA\u51C6\u4EF7");
      if (!canLog) disabledScales.push("\u5BF9\u6570\u523B\u5EA6\u53EA\u652F\u6301\u6B63\u4EF7\u683C");
      setAttributeValue(this.scaleSelect, "title", disabledScales.join(" \xB7 ") || "\u9009\u62E9\u4EF7\u683C\u8F74\u523B\u5EA6");
      const fallback = this.scaleMode === "log" && !canLog ? "\u5B58\u5728\u975E\u6B63\u4EF7\u683C" : this.scaleMode === "percent" && !canPercent ? "\u9996\u6839\u6536\u76D8\u4EF7\u4E0D\u53EF\u4F5C\u57FA\u51C6" : "";
      if (fallback) this.scaleMode = "linear";
      const colors = {
        ink: color("--chart-ink"),
        muted: color("--muted"),
        surface: color("--surface") || color("--paper"),
        grid: color("--chart-grid"),
        axis: color("--chart-axis"),
        priceFill: color("--chart-price-fill"),
        volumeFill: color("--chart-volume-fill"),
        selection: color("--chart-selection"),
        crosshair: color("--chart-crosshair"),
        measurement: color("--chart-measurement"),
        level: color("--chart-level"),
        badge: color("--chart-badge"),
        badgeText: color("--chart-badge-text"),
        rise: color("--chart-rise"),
        fall: color("--chart-fall")
      };
      const minPriceDigits = this.code.startsWith("rt_hk") ? 3 : 2;
      this.geometry = drawCandles(ctx, {
        width,
        height,
        bars,
        start,
        count: end - start,
        hover: this.hover === null ? null : selected,
        averages,
        averageColors: averageLengths.map((length) => color("--chart-ma-" + length)),
        colors,
        formatPrice: fmt,
        formatMark: (value) => marketPrice(value, this.code),
        formatVolume: compactVolume,
        volumeUnit: this.result.volumeUnit,
        minPriceDigits,
        measurement,
        showVolume: this.showVolume,
        scaleMode: this.scaleMode,
        referencePrice: reference.close,
        pointerY: this.hover === null ? null : this.cursorY,
        priceLevels: this.levels.entries
      });
      const mode = this.geometry?.effectiveScale || this.scaleMode;
      const currency3 = this.code.startsWith("rt_hk") ? "HKD" : this.code.startsWith("gb_") ? "USD" : "CNY";
      if (this.scaleSelect.value !== mode) this.scaleSelect.value = mode;
      setAttributeValue(this.root, "data-scale-mode", mode);
      setText(this.scaleContext, mode === "percent" ? "\u57FA\u51C6 " + reference.date + " \u6536 " + marketPrice(reference.close, this.code) : mode === "log" ? currency3 + " \xB7 \u5BF9\u6570" : fallback ? currency3 + " \xB7 " + fallback : currency3);
      setText(this.cursorKind, this.geometry?.cursorFromPointer || this.hover === null ? "\u5149\u6807\u4EF7" : "\u6536\u76D8\u5B9A\u4F4D");
      setText(this.cursorPrice, marketPrice(this.geometry?.cursorPrice, this.code));
      if (this.geometry && this.measureMode) this.placeMeasurement(bars, measurement);
      this.levels.paint(this.geometry);
      this.paintNavigator(bars, start, end, color);
      this.canvas.setAttribute("aria-label", `${this.code} ${chartPeriods[this.period]}\uFF0C${bar.date}\uFF0C\u5F00 ${marketPrice(bar.open, this.code)}\uFF0C\u9AD8 ${marketPrice(bar.high, this.code)}\uFF0C\u4F4E ${marketPrice(bar.low, this.code)}\uFF0C\u6536 ${marketPrice(bar.close, this.code)}\uFF0C\u6210\u4EA4\u91CF ${volume(bar.volume, this.result.volumeUnit)}\u3002\u5DE6\u53F3\u65B9\u5411\u952E\u67E5\u770B\uFF0CHome \u548C End \u8DF3\u81F3\u9996\u5C3E`);
    }
    paintStats(fields2, values, change) {
      if (!this.statCells || this.statFields !== fields2) {
        this.statFields = fields2;
        this.statCells = Object.entries(fields2).map(([metric, label]) => {
          const cell = document.createElement("span");
          cell.dataset.metric = metric;
          const name = document.createElement("small");
          const readout = document.createElement("b");
          name.textContent = label;
          cell.append(name, readout);
          return cell;
        });
        this.stats.replaceChildren(...this.statCells);
      }
      for (const [index, cell] of this.statCells.entries()) {
        if (cell.dataset.metric === "close" || cell.dataset.metric === "change") setAttributeValue(cell, "data-tone", tone(change));
        setText(cell.lastElementChild, values[index]);
      }
    }
  };

  // renderer-modules/market-insights.js
  var PanelResource = class {
    constructor(paint) {
      this.paint = paint;
      this.cache = /* @__PURE__ */ new Map();
    }
    update({ key, active, request, interval, force = false }) {
      this.key = key;
      this.active = active;
      if (!active || !key) return;
      const record = this.cache.get(key) || { attempted: -Infinity };
      if (record.loading || !force && Date.now() - record.attempted < interval) {
        this.paint(record);
        return;
      }
      record.loading = true;
      record.error = false;
      record.attempted = Date.now();
      this.cache.delete(key);
      this.cache.set(key, record);
      if (this.cache.size > 52) this.cache.delete(this.cache.keys().next().value);
      this.paint(record);
      request().then((result) => {
        record.result = result;
      }, () => {
        record.error = true;
      }).finally(() => {
        record.loading = false;
        if (this.active && this.key === key) this.paint(record);
      });
    }
  };
  var marketZone = (code) => code.startsWith("gb_") ? "America/New_York" : code.startsWith("rt_hk") ? "Asia/Hong_Kong" : "Asia/Shanghai";
  var marketZoneName = (code) => code.startsWith("gb_") ? "\u7F8E\u4E1C\u65F6\u95F4" : code.startsWith("rt_hk") ? "\u9999\u6E2F\u65F6\u95F4" : "\u5317\u4EAC\u65F6\u95F4";
  var shortDateFormats = /* @__PURE__ */ new Map();
  function shortDate(value, timeZone, detailed = false) {
    const key = timeZone + "/" + detailed;
    if (!shortDateFormats.has(key)) shortDateFormats.set(key, new Intl.DateTimeFormat("zh-CN", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: detailed ? "2-digit" : void 0,
      hour12: false,
      hourCycle: "h23"
    }));
    return shortDateFormats.get(key).format(value);
  }
  var MarketDetails = class {
    constructor(root, request) {
      this.root = root;
      this.request = request;
      const metrics = root.querySelector(".market-metrics");
      this.metrics = ["\u4ECA\u5F00", "\u6628\u6536", "\u6700\u9AD8", "\u6700\u4F4E", "\u6210\u4EA4\u91CF", "\u6210\u4EA4\u989D"].map((label) => {
        const cell = element("div"), value = element("dd", "\u2014");
        cell.append(element("dt", label), value);
        metrics.append(cell);
        return value;
      });
      this.book = root.querySelector(".market-book");
      this.status = root.querySelector(".market-detail-status");
      this.resource = new PanelResource((record) => this.render(record));
    }
    update(code, active, { entry, custom, source, interval, force }) {
      this.code = code;
      const useCustom = custom && !entry?.quote?.fallbackFrom;
      this.resource.update({
        key: useCustom ? null : code,
        active,
        request: () => this.request(code),
        interval: Math.max(1e4, interval * 1e3),
        force
      });
      if (active && useCustom) {
        this.render({ result: entry?.quote?.details ?? { source: source || "\u81EA\u6709\u884C\u60C5\u6E90" }, error: Boolean(entry?.error) });
      }
    }
    render({ result, loading = false, error = false }) {
      const code = this.code;
      const unit = code.startsWith("gb_") ? " USD" : code.startsWith("rt_hk") ? " HKD" : " CNY";
      setAttributeValue(this.root, "aria-busy", String(loading));
      if (result !== this.painted || code !== this.paintedCode) {
        this.painted = result;
        this.paintedCode = code;
        const values = [
          marketPrice(result?.open, code),
          marketPrice(result?.previousClose, code),
          marketPrice(result?.high, code),
          marketPrice(result?.low, code),
          Number.isFinite(result?.volume) && result.volumeUnit ? compactVolume(result.volume) + result.volumeUnit : "\u2014",
          Number.isFinite(result?.amount) ? compactVolume(result.amount) + unit : "\u2014"
        ];
        this.metrics.forEach((cell, index) => setText(cell, values[index]));
        this.renderBook(result);
      }
      const timestamp = result?.quotedAt;
      const at = Number.isFinite(timestamp) ? shortDate(timestamp, marketZone(code), true) + " " + marketZoneName(code) : "";
      setText(this.status, [
        result?.source,
        at || (result ? "\u672A\u63D0\u4F9B\u65F6\u95F4" : ""),
        result?.source === "\u817E\u8BAF\u516C\u5F00\u884C\u60C5" ? "\u53EF\u80FD\u5EF6\u8FDF" : "",
        error ? result ? "\u66F4\u65B0\u5931\u8D25\uFF0C\u663E\u793A\u4E0A\u6B21\u6570\u636E" : "\u884C\u60C5\u8D44\u6599\u52A0\u8F7D\u5931\u8D25" : loading ? "\u66F4\u65B0\u4E2D\u2026" : ""
      ].filter(Boolean).join(" \xB7 "));
    }
    renderBook(result) {
      const book = result?.book;
      if (!book) {
        const empty = result ? "\u5F53\u524D\u884C\u60C5\u6E90\u672A\u63D0\u4F9B\u8BE5\u6807\u7684\u7684\u59D4\u6258\u6863\u4F4D\u3002" : "\u7B49\u5F85\u59D4\u6258\u6863\u4F4D\u3002";
        if (this.bookView?.empty !== empty) {
          const heading2 = element("div", "", "market-book-heading");
          heading2.append(element("h3", "\u59D4\u6258\u6863\u4F4D"));
          this.book.replaceChildren(heading2, element("p", empty, "muted"));
          this.bookView = { empty };
        }
        return;
      }
      const depth = Math.max(book.bids.length, book.asks.length);
      if (this.bookView?.depth !== depth) this.createBookView(depth);
      const { title, timestamp, sides } = this.bookView;
      const maxSize = Math.max(0, ...book.bids.map((level) => level.size), ...book.asks.map((level) => level.size));
      const at = Number.isFinite(book.quotedAt) ? shortDate(book.quotedAt, marketZone(this.code), true) : "\u672A\u63D0\u4F9B\u65F6\u95F4";
      setText(title, result.depthLabel || "\u59D4\u6258\u6863\u4F4D");
      setText(timestamp, at);
      for (const [side, levels] of [[sides[0], book.bids], [sides[1], book.asks]]) {
        setText(side.unit, "\u59D4\u6258\u91CF/" + book.unit);
        for (const [index, { price, size }] of side.rows.entries()) {
          const level = levels[index];
          setText(price, marketPrice(level?.price, this.code));
          setText(size, compactVolume(level?.size));
          const share = level && maxSize > 0 ? level.size / maxSize * 100 + "%" : "";
          if (size.style.getPropertyValue("--depth-share") !== share) size.style.setProperty("--depth-share", share);
          setAttributeValue(size, "title", level ? level.size.toLocaleString("zh-CN") + book.unit : "");
        }
      }
    }
    createBookView(depth) {
      const heading2 = element("div", "", "market-book-heading");
      const title = element("h3"), timestamp = element("span", "", "muted");
      heading2.append(title, timestamp);
      const columns = element("div", "", "market-book-columns");
      const sides = [["bid", "\u4E70\u76D8", "\u4E70"], ["ask", "\u5356\u76D8", "\u5356"]].map(([key, label, prefix]) => {
        const table = element("table", "", "market-book-" + key);
        table.append(element("caption", label));
        const header = table.createTHead().insertRow();
        const unit = element("th");
        for (const col of [element("th", "\u6863\u4F4D"), element("th", "\u4EF7\u683C"), unit]) {
          col.scope = "col";
          header.append(col);
        }
        const body = table.createTBody();
        const rows = Array.from({ length: depth }, (_2, index) => {
          const row = body.insertRow();
          row.insertCell().textContent = prefix + (index + 1);
          return { price: row.insertCell(), size: row.insertCell() };
        });
        columns.append(table);
        return { unit, rows };
      });
      this.bookView = { depth, title, timestamp, sides };
      this.book.replaceChildren(heading2, columns);
    }
  };
  var MarketNews = class {
    constructor(root, { request, open, translate, save, select }) {
      this.root = root;
      this.request = request;
      this.open = open;
      this.translate = translate;
      this.save = save;
      this.select = select;
      this.scope = "stock";
      this.visible = 5;
      this.translations = /* @__PURE__ */ new Map();
      this.translationBackoff = /* @__PURE__ */ new Map();
      this.translating = /* @__PURE__ */ new Set();
      this.title = root.querySelector(".market-news-context");
      this.status = root.querySelector(".market-news-status");
      this.list = root.querySelector("ol");
      this.more = root.querySelector(".market-news-more");
      this.refresh = root.querySelector(".market-news-refresh");
      this.follow = root.querySelector(".market-news-follow");
      this.notify = root.querySelector(".market-news-notify");
      this.autoTranslate = root.querySelector(".market-news-translate");
      this.followed = root.querySelector(".market-news-followed");
      this.test = root.querySelector(".market-news-test");
      this.notifyStatus = root.querySelector(".market-news-notify-status");
      this.follow.onclick = () => this.updatePreference("follow", this.stock.code, this.follow);
      this.notify.onchange = () => this.updatePreference("notifications", this.notify.checked, this.notify);
      this.autoTranslate.onchange = () => this.updatePreference("autoTranslate", this.autoTranslate.checked, this.autoTranslate);
      root.querySelector(".market-news-permissions").onclick = (event) => this.updatePreference("permissions", null, event.currentTarget);
      this.test.onclick = () => this.updatePreference("test", null, this.test);
      this.resource = new PanelResource((record) => this.render(record));
      this.scopeButtons = root.querySelectorAll("[data-news-scope]");
      for (const button2 of this.scopeButtons) {
        button2.onclick = () => this.setScope(button2.dataset.newsScope);
      }
      this.more.onclick = () => {
        this.visible = this.visible >= this.visibleArticles().length ? 5 : this.visible + 5;
        this.paintArticles(this.articles);
      };
      this.refresh.onclick = () => {
        this.translationBackoff.clear();
        this.load(true);
      };
    }
    setScope(scope) {
      if (this.scope !== scope) this.visible = 5;
      this.scope = scope;
      this.load();
    }
    update(stock, active, preferences, stocks) {
      if (this.stock?.code !== stock.code && this.scope === "market") this.scope = "stock";
      this.stock = stock;
      this.active = active;
      const changed = this.translationEnabled !== preferences.autoTranslate;
      this.translationEnabled = preferences.autoTranslate;
      this.preferences = preferences;
      this.stocks = stocks;
      this.paintPreferences();
      this.load();
      if (changed && this.active) this.paintArticles(this.articles);
    }
    load(force = false) {
      if (!this.stock) return;
      const { code, name } = this.stock, scope = this.scope;
      const key = scope === "market" ? "market" : code;
      if (key !== this.resource.key) this.visible = 5;
      setText(this.title, scope === "market" ? "\u5E02\u573A\u52A8\u6001" : name);
      const hideFollow = scope === "market";
      if (this.follow.hidden !== hideFollow) this.follow.hidden = hideFollow;
      for (const button2 of this.scopeButtons) {
        setAttributeValue(button2, "aria-pressed", String(button2.dataset.newsScope === scope));
      }
      this.resource.update({ key, active: this.active, request: () => this.request(scope === "market" ? "market" : "stock", code, force), interval: 3e5, force });
    }
    render({ result, loading = false, error = false }) {
      setAttributeValue(this.root, "aria-busy", String(loading));
      if (this.refresh.disabled !== loading) this.refresh.disabled = loading;
      if (this.articles !== result?.articles || this.paintedKey !== this.resource.key || this.paintedScope !== this.scope) this.paintArticles(result?.articles);
      setText(this.status, [
        result?.source,
        error ? result ? "\u66F4\u65B0\u5931\u8D25\uFF0C\u663E\u793A\u4E0A\u6B21\u65B0\u95FB" : "\u65B0\u95FB\u52A0\u8F7D\u5931\u8D25\uFF0C\u8BF7\u5237\u65B0\u91CD\u8BD5" : loading ? "\u6B63\u5728\u83B7\u53D6\u65B0\u95FB\u2026" : result && this.visibleArticles().length === 0 ? "\u6682\u672A\u627E\u5230\u76F8\u5173\u65B0\u95FB" : ""
      ].filter(Boolean).join(" \xB7 "));
    }
    visibleArticles() {
      const all = this.articles || [];
      const articles = this.scope === "international" ? all.filter((item) => item.international) : all;
      if (this.scope === "market" || articles.length < 2) return articles;
      const roundup = (title) => /^(?:stock movers|final trade)\b|analyst calls:|[，、,].*[，、,].*[，、,]/i.test(title);
      if (!roundup(articles[0].title)) return articles;
      const lead = articles.findIndex((item) => !roundup(item.title) && articles[0].publishedAt - item.publishedAt <= 36 * 36e5);
      return lead > 0 ? [articles[lead], ...articles.slice(0, lead), ...articles.slice(lead + 1)] : articles;
    }
    paintArticles(articles) {
      this.articles = articles;
      this.paintedKey = this.resource.key;
      this.paintedScope = this.scope;
      this.list.replaceChildren();
      const visible = this.visibleArticles();
      const translations = [];
      const languages = { en: "\u82F1\u6587", ja: "\u65E5\u6587", fr: "\u6CD5\u6587", de: "\u5FB7\u6587" };
      for (const item of visible.slice(0, this.visible)) {
        const row = element("li");
        const button2 = element("button", "", "market-news-article");
        button2.type = "button";
        button2.dataset.article = item.id;
        button2.title = "\u5728\u6D4F\u89C8\u5668\u6253\u5F00\u539F\u6587";
        const meta = element("span", "", "market-news-meta");
        const date = element("time", shortDate(item.publishedAt, "Asia/Shanghai"));
        date.dateTime = new Date(item.publishedAt).toISOString();
        date.title = "\u5317\u4EAC\u65F6\u95F4";
        meta.append(element("span", item.publisher), date);
        const headline = element("strong", item.title);
        const original = element("span", "", "market-news-original");
        original.hidden = true;
        const label = element("span", languages[item.language] || "", "market-news-language");
        if (label.textContent) meta.append(label);
        const showTranslation = (translated) => {
          if (!translated || !this.preferences.autoTranslate) return;
          headline.textContent = translated;
          original.hidden = false;
          original.textContent = item.title;
          label.textContent = [languages[item.language], "\u673A\u5668\u7FFB\u8BD1"].filter(Boolean).join(" \xB7 ");
        };
        if (this.preferences?.autoTranslate && item.language !== "zh") {
          if (this.translations.has(item.id)) showTranslation(this.translations.get(item.id));
          else if (!this.translating.has(item.id) && (this.translationBackoff.get(item.id) || 0) <= Date.now()) translations.push(item.id);
        }
        button2.append(meta, headline, original);
        button2.onclick = () => this.open(item.id);
        row.append(button2);
        this.list.append(row);
      }
      this.more.hidden = visible.length <= 5;
      this.more.textContent = this.visible >= visible.length ? "\u6536\u8D77" : "\u66F4\u591A\u65B0\u95FB";
      this.more.setAttribute("aria-expanded", String(this.visible > 5));
      const batch = translations.slice(0, 12);
      if (batch.length) {
        for (const id of batch) this.translating.add(id);
        this.translate(batch).then((result) => {
          let updated = false;
          const retryAt = Date.now() + 15e3;
          for (const id of batch) {
            if (result && result[id]) {
              this.translations.set(id, result[id]);
              this.translationBackoff.delete(id);
              updated = true;
            } else {
              this.translationBackoff.set(id, retryAt);
            }
          }
          while (this.translations.size > 180) this.translations.delete(this.translations.keys().next().value);
          while (this.translationBackoff.size > 180) this.translationBackoff.delete(this.translationBackoff.keys().next().value);
          if (updated && this.active && this.preferences.autoTranslate) {
            const focused = this.list.querySelector("button:focus")?.dataset.article;
            this.paintArticles(this.articles);
            if (focused) this.list.querySelector('[data-article="' + focused + '"]')?.focus({ preventScroll: true });
          }
        }, () => {
          const retryAt = Date.now() + 15e3;
          for (const id of batch) this.translationBackoff.set(id, retryAt);
        }).finally(() => {
          for (const id of batch) this.translating.delete(id);
        });
      }
    }
    paintPreferences() {
      const preferences = this.preferences;
      const following = preferences.followed.includes(this.stock.code);
      setAttributeValue(this.follow, "aria-pressed", String(following));
      setText(this.follow, following ? "\u5DF2\u5173\u6CE8" : "\u5173\u6CE8\u65B0\u95FB");
      if (!this.autoTranslate.disabled && this.autoTranslate.checked !== preferences.autoTranslate) this.autoTranslate.checked = preferences.autoTranslate;
      if (!this.notify.disabled && this.notify.checked !== preferences.notifications) this.notify.checked = preferences.notifications;
      const disableTest = Boolean(this.testing) || !preferences.notifications;
      if (this.test.disabled !== disableTest) this.test.disabled = disableTest;
      const stocks = preferences.followed.map((code) => this.stocks.find((stock) => stock.code === code)).filter(Boolean);
      const key = stocks.map((stock) => stock.code + stock.name).join("|");
      if (key === this.followedKey) return;
      this.followedKey = key;
      this.followed.replaceChildren();
      this.followed.append(element("span", stocks.length ? "\u5DF2\u5173\u6CE8 " + stocks.length + " \u53EA" : "\u6682\u65E0\u5173\u6CE8\u7684\u80A1\u7968", "muted"));
      for (const stock of stocks) {
        const button2 = element("button", stock.name, "link-button");
        button2.type = "button";
        button2.onclick = () => {
          this.setScope("stock");
          this.select(stock.code);
        };
        this.followed.append(button2);
      }
    }
    async updatePreference(operation, value, control) {
      if (operation === "test") this.testing = true;
      control.disabled = true;
      this.notifyStatus.textContent = "";
      try {
        const result = await this.save(operation, value);
        if (operation === "test" && result !== null) this.notifyStatus.textContent = result ? "\u5DF2\u53D1\u9001\u6D4B\u8BD5\u901A\u77E5" : "\u7CFB\u7EDF\u672A\u786E\u8BA4\u901A\u77E5\uFF0C\u8BF7\u68C0\u67E5\u5E94\u7528\u7684\u901A\u77E5\u6743\u9650\u3002";
      } catch (error) {
        this.notifyStatus.textContent = String(error.message).replace(/^Error invoking remote method '[^']+': Error: /, "");
        this.root.querySelector(".market-news-preferences").open = true;
      } finally {
        if (operation === "test") this.testing = false;
        control.disabled = operation === "test" && !this.preferences.notifications;
        this.paintPreferences();
      }
    }
  };

  // renderer.js
  var import_market_symbols6 = __toESM(require_market_symbols());

  // renderer-modules/feedback-form.js
  function createFeedbackForm({ submit, context, open }) {
    const dialog = document.getElementById("feedback-dialog");
    const form = document.getElementById("feedback-form");
    const status = document.getElementById("feedback-status");
    const send = document.getElementById("feedback-send");
    const message = document.getElementById("feedback-message");
    const success = document.getElementById("feedback-success");
    const fields2 = [...form.querySelectorAll("input, textarea, select")];
    let busy = false;
    let clientId;
    const resetClientId = () => {
      if (!busy) clientId = void 0;
    };
    form.addEventListener("input", resetClientId);
    form.addEventListener("change", resetClientId);
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (busy || !form.reportValidity()) return;
      if (Array.from(message.value.trim()).length < 5) {
        status.textContent = "\u8BF7\u81F3\u5C11\u586B\u5199 5 \u4E2A\u5B57";
        message.focus();
        return;
      }
      if (!clientId) {
        const bytes = crypto.getRandomValues(new Uint8Array(16));
        bytes[6] = bytes[6] & 15 | 64;
        bytes[8] = bytes[8] & 63 | 128;
        const hex2 = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
        clientId = [hex2.slice(0, 8), hex2.slice(8, 12), hex2.slice(12, 16), hex2.slice(16, 20), hex2.slice(20)].join("-");
      }
      const value = {
        kind: document.getElementById("feedback-kind").value,
        message: message.value.trim(),
        contact: document.getElementById("feedback-contact").value.trim(),
        clientId
      };
      busy = true;
      send.disabled = true;
      send.textContent = "\u6B63\u5728\u63D0\u4EA4\u2026";
      form.setAttribute("aria-busy", "true");
      fields2.forEach((field) => field.disabled = true);
      status.textContent = "";
      try {
        await submit(value);
        form.hidden = true;
        success.hidden = false;
        if (dialog.open) document.getElementById("feedback-done").focus();
        form.reset();
        clientId = void 0;
      } catch (error) {
        status.textContent = (error.message || "\u63D0\u4EA4\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5").replace(/^Error invoking remote method '[^']+': Error: /, "");
      } finally {
        busy = false;
        send.disabled = false;
        send.textContent = "\u63D0\u4EA4\u53CD\u9988";
        form.setAttribute("aria-busy", "false");
        fields2.forEach((field) => field.disabled = false);
      }
    });
    document.getElementById("feedback-done").onclick = () => dialog.close();
    return () => {
      document.getElementById("feedback-context").textContent = "\u968F\u53CD\u9988\u9644\u4E0A \u725B\u6765\u76EF\u76D8 " + context();
      if (!busy && form.hidden) {
        form.hidden = false;
        success.hidden = true;
        status.textContent = "";
      }
      open();
      if (!busy) message.focus();
    };
  }

  // renderer-modules/orderbook-panel.js
  var fields = {
    quantity: "\u6BCF\u817F\u6570\u91CF\uFF08\u80A1\uFF09",
    lotSize: "\u6BCF\u624B\u80A1\u6570",
    edgeBp: "\u8D77\u59CB\u51C0\u4EF7\u5DEE\uFF08bp\uFF09",
    maxSkewMs: "\u53CC\u573A\u6240\u6700\u5927\u65F6\u5DEE\uFF08ms\uFF09",
    imbalance: "\u76D8\u53E3\u5931\u8861\u9608\u503C\uFF08%\uFF09",
    spreadBp: "\u6700\u5927\u4E70\u5356\u4EF7\u5DEE\uFF08bp\uFF09",
    buyFeeBp: "\u4E70\u5165\u8D39\u7387\uFF08bp\uFF09",
    sellFeeBp: "\u5356\u51FA\u8D39\u7387\uFF08bp\uFF09",
    minFee: "\u6BCF\u817F\u6700\u4F4E\u8D39\u7528",
    slipBp: "\u6BCF\u817F\u4E0D\u5229\u6ED1\u70B9\uFF08bp\uFF09",
    latencyMs: "\u6A21\u62DF\u5EF6\u8FDF\uFF08ms\uFF09",
    maxAgeMs: "\u76D8\u53E3\u6700\u5927\u5E74\u9F84\uFF08ms\uFF09",
    cooldownMs: "\u4FE1\u53F7\u51B7\u5374\uFF08ms\uFF09",
    cash: "\u6BCF\u573A\u6240\u521D\u59CB\u73B0\u91D1",
    inventoryA: "\u573A\u6240 A \u53EF\u5356\uFF08\u80A1\uFF09",
    inventoryB: "\u573A\u6240 B \u53EF\u5356\uFF08\u80A1\uFF09"
  };
  var formatNumber = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 6 });
  var formatAmount = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 2 });
  var formatTime = new Intl.DateTimeFormat("zh-CN", { hour: "2-digit", minute: "2-digit", second: "2-digit", fractionalSecondDigits: 3, hourCycle: "h23" });
  var statusLabel = { filled: "\u5DF2\u6210\u4EA4", unpaired: "\u5355\u817F\u672A\u914D\u5BF9", cancelled: "\u5DF2\u53D6\u6D88" };
  var sideLabel = { buy: "\u4E70\u5165", sell: "\u5356\u51FA" };
  var number = (value) => formatNumber.format(value);
  var amount = (value) => formatAmount.format(value);
  function mountOrderbookPanel(view, { api: api2, toast: toast2, selected, statusChanged }) {
    const get = (name) => view.querySelector("#ob-" + name);
    const source = get("source"), strategy = get("strategy"), form = get("setup");
    const inputs = Object.fromEntries(Object.entries(fields).map(([key, label]) => {
      const input = element("input");
      input.type = "number";
      input.required = true;
      input.name = key;
      const field = element("label", label);
      field.append(input);
      get("parameters").append(field);
      return [key, input];
    }));
    let viewState, timer, readingGeneration, lastHistory;
    let generation = 0, busy = false, visible = false, needsStatus = true;
    function showFields() {
      const usingSnapshot = source.value === "snapshot";
      const usingStream = source.value === "stream";
      strategy.options[0].disabled = usingSnapshot;
      if (usingSnapshot) strategy.value = "sweep";
      const paired = strategy.value === "spread";
      for (const [name, show2] of [["snapshot-fields", usingSnapshot], ["stream-fields", usingStream]]) {
        get(name).hidden = !show2;
        get(name).disabled = !show2;
      }
      if (usingSnapshot && !get("watch").value) get("watch").value = selected() || "";
      get("second-venue").hidden = !paired;
      get("venue-b").disabled = !paired;
      for (const [keys, enabled] of [[["edgeBp", "inventoryB", "maxSkewMs"], paired], [["imbalance", "spreadBp"], !paired]]) {
        for (const key of keys) {
          inputs[key].parentElement.hidden = !enabled;
          inputs[key].disabled = !enabled;
        }
      }
    }
    function enableControls() {
      const running = viewState?.running;
      for (const name of ["install", "uninstall", "start", "stop", "export"]) get(name).disabled = busy;
      get("fields").disabled = busy || running;
      get("uninstall").disabled = busy || running;
      get("start").hidden = Boolean(running);
      get("stop").hidden = !running;
    }
    function show(next) {
      const previous = viewState;
      viewState = next;
      statusChanged?.(next);
      needsStatus = false;
      const installed = Boolean(next.version);
      if (installed && next.version !== previous?.version) {
        for (const [key, input] of Object.entries(inputs)) {
          const [min, max, step] = next.limits[key];
          input.min = min;
          input.max = max;
          input.step = step === 1 ? "1" : "any";
          input.value = next.defaults[key];
        }
        showFields();
      }
      get("install").hidden = installed;
      get("uninstall").hidden = !installed;
      get("empty").hidden = installed;
      form.hidden = !installed;
      get("results").hidden = !next.trial;
      const status = [installed ? "\u5DF2\u5B89\u88C5 " + next.version : "\u672A\u5B89\u88C5", next.status].filter(Boolean).join(" \xB7 ");
      if (get("status").textContent !== status) get("status").textContent = status;
      enableControls();
      if (!next.trial) return;
      const { trial } = next;
      const { currency: currency3, stats, history, signal } = trial;
      get("note").textContent = trial.symbol + " \xB7 " + trial.note;
      get("note").classList.toggle("orderbook-warning", trial.paused);
      get("signal").hidden = !signal;
      if (signal) {
        const legs = signal.legs.map((leg) => leg.venue + " " + sideLabel[leg.side]);
        const edge = signal.edgeBp === null ? "" : " \xB7 \u9884\u4F30\u51C0\u5DEE " + amount(signal.edgeBp) + " bp";
        get("signal").textContent = "\u6700\u8FD1\u4FE1\u53F7 " + formatTime.format(signal.at) + " \xB7 " + legs.join(" / ") + edge;
      }
      const metrics = [
        ["\u6709\u6548\u76D8\u53E3", number(stats.received)],
        ["\u88AB\u62D2\u76D8\u53E3", number(stats.rejected)],
        ["\u4FE1\u53F7", number(stats.signals)],
        ["\u6A21\u62DF\u6210\u4EA4 / \u53D6\u6D88\u817F\u6570", number(stats.fills) + " / " + number(stats.cancelled)]
      ];
      if (trial.strategy === "spread") metrics.push(["\u5DF2\u914D\u5BF9\u51C0\u5DEE\u989D", amount(stats.pairedNet) + " " + currency3], ["\u672A\u914D\u5BF9\u4FE1\u53F7", number(stats.unpaired)]);
      get("metrics").replaceChildren(...metrics.map(([key, value]) => {
        const item = element("div");
        item.append(element("dt", key), element("dd", value));
        return item;
      }));
      get("books").replaceChildren(...trial.accounts.map((account) => {
        const book = trial.books.find((item) => item.venue === account.venue);
        const article = element("article");
        article.append(element("h3", account.venue));
        if (book) {
          article.append(
            element("p", "\u4E70\u4E00 " + number(book.bid.price) + " \xD7 " + number(book.bid.size) + "\u3000\u5356\u4E00 " + number(book.ask.price) + " \xD7 " + number(book.ask.size)),
            element("p", "\u76D8\u53E3\u5E74\u9F84 " + number(book.ageMs) + " ms \xB7 \u63A5\u6536\u5EF6\u8FDF " + number(book.delayMs) + " ms", book.ageMs > trial.settings.maxAgeMs ? "orderbook-warning" : "muted"),
            element("p", "\u5931\u8861 " + amount(book.imbalance) + "% \xB7 \u4E70\u5356\u4EF7\u5DEE " + amount(book.spreadBp) + " bp", "muted")
          );
        } else article.append(element("p", "\u7B49\u5F85\u6709\u6548\u76D8\u53E3", "muted"));
        article.append(element("p", "\u73B0\u91D1 " + amount(account.cash) + " " + currency3 + " \xB7 \u6301\u6709 " + number(account.quantity) + " \u80A1 \xB7 \u53EF\u5356 " + number(account.sellable) + " \u80A1", "muted"));
        return article;
      }));
      const historyKey = [next.sequence, history[0]?.id, history.length].join("/");
      if (historyKey === lastHistory) return;
      lastHistory = historyKey;
      get("no-trades").hidden = history.length > 0;
      get("rows").replaceChildren(...history.slice(0, 12).map((record) => {
        const row = element("tr");
        const legs = element("td", "", "orderbook-legs");
        for (const leg of record.legs) {
          const action2 = leg.venue + " " + sideLabel[leg.side] + " " + number(leg.quantity) + " \u80A1";
          const result = leg.status === "filled" ? "\u6210\u4EA4 " + number(leg.price) + " \xB7 \u8D39\u7528 " + amount(leg.fee) : leg.reason;
          legs.append(element("span", action2 + " \xB7 " + result));
        }
        row.append(
          element("td", formatTime.format(record.at)),
          element("td", statusLabel[record.status], record.status === "unpaired" ? "orderbook-warning" : ""),
          legs,
          element("td", record.net === null ? "\u2014" : amount(record.net) + " " + currency3)
        );
        return row;
      }));
    }
    async function refresh() {
      if (!visible || busy || readingGeneration === generation) return;
      const epoch = generation;
      readingGeneration = epoch;
      try {
        const next = await api2.orderbook("status");
        if (epoch === generation && !busy) show(next);
      } catch (error) {
        if (epoch === generation) get("status").textContent = "\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6\u63D2\u4EF6\u72B6\u6001";
      } finally {
        if (readingGeneration === epoch) readingGeneration = void 0;
      }
    }
    async function action(operation, input) {
      if (busy) return;
      busy = true;
      generation++;
      enableControls();
      try {
        show(await api2.orderbook(operation, input));
      } catch (error) {
        toast2(error.message);
      } finally {
        busy = false;
        enableControls();
      }
    }
    source.onchange = showFields;
    strategy.onchange = showFields;
    get("install").onclick = () => action("install");
    get("uninstall").onclick = () => action("uninstall");
    get("export").onclick = () => action("export");
    get("stop").onclick = () => action("stop");
    form.onsubmit = (event) => {
      event.preventDefault();
      void action("start", {
        source: source.value,
        strategy: strategy.value,
        symbol: source.value === "snapshot" ? get("watch").value : get("symbol").value,
        currency: get("currency").value.trim().toUpperCase(),
        venueA: get("venue-a").value,
        venueB: get("venue-b").value,
        url: get("url").value,
        settings: Object.fromEntries(Object.entries(inputs).map(([key, input]) => [key, input.disabled ? viewState.defaults[key] : input.valueAsNumber]))
      });
    };
    showFields();
    return (active) => {
      if (active === visible) return;
      visible = active;
      clearInterval(timer);
      generation++;
      if (active) {
        needsStatus = true;
        void refresh();
        timer = setInterval(() => {
          if (needsStatus || viewState?.running) void refresh();
        }, 350);
      }
    };
  }

  // renderer-modules/desktop-plugins.js
  var import_market_symbols4 = __toESM(require_market_symbols());
  var import_quote_time3 = __toESM(require_quote_time());
  var { displaySymbol: displaySymbol2, marketForSymbol: marketForSymbol2 } = import_market_symbols4.default;
  var { marketClock: marketClock2 } = import_quote_time3.default;
  var marketNames = { cn: "A \u80A1", hk: "\u6E2F\u80A1", us: "\u7F8E\u80A1" };
  var currency2 = { cn: "CNY", hk: "HKD", us: "USD" };
  var sessionLabels = { pre: "\u76D8\u524D", regular: "\u5E38\u89C4\u4EA4\u6613", post: "\u76D8\u540E" };
  var clockPrecision = { minute: {}, second: { second: "2-digit" }, millisecond: { second: "2-digit", fractionalSecondDigits: 3 } };
  var MAX_SAMPLES = 60;
  var PLAY_INTERVAL = 600;
  var clockFormats = /* @__PURE__ */ new Map();
  function selectField(id, label, options = []) {
    const wrapper = element("label", "", "dp-field");
    const input = element("select");
    input.id = id;
    wrapper.htmlFor = id;
    wrapper.append(element("span", label), input);
    for (const [value, title] of options) input.add(new Option(title, value));
    return { wrapper, input };
  }
  function playbackButton(id, label) {
    const action = element("button", label, "secondary dp-button");
    action.id = id;
    action.type = "button";
    return action;
  }
  function panelHeading(id, title, controls) {
    const heading2 = element("header", "", "dp-heading");
    const label = element("h2", title);
    label.id = id;
    heading2.append(label, controls);
    return heading2;
  }
  function priceTime(at, zone, precision = "millisecond") {
    const level = Object.hasOwn(clockPrecision, precision) ? precision : "millisecond";
    const key = `${zone}/${level}`;
    if (!clockFormats.has(key)) {
      clockFormats.set(key, new Intl.DateTimeFormat("zh-CN", {
        timeZone: zone,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
        ...clockPrecision[level]
      }));
    }
    return clockFormats.get(key).format(at);
  }
  function priceAxis(samples) {
    const values = samples.map((sample) => sample.price);
    const minimum = Math.min(...values), maximum = Math.max(...values);
    const padding = minimum === maximum ? maximum * 1e-3 : Math.max(0, maximum * 1e-12 - (maximum - minimum));
    const low = Math.max(0, minimum - padding), high = maximum + padding;
    const stepTarget = (high - low) / 4;
    const exponent = Math.floor(Math.log10(stepTarget));
    const unit = 10 ** exponent;
    const factor = [1, 2, 2.5, 5, 10].find((candidate) => candidate >= stepTarget / unit) || 10;
    const step = factor * unit;
    if (!Number.isFinite(step) || step <= 0 || !Number.isFinite(high + step)) {
      return { low: minimum, high: maximum, ticks: [.../* @__PURE__ */ new Set([minimum, maximum])], digits: 11 };
    }
    const first = Math.floor(low / step), last = Math.ceil(high / step);
    const ticks = Array.from({ length: last - first + 1 }, (_2, index) => (first + index) * step);
    const digits = Math.max(0, -exponent + (factor === 2.5 ? 1 : factor === 10 ? -1 : 0));
    return { low: ticks[0], high: ticks.at(-1), ticks, digits };
  }
  function chartPrice(value, code, digits, axis = false) {
    const precision = Math.max(code.startsWith("rt_hk") ? 3 : 2, digits);
    if (precision > 10 && value) {
      const magnitude = Math.floor(Math.log10(Math.abs(value)));
      return value.toExponential(Math.min(14, Math.max(2, precision + magnitude)));
    }
    return !axis && precision <= 4 ? marketPrice(value, code) : fmt(value, precision);
  }
  function recordedSession(sample, clock) {
    const boundary = sample.at % 6e4 === 0 && clock.phase !== "weekend";
    if (clock.market === "us") {
      if (Object.hasOwn(sessionLabels, clock.phase)) {
        return Object.hasOwn(sessionLabels, sample.session) ? sample.session : clock.phase;
      }
      return boundary && clock.minuteOfDay === 1200 && sample.session === "post" ? "post" : "";
    }
    const regularCloses = clock.market === "hk" ? [720, 960] : [690, 900];
    return clock.phase === "regular" || boundary && regularCloses.includes(clock.minuteOfDay) ? "regular" : "";
  }
  function latestSession(code, raw) {
    let session2;
    const samples = [];
    for (const sample of raw.slice(-MAX_SAMPLES).reverse()) {
      if (!Number.isSafeInteger(sample?.at) || sample.at <= 0 || sample.at > 864e13 || !Number.isFinite(sample?.price) || sample.price <= 0) continue;
      const clock = marketClock2(code, sample.at);
      const phase = recordedSession(sample, clock);
      if (!phase) continue;
      const key = [clock.dateKey, phase, clock.market !== "us" && clock.minuteOfDay >= 780].join("/");
      if (session2 && session2.key !== key) break;
      const previous = samples.at(-1);
      if (sample.at === previous?.at && sample.price === previous.price) continue;
      session2 ||= { key, date: clock.dateKey, phase, zone: clock.zone };
      samples.push(sample);
    }
    return { session: session2, samples: samples.reverse(), axis: samples.length ? priceAxis(samples) : null };
  }
  function drawTimeTicks(context, points, bounds, zone, millisecondLabels) {
    const times = Array.from(new Map(points.map((point) => [point.at, point])).values());
    const candidates = [times[0], times.at(-1)];
    for (const fraction of [0.25, 0.5, 0.75]) {
      const x3 = bounds.left + (bounds.right - bounds.left) * fraction;
      candidates.push(times.reduce((best, point) => Math.abs(point.x - x3) < Math.abs(best.x - x3) ? point : best));
    }
    const placed = [];
    for (const point of new Set(candidates)) {
      const precision = point.timePrecision || "millisecond";
      const label = priceTime(point.at, zone, !millisecondLabels && precision === "millisecond" ? "second" : precision);
      const width = context.measureText(label).width;
      const start = Math.max(bounds.left, Math.min(bounds.right - width, point.x - width / 2));
      if (width > bounds.right - bounds.left || placed.some((mark) => start < mark.end + 10 && start + width > mark.start - 10)) continue;
      placed.push({ start, end: start + width });
      context.fillText(label, start, bounds.bottom + 17);
      context.beginPath();
      context.moveTo(point.x, bounds.bottom);
      context.lineTo(point.x, bounds.bottom + 5);
      context.stroke();
    }
  }
  function drawReplay(canvas, frame, cursor, code) {
    const { samples, session: session2, axis } = frame;
    const context = canvas.getContext("2d");
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!context || width <= 0 || height <= 0) return null;
    const step = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(width * step)) canvas.width = Math.round(width * step);
    if (canvas.height !== Math.round(height * step)) canvas.height = Math.round(height * step);
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    context.clearRect(0, 0, width, height);
    const style = getComputedStyle(canvas);
    const color = (name) => style.getPropertyValue(name).trim();
    context.font = `11px ${style.fontFamily}`;
    const prices = axis.ticks.map((tick) => chartPrice(tick, code, axis.digits, true));
    const bounds = {
      left: Math.ceil(Math.max(...prices.map((label) => context.measureText(label).width))) + 18,
      right: width - 13,
      top: 13,
      bottom: height - 26
    };
    if (bounds.right <= bounds.left) return null;
    const yAt = (price) => axis.low === axis.high ? (bounds.top + bounds.bottom) / 2 : bounds.bottom - (price - axis.low) / (axis.high - axis.low) * (bounds.bottom - bounds.top);
    const firstAt = samples[0].at;
    const span = samples.at(-1).at - firstAt;
    const points = samples.map((sample) => ({
      ...sample,
      x: span ? bounds.left + (sample.at - firstAt) / span * (bounds.right - bounds.left) : (bounds.left + bounds.right) / 2,
      y: yAt(sample.price)
    }));
    context.strokeStyle = color("--line");
    context.fillStyle = color("--muted");
    context.lineWidth = 1;
    context.textAlign = "right";
    context.textBaseline = "middle";
    context.beginPath();
    axis.ticks.forEach((price, index) => {
      const y3 = yAt(price);
      context.moveTo(bounds.left, y3);
      context.lineTo(bounds.right, y3);
      context.fillText(prices[index], bounds.left - 8, y3);
    });
    context.stroke();
    context.textAlign = "left";
    drawTimeTicks(context, points, bounds, session2.zone, span < 2e4);
    context.strokeStyle = color("--blue");
    context.lineWidth = 2;
    context.lineJoin = "round";
    context.beginPath();
    context.moveTo(points[0].x, points[0].y);
    for (const next of points.slice(1)) context.lineTo(next.x, next.y);
    context.stroke();
    const point = points[cursor];
    context.strokeStyle = color("--muted");
    context.lineWidth = 1;
    context.setLineDash([3, 4]);
    context.beginPath();
    context.moveTo(point.x, bounds.top);
    context.lineTo(point.x, bounds.bottom);
    context.stroke();
    context.setLineDash([]);
    context.fillStyle = color("--blue");
    context.beginPath();
    context.arc(point.x, point.y, 4.5, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = color("--surface");
    context.lineWidth = 2;
    context.stroke();
    return { points, bounds };
  }
  function mountDesktopPlugins(root, { select }) {
    const heatmap = element("section", "", "card dp-panel");
    heatmap.dataset.pluginPanel = "heatmap";
    heatmap.setAttribute("aria-labelledby", "dp-heatmap-title");
    const market = selectField("dp-heatmap-market", "\u5E02\u573A", [["all", "\u5168\u90E8\u5E02\u573A"], ...Object.entries(marketNames)]);
    const sorting = selectField("dp-heatmap-sort", "\u6392\u5E8F", [
      ["descending", "\u6DA8\u5E45\u4F18\u5148"],
      ["ascending", "\u8DCC\u5E45\u4F18\u5148"],
      ["magnitude", "\u6309\u6CE2\u52A8\u5E45\u5EA6"],
      ["watchlist", "\u81EA\u9009\u987A\u5E8F"]
    ]);
    const heatControls = element("div", "", "dp-controls");
    heatControls.append(market.wrapper, sorting.wrapper);
    const heatSummary = element("p", "", "dp-context muted");
    const heatHeader = element("div", "", "dp-heat-header dp-heat-grid");
    const heatScale = element("span");
    heatHeader.append(element("span", "\u6807\u7684"), heatScale, element("span", "\u6DA8\u8DCC\u5E45"));
    const heatRows = element("ul", "", "dp-heat-rows");
    const heatEmpty = element("p", "\u5F53\u524D\u5E02\u573A\u6682\u65E0\u81EA\u9009\u6807\u7684\u3002", "dp-empty muted");
    heatmap.append(panelHeading("dp-heatmap-title", "\u81EA\u9009\u70ED\u56FE", heatControls), heatSummary, heatHeader, heatRows, heatEmpty);
    const replay = element("section", "", "card dp-panel");
    replay.dataset.pluginPanel = "replay";
    replay.setAttribute("aria-labelledby", "dp-replay-title");
    const symbol = selectField("dp-replay-symbol", "\u6807\u7684");
    const replayControls = element("div", "", "dp-controls");
    replayControls.append(symbol.wrapper);
    const replayBody = element("div", "", "dp-replay-body");
    const reading = element("div", "", "dp-replay-reading");
    const readingPrice = element("strong", "", "dp-reading-price");
    readingPrice.id = "dp-replay-price";
    const readingTime = element("time", "", "dp-reading-time muted");
    const readingContext = element("p", "", "dp-context muted");
    reading.append(readingPrice, readingTime, readingContext);
    const chart = element("div", "", "dp-replay-chart");
    const canvas = element("canvas", "", "dp-replay-canvas");
    canvas.id = "dp-replay-chart";
    canvas.title = "\u70B9\u51FB\u5B9A\u4F4D\u62A5\u4EF7\u6837\u672C";
    canvas.setAttribute("aria-hidden", "true");
    const tooltip = element("div", "", "dp-chart-tooltip");
    tooltip.hidden = true;
    tooltip.setAttribute("aria-hidden", "true");
    const tooltipPrice = element("strong"), tooltipTime = element("span", "", "muted");
    tooltip.append(tooltipPrice, tooltipTime);
    chart.append(canvas, tooltip);
    const timeline = element("div", "", "dp-replay-timeline");
    const play = playbackButton("dp-replay-play", "\u64AD\u653E");
    const latest = playbackButton("dp-replay-latest", "\u6700\u65B0\u6837\u672C");
    const slider = element("input", "", "dp-slider");
    slider.id = "dp-replay-progress";
    slider.type = "range";
    slider.min = "0";
    slider.step = "1";
    slider.setAttribute("aria-label", "\u56DE\u653E\u8FDB\u5EA6");
    const sampleCount = element("span", "", "dp-sample-count muted");
    timeline.append(play, slider, sampleCount, latest);
    replayBody.append(reading, chart, timeline);
    const replayEmpty = element("p", "", "dp-empty muted");
    replay.append(panelHeading("dp-replay-title", "\u62A5\u4EF7\u56DE\u653E", replayControls), replayBody, replayEmpty);
    root.replaceChildren(heatmap, replay);
    let data2, active = null;
    let rowsByCode = /* @__PURE__ */ new Map(), heatOrder = "";
    let code = "", symbolOptions = "";
    let sourceSamples = [], frame = { session: null, samples: [] };
    let frozen = false, cursor = 0, timer = null;
    let chartFrame, chartCursor, chartKey, plot, pointer;
    const stocks = () => data2?.state?.stocks || [];
    function makeHeatRow(stockCode) {
      const row = element("li");
      const button2 = element("button", "", "dp-heat-grid dp-heat-row");
      button2.type = "button";
      button2.dataset.heatStock = stockCode;
      button2.onclick = () => select(stockCode);
      const heading2 = element("span", "", "dp-stock");
      const name = element("strong");
      const metadata = element("span", "", "dp-stock-meta");
      const symbolLabel = element("small", displaySymbol2(stockCode), "muted");
      const delayed = element("small", "\u884C\u60C5\u5EF6\u8FDF", "dp-stock-delayed");
      metadata.append(symbolLabel, delayed);
      heading2.append(name, metadata);
      const track = element("span", "", "dp-change-track");
      track.setAttribute("aria-hidden", "true");
      const bar = element("span", "", "dp-change-bar");
      track.append(bar);
      const change = element("span", "", "dp-change-value");
      button2.append(heading2, track, change);
      row.append(button2);
      return { row, button: button2, name, delayed, bar, change };
    }
    function renderHeatmap() {
      const watched = stocks();
      const now = Date.now();
      const interval = data2?.state?.settings?.interval;
      const rows = watched.filter((stock) => market.input.value === "all" || marketForSymbol2(stock.code) === market.input.value).map((stock) => {
        const entry = data2?.quotes?.[stock.code];
        const health = entry?.quote ? quoteHealth(entry, interval, now) : null;
        return { stock, change: entry?.quote?.changePct, delay: health?.warning ? health.message : "" };
      });
      if (sorting.input.value !== "watchlist") {
        const order2 = sorting.input.value;
        const key = (value) => order2 === "magnitude" ? -Math.abs(value) : order2 === "ascending" ? value : -value;
        rows.sort((a, b2) => (Number.isFinite(a.change) ? key(a.change) : Infinity) - (Number.isFinite(b2.change) ? key(b2.change) : Infinity));
      }
      const available = rows.filter((row) => Number.isFinite(row.change));
      const scale = Math.max(1, ...available.map((row) => Math.ceil(Math.abs(row.change) * 10) / 10));
      const delayed = rows.filter((row) => row.delay).length;
      setText(heatSummary, `${rows.length} \u53EA\u81EA\u9009 \xB7 ${available.length} \u53EA\u6709\u6DA8\u8DCC\u5E45` + (delayed ? ` \xB7 ${delayed} \u53EA\u884C\u60C5\u5EF6\u8FDF` : ""));
      setText(heatScale, `\u8DCC / \u6DA8 \xB7 \xB1${fmt(scale, 1)}%`);
      heatEmpty.hidden = rows.length > 0;
      heatHeader.hidden = rows.length === 0;
      const next = /* @__PURE__ */ new Map();
      for (const { stock, change, delay } of rows) {
        const row = rowsByCode.get(stock.code) || makeHeatRow(stock.code);
        const movement = tone(change);
        row.bar.className = `dp-change-bar ${movement}`;
        row.bar.style.setProperty("--dp-change-width", `${Number.isFinite(change) ? Math.abs(change) / scale * 50 : 0}%`);
        setText(row.name, stock.name || displaySymbol2(stock.code));
        row.delayed.hidden = !delay;
        row.delayed.title = delay;
        row.button.classList.toggle("dp-stale", Boolean(delay));
        setText(row.change, Number.isFinite(change) ? signed(change) + "%" : "\u2014");
        row.change.className = `dp-change-value ${movement}`;
        if (stock.code === data2?.state?.selected) row.button.setAttribute("aria-current", "true");
        else row.button.removeAttribute("aria-current");
        next.set(stock.code, row);
      }
      rowsByCode = next;
      const order = [...next.keys()].join(",");
      if (order !== heatOrder) {
        const focused = heatRows.contains(document.activeElement) ? document.activeElement : null;
        heatRows.replaceChildren(...Array.from(next.values(), (row) => row.row));
        if (heatRows.contains(focused)) focused.focus({ preventScroll: true });
        heatOrder = order;
      }
    }
    function pause() {
      clearTimeout(timer);
      timer = null;
      setText(play, "\u64AD\u653E");
    }
    function setSymbol(next) {
      pause();
      hideTooltip();
      code = next;
      sourceSamples = [];
      frame = { session: null, samples: [] };
      frozen = false;
      cursor = 0;
    }
    function hideTooltip() {
      pointer = null;
      tooltip.hidden = true;
    }
    function nearestPoint(position2) {
      if (!plot || position2.x < plot.bounds.left - 4 || position2.x > plot.bounds.right + 4 || position2.y < plot.bounds.top - 4 || position2.y > plot.bounds.bottom + 4) return -1;
      let selected = -1, bestX = Infinity, bestY = Infinity;
      plot.points.forEach((point, index) => {
        const x3 = Math.abs(point.x - position2.x), y3 = Math.abs(point.y - position2.y);
        if (x3 < bestX || x3 === bestX && y3 < bestY) {
          selected = index;
          bestX = x3;
          bestY = y3;
        }
      });
      return selected;
    }
    function renderTooltip() {
      const index = pointer ? nearestPoint(pointer) : -1;
      if (index < 0) {
        tooltip.hidden = true;
        return;
      }
      const point = plot.points[index];
      setText(tooltipPrice, chartPrice(point.price, code, frame.axis.digits));
      const time2 = priceTime(point.at, frame.session.zone, point.timePrecision);
      setText(tooltipTime, (point.receivedTime ? "\u672C\u673A\u63A5\u6536 " : "") + time2);
      tooltip.hidden = false;
      const x3 = Math.max(5, Math.min(canvas.clientWidth - tooltip.offsetWidth - 5, point.x + 10));
      const above = point.y - tooltip.offsetHeight - 9;
      tooltip.style.left = x3 + "px";
      tooltip.style.top = (above > 4 ? above : point.y + 9) + "px";
    }
    function renderChart() {
      if (active !== "replay" || !frame.samples.length) return;
      const key = [
        data2?.state?.settings?.theme,
        data2?.dark,
        data2?.accent,
        canvas.clientWidth,
        canvas.clientHeight,
        window.devicePixelRatio
      ].join("/");
      if (chartFrame === frame && chartCursor === cursor && chartKey === key) return;
      plot = drawReplay(canvas, frame, cursor, code);
      chartFrame = frame;
      chartCursor = cursor;
      chartKey = key;
      renderTooltip();
    }
    const chartSize = new ResizeObserver(renderChart);
    function renderReplay() {
      const watched = stocks();
      const choices = JSON.stringify(watched.map((stock) => [stock.code, stock.name]));
      if (choices !== symbolOptions) {
        symbol.input.replaceChildren(...watched.map((stock) => new Option(`${stock.name || displaySymbol2(stock.code)} \xB7 ${displaySymbol2(stock.code)}`, stock.code)));
        symbolOptions = choices;
      }
      if (!watched.some((stock) => stock.code === code)) {
        setSymbol(watched.find((stock) => stock.code === data2?.state?.selected)?.code || watched[0]?.code || "");
      }
      symbol.input.disabled = !code;
      symbol.input.value = code;
      const latestSamples = data2?.histories?.[code] || [];
      if (!frozen && (sourceSamples.length !== latestSamples.length || !sourceSamples.every((sample2, index) => {
        const item = latestSamples[index];
        return sample2?.at === item?.at && sample2?.price === item?.price && sample2?.timePrecision === item?.timePrecision && sample2?.receivedTime === item?.receivedTime && sample2?.session === item?.session;
      }))) {
        sourceSamples = latestSamples;
        frame = latestSession(code, latestSamples);
        cursor = Math.max(0, frame.samples.length - 1);
      }
      const { session: session2, samples } = frame;
      const sample = samples[cursor];
      const available = samples.length >= 2;
      replayBody.hidden = !sample;
      replayEmpty.hidden = available;
      setText(replayEmpty, !code ? "\u6DFB\u52A0\u81EA\u9009\u6807\u7684\u540E\u53EF\u56DE\u653E\u62A5\u4EF7\u3002" : sample ? "\u540C\u4E00\u4EA4\u6613\u65F6\u6BB5\u79EF\u7D2F\u81F3\u5C11\u4E24\u6761\u62A5\u4EF7\u540E\u53EF\u64AD\u653E\u3002" : "\u672C\u6B21\u8FD0\u884C\u8FD8\u6CA1\u6709\u91C7\u96C6\u5230\u4EA4\u6613\u65F6\u6BB5\u62A5\u4EF7\u3002");
      play.disabled = !available;
      latest.disabled = !frozen;
      slider.disabled = !available;
      if (!sample) return;
      slider.max = String(samples.length - 1);
      slider.value = String(cursor);
      const clock = priceTime(sample.at, session2.zone, sample.timePrecision);
      const position2 = `${cursor + 1} / ${samples.length}`;
      slider.setAttribute("aria-valuetext", position2 + " \xB7 " + clock);
      setText(sampleCount, position2);
      setText(readingPrice, `${chartPrice(sample.price, code, frame.axis.digits)} ${currency2[marketForSymbol2(code)]}`);
      setText(readingTime, (sample.receivedTime ? "\u672C\u673A\u63A5\u6536 " : "") + clock + (session2.zone === "America/New_York" ? " \u7F8E\u4E1C" : " UTC+8"));
      readingTime.dateTime = new Date(sample.at).toISOString();
      setText(readingContext, `${session2.date} \xB7 ${sessionLabels[session2.phase]} \xB7 \u672C\u6B21\u8FD0\u884C\u91C7\u96C6`);
      renderChart();
    }
    function advance() {
      cursor++;
      if (cursor >= frame.samples.length - 1) pause();
      else timer = setTimeout(advance, PLAY_INTERVAL);
      renderReplay();
    }
    market.input.onchange = renderHeatmap;
    sorting.input.onchange = renderHeatmap;
    symbol.input.onchange = () => {
      setSymbol(symbol.input.value);
      renderReplay();
    };
    function seek(index) {
      if (!Number.isInteger(index) || index < 0 || index >= frame.samples.length) return;
      pause();
      frozen = true;
      cursor = index;
      renderReplay();
    }
    const canvasPoint = (event) => {
      const rectangle = canvas.getBoundingClientRect();
      return { x: event.clientX - rectangle.left, y: event.clientY - rectangle.top };
    };
    canvas.onpointermove = (event) => {
      pointer = canvasPoint(event);
      renderTooltip();
    };
    canvas.onpointerleave = hideTooltip;
    canvas.onclick = (event) => seek(nearestPoint(canvasPoint(event)));
    slider.oninput = () => seek(slider.valueAsNumber);
    latest.onclick = () => {
      pause();
      frozen = false;
      cursor = frame.samples.length - 1;
      renderReplay();
    };
    play.title = "\u4F9D\u6B21\u64AD\u653E\u6837\u672C";
    play.onclick = () => {
      if (timer !== null) {
        pause();
      } else if (frame.samples.length >= 2) {
        frozen = true;
        if (cursor === frame.samples.length - 1) cursor = 0;
        timer = setTimeout(advance, PLAY_INTERVAL);
        setText(play, "\u6682\u505C");
      }
      renderReplay();
    };
    function render2() {
      if (active === "heatmap") renderHeatmap();
      else if (active === "replay") renderReplay();
    }
    heatmap.hidden = replay.hidden = root.hidden = true;
    return {
      update(snapshot) {
        data2 = snapshot;
        if (snapshot?.suspended && timer !== null) pause();
        render2();
      },
      setActive(panel) {
        if (panel === active) return;
        pause();
        hideTooltip();
        chartSize.disconnect();
        active = panel;
        heatmap.hidden = panel !== "heatmap";
        replay.hidden = panel !== "replay";
        root.hidden = heatmap.hidden && replay.hidden;
        if (panel === "replay") chartSize.observe(canvas);
        render2();
      }
    };
  }

  // renderer-modules/plugin-workshop.js
  var plugins = [
    { id: "pro-market", name: "\u4E13\u4E1A\u770B\u76D8\u5DE5\u4F5C\u53F0", category: "\u884C\u60C5\u5206\u6790", description: "\u8054\u52A8\u56FE\u8868\u3001\u76D8\u53E3\u3001\u884C\u60C5\u4E8B\u4EF6\u548C\u62A5\u4EF7\u56DE\u653E\u3002" },
    { id: "heatmap", name: "\u81EA\u9009\u70ED\u56FE", category: "\u884C\u60C5\u5206\u6790", description: "\u6309\u5E02\u573A\u548C\u6DA8\u8DCC\u5E45\u6D4F\u89C8\u81EA\u9009\u80A1\u3002" },
    { id: "replay", name: "\u62A5\u4EF7\u56DE\u653E", category: "\u884C\u60C5\u56DE\u987E", description: "\u56DE\u770B\u725B\u6765\u672C\u6B21\u8FD0\u884C\u4E2D\u7559\u5B58\u7684\u62A5\u4EF7\u6837\u672C\u3002" },
    { id: "orderbook", name: "\u76D8\u53E3\u6A21\u62DF", category: "\u672C\u5730\u6A21\u62DF", description: "\u7528\u6837\u4F8B\u6216\u81EA\u6709\u76D8\u53E3\u6570\u636E\u6A21\u62DF\u6210\u4EA4\u3002", external: true }
  ];
  var catalog2 = new Map(plugins.map((plugin) => [plugin.id, plugin]));
  var actionClass = "plugin-workshop__button";
  function button(className = actionClass) {
    const control = element("button", "", className);
    control.type = "button";
    return control;
  }
  function makeRow(plugin) {
    const row = element("li", "", "plugin-workshop__item");
    row.dataset.pluginId = plugin.id;
    const icon = element("span", "", "plugin-workshop__icon");
    icon.setAttribute("aria-hidden", "true");
    const copy = element("div", "", "plugin-workshop__item-copy");
    const title = element("h3", plugin.name, "plugin-workshop__item-title");
    const description = element("p", plugin.description, "plugin-workshop__item-description");
    const meta = element("div", "", "plugin-workshop__item-meta");
    const status = element("span", "", "plugin-workshop__status");
    meta.append(element("span", plugin.category), status);
    copy.append(title, description, meta);
    const actions = element("div", "", "plugin-workshop__item-actions");
    const primary = button(), secondary = button(actionClass + " plugin-workshop__button--quiet");
    primary.dataset.pluginId = secondary.dataset.pluginId = plugin.id;
    actions.append(primary, secondary);
    row.append(icon, copy, actions);
    return { row, status, primary, secondary };
  }
  function setAction(control, action, label, plugin, disabled = false) {
    control.hidden = !action;
    if (!action) {
      delete control.dataset.workshopAction;
      return;
    }
    if (control.dataset.workshopAction !== action) control.dataset.workshopAction = action;
    if (control.disabled !== disabled) control.disabled = disabled;
    setText(control, label);
    setAttributeValue(control, "aria-label", label + " \xB7 " + plugin.name);
  }
  function mountPluginWorkshop(root, { api: api2, open, close, confirmUninstall, toast: toast2 }) {
    const list = $("plugin-workshop-list");
    const rows = new Map(plugins.map((plugin) => [plugin.id, makeRow(plugin)]));
    for (const { row } of rows.values()) list.append(row);
    const filterButtons = [...root.querySelectorAll(".plugin-workshop__tabs button")];
    const feature = $("plugin-workshop-feature");
    const featureAction = $("plugin-workshop-feature-action");
    const featureStatus = $("plugin-workshop-feature-status");
    const back = $("plugin-workshop-back");
    let filter = "discover", settings2, visible = false, pending, external, externalError = false;
    let revision = 0, returnPlugin;
    function isEnabled(id) {
      return id === "orderbook" ? Boolean(external?.version) : settings2?.[id] === true;
    }
    function paintStatus(node, enabled, label) {
      setAttributeValue(node, "data-state", enabled ? "enabled" : "available");
      setText(node, label);
    }
    function render2() {
      const discover = filter === "discover";
      const featured = catalog2.get("pro-market");
      const featuredEnabled = isEnabled(featured.id);
      const count = discover ? plugins.length : plugins.filter((plugin) => isEnabled(plugin.id)).length;
      feature.hidden = !discover;
      paintStatus(featureStatus, featuredEnabled, featuredEnabled ? "\u5DF2\u542F\u7528" : "\u672A\u542F\u7528");
      setAction(featureAction, discover ? featuredEnabled ? "open" : "enable" : null, featuredEnabled ? "\u6253\u5F00\u5DE5\u4F5C\u53F0" : "\u542F\u7528\u63D2\u4EF6", featured, !settings2 || Boolean(pending && !featuredEnabled));
      for (const control of filterButtons) setAttributeValue(control, "aria-pressed", String(control.dataset.workshopFilter === filter));
      setText($("plugin-workshop-count"), discover ? count + " \u6B3E\u63D2\u4EF6" : "\u5DF2\u542F\u7528 " + count + " \u6B3E");
      setText($("plugin-workshop-directory-title"), discover ? "\u66F4\u591A\u63D2\u4EF6" : "\u5DF2\u542F\u7528\u7684\u63D2\u4EF6");
      list.hidden = count === 0;
      $("plugin-workshop-empty").hidden = count !== 0;
      for (const plugin of plugins) {
        const id = plugin.id;
        const { row, status, primary, secondary } = rows.get(id);
        const enabled = isEnabled(id);
        row.hidden = discover ? id === "pro-market" : !enabled;
        if (row.hidden) {
          setAction(primary, null);
          setAction(secondary, null);
          continue;
        }
        if (plugin.external) {
          const label = external?.running ? "\u6A21\u62DF\u4E2D" : enabled ? "\u5DF2\u5B89\u88C5" : external ? "\u5F85\u5BFC\u5165" : externalError ? "\u8BFB\u53D6\u5931\u8D25" : "\u8BFB\u53D6\u4E2D";
          paintStatus(status, enabled, label);
          if (enabled) {
            setAction(primary, "open", "\u6253\u5F00", plugin);
            setAction(secondary, discover ? null : "uninstall", "\u5378\u8F7D", plugin, Boolean(pending || external.running));
          } else {
            setAction(primary, "import", "\u5BFC\u5165", plugin, Boolean(pending));
            setAction(secondary, "open", "\u67E5\u770B", plugin);
          }
        } else {
          paintStatus(status, enabled, enabled ? "\u5DF2\u542F\u7528" : "\u672A\u542F\u7528");
          setAction(primary, enabled ? "open" : "enable", enabled ? "\u6253\u5F00" : "\u542F\u7528", plugin, !settings2 || Boolean(pending && !enabled));
          setAction(secondary, !discover && enabled ? "disable" : null, "\u505C\u7528", plugin, Boolean(pending));
        }
      }
    }
    function setExternal(next) {
      external = { version: next?.version || null, running: next?.running === true };
      externalError = false;
      if (visible) render2();
    }
    async function readExternal() {
      const request = ++revision;
      try {
        const next = await api2.orderbook("status");
        if (request === revision) setExternal(next);
      } catch {
        if (request === revision) {
          externalError = true;
          render2();
        }
      }
    }
    async function mutate(plugin, action) {
      if (pending) return false;
      pending = plugin.id;
      if (plugin.external) revision++;
      render2();
      let succeeded = false;
      try {
        if (plugin.external) {
          const next = await api2.orderbook(action === "import" ? "install" : "uninstall");
          setExternal(next);
          succeeded = action === "uninstall" || Boolean(next.version);
        } else {
          const next = await api2.settings({ workshopPlugins: { ...settings2, [plugin.id]: action === "enable" } });
          settings2 = next.state.settings.workshopPlugins;
          succeeded = true;
        }
      } catch (error) {
        toast2(error.message);
      } finally {
        pending = null;
        render2();
      }
      if (succeeded) {
        toast2(plugin.name + "\u5DF2" + { enable: "\u542F\u7528", disable: "\u505C\u7528", import: "\u5BFC\u5165", uninstall: "\u5378\u8F7D" }[action]);
        if (visible && filter === "enabled" && !isEnabled(plugin.id)) filterButtons[1].focus();
      }
      return succeeded;
    }
    root.addEventListener("click", (event) => {
      const control = event.target.closest("button");
      if (!control) return;
      const { workshopFilter, workshopAction, pluginId } = control.dataset;
      if (workshopFilter) {
        filter = workshopFilter;
        render2();
        if (control.hidden || $("plugin-workshop-empty").contains(control)) filterButtons[0].focus();
        return;
      }
      const plugin = catalog2.get(pluginId);
      if (!plugin || !workshopAction) return;
      if (workshopAction === "open") {
        if (plugin.external || isEnabled(pluginId)) {
          returnPlugin = pluginId;
          open(plugin);
        }
        return;
      }
      if (workshopAction === "uninstall") {
        confirmUninstall(plugin, () => mutate(plugin, workshopAction));
        return;
      }
      void mutate(plugin, workshopAction);
    });
    back.onclick = () => {
      close();
      const previous = returnPlugin === "pro-market" && filter === "discover" ? featureAction : rows.get(returnPlugin)?.primary;
      (previous && !previous.closest("[hidden]") ? previous : filterButtons[filter === "discover" ? 0 : 1]).focus();
    };
    render2();
    return {
      update(nextSettings, shown) {
        const changed = nextSettings && plugins.some(({ id }) => settings2?.[id] !== nextSettings[id]);
        if (nextSettings) settings2 = nextSettings;
        const opening = shown && !visible;
        visible = shown;
        if (!shown) return;
        if (opening || changed) render2();
        if (opening && !pending) void readExternal();
      },
      orderbookChanged(next) {
        revision++;
        setExternal(next);
      }
    };
  }

  // renderer-modules/pro-market-workspace.js
  var import_market_symbols5 = __toESM(require_market_symbols());
  var import_quote_time4 = __toESM(require_quote_time());

  // ../../node_modules/esm-env/true.js
  var true_default = true;

  // ../../node_modules/esm-env/dev-fallback.js
  var node_env = globalThis.process?.env?.NODE_ENV;
  var dev_fallback_default = node_env && !node_env.toLowerCase().startsWith("prod");

  // ../../node_modules/number-flow/dist/ssr-DvIINv8w.mjs
  var h = String.raw;
  var m = String.raw;
  var v = true_default && (() => {
    try {
      document.createElement("div").animate({ opacity: 0 }, { easing: "linear(0, 1)" });
    } catch {
      return false;
    }
    return true;
  })();
  var k = true_default && typeof CSS < "u" && CSS.supports && CSS.supports("line-height", "mod(1,1)");
  var S = true_default && typeof matchMedia < "u" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  var d = "--_number-flow-d-opacity";
  var g = "--_number-flow-d-width";
  var c = "--_number-flow-dx";
  var u = "--_number-flow-d";
  var _ = (() => {
    try {
      return CSS.registerProperty({
        name: d,
        syntax: "<number>",
        inherits: false,
        initialValue: "0"
      }), CSS.registerProperty({
        name: c,
        syntax: "<length>",
        inherits: true,
        initialValue: "0px"
      }), CSS.registerProperty({
        name: g,
        syntax: "<number>",
        inherits: false,
        initialValue: "0"
      }), CSS.registerProperty({
        name: u,
        syntax: "<number>",
        inherits: true,
        initialValue: "0"
      }), true;
    } catch {
      return false;
    }
  })();
  var s = "round(nearest, calc(var(--number-flow-mask-height, 0.25em) / 2), 1px)";
  var t = `calc(${s} * 2)`;
  var p = "var(--number-flow-mask-width, 0.5em)";
  var n = `calc(${p} / var(--scale-x))`;
  var r = "#000 0, transparent 71%";
  var x = m`:host{display:inline-block;direction:ltr;white-space:nowrap;isolation:isolate;line-height:1}.number,.number__inner{display:inline-block;transform-origin:left top}:host([data-will-change]) :is(.number,.number__inner,.section,.digit,.digit__num,.symbol){will-change:transform}.number{--scale-x:calc(1 + var(${g}) / var(--width));transform:translateX(var(${c})) scaleX(var(--scale-x));margin:0 calc(-1 * ${p});position:relative;-webkit-mask-image:linear-gradient(to right,transparent 0,#000 ${n},#000 calc(100% - ${n}),transparent ),linear-gradient(to bottom,transparent 0,#000 ${t},#000 calc(100% - ${t}),transparent 100% ),radial-gradient(at bottom right,${r}),radial-gradient(at bottom left,${r}),radial-gradient(at top left,${r}),radial-gradient(at top right,${r});-webkit-mask-size:100% calc(100% - ${t} * 2),calc(100% - ${n} * 2) 100%,${n} ${t},${n} ${t},${n} ${t},${n} ${t};-webkit-mask-position:center,center,top left,top right,bottom right,bottom left;-webkit-mask-repeat:no-repeat}.number__inner{padding:${s} ${p};transform:scaleX(calc(1 / var(--scale-x))) translateX(calc(-1 * var(${c})))}:host > :not(.number){z-index:5}.section,.symbol{display:inline-block;position:relative;isolation:isolate}.section::after{content:'\200b';display:inline-block}.section--justify-left{transform-origin:center left}.section--justify-right{transform-origin:center right}.section > [inert],.symbol > [inert]{margin:0 !important;position:absolute !important;z-index:-1}.digit{display:inline-block;position:relative;--c:var(--current) + var(${u})}.digit__num,.number .section::after{padding:${s} 0}.digit__num{display:inline-block;--offset-raw:mod(var(--length) + var(--n) - mod(var(--c),var(--length)),var(--length));--offset:calc( var(--offset-raw) - var(--length) * round(down,var(--offset-raw) / (var(--length) / 2),1) );--y:clamp(-100%,var(--offset) * 100%,100%);transform:translateY(var(--y))}.digit__num[inert]{position:absolute;top:0;left:50%;transform:translateX(-50%) translateY(var(--y))}.digit:not(.is-spinning) .digit__num[inert]{display:none}.symbol__value{display:inline-block;mix-blend-mode:plus-lighter;white-space:pre}.section--justify-left .symbol > [inert]{left:0}.section--justify-right .symbol > [inert]{right:0}.animate-presence{opacity:calc(1 + var(${d}))}`;
  var M = true_default && typeof HTMLElement < "u" ? HTMLElement : class {
  };
  var y = m`:host{display:inline-block;direction:ltr;white-space:nowrap;line-height:1}span{display:inline-block}:host([data-will-change]) span{will-change:transform}.number,.digit{padding:${s} 0}.symbol{white-space:pre}`;
  var $2 = (e = "") => m`:where(number-flow${e}){line-height:1}number-flow${e} > span{font-kerning:none;display:inline-block;padding:${t} 0}`;

  // ../../node_modules/number-flow/dist/lite.mjs
  var f = (n2, t2, e) => {
    const i = document.createElement(n2), [s2, o] = Array.isArray(t2) ? [void 0, t2] : [t2, e];
    return s2 && Object.assign(i, s2), o == null || o.forEach((a) => i.appendChild(a)), i;
  };
  var D = (n2, t2) => {
    var e;
    return t2 === "left" ? n2.offsetLeft : (((e = n2.offsetParent instanceof HTMLElement ? n2.offsetParent : null) == null ? void 0 : e.offsetWidth) ?? 0) - n2.offsetWidth - n2.offsetLeft;
  };
  var W = (n2) => n2.offsetWidth > 0 && n2.offsetHeight > 0;
  var X = (n2, t2) => {
    true_default && typeof HTMLElement < "u" && typeof customElements < "u" && !customElements.get(n2) && customElements.define(n2, t2);
  };
  function k2(n2, t2, { reverse: e = false } = {}) {
    const i = n2.length;
    for (let s2 = e ? i - 1 : 0; e ? s2 >= 0 : s2 < i; e ? s2-- : s2++)
      t2(n2[s2], s2);
  }
  function z(n2, t2, e, i) {
    const s2 = t2.formatToParts(n2);
    e && s2.unshift({ type: "prefix", value: e }), i && s2.push({ type: "suffix", value: i });
    const o = [], a = [], r3 = [], d2 = [], c2 = {}, p2 = (l2) => `${l2}:${c2[l2] = (c2[l2] ?? -1) + 1}`;
    let u2 = "", m2 = false, g2 = false;
    for (const l2 of s2) {
      u2 += l2.value;
      const h3 = l2.type === "minusSign" || l2.type === "plusSign" ? "sign" : l2.type;
      h3 === "integer" ? (m2 = true, a.push(...l2.value.split("").map((_2) => ({ type: h3, value: parseInt(_2) })))) : h3 === "group" ? a.push({ type: h3, value: l2.value }) : h3 === "decimal" ? (g2 = true, r3.push({ type: h3, value: l2.value, key: p2(h3) })) : h3 === "fraction" ? r3.push(...l2.value.split("").map((_2) => ({
        type: h3,
        value: parseInt(_2),
        key: p2(h3),
        pos: -1 - c2[h3]
      }))) : (m2 || g2 ? d2 : o).push({
        type: h3,
        value: l2.value,
        key: p2(h3)
      });
    }
    const v3 = [];
    for (let l2 = a.length - 1; l2 >= 0; l2--) {
      const h3 = a[l2];
      v3.unshift(h3.type === "integer" ? {
        ...h3,
        key: p2(h3.type),
        pos: c2[h3.type]
      } : {
        ...h3,
        key: p2(h3.type)
      });
    }
    return {
      pre: o,
      integer: v3,
      fraction: r3,
      post: d2,
      valueAsString: u2,
      value: typeof n2 == "string" ? parseFloat(n2) : n2
    };
  }
  var E = k && v && _;
  var B = class extends M {
    constructor() {
      super(), this.created = false, this.batched = false, this._preUpdated = false;
      const { animated: t2, ...e } = this.constructor.defaultProps;
      this._animated = this.computedAnimated = t2, Object.assign(this, e);
    }
    get animated() {
      return this._animated;
    }
    set animated(t2) {
      var e;
      this.animated !== t2 && (this._animated = t2, (e = this.shadowRoot) == null || e.getAnimations().forEach((i) => i.finish()));
    }
    /**
     * @internal
     */
    set data(t2) {
      var r3, d2;
      if (t2 == null || t2 === this._data)
        return;
      const { pre: e, integer: i, fraction: s2, post: o, value: a } = t2;
      if (this.created) {
        const c2 = this._data;
        this._data = t2, this.computedTrend = typeof this.trend == "function" ? this.trend(c2.value, a) : this.trend, this.computedAnimated = E && this._animated && (!this.respectMotionPreference || !((r3 = S) != null && r3.matches)) && // https://github.com/barvian/number-flow/issues/9
        W(this) && // https://github.com/barvian/number-flow/issues/165
        this.ownerDocument.visibilityState === "visible", (d2 = this.plugins) == null || d2.forEach((p2) => {
          var u2;
          return (u2 = p2.onUpdate) == null ? void 0 : u2.call(p2, t2, c2, this);
        }), this.batched || this.willUpdate(), this._pre.update(e), this._num.update({ integer: i, fraction: s2 }), this._post.update(o), this.batched || this.didUpdate();
      } else {
        this._data = t2, this.attachShadow({ mode: "open" });
        try {
          this._internals ?? (this._internals = this.attachInternals()), this._internals.role = "img";
        } catch {
        }
        const c2 = document.createElement("style");
        this.nonce && (c2.nonce = this.nonce), c2.textContent = x, this.shadowRoot.appendChild(c2), this._pre = new U(this, e, {
          justify: "right",
          part: "left"
        }), this.shadowRoot.appendChild(this._pre.el), this._num = new F(this, i, s2), this.shadowRoot.appendChild(this._num.el), this._post = new U(this, o, {
          justify: "left",
          part: "right"
        }), this.shadowRoot.appendChild(this._post.el), this.created = true;
      }
      try {
        this._internals.ariaLabel = t2.valueAsString;
      } catch {
      }
    }
    /**
     * @internal
     */
    willUpdate() {
      var t2;
      this._preUpdated = E && this._animated && (!this.respectMotionPreference || !((t2 = S) != null && t2.matches)) && this.ownerDocument.visibilityState === "visible", this._preUpdated && (this._pre.willUpdate(), this._num.willUpdate(), this._post.willUpdate());
    }
    /**
     * @internal
     */
    didUpdate() {
      if (!this.computedAnimated || !this._preUpdated)
        return;
      this._abortAnimationsFinish ? this._abortAnimationsFinish.abort() : this.dispatchEvent(new Event("animationsstart")), this._pre.didUpdate(), this._num.didUpdate(), this._post.didUpdate();
      const t2 = new AbortController();
      Promise.all(this.shadowRoot.getAnimations().map((e) => e.finished)).then(() => {
        t2.signal.aborted || (this.dispatchEvent(new Event("animationsfinish")), this._abortAnimationsFinish = void 0);
      }), this._abortAnimationsFinish = t2;
    }
  };
  B.defaultProps = {
    transformTiming: {
      duration: 900,
      // Make sure to keep this minified:
      easing: "linear(0,.005,.019,.039,.066,.096,.129,.165,.202,.24,.278,.316,.354,.39,.426,.461,.494,.526,.557,.586,.614,.64,.665,.689,.711,.731,.751,.769,.786,.802,.817,.831,.844,.856,.867,.877,.887,.896,.904,.912,.919,.925,.931,.937,.942,.947,.951,.955,.959,.962,.965,.968,.971,.973,.976,.978,.98,.981,.983,.984,.986,.987,.988,.989,.99,.991,.992,.992,.993,.994,.994,.995,.995,.996,.996,.9963,.9967,.9969,.9972,.9975,.9977,.9979,.9981,.9982,.9984,.9985,.9987,.9988,.9989,1)"
    },
    spinTiming: void 0,
    opacityTiming: { duration: 450, easing: "ease-out" },
    animated: true,
    trend: (n2, t2) => Math.sign(t2 - n2),
    respectMotionPreference: true,
    plugins: void 0,
    digits: void 0
  };
  var F = class {
    constructor(t2, e, i, { className: s2, ...o } = {}) {
      this.flow = t2, this._integer = new A(t2, e, {
        justify: "right",
        part: "integer"
      }), this._fraction = new A(t2, i, {
        justify: "left",
        part: "fraction"
      }), this._inner = f("span", {
        className: "number__inner"
      }, [this._integer.el, this._fraction.el]), this.el = f("span", {
        ...o,
        part: "number",
        className: `number ${s2 ?? ""}`
      }, [this._inner]);
    }
    willUpdate() {
      this._prevWidth = this.el.offsetWidth, this._prevLeft = this.el.getBoundingClientRect().left, this._integer.willUpdate(), this._fraction.willUpdate();
    }
    update({ integer: t2, fraction: e }) {
      this._integer.update(t2), this._fraction.update(e);
    }
    didUpdate() {
      const t2 = this.el.getBoundingClientRect();
      this._integer.didUpdate(), this._fraction.didUpdate();
      const e = this._prevLeft - t2.left, i = this.el.offsetWidth, s2 = this._prevWidth - i;
      this.el.style.setProperty("--width", String(i)), this.el.animate({
        [c]: [`${e}px`, "0px"],
        [g]: [s2, 0]
      }, {
        ...this.flow.transformTiming,
        composite: "accumulate"
      });
    }
  };
  var R = class {
    constructor(t2, e, { justify: i, className: s2, ...o }, a) {
      this.flow = t2, this.children = /* @__PURE__ */ new Map(), this.onCharRemove = (d2) => () => {
        this.children.delete(d2);
      }, this.justify = i;
      const r3 = e.map((d2) => this.addChar(d2).el);
      this.el = f("span", {
        ...o,
        className: `section section--justify-${i} ${s2 ?? ""}`
      }, a ? a(r3) : r3);
    }
    addChar(t2, { startDigitsAtZero: e = false, ...i } = {}) {
      const s2 = t2.type === "integer" || t2.type === "fraction" ? new C(this, t2.type, e ? 0 : t2.value, t2.pos, {
        ...i,
        onRemove: this.onCharRemove(t2.key)
      }) : new I(this, t2.type, t2.value, {
        ...i,
        onRemove: this.onCharRemove(t2.key)
      });
      return this.children.set(t2.key, s2), s2;
    }
    unpop(t2) {
      t2.el.removeAttribute("inert"), t2.el.style.top = "", t2.el.style[this.justify] = "";
    }
    pop(t2) {
      t2.forEach((e) => {
        e.el.style.top = `${e.el.offsetTop}px`, e.el.style[this.justify] = `${D(e.el, this.justify)}px`;
      }), t2.forEach((e) => {
        e.el.setAttribute("inert", ""), e.present = false;
      });
    }
    addNewAndUpdateExisting(t2) {
      const e = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map(), s2 = this.justify === "left", o = s2 ? "prepend" : "append";
      if (k2(t2, (a) => {
        let r3;
        this.children.has(a.key) ? (r3 = this.children.get(a.key), i.set(a, r3), this.unpop(r3), r3.present = true) : (r3 = this.addChar(a, { startDigitsAtZero: true, animateIn: true }), e.set(a, r3)), this.el[o](r3.el);
      }, { reverse: s2 }), this.flow.computedAnimated) {
        const a = this.el.getBoundingClientRect();
        e.forEach((r3) => {
          r3.willUpdate(a);
        });
      }
      e.forEach((a, r3) => {
        a.update(r3.value);
      }), i.forEach((a, r3) => {
        a.update(r3.value);
      });
    }
    willUpdate() {
      const t2 = this.el.getBoundingClientRect();
      this._prevOffset = t2[this.justify], this.children.forEach((e) => e.willUpdate(t2));
    }
    didUpdate() {
      const t2 = this.el.getBoundingClientRect();
      this.children.forEach((s2) => s2.didUpdate(t2));
      const e = t2[this.justify], i = this._prevOffset - e;
      i && this.children.size && this.el.animate({
        transform: [`translateX(${i}px)`, "none"]
      }, {
        ...this.flow.transformTiming,
        composite: "accumulate"
      });
    }
  };
  var A = class extends R {
    update(t2) {
      const e = /* @__PURE__ */ new Map();
      this.children.forEach((i, s2) => {
        t2.find((o) => o.key === s2) || e.set(s2, i), this.unpop(i);
      }), this.addNewAndUpdateExisting(t2), e.forEach((i) => {
        i instanceof C && i.update(0);
      }), this.pop(e);
    }
  };
  var U = class extends R {
    update(t2) {
      const e = /* @__PURE__ */ new Map();
      this.children.forEach((i, s2) => {
        t2.find((o) => o.key === s2) || e.set(s2, i);
      }), this.pop(e), this.addNewAndUpdateExisting(t2);
    }
  };
  var y2 = class {
    constructor(t2, e, { onRemove: i, animateIn: s2 = false } = {}) {
      this.flow = t2, this.el = e, this._present = true, this._remove = () => {
        var o;
        this.el.remove(), (o = this._onRemove) == null || o.call(this);
      }, this.el.classList.add("animate-presence"), this.flow.computedAnimated && s2 && this.el.animate({
        [d]: [-0.9999, 0]
      }, {
        ...this.flow.opacityTiming,
        composite: "accumulate"
      }), this._onRemove = i;
    }
    get present() {
      return this._present;
    }
    set present(t2) {
      if (this._present !== t2) {
        if (this._present = t2, t2 ? this.el.removeAttribute("inert") : this.el.setAttribute("inert", ""), !this.flow.computedAnimated) {
          t2 || this._remove();
          return;
        }
        this.el.style.setProperty("--_number-flow-d-opacity", t2 ? "0" : "-.999"), this.el.animate({
          [d]: t2 ? [-0.9999, 0] : [0.999, 0]
        }, {
          ...this.flow.opacityTiming,
          composite: "accumulate"
        }), t2 ? this.flow.removeEventListener("animationsfinish", this._remove) : this.flow.addEventListener("animationsfinish", this._remove, {
          once: true
        });
      }
    }
  };
  var x2 = class extends y2 {
    constructor(t2, e, i, s2) {
      super(t2.flow, i, s2), this.section = t2, this.value = e, this.el = i;
    }
  };
  var C = class extends x2 {
    constructor(t2, e, i, s2, o) {
      var c2, p2;
      const a = (((p2 = (c2 = t2.flow.digits) == null ? void 0 : c2[s2]) == null ? void 0 : p2.max) ?? 9) + 1, r3 = Array.from({ length: a }).map((u2, m2) => {
        const g2 = f("span", { className: "digit__num" }, [
          document.createTextNode(String(m2))
        ]);
        return m2 !== i && g2.setAttribute("inert", ""), g2.style.setProperty("--n", String(m2)), g2;
      }), d2 = f("span", {
        part: `digit ${e}-digit`,
        className: "digit"
      }, r3);
      d2.style.setProperty("--current", String(i)), d2.style.setProperty("--length", String(a)), super(t2, i, d2, o), this.pos = s2, this._onAnimationsFinish = () => {
        this.el.classList.remove("is-spinning");
      }, this._numbers = r3, this.length = a;
    }
    willUpdate(t2) {
      const e = this.el.getBoundingClientRect();
      this._prevValue = this.value;
      const i = e[this.section.justify] - t2[this.section.justify], s2 = e.width / 2;
      this._prevCenter = this.section.justify === "left" ? i + s2 : i - s2;
    }
    update(t2) {
      this.el.style.setProperty("--current", String(t2)), this._numbers.forEach((e, i) => i === t2 ? e.removeAttribute("inert") : e.setAttribute("inert", "")), this.value = t2;
    }
    didUpdate(t2) {
      const e = this.el.getBoundingClientRect(), i = e[this.section.justify] - t2[this.section.justify], s2 = e.width / 2, o = this.section.justify === "left" ? i + s2 : i - s2, a = this._prevCenter - o;
      a && this.el.animate({
        transform: [`translateX(${a}px)`, "none"]
      }, {
        ...this.flow.transformTiming,
        composite: "accumulate"
      });
      const r3 = this.getDelta();
      r3 && (this.el.classList.add("is-spinning"), this.el.animate({
        [u]: [-r3, 0]
      }, {
        ...this.flow.spinTiming ?? this.flow.transformTiming,
        composite: "accumulate"
      }), this.flow.addEventListener("animationsfinish", this._onAnimationsFinish, { once: true }));
    }
    getDelta() {
      var i;
      if (this.flow.plugins)
        for (const s2 of this.flow.plugins) {
          const o = (i = s2.getDelta) == null ? void 0 : i.call(s2, this.value, this._prevValue, this);
          if (o != null)
            return o;
        }
      const t2 = this.value - this._prevValue, e = this.flow.computedTrend || Math.sign(t2);
      return e < 0 && this.value > this._prevValue ? this.value - this.length - this._prevValue : e > 0 && this.value < this._prevValue ? this.length - this._prevValue + this.value : t2;
    }
  };
  var I = class extends x2 {
    constructor(t2, e, i, s2) {
      const o = f("span", {
        className: "symbol__value",
        textContent: i
      });
      super(t2, i, f("span", {
        part: `symbol ${e}`,
        className: "symbol"
      }, [o]), s2), this.type = e, this._children = /* @__PURE__ */ new Map(), this._onChildRemove = (a) => () => {
        this._children.delete(a);
      }, this._children.set(i, new y2(this.flow, o, {
        onRemove: this._onChildRemove(i)
      }));
    }
    willUpdate(t2) {
      if (this.type === "decimal")
        return;
      const e = this.el.getBoundingClientRect();
      this._prevOffset = e[this.section.justify] - t2[this.section.justify];
    }
    update(t2) {
      if (this.value !== t2) {
        const e = this._children.get(this.value);
        e && (e.present = false);
        const i = this._children.get(t2);
        if (i)
          i.present = true;
        else {
          const s2 = f("span", {
            className: "symbol__value",
            textContent: t2
          });
          this.el.appendChild(s2), this._children.set(t2, new y2(this.flow, s2, {
            animateIn: true,
            onRemove: this._onChildRemove(t2)
          }));
        }
      }
      this.value = t2;
    }
    didUpdate(t2) {
      if (this.type === "decimal")
        return;
      const i = this.el.getBoundingClientRect()[this.section.justify] - t2[this.section.justify], s2 = this._prevOffset - i;
      s2 && this.el.animate({
        transform: [`translateX(${s2}px)`, "none"]
      }, { ...this.flow.transformTiming, composite: "accumulate" });
    }
  };

  // ../../node_modules/number-flow/dist/csp.mjs
  var r2 = (s2) => [y, $2(s2), x];

  // ../../node_modules/number-flow/dist/index.mjs
  var v2 = r2();
  var f2 = "number-flow-connect";
  var h2 = "number-flow-update";
  var b = class extends B {
    constructor() {
      super(...arguments), this.connected = false;
    }
    connectedCallback() {
      this.connected = true, this.dispatchEvent(new Event(f2, { bubbles: true }));
    }
    disconnectedCallback() {
      this.connected = false;
    }
    get value() {
      return this._value;
    }
    update(t2) {
      (!this._formatter || this._prevFormat !== this.format || this._prevLocales !== this.locales) && (this._formatter = new Intl.NumberFormat(this.locales, this.format), this._prevFormat = this.format, this._prevLocales = this.locales), t2 != null && (this._value = t2), this.dispatchEvent(new Event(h2, { bubbles: true })), this.data = z(this._value, this._formatter, this.numberPrefix, this.numberSuffix);
    }
  };
  X("number-flow", b);

  // renderer-modules/live-price.js
  var states = /* @__PURE__ */ new WeakMap();
  var plainClass = "live-price-exact";
  var animatedClass = "live-price-motion";
  var normalFormat = { minimumFractionDigits: 2, maximumFractionDigits: 4 };
  var hongKongFormat = { minimumFractionDigits: 3, maximumFractionDigits: 4 };
  function showExact(host, value) {
    host.classList.remove("live-price-host");
    const existing = states.get(host);
    if (existing) {
      try {
        existing.flow.animated = false;
      } catch {
      }
      states.delete(host);
      host.replaceChildren(host.ownerDocument.createTextNode(value));
    } else if (host.textContent !== value || host.childElementCount) {
      host.textContent = value;
    }
  }
  function setMarketQuotePrice(host, entry, code, { interval = 10, active = true, motion = true, suspended = false, replay = false, now = Date.now() } = {}) {
    const quote = entry?.quote;
    const value = quote?.price;
    const exact = marketPrice(value, code);
    const visible = active && !host.ownerDocument.hidden;
    if (!E || S?.matches || !visible || !motion || suspended || replay || !Number.isFinite(value) || value <= 0 || quote?.code !== code || !quoteHealth(entry, interval, now).actionable) {
      showExact(host, exact);
      return;
    }
    const identity2 = JSON.stringify([code, quote.source, quote.sourceName, quote.fallbackFrom, entry.transport, quote.session, quote.market]);
    const previous = states.get(host);
    if (previous?.identity === identity2 && previous.exact === exact) return;
    try {
      if (!previous || previous.identity !== identity2) {
        if (previous) showExact(host, exact);
        const text = host.ownerDocument.createElement("span");
        text.className = plainClass;
        text.textContent = exact;
        const flow = host.ownerDocument.createElement("number-flow");
        if (typeof flow.update !== "function") {
          showExact(host, exact);
          return;
        }
        flow.className = animatedClass;
        flow.setAttribute("aria-hidden", "true");
        flow.locales = "en-US";
        flow.format = code.startsWith("rt_hk") ? hongKongFormat : normalFormat;
        flow.respectMotionPreference = true;
        flow.transformTiming = { duration: 160, easing: "ease-out" };
        flow.spinTiming = { duration: 160, easing: "ease-out" };
        flow.opacityTiming = { duration: 80, easing: "ease-out" };
        flow.animated = false;
        flow.update(value);
        host.classList.add("live-price-host");
        host.replaceChildren(text, flow);
        flow.animated = true;
        states.set(host, { identity: identity2, exact, text, flow });
        return;
      }
      previous.text.textContent = exact;
      previous.flow.update(value);
      previous.exact = exact;
    } catch {
      showExact(host, exact);
    }
  }
  S?.addEventListener("change", (event) => {
    if (!event.matches) return;
    for (const host of document.querySelectorAll(".live-price-host")) showExact(host, host.textContent);
  });

  // renderer-modules/pro-market-workspace.js
  var { marketForSymbol: marketForSymbol3, MARKET_LABEL } = import_market_symbols5.default;
  var { marketClock: marketClock3 } = import_quote_time4.default;
  var markets = [["all", "\u5168\u90E8"], ["cn", "A \u80A1"], ["hk", "\u6E2F\u80A1"], ["us", "\u7F8E\u80A1"]];
  var formatters = /* @__PURE__ */ new Map();
  var benchmarkCode = "s_sh000300";
  var WorkspaceChart = class extends MarketChart {
    draw() {
      super.draw();
      this.onDraw?.();
    }
  };
  function timeLabel(at, code, precision = "second", date = false) {
    if (!Number.isFinite(at)) return "\u672A\u63D0\u4F9B";
    const timeZone = code.startsWith("gb_") ? "America/New_York" : "Asia/Shanghai";
    const key = [timeZone, precision, date].join("/");
    if (!formatters.has(key)) {
      formatters.set(key, new Intl.DateTimeFormat("zh-CN", {
        timeZone,
        hourCycle: "h23",
        hour: "2-digit",
        minute: "2-digit",
        second: precision === "minute" ? void 0 : "2-digit",
        fractionalSecondDigits: precision === "millisecond" ? 3 : void 0,
        ...date ? { month: "2-digit", day: "2-digit" } : {}
      }));
    }
    return formatters.get(key).format(at);
  }
  function sourceLabel(entry) {
    const quote = entry?.quote;
    if (!quote) return "";
    if (quote.source === "custom") return (quote.sourceName || "\u81EA\u6709\u884C\u60C5\u6E90") + (entry.transport === "ndjson" ? " \xB7 \u63A8\u9001" : " \xB7 \u5FEB\u7167");
    return (quote.source === "tencent" ? "\u817E\u8BAF\u516C\u5F00\u884C\u60C5" : "\u65B0\u6D6A\u516C\u5F00\u884C\u60C5") + (quote.fallbackFrom ? " \xB7 \u81EA\u6709\u6E90\u56DE\u9000" : "");
  }
  function feedState(entry, interval, suspended) {
    if (suspended) return { label: "\u4F11\u7720\u5DF2\u6682\u505C", tone: "paused" };
    const health = quoteHealth(entry, interval);
    if (entry?.error) return { label: "\u66F4\u65B0\u5931\u8D25", tone: "warning", detail: health.message };
    if (!entry?.quote) return { label: "\u7B49\u5F85\u62A5\u4EF7", tone: "idle" };
    if (health.warning) return { label: health.message, tone: "warning" };
    if (!health.actionable) return { label: health.message || "\u6682\u505C", tone: "paused" };
    return { label: entry.quote.source === "custom" ? "\u5DF2\u6536\u5230\u62A5\u4EF7" : "\u516C\u5F00\u62A5\u4EF7", tone: "ready" };
  }
  function percent2(value) {
    return Number.isFinite(value) ? signed(value) + "%" : "\u2014";
  }
  function setDirection(node, value) {
    node.classList.toggle("pmw-up", value > 0);
    node.classList.toggle("pmw-down", value < 0);
  }
  function replayWindow(samples, code) {
    const cap = samples.slice(-60);
    const newest = cap.at(-1);
    if (!newest) return [];
    const sessionKey = (sample) => {
      const clock = marketClock3(code, sample.at);
      return [clock.dateKey, sample.session || clock.phase, clock.market !== "us" && clock.minuteOfDay >= 780].join("/");
    };
    const key = sessionKey(newest);
    const start = cap.findLastIndex((sample) => sessionKey(sample) !== key);
    return cap.slice(start + 1);
  }
  function renderSampleChart(canvas, samples, cursor, code) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height || !samples.length) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const theme = getComputedStyle(canvas);
    const color = (name) => theme.getPropertyValue(name).trim();
    const prices = samples.map((sample2) => sample2.price);
    const low = Math.min(...prices), high = Math.max(...prices);
    const margin = Math.max((high - low) * 0.12, high * 1e-4, 1e-4);
    const floor = low - margin, ceiling = high + margin;
    const left = 5, right = Math.max(20, width - 76), top = 14, bottom = height - 29;
    const first = samples[0].at, span = samples.at(-1).at - first;
    const x3 = (sample2) => span ? left + (sample2.at - first) / span * (right - left) : (left + right) / 2;
    const y3 = (price) => bottom - (price - floor) / (ceiling - floor) * (bottom - top);
    ctx.font = "11px system-ui, sans-serif";
    ctx.textBaseline = "middle";
    for (let tick = 0; tick <= 4; tick++) {
      const price = ceiling - (ceiling - floor) * tick / 4;
      ctx.beginPath();
      ctx.strokeStyle = color("--pmw-line");
      ctx.moveTo(left, y3(price));
      ctx.lineTo(right, y3(price));
      ctx.stroke();
      ctx.fillStyle = color("--pmw-muted");
      ctx.fillText(marketPrice(price, code), right + 8, y3(price));
    }
    const path = (end, stroke) => {
      ctx.beginPath();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.7;
      ctx.moveTo(x3(samples[0]), y3(samples[0].price));
      for (const sample2 of samples.slice(1, end)) ctx.lineTo(x3(sample2), y3(sample2.price));
      ctx.stroke();
    };
    path(samples.length, color("--pmw-line"));
    path(cursor + 1, color("--pmw-accent"));
    const sample = samples[cursor];
    ctx.beginPath();
    ctx.strokeStyle = color("--pmw-muted");
    ctx.setLineDash([3, 4]);
    ctx.moveTo(x3(sample), top);
    ctx.lineTo(x3(sample), bottom);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.fillStyle = color("--pmw-accent");
    ctx.arc(x3(sample), y3(sample.price), 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color("--pmw-muted");
    ctx.fillText(timeLabel(first, code, samples[0].timePrecision), left, height - 11);
    ctx.textAlign = "right";
    ctx.fillText(timeLabel(samples.at(-1).at, code, samples.at(-1).timePrecision), right, height - 11);
  }
  function createProMarketWorkspace({ host, api: api2, onSelectSymbol }) {
    host.classList.add("pro-market-workspace");
    host.innerHTML = `
    <div class="pmw-grid">
      <aside class="pmw-watch" aria-label="\u81EA\u9009\u5217\u8868">
        <div class="pmw-panel-heading"><h2>\u81EA\u9009</h2><span data-field="count"></span></div>
        <div class="pmw-filters" data-field="filters" role="group" aria-label="\u6309\u5E02\u573A\u7B5B\u9009\u81EA\u9009"></div>
        <div class="pmw-watch-labels" aria-hidden="true"><span>\u6807\u7684</span><span>\u73B0\u4EF7 / \u6DA8\u8DCC\u5E45</span></div>
        <div class="pmw-watch-list" data-field="watchlist"></div>
        <p class="pmw-empty" data-field="emptyWatch" hidden>\u8FD9\u4E2A\u5E02\u573A\u6682\u65E0\u81EA\u9009\u3002\u5207\u6362\u5230\u300C\u5168\u90E8\u300D\u6216\u641C\u7D22\u80A1\u7968\u6DFB\u52A0\u81EA\u9009\u3002</p>
      </aside>
      <section class="pmw-center" aria-label="\u884C\u60C5\u5DE5\u4F5C\u533A">
        <div class="pmw-quote">
          <div class="pmw-instrument-line">
            <div><span class="pmw-symbol" data-field="symbol"></span><h2 data-field="name"></h2></div>
            <span class="pmw-presence" role="status" data-field="presence"></span>
          </div>
          <div class="pmw-price-line"><strong data-field="price">\u2014</strong><span data-field="change"></span><small data-field="currency"></small></div>
          <div class="pmw-feed"><span data-field="source"></span><span data-field="time"></span><span data-field="session"></span></div>
        </div>
        <div data-field="chart"></div>
        <section class="pmw-comparison" data-field="comparison" aria-label="\u6CAA\u6DF1300\u57FA\u51C6\u5BF9\u6BD4" hidden>
          <div class="pmw-comparison-top">
            <button type="button" data-action="compare" aria-pressed="false">\u5BF9\u7167\u6CAA\u6DF1300</button>
            <span data-field="compareStatus" role="status"></span>
          </div>
          <div class="pmw-relative" data-field="relative" hidden>
            <div><span>\u6807\u7684\u8F83\u6628\u6536</span><strong data-field="relativeStock"></strong></div>
            <div><span>\u6CAA\u6DF1300\u8F83\u6628\u6536</span><strong data-field="relativeIndex"></strong></div>
            <div><span>\u76F8\u5BF9\u5DEE</span><strong data-field="relativeGap"></strong></div>
          </div>
        </section>
        <section class="pmw-replay" data-field="replay" aria-label="\u62A5\u4EF7\u56DE\u770B" hidden>
          <div class="pmw-panel-heading"><h2>\u62A5\u4EF7\u56DE\u770B</h2><button type="button" data-action="exit">\u8FD4\u56DE\u5F53\u524D\u884C\u60C5</button></div>
          <div class="pmw-replay-reading"><strong data-field="samplePrice"></strong><span data-field="sampleTime"></span></div>
          <canvas data-field="sampleChart" role="img" aria-label="\u672C\u6B21\u8FD0\u884C\u91C7\u96C6\u7684\u62A5\u4EF7\u6837\u672C"></canvas>
          <div class="pmw-replay-controls">
            <button type="button" data-action="previous" aria-label="\u4E0A\u4E00\u6761\u6837\u672C">\u2039</button>
            <input type="range" min="0" value="0" step="1" data-field="cursor" aria-label="\u9009\u62E9\u56DE\u770B\u7684\u62A5\u4EF7\u6837\u672C">
            <button type="button" data-action="next" aria-label="\u4E0B\u4E00\u6761\u6837\u672C">\u203A</button>
            <span data-field="sampleCount"></span>
          </div>
          <p class="pmw-note">\u672C\u6B21\u8FD0\u884C\u7684\u62A5\u4EF7\u6837\u672C\uFF0C\u7070\u7EBF\u8868\u793A\u6240\u9009\u6837\u672C\u4E4B\u540E\u7684\u8BB0\u5F55\u3002</p>
        </section>
      </section>
      <aside class="pmw-context" aria-label="\u6807\u7684\u76D8\u53E3\u4E0E\u4E8B\u4EF6">
        <div class="pmw-context-tabs" role="group" aria-label="\u6807\u7684\u8BE6\u60C5">
          <button type="button" data-action="panel" data-key="depth" aria-pressed="true">\u76D8\u53E3</button>
          <button type="button" data-action="panel" data-key="events" aria-pressed="false">\u4E8B\u4EF6</button>
        </div>
        <section class="pmw-depth" data-field="depth" aria-label="\u76D8\u53E3\u4E0E\u6210\u4EA4">
          <dl class="market-metrics"></dl><div class="market-book"></div><p class="market-detail-status" role="status"></p>
        </section>
        <p class="pmw-empty" data-field="depthReplay" hidden>\u5F53\u524D\u53EA\u56DE\u770B\u62A5\u4EF7\u6837\u672C\u3002\u76D8\u53E3\u968F\u5F53\u524D\u884C\u60C5\u663E\u793A\u3002</p>
        <section class="pmw-events" data-field="events" aria-label="\u672C\u6B21\u8FD0\u884C\u7684\u884C\u60C5\u4E8B\u4EF6" hidden>
          <div class="pmw-event-tools"><button type="button" data-action="replay">\u56DE\u770B\u62A5\u4EF7</button><span data-field="storedSamples"></span></div>
          <p class="pmw-empty" data-field="noEvents">\u672C\u6B21\u8FD0\u884C\u6682\u65E0\u884C\u60C5\u72B6\u6001\u53D8\u5316\u3002</p>
          <ol class="pmw-event-list" data-field="eventList"></ol>
        </section>
      </aside>
    </div>`;
    const nodes = Object.fromEntries(Array.from(host.querySelectorAll("[data-field]"), (node) => [node.dataset.field, node]));
    const button2 = (action) => host.querySelector(`button[data-action="${action}"]`);
    const chart = new WorkspaceChart(nodes.chart, { history: api2.chartHistory, minutes: api2.chartMinutes, customSeries: api2.customSeries });
    nodes.chart.querySelector("h2").id = "pro-market-chart-title";
    const details = new MarketDetails(nodes.depth, api2.marketDetails);
    const rows = /* @__PURE__ */ new Map(), feeds = /* @__PURE__ */ new Map(), eventRecords = /* @__PURE__ */ new Map();
    const state = { active: false, market: "all", panel: "depth", data: null, code: "", replay: null, eventSerial: 0 };
    let eventListRendered = null;
    let sampleCache = { code: "", samples: [], available: [] };
    const benchmark = { enabled: false, result: null, pending: false, error: false, attempted: 0 };
    const actions = new AbortController();
    chart.onDraw = paintBenchmark;
    for (const [key, label] of markets) {
      const filter = element("button", label);
      filter.type = "button";
      filter.dataset.action = "filter";
      filter.dataset.key = key;
      filter.setAttribute("aria-pressed", String(key === state.market));
      nodes.filters.append(filter);
    }
    function readSamples() {
      const raw = state.data.histories?.[state.code] || [];
      const { code, samples } = sampleCache;
      if (code !== state.code || raw.length !== samples.length || raw.some((sample, index) => {
        const previous = samples[index];
        return sample.at !== previous.at || sample.price !== previous.price || sample.session !== previous.session || sample.receivedTime !== previous.receivedTime || sample.timePrecision !== previous.timePrecision;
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
      let label = "", description = "";
      if (source && previous.source && source !== previous.source) {
        label = "\u884C\u60C5\u6765\u6E90\u5207\u6362";
        description = previous.source + " \u2192 " + source;
      } else if (previous.tone !== feed.tone) {
        if (feed.tone === "warning" || feed.tone === "idle") {
          label = feed.tone === "warning" ? "\u884C\u60C5\u66F4\u65B0\u5F02\u5E38" : "\u7B49\u5F85\u65B0\u7684\u62A5\u4EF7";
          description = feed.detail || feed.label;
        } else if ((previous.tone === "warning" || previous.tone === "idle") && feed.tone === "ready") {
          label = "\u6536\u5230\u65B0\u7684\u62A5\u4EF7";
          description = source;
        } else if (state.data.suspended) {
          label = "\u66F4\u65B0\u6682\u505C";
          description = "\u7CFB\u7EDF\u4F11\u7720\u3002";
        }
      }
      if (!label) return;
      const sample = state.data.histories?.[code]?.at(-1);
      addEvent(code, { at: Date.now(), label, description, sampleAt: sample?.at, samplePrice: sample?.price });
    }
    function addEvent(code, event) {
      const record = { id: ++state.eventSerial, ...event };
      eventRecords.set(code, [record, ...eventRecords.get(code) || []].slice(0, 16));
    }
    function recordAlert(code, hit, label, entry) {
      addEvent(code, {
        at: hit.triggeredAt,
        label: "\u63D0\u9192\u89E6\u53D1",
        description: label,
        sensitive: hit.type === "pnl_amount",
        sampleAt: entry?.quote?.quotedAt ?? entry?.received,
        samplePrice: entry?.quote?.price
      });
      if (state.active && state.panel === "events" && state.code === code) paintEvents(readSamples());
    }
    function paintWatchlist(stocks, quotes) {
      const own = new Set(stocks.map((stock) => stock.code));
      for (const [code, row] of rows) {
        if (own.has(code)) continue;
        row.root.remove();
        rows.delete(code);
        feeds.delete(code);
        eventRecords.delete(code);
      }
      let count = 0;
      for (const stock of stocks) {
        const code = stock.code, market = marketForSymbol3(code);
        let row = rows.get(code);
        if (!row) {
          const root = element("button", "", "pmw-watch-row");
          root.type = "button";
          root.dataset.action = "select";
          root.dataset.key = code;
          row = { root, name: element("strong"), label: element("small"), price: element("span"), change: element("span") };
          root.append(row.name, row.price, row.label, row.change);
          nodes.watchlist.append(root);
          rows.set(code, row);
        }
        const { quote, error } = quotes[code] || {};
        row.root.hidden = state.market !== "all" && state.market !== market;
        if (!row.root.hidden) count++;
        const pressed = String(state.code === code);
        if (row.root.getAttribute("aria-pressed") !== pressed) row.root.setAttribute("aria-pressed", pressed);
        const warning = feeds.get(code);
        const issue = error ? "\u66F4\u65B0\u5931\u8D25" : !quote ? "\u7B49\u5F85\u62A5\u4EF7" : warning?.tone === "warning" ? warning.label : "";
        row.label.classList.toggle("pmw-warning", Boolean(issue));
        setText(row.name, stock.name);
        setText(row.label, issue || [displaySymbol(code), quote?.session === "pre" ? "\u76D8\u524D" : quote?.session === "post" ? "\u76D8\u540E" : MARKET_LABEL[market]].join(" \xB7 "));
        const title = [stock.name, displaySymbol(code), issue, "\u2191 \u2193 \u79FB\u52A8\uFF0C\u56DE\u8F66\u5207\u6362"].filter(Boolean).join(" \xB7 ");
        if (row.root.title !== title) row.root.title = title;
        setText(row.price, marketPrice(quote?.price, code));
        setText(row.change, percent2(quote?.changePct));
        setDirection(row.change, quote?.changePct);
      }
      setText(nodes.count, state.market === "all" ? String(stocks.length) : `${count} / ${stocks.length}`);
      nodes.emptyWatch.hidden = count > 0;
    }
    function paintQuote(stock, entry) {
      const code = stock.code;
      const feed = feeds.get(code);
      const quote = entry?.quote;
      const presentation = quotePresentation(entry, state.data.state.settings.interval);
      setText(nodes.symbol, `${displaySymbol(code)}  \xB7  ${MARKET_LABEL[marketForSymbol3(code)]}`);
      setText(nodes.name, stock.name);
      setMarketQuotePrice(nodes.price, entry, code, { interval: state.data.state.settings.interval, active: state.active, motion: state.data.state.settings.motion, suspended: state.data.suspended, replay: Boolean(state.replay) });
      setText(nodes.change, quote && Number.isFinite(quote.changePct) ? [Number.isFinite(quote.change) ? signed(quote.change) : "", percent2(quote.changePct)].filter(Boolean).join("  ") : "");
      setDirection(nodes.change, quote?.changePct);
      setText(nodes.currency, currency(code));
      setText(nodes.presence, state.replay ? "\u5F53\u524D\u62A5\u4EF7 \xB7 " + feed.label : entry?.error && quote ? "\u66F4\u65B0\u5931\u8D25 \xB7 \u4E0A\u6B21\u62A5\u4EF7" : feed.label);
      nodes.presence.dataset.tone = state.replay ? "idle" : feed.tone;
      setText(nodes.source, sourceLabel(entry));
      setText(nodes.session, presentation.session);
      const zone = code.startsWith("gb_") ? " \u7F8E\u4E1C" : " UTC+8";
      const sourceTime = Number.isFinite(quote?.quotedAt) ? "\u6E90\u65F6\u95F4 " + timeLabel(quote.quotedAt, code, quote.timePrecision, true) + zone : "";
      const receipt = Number.isFinite(entry?.received) ? "\u63A5\u6536 " + timeLabel(entry.received, code, "second", true) + zone : "";
      setText(nodes.time, sourceTime || receipt);
      nodes.time.title = [sourceTime, receipt, presentation.basis].filter(Boolean).join("\n");
    }
    function setPanel() {
      const showDepth = state.panel === "depth";
      nodes.depth.hidden = !showDepth || Boolean(state.replay);
      nodes.depthReplay.hidden = !showDepth || !state.replay;
      nodes.events.hidden = showDepth;
      for (const item of host.querySelectorAll('[data-action="panel"], [data-action="filter"]')) {
        const active = item.dataset.action === "panel" ? state.panel : state.market;
        item.setAttribute("aria-pressed", String(item.dataset.key === active));
      }
    }
    function paintEvents(samples) {
      const records = eventRecords.get(state.code) || [];
      const privateMode = state.data.state.settings.private;
      button2("replay").disabled = samples.length < 2;
      setText(nodes.storedSamples, `${samples.length} \u6761\u6837\u672C`);
      nodes.noEvents.hidden = records.length > 0;
      const locatable = new Set(records.filter((record) => samples.length > 1 && samples.some((sample) => sample.at === record.sampleAt && sample.price === record.samplePrice)).map((record) => record.id));
      const key = [state.code, records[0]?.id, privateMode, ...locatable].join("/");
      if (eventListRendered === key) return;
      eventListRendered = key;
      const wasFocused = nodes.eventList.contains(document.activeElement);
      const selectedEvent = document.activeElement?.dataset?.key;
      nodes.eventList.replaceChildren();
      for (const record of records) {
        const item = element("li", "", "pmw-event");
        const time2 = element("time", timeLabel(record.at, state.code, "second", true));
        time2.dateTime = new Date(record.at).toISOString();
        const description = record.sensitive && privateMode ? "\u6301\u4ED3\u76C8\u4E8F\u63D0\u9192\uFF08\u91D1\u989D\u5DF2\u9690\u85CF\uFF09" : record.description;
        item.append(time2, element("strong", record.label), element("p", description));
        if (locatable.has(record.id)) {
          const locate = element("button", "\u5B9A\u4F4D\u5BF9\u5E94\u62A5\u4EF7");
          locate.type = "button";
          locate.dataset.action = "event";
          locate.dataset.key = String(record.id);
          item.append(locate);
        }
        nodes.eventList.append(item);
      }
      if (wasFocused) (nodes.eventList.querySelector(`[data-key="${selectedEvent}"]`) || button2("replay")).focus({ preventScroll: true });
    }
    function paintReplay() {
      if (!state.replay) return;
      const { samples, cursor } = state.replay;
      const sample = samples[cursor];
      const code = state.code;
      const readTime = timeLabel(sample.at, code, sample.timePrecision, true) + (code.startsWith("gb_") ? " \u7F8E\u4E1C" : " UTC+8");
      const price = marketPrice(sample.price, code) + " " + currency(code);
      setText(nodes.samplePrice, price);
      setText(nodes.sampleTime, (sample.receivedTime ? "\u672C\u673A\u63A5\u6536 " : "\u6E90\u65F6\u95F4 ") + readTime);
      setText(nodes.sampleCount, `${cursor + 1} / ${samples.length}`);
      nodes.cursor.max = String(samples.length - 1);
      nodes.cursor.value = String(cursor);
      nodes.cursor.setAttribute("aria-valuetext", `${cursor + 1} / ${samples.length}\uFF0C${readTime}\uFF0C${price}`);
      nodes.sampleChart.setAttribute("aria-label", `\u672C\u6B21\u8FD0\u884C\u91C7\u96C6\u7684 ${samples.length} \u6761\u62A5\u4EF7\u6837\u672C\uFF0C\u6240\u9009 ${readTime} ${price}`);
      button2("previous").disabled = cursor === 0;
      button2("next").disabled = cursor === samples.length - 1;
      renderSampleChart(nodes.sampleChart, samples, cursor, code);
    }
    function requestBenchmark() {
      if (benchmark.pending || Date.now() - benchmark.attempted < 6e4) return;
      benchmark.attempted = Date.now();
      benchmark.pending = true;
      benchmark.error = false;
      Promise.resolve().then(() => api2.chartMinutes(benchmarkCode)).then((result) => {
        benchmark.result = { ...result, byMinute: new Map(result.points.map((point) => [point.minute, point.price])) };
      }).catch(() => {
        benchmark.error = true;
      }).finally(() => {
        benchmark.pending = false;
        paintBenchmark();
      });
    }
    function paintBenchmark() {
      if (!state.active) return;
      nodes.comparison.hidden = Boolean(state.replay) || marketForSymbol3(state.code) !== "cn" || state.code === benchmarkCode;
      if (nodes.comparison.hidden) return;
      const enabled = benchmark.enabled && chart.period === "minute";
      button2("compare").setAttribute("aria-pressed", String(enabled));
      nodes.relative.hidden = true;
      if (!enabled) {
        setText(nodes.compareStatus, "");
        return;
      }
      if (state.data.suspended) {
        setText(nodes.compareStatus, "\u4F11\u7720\u5DF2\u6682\u505C");
        return;
      }
      const stock = chart.result;
      const point = stock?.points?.[chart.hover ?? stock.points.length - 1];
      if (!(stock?.previousClose > 0) || !point) {
        setText(nodes.compareStatus, chart.loading ? "\u7B49\u5F85\u6807\u7684\u5206\u65F6\u2026" : "\u6807\u7684\u5206\u65F6\u6216\u6628\u6536\u6682\u4E0D\u53EF\u7528");
        return;
      }
      requestBenchmark();
      const index = benchmark.result;
      const indexPrice = index?.byMinute.get(point.minute);
      if (!index || index.date !== stock.date || !(index.previousClose > 0) || !(indexPrice > 0)) {
        setText(nodes.compareStatus, benchmark.pending ? "\u6B63\u5728\u83B7\u53D6\u6307\u6570\u5206\u65F6\u2026" : benchmark.error ? "\u6307\u6570\u5206\u65F6\u8FDE\u63A5\u5931\u8D25" : "\u8BE5\u4EA4\u6613\u65E5\u6216\u5206\u949F\u6682\u65E0\u53EF\u5BF9\u7167\u7684\u6307\u6570\u62A5\u4EF7");
        return;
      }
      const stockChange = (point.price / stock.previousClose - 1) * 100;
      const indexChange = (indexPrice / index.previousClose - 1) * 100;
      const gap = stockChange - indexChange;
      setText(nodes.compareStatus, [stock.date + " " + minuteText(point.minute), index.source || "\u817E\u8BAF\u516C\u5F00\u884C\u60C5", benchmark.error ? "\u6307\u6570\u4FDD\u7559\u4E0A\u6B21\u91C7\u6837" : "\u53EF\u80FD\u5EF6\u8FDF"].join(" \xB7 "));
      setText(nodes.relativeStock, percent2(stockChange));
      setText(nodes.relativeIndex, percent2(indexChange));
      setText(nodes.relativeGap, signed(gap) + " \u4E2A\u767E\u5206\u70B9");
      setDirection(nodes.relativeStock, stockChange);
      setDirection(nodes.relativeIndex, indexChange);
      setDirection(nodes.relativeGap, gap);
      nodes.relative.hidden = false;
    }
    function update(data2, active = true) {
      state.active = active;
      if (!data2?.state) return;
      state.data = data2;
      const { stocks, selected, settings: settings2 } = data2.state;
      const quotes = data2.quotes || {};
      const source = data2.quoteSource || {};
      const stock = stocks.find((item) => item.code === selected);
      if (!stock) return;
      if (state.code !== selected) {
        state.code = selected;
        state.replay = null;
      }
      const entry = quotes[selected];
      const custom = settings2.quoteSourceMode === "custom" && (!source.markets || source.markets.includes(marketForSymbol3(selected)));
      const wantChart = active && !data2.suspended && !state.replay;
      const wantDepth = wantChart && state.panel === "depth";
      if (active) {
        nodes.chart.hidden = Boolean(state.replay);
        nodes.replay.hidden = !state.replay;
        setPanel();
      }
      chart.update(selected, wantChart, custom && source.seriesConfigured ? source.seriesRevision ?? 0 : null);
      for (const item of stocks) trackFeed(item.code, quotes[item.code]);
      const ownBook = entry?.quote?.source === "custom" && entry.quote.details?.book;
      const depthEntry = ownBook && !Number.isFinite(ownBook.snapshotAt) ? { ...entry, quote: { ...entry.quote, details: { ...entry.quote.details, book: { ...ownBook, quotedAt: null } } } } : entry;
      details.update(selected, wantDepth, { entry: depthEntry, custom, source: source.name, interval: settings2.interval });
      if (!active) {
        setMarketQuotePrice(nodes.price, entry, selected, { active: false });
        return;
      }
      paintWatchlist(stocks, quotes);
      paintQuote(stock, entry);
      if (state.panel === "events") paintEvents(readSamples());
      if (state.replay) paintReplay();
      paintBenchmark();
    }
    function setCursor(value) {
      if (!state.replay) return;
      state.replay.cursor = Math.max(0, Math.min(value, state.replay.samples.length - 1));
      paintReplay();
    }
    nodes.watchlist.addEventListener("keydown", (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return;
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
      const visible = Array.from(nodes.watchlist.querySelectorAll("button:not([hidden])"));
      const i = visible.indexOf(event.target);
      if (i < 0) return;
      event.preventDefault();
      const last = visible.length - 1;
      const next = { ArrowDown: Math.min(last, i + 1), ArrowUp: Math.max(0, i - 1), Home: 0, End: last };
      visible[next[event.key]].focus();
    });
    host.addEventListener("click", (event) => {
      const control = event.target.closest("[data-action]");
      if (!control || !state.active || !state.data) return;
      const { action, key } = control.dataset;
      if (action === "select") {
        onSelectSymbol(key);
        return;
      }
      if (action === "filter") state.market = key;
      else if (action === "panel") state.panel = key;
      else if (action === "compare") {
        benchmark.enabled = chart.period !== "minute" || !benchmark.enabled;
        if (chart.period !== "minute") nodes.chart.querySelector('[data-period="minute"]').click();
      } else if (action === "exit") {
        const trigger = state.replay?.trigger;
        state.replay = null;
        update(state.data, state.active);
        const restore = trigger?.isConnected ? trigger : trigger?.dataset.key && nodes.eventList.querySelector(`[data-key="${trigger.dataset.key}"]`);
        (restore?.isConnected && !restore.disabled ? restore : button2("replay")).focus({ preventScroll: true });
        return;
      } else if (action === "previous" || action === "next") {
        if (!state.replay) return;
        setCursor(state.replay.cursor + (action === "next" ? 1 : -1));
        if (control.disabled) nodes.cursor.focus({ preventScroll: true });
        return;
      } else if (action === "event" || action === "replay") {
        const samples = readSamples();
        if (samples.length < 2) return;
        const record = action === "event" ? eventRecords.get(state.code)?.find((item) => String(item.id) === key) : null;
        const cursor = record ? samples.findIndex((sample) => sample.at === record.sampleAt && sample.price === record.samplePrice) : samples.length - 1;
        if (cursor < 0) return;
        state.replay = { samples: [...samples], cursor, trigger: control };
        update(state.data, state.active);
        nodes.cursor.focus();
        return;
      } else return;
      update(state.data, state.active);
    }, { signal: actions.signal });
    nodes.cursor.addEventListener("input", () => setCursor(nodes.cursor.valueAsNumber), { signal: actions.signal });
    const redraw = () => {
      if (state.active && state.replay) paintReplay();
    };
    const resize = new ResizeObserver(redraw);
    resize.observe(nodes.sampleChart);
    const theme = new MutationObserver(redraw);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] });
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
      host.classList.remove("pro-market-workspace");
    }
    return { update, recordAlert, destroy };
  }

  // renderer-modules/system-appearance.js
  var applied = /* @__PURE__ */ new WeakMap();
  var accentPattern = /^#[0-9a-f]{6}$/i;
  var parse = (value) => [1, 3, 5].map((start) => Number.parseInt(value.slice(start, start + 2), 16));
  var hex = (color) => "#" + color.map((value) => value.toString(16).padStart(2, "0")).join("");
  var mix = (a, b2, amount2) => a.map((value, index) => Math.round(value + (b2[index] - value) * amount2));
  var linear = (value) => value <= 10 ? value / (255 * 12.92) : ((value / 255 + 0.055) / 1.055) ** 2.4;
  var luminance = ([red, green, blue]) => 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
  function contrast(a, b2) {
    const first = luminance(a), second = luminance(b2);
    return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
  }
  function readableSystemAccent(value, dark) {
    if (!accentPattern.test(value || "")) return "";
    const color = parse(value);
    const backdrop = parse(dark ? "#1c1f26" : "#ffffff");
    const soft = parse(dark ? "#252a34" : "#edf0f3");
    const ink = parse(dark ? "#ffffff" : "#000000");
    for (let step = 0; step <= 20; step++) {
      const candidate = mix(color, ink, step / 20);
      const selected = mix(backdrop, candidate, 0.12);
      if ([backdrop, soft, selected].every((background) => contrast(candidate, background) >= 4.5)) return hex(candidate);
    }
    return hex(ink);
  }
  function applyAppearance(data2, mode, root = document.documentElement) {
    const dark = mode === "dark" || mode === "system" && Boolean(data2.dark);
    const source = mode === "system" ? data2.accent : null;
    const previous = applied.get(root);
    if (previous?.dark === dark && previous.source === source) return dark;
    applied.set(root, { dark, source });
    const accent = readableSystemAccent(source, dark);
    root.classList.toggle("dark", dark);
    root.classList.toggle("system-accent", Boolean(accent));
    if (accent) {
      root.style.setProperty("--system-accent", accent);
      root.style.setProperty("--minute-shade", accent + "33");
      root.style.setProperty("--minute-shade-end", accent + "05");
    } else {
      for (const variable of ["--system-accent", "--minute-shade", "--minute-shade-end"]) root.style.removeProperty(variable);
    }
    return dark;
  }

  // renderer.js
  var data;
  var tab = "home";
  var settingsPanel = "general";
  var positionCode;
  var toastTimer;
  var searchTimer;
  var searchEpoch = 0;
  var tabRevision = 0;
  var liveMood = "loading";
  var previewUntil = 0;
  var motionPreview = "loading";
  var featureCode = "";
  var lastFeatureQuote = 0;
  var wasOpen = false;
  var emotion;
  var session;
  var alerts;
  var lastMarketScene;
  var sourceFormEpoch = 0;
  var searchComposing = false;
  var refreshRequested = false;
  var stockRows = { "home-stocks": /* @__PURE__ */ new Map(), "watch-stocks": /* @__PURE__ */ new Map() };
  var portfolioCards = /* @__PURE__ */ new Map();
  var positionDisplays = /* @__PURE__ */ new WeakMap();
  var tabScroll = /* @__PURE__ */ new Map();
  var updateStatus = { available: false, checking: false };
  var openFeedback = createFeedbackForm({
    submit: (value) => api.feedback(value),
    context: () => data.version + " \xB7 " + (navigator.userAgent.includes("Mac") ? "macOS" : "Windows"),
    open: () => openDialog("feedback-dialog")
  });
  $("feedback-open").onclick = openFeedback;
  function paintUpdate(value = updateStatus) {
    updateStatus = value;
    $("update-banner").hidden = !value.available;
    $("update-title").textContent = "\u725B\u6765\u76EF\u76D8 " + (value.version || "") + " \u5DF2\u53D1\u5E03";
    $("update-note").textContent = (value.notes || []).slice(0, 2).join(" \xB7 ");
    const label = $("update-status");
    if (label) label.textContent = value.checking ? "\u6B63\u5728\u68C0\u67E5\u66F4\u65B0\u2026" : value.error || (value.available ? "\u53D1\u73B0\u65B0\u7248\u672C " + value.version : value.checkedAt ? "\u5F53\u524D\u5DF2\u662F\u6700\u65B0\u7248\u672C" : "\u5F53\u524D\u7248\u672C " + data.version);
    if ($("check-update")) $("check-update").disabled = value.checking;
  }
  $("update-download").onclick = () => perform(api.updates("download"));
  api.onUpdate(paintUpdate);
  var moods = new MarketMood();
  var marketChart = new MarketChart($("market-chart"), { history: api.chartHistory, minutes: api.chartMinutes, customSeries: api.customSeries });
  var marketDetails = new MarketDetails($("market-details"), api.marketDetails);
  var marketNews = new MarketNews($("market-news"), {
    request: api.marketNews,
    open: (id) => perform(api.openNews(id)),
    translate: api.translateNews,
    save: api.newsPreferences,
    select: selectStock
  });
  function revealStockNews() {
    if (tab !== "home") changeTab("home");
    marketNews.setScope("stock");
    $("market-news-title").focus();
  }
  $("show-market-news").onclick = revealStockNews;
  $("show-market-details").onclick = () => $("market-details-title").focus();
  $("show-market-chart").onclick = () => $("market-chart-title").focus();
  api.onNewsArrived(() => {
    if (data) revealStockNews();
  });
  var bull = makeMotion($("bull"));
  var wood = makeMotion($("wood-canvas"));
  var gallery = makeMotion($("motion-canvas"));
  wood.state("muyu");
  var voice = new TapVoice("assets/audio/niulai-tap.wav");
  var mamaVoice = new MamaVoice();
  var sounds = { rise: new Audio("assets/audio/niulai.mp3"), fall: new Audio("assets/audio/mama.mp3") };
  var titles = { home: "\u76EF\u76D8", watchlist: "\u81EA\u9009", portfolio: "\u6301\u4ED3", orderbook: "\u63D2\u4EF6\u5DE5\u574A", muyu: "\u6728\u9C7C", settings: "\u8BBE\u7F6E" };
  var selectedStock = () => data.state.stocks.find((stock) => stock.code === data.state.selected);
  var settings = () => data.state.settings;
  var quiet = () => isQuietOfficeActive(settings().quietOffice);
  var currentEntry = () => data.quotes[data.state.selected];
  var money = (value) => settings().private ? "\u2022\u2022\u2022\u2022" : signed(value);
  function toast(message) {
    const status = $("toast");
    const surface = document.querySelector("dialog[open]") || document.body;
    if (status.parentElement !== surface) surface.append(status);
    status.textContent = String(message).replace(/^Error invoking remote method '[^']+': Error: /, "");
    status.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => status.hidden = true, 3500);
  }
  var activePlugin = null;
  var workshopCatalog = $("plugin-workshop-catalog");
  var workshopTool = $("plugin-workshop-tool");
  var workshopTitle = $("plugin-workshop-tool-title");
  var headerActions = document.querySelector(".header-actions");
  var appFooter = document.querySelector(".app-footer");
  var desktopPlugins = mountDesktopPlugins($("desktop-plugins"), {
    select: (code) => selectStock(code, true)
  });
  var proWorkspace;
  var workshop = mountPluginWorkshop($("view-orderbook"), {
    api,
    toast,
    open: changePlugin,
    close: () => changePlugin(null),
    confirmUninstall(plugin, run) {
      setText($("confirm-title"), "\u5378\u8F7D" + plugin.name);
      setText($("confirm-message"), "\u5378\u8F7D\u4F1A\u6E05\u9664\u672C\u8F6E\u6A21\u62DF\u8BB0\u5F55\u3002");
      $("confirm-accept").onclick = async () => {
        const accept = $("confirm-accept");
        accept.disabled = true;
        try {
          if (await run()) $("confirm-dialog").close();
        } finally {
          accept.disabled = false;
        }
      };
      openDialog("confirm-dialog");
    }
  });
  var changeOrderbookVisibility = mountOrderbookPanel($("orderbook-pane"), {
    api,
    toast,
    selected: () => data?.state?.selected,
    statusChanged: workshop.orderbookChanged
  });
  function setHidden(node, hidden) {
    if (node.hidden !== hidden) node.hidden = hidden;
  }
  function changePlugin(plugin) {
    if (activePlugin === plugin) return;
    activePlugin = plugin;
    tabRevision++;
    render();
    window.scrollTo(0, 0);
    if (plugin) workshopTitle.focus({ preventScroll: true });
  }
  function syncPluginVisibility() {
    const onWorkshop = tab === "orderbook";
    const shown = onWorkshop && !document.hidden;
    const enabled = data.state.settings.workshopPlugins;
    if (activePlugin && !activePlugin.external && !enabled[activePlugin.id]) activePlugin = null;
    const id = activePlugin?.id;
    const orderbook = id === "orderbook";
    const pro = id === "pro-market";
    setHidden(workshopCatalog, Boolean(id));
    setHidden(workshopTool, !id);
    setHidden(headerActions, onWorkshop && !id);
    setHidden(appFooter, onWorkshop && !id);
    setHidden($("orderbook-pane"), !orderbook);
    setHidden($("pro-market-workspace"), !pro);
    if (id) setText(workshopTitle, activePlugin.name);
    changeOrderbookVisibility(shown && orderbook);
    const legacyPanel = shown && (id === "heatmap" || id === "replay") ? id : null;
    if (legacyPanel) desktopPlugins.update(data);
    desktopPlugins.setActive(legacyPanel);
    if (enabled["pro-market"]) {
      proWorkspace ??= createProMarketWorkspace({
        host: $("pro-market-workspace"),
        api,
        onSelectSymbol: (code) => selectStock(code, false)
      });
      proWorkspace.update(data, shown && pro);
    } else if (proWorkspace) {
      proWorkspace.destroy();
      proWorkspace = void 0;
    }
    workshop.update(enabled, shown && !id);
  }
  async function perform(task, done) {
    try {
      const result = await task;
      done?.(result);
      return result;
    } catch (error) {
      toast(error.message);
    }
  }
  function readJson(key) {
    try {
      return JSON.parse(localStorage.getItem(key) || "null");
    } catch {
      return null;
    }
  }
  function storeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      toast("\u672C\u673A\u5B58\u50A8\u6682\u4E0D\u53EF\u7528");
    }
  }
  function openDialog(id) {
    for (const dialog of document.querySelectorAll("dialog[open]")) dialog.close();
    $(id).showModal();
    syncMotion();
  }
  function stopAudio() {
    voice.stop();
    mamaVoice.stop();
    for (const sound of Object.values(sounds)) {
      sound.pause();
      sound.currentTime = 0;
    }
  }
  function playPetVoice() {
    if (!settings().sound || settings().muted || quiet() || data.suspended) return;
    stopAudio();
    const sound = sounds[currentEntry()?.quote?.changePct < 0 ? "fall" : "rise"];
    sound.volume = settings().volume;
    sound.play().catch(() => toast("\u58F0\u97F3\u672A\u80FD\u64AD\u653E"));
  }
  function syncMotion() {
    if (!data) return;
    const visible = !document.hidden && !data.suspended;
    const modal = Boolean(document.querySelector("dialog[open]"));
    const moving = settings().motion && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const marketScene = visible && tab === "home" && !modal && moving;
    if (marketScene !== lastMarketScene) {
      lastMarketScene = marketScene;
      api.reportScene(marketScene).catch(() => {
      });
    }
    bull.configure(visible && tab === "home" && !modal, moving);
    wood.configure(visible && tab === "muyu" && !modal, moving);
    gallery.configure(visible && $("motion-dialog").open, moving);
    if (!visible) stopAudio();
  }
  function updateMood() {
    if (!data) return;
    const entry = currentEntry();
    const health = quoteHealth(entry, settings().interval);
    liveMood = settings().autoActions ? moods.update(entry?.quote ? { ...entry.quote, received: entry.received } : null, entry?.error || (entry?.quote && health.warning ? health.message : null), Date.now(), settings().interval, data.state.selected) : "idle";
    liveMood = desktopMood(liveMood, data, data.state.selected);
    const spec = catalog.find((item) => item.id === liveMood);
    setText($("pet-state"), spec.label);
    if (Date.now() > previewUntil) bull.state(liveMood);
    if (settings().muted || quiet() || data.suspended) stopAudio();
    if (!settings().mamaSound) mamaVoice.stop();
    if (!settings().muyuSound) voice.stop();
    syncMotion();
  }
  function renderPosition(container, stock, entry) {
    const result = position(stock, entry?.quote), privateMode = settings().private;
    const empty = result ? "" : stock.cost && stock.shares ? "\u6301\u4ED3\u5DF2\u4FDD\u5B58\uFF0C\u7B49\u5F85\u884C\u60C5" : "\u5C1A\u672A\u8BBE\u7F6E\u6301\u4ED3";
    let display = positionDisplays.get(container);
    if (display?.empty !== empty) {
      display = { empty, cells: [] };
      if (empty) container.replaceChildren(element("p", empty, "position-empty"));
      else {
        const grid = element("div", "", "pnl-grid");
        display.cells = ["\u4ECA\u65E5\u76C8\u4E8F", "\u7D2F\u8BA1\u76C8\u4E8F"].map((label) => {
          const cell = element("div"), title = element("small"), amount2 = element("strong");
          cell.append(title, amount2);
          grid.append(cell);
          return { label, title, amount: amount2 };
        });
        container.replaceChildren(grid);
      }
      positionDisplays.set(container, display);
    }
    if (result) {
      const values = [result.today, result.total], unit = currency(stock.code);
      for (const [index, { label, title, amount: amount2 }] of display.cells.entries()) {
        setText(title, label + " \xB7 " + unit);
        setText(amount2, money(values[index]));
        setAttributeValue(amount2, "class", privateMode ? "" : tone(values[index]));
      }
    }
    return result;
  }
  function renderStocks(id) {
    const full = id === "watch-stocks";
    const container = $(id);
    const rows = stockRows[id];
    const { stocks, selected } = data.state;
    const codes = new Set(stocks.map((stock) => stock.code));
    const now = Date.now(), second = Math.floor(now / 1e3), interval = settings().interval;
    for (const [code, item] of rows) {
      if (!codes.has(code)) {
        item.row.remove();
        rows.delete(code);
      }
    }
    for (const [index, stock] of stocks.entries()) {
      const entry = data.quotes[stock.code], quote = entry?.quote;
      let item = rows.get(stock.code);
      if (!item) {
        const row = element("div", "", "stock-row");
        const button2 = element("button", "", "stock-main");
        const name = element("div"), price = element("div");
        item = {
          row,
          button: button2,
          price,
          name: element("strong"),
          code: element("small"),
          value: element("strong"),
          change: element("small", "", "stock-change"),
          warning: element("small", "", "stock-warning"),
          percent: element("span")
        };
        if (full) {
          name.append(item.name, item.code);
          price.append(item.value, item.change, item.warning);
        } else {
          const metadata = element("div", "", "stock-meta");
          metadata.append(item.code, item.warning);
          name.append(item.name, metadata);
          price.append(item.value, item.change);
        }
        button2.append(name, price);
        if (full) button2.append(item.percent);
        button2.onclick = () => selectStock(stock.code);
        row.append(button2);
        if (full) {
          const actions = element("div", "", "row-actions");
          const edit = element("button", "\u6301\u4ED3");
          edit.onclick = () => openPosition(stock.code);
          item.remove = element("button", "\u79FB\u51FA");
          item.remove.onclick = () => confirmRemove(data.state.stocks.find((current) => current.code === stock.code));
          actions.append(edit, item.remove);
          row.append(actions);
        }
        rows.set(stock.code, item);
      }
      const active = stock.code === selected;
      if (item.active !== active) {
        item.active = active;
        item.row.classList.toggle("selected", active);
        item.button.setAttribute("aria-current", String(active));
      }
      if (item.remove && item.remove.disabled !== (stocks.length === 1)) {
        item.remove.disabled = stocks.length === 1;
        item.remove.title = item.remove.disabled ? "\u8BF7\u4FDD\u7559\u81F3\u5C11\u4E00\u53EA\u81EA\u9009" : "";
      }
      if (container.children[index] !== item.row) container.insertBefore(item.row, container.children[index] || null);
      const fields2 = [
        stock.name,
        entry?.received,
        entry?.error,
        entry?.transport,
        quote?.price,
        quote?.changePct,
        quote?.code,
        quote?.market,
        quote?.source,
        quote?.sourceName,
        quote?.fallbackFrom,
        quote?.session,
        quote?.quotedAt,
        quote?.time,
        quote?.timePrecision,
        quote?.regular?.price,
        interval,
        quote ? second : 0
      ];
      if (item.fields && fields2.every((value, field) => Object.is(value, item.fields[field]))) continue;
      item.fields = fields2;
      const presentation = quotePresentation(entry, interval, now);
      const warning = quote && presentation.warning ? presentation.message : "";
      setAttributeValue(item.row, "title", [stock.name, warning, presentation.detail].filter(Boolean).join("\n"));
      setAttributeValue(item.button, "aria-label", "\u76EF\u76D8 " + stock.name + (warning ? "\uFF0C" + warning : ""));
      setText(item.name, stock.name);
      setText(item.code, displaySymbol(stock.code) + (presentation.label && (full || !warning) ? " \xB7 " + presentation.label : ""));
      const color = tone(quote?.changePct);
      const percent3 = Number.isFinite(quote?.changePct) ? signed(quote.changePct) + "%" : "";
      setAttributeValue(item.price, "class", "stock-price " + color);
      setText(item.value, marketPrice(quote?.price, stock.code));
      setText(item.change, percent3 || (quote ? "\u6DA8\u8DCC\u5E45\u672A\u63D0\u4F9B" : "\u7B49\u5F85\u884C\u60C5"));
      setText(item.warning, full ? warning : warning ? "\u5F85\u66F4\u65B0" : "");
      const hideWarning = !warning;
      if (item.warning.hidden !== hideWarning) item.warning.hidden = hideWarning;
      if (full) {
        setText(item.percent, percent3 || "\u2014");
        setAttributeValue(item.percent, "class", "stock-pct " + color);
        setAttributeValue(item.remove, "aria-label", "\u79FB\u51FA " + stock.name);
      }
    }
    if (!full) setText($("stock-count"), stocks.length);
  }
  function renderPortfolio() {
    const container = $("portfolio-list");
    const held = data.state.stocks.filter((stock) => stock.cost > 0 && stock.shares > 0);
    for (const [code, item] of portfolioCards) {
      if (!held.some((stock) => stock.code === code)) {
        item.card.remove();
        portfolioCards.delete(code);
      }
    }
    const empty = container.querySelector(".portfolio-empty");
    if (held.length) empty?.remove();
    else if (!empty) container.append(element("p", "\u6682\u65E0\u6301\u4ED3\u8BB0\u5F55\u3002\u53EF\u4E3A\u4EFB\u4E00\u81EA\u9009\u8BBE\u7F6E\u6210\u672C\u548C\u80A1\u6570\u3002", "position-empty portfolio-empty"));
    for (const [index, stock] of held.entries()) {
      let item = portfolioCards.get(stock.code);
      if (!item) {
        const card = element("article", "", "card portfolio-item");
        const header = element("div", "", "section-heading"), title = element("div");
        item = {
          card,
          name: element("h2"),
          content: element("div"),
          holding: element("span"),
          percent: element("span"),
          status: element("p", "", "footnote")
        };
        const details = element("div", "", "holding-details");
        details.append(item.holding, item.percent);
        title.append(item.name, element("p", displaySymbol(stock.code) + " \xB7 " + currency(stock.code)));
        const edit = element("button", "\u7F16\u8F91", "link-button");
        edit.onclick = () => openPosition(stock.code);
        header.append(title, edit);
        card.append(header, item.content, details, item.status);
        portfolioCards.set(stock.code, item);
      }
      const entry = data.quotes[stock.code];
      setText(item.name, stock.name);
      const result = renderPosition(item.content, stock, entry);
      setText(item.holding, settings().private ? "\u6210\u672C\u4E0E\u80A1\u6570\u5DF2\u9690\u85CF" : `\u6210\u672C ${fmt(stock.cost, 3)} \xB7 ${stock.shares} \u80A1`);
      setText(item.percent, settings().private || !result ? "" : signed(result.percent) + "%");
      setAttributeValue(item.percent, "class", settings().private ? "" : tone(result?.percent));
      const presentation = quotePresentation(entry, settings().interval);
      setAttributeValue(item.card, "title", presentation.detail);
      setText(item.status, presentation.summary);
      if (container.children[index] !== item.card) container.insertBefore(item.card, container.children[index] || null);
    }
  }
  function renderCounts() {
    if (!data) return;
    for (const [id, key] of [["wood-count", "session"], ["wood-today", "today"], ["wood-total", "total"]]) setText($(id), data.counts[key].toLocaleString("zh-CN"));
  }
  function syncControls() {
    for (const control of document.querySelectorAll("[data-setting]")) {
      if (document.activeElement === control) continue;
      const value = settings()[control.dataset.setting];
      if (control.type === "checkbox") {
        if (control.checked !== value) control.checked = value;
      } else if (control.value !== String(value)) control.value = value;
      if (control.type === "range") updateSliderValue(control);
    }
    for (const control of document.querySelectorAll("[data-quiet]")) {
      const value = settings().quietOffice[control.dataset.quiet];
      if (control.type === "checkbox") {
        if (control.checked !== value) control.checked = value;
      } else if (document.activeElement !== control && control.value !== value) control.value = value;
    }
  }
  function renderQuoteStatus() {
    if (!data?.state || document.hidden) return;
    const entry = currentEntry(), quote = entry?.quote;
    const presentation = quotePresentation(entry, settings().interval);
    if (tab === "home") {
      setText($("session"), presentation.session || marketSession(data.state.selected));
      const paused = data.suspended;
      const failed = Boolean(entry?.error);
      const status = paused ? "\u4F11\u7720\u5DF2\u6682\u505C" : failed ? quote ? "\u66F4\u65B0\u5EF6\u8FDF\uFF0C\u4FDD\u7559\u4E0A\u6B21\u62A5\u4EF7" : "\u6682\u672A\u53D6\u5F97\u62A5\u4EF7" : presentation.message;
      const source = quote && Number.isFinite(quote.quotedAt) ? [status, presentation.provider, "\u62A5\u4EF7 " + presentation.stamp].filter(Boolean).join(" \xB7 ") : paused || failed ? [status, quote && presentation.provider, quote && "\u63A5\u6536 " + time(entry.received)].filter(Boolean).join(" \xB7 ") : presentation.summary;
      setAttributeValue($("connection"), "class", "connection " + (paused || failed || presentation.warning ? "error" : quote ? "ok" : ""));
      setText($("connection"), source);
      $("quote-retry").hidden = !failed || paused;
      setAttributeValue($("connection"), "title", presentation.detail);
    }
    let footer = "\u7B49\u5F85\u884C\u60C5";
    if (data.suspended) footer = "\u7CFB\u7EDF\u4F11\u7720\uFF0C\u5DF2\u6682\u505C";
    else if (quiet()) footer = "\u5B89\u9759\u529E\u516C\u4E2D";
    else if (entry?.transport === "ndjson" && presentation.receipt) footer = ["\u672C\u673A\u63A5\u6536 " + presentation.receipt, presentation.timing].filter(Boolean).join(" \xB7 ");
    else if (quote?.market === "us") footer = presentation.basis;
    else if (quote) footer = quote.time ? "\u6E90\u65F6\u95F4 " + quote.time : "\u884C\u60C5\u6E90\u672A\u63D0\u4F9B\u6210\u4EA4\u65F6\u95F4";
    setText($("footer-status"), footer);
    setAttributeValue($("footer-status"), "title", presentation.detail);
  }
  function renderManualRefresh() {
    $("quote-retry").disabled = refreshRequested;
    $("refresh").disabled = refreshRequested;
    $("refresh").setAttribute("aria-busy", String(refreshRequested));
    $("refresh-label").textContent = refreshRequested ? "\u5237\u65B0\u4E2D\u2026" : "\u5237\u65B0\u884C\u60C5";
  }
  function updateMarketPanels(force = false) {
    if (!data) return;
    const stock = selectedStock();
    const active = tab === "home" && !document.hidden && !data.suspended;
    const { markets: markets2, name, seriesConfigured, seriesRevision } = data.quoteSource;
    const custom = settings().quoteSourceMode === "custom" && (!markets2 || markets2.includes(import_market_symbols6.default.marketForSymbol(stock.code)));
    marketChart.update(stock.code, active, custom && seriesConfigured ? seriesRevision : null);
    marketDetails.update(stock.code, active, { entry: currentEntry(), custom, source: name, interval: settings().interval, force });
    marketNews.update(stock, active, data.state.news, data.state.stocks);
  }
  function renderPrimaryQuote(stock, entry) {
    $("quote-step").hidden = data.state.stocks.length < 2;
    const quote = entry?.quote;
    setText($("quote-name"), stock.name);
    setText($("quote-code"), displaySymbol(stock.code) + " \xB7 " + currency(stock.code));
    setMarketQuotePrice($("price"), entry, stock.code, { interval: settings().interval, active: tab === "home", motion: settings().motion, suspended: data.suspended });
    setText($("change"), signed(quote?.change));
    setText($("percent"), Number.isFinite(quote?.changePct) ? signed(quote.changePct) + "%" : "\u2014");
    const className = "quote-number " + tone(quote?.changePct);
    if ($("quote-number").className !== className) $("quote-number").className = className;
  }
  function renderHome(stock, entry) {
    renderPosition($("home-position"), stock, entry);
    renderStocks("home-stocks");
    const samples = data.histories[stock.code] || [];
    setText($("sample-count"), samples.length < 2 ? "\u7B49\u5F85\u91C7\u6837" : samples.length + " \u4E2A\u6837\u672C");
    setText($("sample-start"), time(samples[0]?.at));
    setText($("sample-end"), time(samples.at(-1)?.at));
    drawSparkline($("sparkline"), samples, getComputedStyle($("sparkline")).getPropertyValue(entry?.quote?.changePct < 0 ? "--fall" : "--rise"));
  }
  function renderSourceStatus() {
    const status = $("source-runtime-status");
    if (!status) return;
    const text = settings().quoteSourceMode === "custom" ? streamStatusText(data.quoteSource) : "";
    if (status.hidden !== !text) status.hidden = !text;
    setText(status, text);
  }
  function render() {
    if (!data?.state) return;
    if (!document.hidden) {
      applyAppearance(data, settings().theme);
      setText($("app-version"), data.version);
      setAttributeValue($("privacy-toggle"), "aria-pressed", String(settings().private));
      setAttributeValue($("privacy-toggle"), "title", settings().private ? "\u663E\u793A\u6301\u4ED3\u91D1\u989D" : "\u9690\u85CF\u6301\u4ED3\u91D1\u989D");
      const stock = selectedStock(), entry = currentEntry();
      renderPrimaryQuote(stock, entry);
      if (tab === "home") renderHome(stock, entry);
      else if (tab === "watchlist") renderStocks("watch-stocks");
      else if (tab === "portfolio") renderPortfolio();
      else if (tab === "muyu") renderCounts();
      else if (tab === "settings") {
        syncControls();
        renderSourceStatus();
      }
      renderQuoteStatus();
    }
    syncPluginVisibility();
    updateMarketPanels();
    updateMood();
    processFeatures();
  }
  function applySnapshot(next) {
    if (!next?.state) return;
    const changedStock = data?.state.selected !== next.state.selected;
    data = next;
    if (changedStock) {
      moods.reset();
      featureCode = "";
      stopAudio();
    }
    if (tab === "settings" && !$("settings-content").hasChildNodes()) buildSettings();
    render();
  }
  function changeTab(next) {
    if (next === tab) return;
    tabScroll.set(tab, window.scrollY);
    tab = next;
    tabRevision++;
    for (const button2 of document.querySelectorAll("[data-tab]")) {
      button2.classList.toggle("active", button2.dataset.tab === tab);
      button2.setAttribute("aria-current", button2.dataset.tab === tab ? "page" : "false");
    }
    for (const view of document.querySelectorAll(".view")) view.hidden = view.id !== "view-" + tab;
    $("page-title").textContent = titles[tab];
    if (tab === "settings" && data) buildSettings();
    render();
    window.scrollTo(0, tabScroll.get(next) || 0);
  }
  function selectStock(code, returnHome = tab === "watchlist") {
    const revision = tabRevision;
    perform(api.stock("select", { code }), () => {
      if (!returnHome || revision !== tabRevision || data.state.selected !== code) return;
      changeTab("home");
      $("select-stock").focus();
    });
  }
  function openPosition(code = data.state.selected) {
    const stock = data.state.stocks.find((item) => item.code === code);
    positionCode = code;
    $("position-title").textContent = stock.name;
    $("position-currency").textContent = currency(code);
    $("cost").value = stock.cost || "";
    $("shares").value = stock.shares || "";
    $("clear-position").hidden = !stock.cost && !stock.shares;
    openDialog("position-dialog");
  }
  function confirmRemove(stock) {
    $("confirm-title").textContent = "\u79FB\u51FA\u81EA\u9009";
    $("confirm-message").textContent = `\u5C06\u300C${stock.name}\u300D\u79FB\u51FA\u81EA\u9009${stock.cost && stock.shares ? "\uFF0C\u5E76\u6E05\u9664\u5176\u672C\u673A\u6301\u4ED3\u8BB0\u5F55" : ""}\uFF1F`;
    $("confirm-accept").onclick = () => perform(api.stock("remove", { code: stock.code }), () => $("confirm-dialog").close());
    openDialog("confirm-dialog");
  }
  function openSearch() {
    if ($("search-dialog").open) {
      $("search-input").focus();
      $("search-input").select();
      return;
    }
    ++searchEpoch;
    clearTimeout(searchTimer);
    searchComposing = false;
    $("search-input").value = "";
    $("search-results").replaceChildren();
    $("search-message").textContent = adding ? "\u6B63\u5728\u9A8C\u8BC1\u884C\u60C5\u2026" : "\u652F\u6301 A \u80A1\u3001\u6E2F\u80A1\u548C\u7F8E\u80A1";
    setSearchBusy(adding);
    openDialog("search-dialog");
    $("search-input").focus();
  }
  function searchButton(stock) {
    const button2 = element("button", "", "search-result");
    button2.dataset.symbol = stock.code;
    const title = element("div");
    title.append(element("strong", stock.name), element("small", displaySymbol(stock.code)));
    const existing = data?.state.stocks.some((item) => item.code === stock.code);
    button2.append(title, element("span", existing ? "\u5DF2\u5728\u81EA\u9009 \xB7 \u76EF\u76D8" : "\uFF0B \u6DFB\u52A0", "link-button"));
    button2.onclick = () => addStock(stock.code);
    return button2;
  }
  var adding = false;
  function setSearchBusy(busy) {
    $("search-dialog").setAttribute("aria-busy", String(busy));
    for (const control of $("search-dialog").querySelectorAll("input, #search-form button, .quick-stocks button, .search-result")) control.disabled = busy;
  }
  async function addStock(code) {
    if (adding || !data) return;
    adding = true;
    const epoch = ++searchEpoch;
    const existing = data.state.stocks.some((stock) => stock.code === code);
    const trigger = document.activeElement;
    clearTimeout(searchTimer);
    setSearchBusy(true);
    $("search-message").textContent = "\u6B63\u5728\u9A8C\u8BC1\u884C\u60C5\u2026";
    try {
      await api.stock("add", { code });
      if (epoch === searchEpoch) $("search-dialog").close();
      toast(existing ? "\u5DF2\u5207\u6362\u76EF\u76D8" : "\u5DF2\u52A0\u5165\u81EA\u9009");
    } catch (error) {
      if (epoch === searchEpoch) $("search-message").textContent = error.message.replace(/^.*Error: /, "");
      else toast(error.message);
    } finally {
      adding = false;
      setSearchBusy(false);
      if ($("search-dialog").open && epoch !== searchEpoch) search();
      else if ($("search-dialog").open) trigger?.focus();
    }
  }
  async function search() {
    clearTimeout(searchTimer);
    if (searchComposing || adding || !$("search-dialog").open) return;
    const epoch = ++searchEpoch;
    const query = $("search-input").value.trim();
    $("search-results").replaceChildren();
    if (!query) {
      $("search-message").textContent = "\u652F\u6301 A \u80A1\u3001\u6E2F\u80A1\u548C\u7F8E\u80A1";
      return;
    }
    const direct = normalizeMarketSymbol(query);
    if (direct) $("search-results").append(searchButton({ code: direct, name: displaySymbol(direct) }));
    $("search-message").textContent = "\u6B63\u5728\u641C\u7D22\u2026";
    try {
      const results = await api.search(query);
      if (epoch !== searchEpoch || !$("search-dialog").open) return;
      const focusedCode = document.activeElement?.closest(".search-result")?.dataset.symbol;
      $("search-results").replaceChildren(...results.map(searchButton));
      if (direct && !results.some((stock) => stock.code === direct)) $("search-results").prepend(searchButton({ code: direct, name: displaySymbol(direct) }));
      if (focusedCode) {
        const buttons = [...$("search-results").querySelectorAll(".search-result")];
        (buttons.find((button2) => button2.dataset.symbol === focusedCode) || buttons[0] || $("search-input")).focus();
      }
      $("search-message").textContent = results.length || direct ? "\u9009\u62E9\u80A1\u7968\u52A0\u5165\u81EA\u9009" : "\u6682\u672A\u627E\u5230\uFF0C\u8BD5\u8BD5\u5B8C\u6574\u4EE3\u7801";
    } catch {
      if (epoch === searchEpoch) $("search-message").textContent = direct ? "\u540D\u79F0\u641C\u7D22\u6682\u4E0D\u53EF\u7528\uFF0C\u53EF\u6309\u4EE3\u7801\u9A8C\u8BC1\u6DFB\u52A0" : "\u641C\u7D22\u8FDE\u63A5\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5";
    }
  }
  var settingsSections = [["general", "\u901A\u7528"], ["source", "\u884C\u60C5\u6765\u6E90"], ["pet", "\u684C\u5BA0"], ["widget", "\u684C\u9762\u5361\u7247"], ["muyu", "\u6728\u9C7C"], ["alerts", "\u63D0\u9192\u4E0E\u8BB0\u5F55"], ["about", "\u5173\u4E8E"]];
  for (const [key, label] of settingsSections) {
    const button2 = element("button", label);
    button2.dataset.settingsPanel = key;
    button2.onclick = () => {
      if (!data || settingsPanel === key) return;
      settingsPanel = key;
      buildSettings();
    };
    $("settings-nav").append(button2);
  }
  function heading(title) {
    $("settings-content").append(element("h3", title));
  }
  function updateSliderValue(input) {
    const key = input.dataset.setting;
    const value = input.valueAsNumber;
    const label = (key === "volume" ? Math.round(value * 100) : value) + "%";
    setAttributeValue(input, "aria-valuetext", label);
    if (input.nextElementSibling.value !== label) input.nextElementSibling.value = label;
  }
  function settingRow(label, key, type = "checkbox", options = [], note = "") {
    const row = element("label", "", "setting-row");
    const title = element("span", label, "setting-label");
    if (note) title.append(element("small", note));
    const input = document.createElement(type === "select" ? "select" : "input");
    input.dataset.setting = key;
    input.setAttribute("aria-label", label);
    if (type === "select") {
      for (const [value, name] of options) {
        const option = element("option", name);
        option.value = value;
        input.append(option);
      }
    } else {
      input.type = type;
      if (type === "checkbox") input.setAttribute("role", "switch");
      if (type === "range") [input.min, input.max, input.step] = options;
    }
    row.append(title);
    if (type === "range") {
      const slider = element("span", "", "setting-slider");
      const value = element("output");
      value.setAttribute("aria-hidden", "true");
      slider.append(input, value);
      input.oninput = () => updateSliderValue(input);
      row.append(slider);
    } else row.append(input);
    $("settings-content").append(row);
  }
  function settingsButton(label, action) {
    const button2 = element("button", label, "button secondary");
    button2.onclick = action;
    $("settings-content").append(button2);
  }
  function groupSettingsContent(container) {
    let body = container, actions = null;
    for (const node of [...container.children].slice(1)) {
      if (node.tagName === "H3") {
        const group = element("section", "", "settings-group");
        body = element("div", "", "settings-group-body");
        node.before(group);
        group.append(node, body);
        actions = null;
      } else if (node.matches("button.button")) {
        if (!actions) {
          actions = element("div", "", "settings-actions");
          if (body === container) node.before(actions);
          else body.append(actions);
        }
        actions.append(node);
      } else {
        actions = null;
        if (body !== container) body.append(node);
      }
    }
  }
  function buildSettings() {
    const sourceEpoch = ++sourceFormEpoch;
    const container = $("settings-content");
    container.replaceChildren();
    for (const button2 of $("settings-nav").querySelectorAll("button")) {
      const active = button2.dataset.settingsPanel === settingsPanel;
      button2.classList.toggle("active", active);
      button2.setAttribute("aria-current", active ? "page" : "false");
    }
    const header = element("header", "", "settings-panel-header");
    header.append(element("h2", settingsSections.find(([key]) => key === settingsPanel)[1]));
    container.append(header);
    const themes = [["system", "\u8DDF\u968F\u7CFB\u7EDF"], ["light", "\u6D45\u8272"], ["dark", "\u6DF1\u8272"]];
    const intervals = [[0.2, "\u6BCF 200 \u6BEB\u79D2\uFF08\u81EA\u6709\u6E90\uFF09"], [0.5, "\u6BCF 500 \u6BEB\u79D2\uFF08\u81EA\u6709\u6E90\uFF09"], [1, "\u6BCF 1 \u79D2"], [2, "\u6BCF 2 \u79D2"], [5, "\u6BCF 5 \u79D2"], [10, "\u6BCF 10 \u79D2"], [30, "\u6BCF 30 \u79D2"]];
    if (settingsPanel === "pet") {
      heading("\u663E\u793A");
      settingRow("\u5F00\u542F\u684C\u5BA0", "petEnabled");
      settingRow("\u684C\u5BA0\u6A21\u5F0F", "petMode", "select", [["market", "\u76EF\u76D8\u684C\u5BA0"], ["muyu", "\u725B\u6765\u6728\u9C7C"]]);
      settingRow("\u663E\u793A\u884C\u60C5\u5361", "petQuote");
      settingRow("\u684C\u5BA0\u5927\u5C0F", "petScale", "range", [75, 125, 5]);
      settingRow("\u4F7F\u7528\u4E3B\u9762\u677F\u65F6\u9690\u85CF", "petHideInApp");
      heading("\u52A8\u4F5C\u4E0E\u58F0\u97F3");
      settingRow("\u6309\u884C\u60C5\u5207\u6362\u52A8\u4F5C", "autoActions");
      settingRow("\u64AD\u653E\u52A8\u753B", "motion");
      settingRow("\u70B9\u51FB\u97F3\u6548", "sound");
      settingRow("\u4E0B\u8DCC\u65F6\u64AD\u653E\u5988\u5988\u97F3\u6548", "mamaSound");
      settingRow("\u97F3\u91CF", "volume", "range", [0, 1, 0.05]);
      settingsButton("\u67E5\u770B\u52A8\u4F5C\u4E0E\u59FF\u52BF", openMotions);
    } else if (settingsPanel === "muyu") {
      settingRow("\u6572\u51FB\u97F3\u6548", "muyuSound");
      settingRow("\u725B\u6C14\uFF0B1 \u52A8\u6548", "muyuEffects");
      settingRow("\u663E\u793A\u684C\u5BA0\u8BA1\u6570", "muyuCount");
      settingsButton("\u6253\u5F00\u6728\u9C7C", () => changeTab("muyu"));
      container.append(element("p", "\u5404\u7A97\u53E3\u5171\u7528\u8BA1\u6570\uFF0C\u6BCF\u6B21\u6572\u51FB\u90FD\u4F1A\u8BB0\u5F55\u3002", "footnote"));
    } else if (settingsPanel === "widget") {
      heading("\u663E\u793A");
      settingRow("\u5F00\u542F\u684C\u9762\u5361\u7247", "widgetEnabled");
      settingRow("\u5361\u7247\u5916\u89C2", "widgetTheme", "select", themes);
      settingRow("\u663E\u793A\u6700\u8FD1\u62A5\u4EF7\u66F2\u7EBF", "widgetSparkline");
      settingRow("\u663E\u793A\u725B\u6765", "widgetBull");
      settingRow("\u9690\u85CF\u6301\u4ED3\u91D1\u989D", "private");
      settingRow("\u8DDF\u968F\u5E38\u89C4\u4EA4\u6613\u65F6\u6BB5\u5207\u6362\u573A\u666F", "smartScene");
    } else if (settingsPanel === "source") {
      const status = element("p", "", "muted");
      status.id = "source-runtime-status";
      status.setAttribute("role", "status");
      const content = element("div");
      container.append(status, content);
      renderSourceStatus();
      buildQuoteSourceSettings(content, { api, toast, onSaved: buildSettings, isCurrent: () => sourceEpoch === sourceFormEpoch && tab === "settings" });
    } else if (settingsPanel === "general") {
      heading("\u5916\u89C2");
      settingRow("\u5E94\u7528\u5916\u89C2", "theme", "select", themes, "\u8DDF\u968F\u7CFB\u7EDF\u65F6\u540C\u6B65\u6D45\u8272\u3001\u6DF1\u8272\u548C\u7CFB\u7EDF\u5F3A\u8C03\u8272\u3002");
      settingRow("\u64AD\u653E\u52A8\u753B", "motion");
      heading("\u884C\u60C5\u4E0E\u58F0\u97F3");
      settingRow("\u884C\u60C5\u81EA\u52A8\u5237\u65B0", "interval", "select", intervals, "\u516C\u5F00\u884C\u60C5\u6700\u5FEB\u6BCF\u79D2\u5237\u65B0\u4E00\u6B21\u3002\u63A8\u9001\u6309\u6E90\u7684\u53D1\u9001\u9891\u7387\u66F4\u65B0\u3002");
      settingRow("\u9690\u85CF\u6301\u4ED3\u91D1\u989D", "private");
      settingRow("\u9759\u97F3", "muted");
      heading("\u7248\u672C\u66F4\u65B0");
      settingRow("\u7CFB\u7EDF\u66F4\u65B0\u63D0\u9192", "updateNotifications", "checkbox", [], "\u6709\u65B0\u7248\u672C\u65F6\u63D0\u9192\u4E00\u6B21");
      const updateLabel = element("p", "", "muted");
      updateLabel.id = "update-status";
      container.append(updateLabel);
      const check = element("button", "\u68C0\u67E5\u66F4\u65B0", "button secondary");
      check.id = "check-update";
      check.onclick = () => perform(api.updates("check"), paintUpdate);
      container.append(check);
      settingsButton("\u67E5\u770B\u66F4\u65B0\u8BB0\u5F55", () => perform(api.updates("history")));
      paintUpdate();
      settingsButton("\u7CFB\u7EDF\u901A\u77E5\u8BBE\u7F6E", () => perform(api.updates("permissions")));
      heading("\u4F7F\u7528\u6A21\u5F0F");
      const presets = element("div", "", "preset-buttons");
      for (const [name, values] of [
        ["\u9759\u97F3", { muted: true, motion: true, interval: 30 }],
        ["\u6807\u51C6", { muted: false, motion: true, interval: 0.5 }],
        ["\u7701\u7535", { muted: true, motion: false, interval: 30 }]
      ]) {
        const button2 = element("button", name);
        button2.onclick = () => perform(api.settings(values), () => toast("\u5DF2\u5207\u6362\u4E3A" + name));
        presets.append(button2);
      }
      container.append(presets);
      settingsButton("\u684C\u5BA0\u548C\u5361\u7247\u5F52\u4F4D", () => perform(api.window("reset"), () => toast("\u684C\u9762\u7EC4\u4EF6\u5DF2\u5F52\u4F4D")));
      heading("\u5173\u95ED\u7A0B\u5E8F");
      container.append(element("p", "\u5173\u95ED\u4E3B\u9762\u677F\u4F1A\u6536\u8D77\u5230\u6258\u76D8\uFF0C\u684C\u5BA0\u4E0E\u884C\u60C5\u7EE7\u7EED\u8FD0\u884C\u3002\u53EF\u4ECE\u6258\u76D8\u83DC\u5355\u9000\u51FA\u3002", "muted"));
      settingsButton("\u9000\u51FA\u725B\u6765", () => {
        $("confirm-title").textContent = "\u9000\u51FA\u725B\u6765";
        $("confirm-message").textContent = "\u9000\u51FA\u540E\uFF0C\u684C\u5BA0\u4E0E\u884C\u60C5\u5237\u65B0\u5C06\u4E00\u540C\u7ED3\u675F\u3002";
        $("confirm-accept").onclick = () => api.window("quit");
        openDialog("confirm-dialog");
      });
    } else if (settingsPanel === "alerts") {
      buildFeatureSettings();
    } else {
      container.append(element("p", "\u725B\u6765\u76EF\u76D8\u7535\u8111\u7248 \xB7 " + data.version, "muted"));
      settingsButton("\u95EE\u9898\u4E0E\u5EFA\u8BAE", openFeedback);
      for (const paragraph of [
        "A \u80A1\u3001\u6E2F\u80A1\u3001\u7F8E\u80A1\u884C\u60C5\u6765\u81EA\u65B0\u6D6A\u548C\u817E\u8BAF\u3002\u7F8E\u80A1\u6807\u6CE8\u76D8\u524D\u3001\u5E38\u89C4\u548C\u76D8\u540E\u62A5\u4EF7\u3002\u53EF\u5728\u201C\u884C\u60C5\u6765\u6E90\u201D\u4E2D\u914D\u7F6E\u81EA\u5DF1\u7684\u63A5\u53E3\u3002",
        "\u81EA\u9009\u3001\u6301\u4ED3\u3001\u6728\u9C7C\u8BA1\u6570\u548C\u8BBE\u7F6E\u4FDD\u5B58\u5728\u8FD9\u53F0\u7535\u8111\u3002\u641C\u7D22\u8BCD\u548C\u80A1\u7968\u4EE3\u7801\u4F1A\u53D1\u9001\u7ED9\u884C\u60C5\u63D0\u4F9B\u65B9\u3002",
        "\u516C\u5F00\u884C\u60C5\u53EF\u80FD\u5EF6\u8FDF\u6216\u4E2D\u65AD\u3002\u8282\u5047\u65E5\u3001\u505C\u724C\u548C\u4EA4\u6613\u65F6\u95F4\u4EE5\u4EA4\u6613\u6240\u516C\u544A\u4E3A\u51C6\u3002",
        "Ctrl + K \u641C\u7D22\uFF0CCtrl + 1\u20134 \u5207\u6362\u9875\u9762\uFF0CEsc \u5173\u95ED\u5F39\u7A97\u3002\u6728\u9C7C\u9875\u6309\u7A7A\u683C\u6572\u51FB\u3002"
      ]) container.append(element("p", paragraph, "footnote"));
    }
    if (settingsPanel !== "source") groupSettingsContent(container);
    syncControls();
    syncMotion();
  }
  function buildFeatureSettings() {
    settingRow("\u60C5\u7EEA\u8BB0\u5FC6", "emotionMemory");
    settingRow("\u6536\u76D8\u603B\u7ED3", "closeSummary");
    const quietRow = element("label", "", "setting-row");
    const enabled = document.createElement("input");
    enabled.type = "checkbox";
    enabled.dataset.quiet = "enabled";
    enabled.setAttribute("role", "switch");
    quietRow.append(element("span", "\u5B89\u9759\u529E\u516C"), enabled);
    $("settings-content").append(quietRow);
    const times = element("div", "", "quiet-times");
    for (const key of ["start", "end"]) {
      const input = document.createElement("input");
      input.type = "time";
      input.dataset.quiet = key;
      input.setAttribute("aria-label", key === "start" ? "\u5B89\u9759\u5F00\u59CB\u65F6\u95F4" : "\u5B89\u9759\u7ED3\u675F\u65F6\u95F4");
      times.append(input);
    }
    $("settings-content").append(times, element("p", "\u5B89\u9759\u65F6\u6BB5\u6309\u5317\u4EAC\u65F6\u95F4\u6267\u884C\uFF0C\u70B9\u51FB\u4E0E\u63D0\u9192\u58F0\u97F3\u9759\u97F3\u3002", "footnote"));
    heading("\u5F53\u524D\u76EF\u76D8\u6807\u7684\u63D0\u9192");
    const form = element("form", "", "rule-form");
    const type = document.createElement("select");
    type.id = "rule-type";
    type.setAttribute("aria-label", "\u63D0\u9192\u7C7B\u578B");
    for (const [value2, label] of [["price", "\u4EF7\u683C"], ["change_pct", "\u6DA8\u8DCC\u5E45 %"], ["pnl_amount", "\u7D2F\u8BA1\u76C8\u4E8F"], ["cost_return", "\u56DE\u5230\u6210\u672C"], ["rapid_rise", "\u5FEB\u901F\u62C9\u5347"], ["rapid_fall", "\u5FEB\u901F\u8DF3\u6C34"]]) {
      const option = element("option", label);
      option.value = value2;
      type.append(option);
    }
    const comparator = document.createElement("select");
    comparator.id = "rule-comparator";
    comparator.setAttribute("aria-label", "\u63D0\u9192\u65B9\u5411");
    for (const [value2, label] of [["gte", "\u8FBE\u5230"], ["lte", "\u8DCC\u81F3"]]) {
      const option = element("option", label);
      option.value = value2;
      comparator.append(option);
    }
    const value = document.createElement("input");
    value.id = "rule-value";
    value.type = "number";
    value.step = "any";
    value.value = "0";
    value.setAttribute("aria-label", "\u63D0\u9192\u9608\u503C");
    form.append(type, comparator, value);
    const soundLabel = element("label", "", "muted");
    const sound = document.createElement("input");
    sound.type = "checkbox";
    soundLabel.append(sound, " \u63D0\u9192\u58F0\u97F3");
    const add = element("button", "\u6DFB\u52A0\u63D0\u9192", "button primary");
    add.type = "submit";
    form.append(soundLabel, add);
    form.onsubmit = (event) => {
      event.preventDefault();
      if (data.state.alerts.length >= 20) {
        toast("\u63D0\u9192\u6700\u591A 20 \u6761");
        return;
      }
      perform(api.alerts([...data.state.alerts, { id: crypto.randomUUID(), type: type.value, comparator: comparator.value, value: Number(value.value), presentation: "2d", sound: sound.checked, cooldownMs: 6e4 }]), () => buildSettings());
    };
    $("settings-content").append(form);
    const labels = { price: "\u4EF7\u683C", change_pct: "\u6DA8\u8DCC\u5E45", pnl_amount: "\u7D2F\u8BA1\u76C8\u4E8F", cost_return: "\u56DE\u5230\u6210\u672C", rapid_rise: "\u5FEB\u901F\u62C9\u5347", rapid_fall: "\u5FEB\u901F\u8DF3\u6C34" };
    for (const rule of data.state.alerts) {
      const row = element("div", "", "alert-rule");
      const label = labels[rule.type] + (["price", "change_pct", "pnl_amount"].includes(rule.type) ? ` ${rule.comparator === "lte" ? "\u2264" : "\u2265"} ${rule.value}` : "");
      const toggle = document.createElement("input");
      toggle.type = "checkbox";
      toggle.checked = rule.enabled !== false;
      toggle.setAttribute("aria-label", "\u542F\u7528" + label);
      toggle.onchange = () => perform(api.alerts(data.state.alerts.map((item) => item.id === rule.id ? { ...item, enabled: toggle.checked } : item)));
      const remove = element("button", "\u5220\u9664", "link-button");
      remove.onclick = () => perform(api.alerts(data.state.alerts.filter((item) => item.id !== rule.id)), () => buildSettings());
      row.append(toggle, element("span", label), remove);
      $("settings-content").append(row);
    }
    $("settings-content").append(element("p", "\u4EC5\u5BF9\u5F53\u524D\u76EF\u76D8\u6807\u7684\u751F\u6548\u3002\u9608\u503C\u7A7F\u8D8A\u540E\u63D0\u9192\uFF0C\u6BCF\u6761\u81F3\u5C11\u95F4\u9694 60 \u79D2\u3002\u76C8\u4E8F\u91D1\u989D\u91C7\u7528\u6807\u7684\u539F\u5E01\u3002", "footnote"));
  }
  function processFeatures() {
    const code = data.state.selected, entry = currentEntry();
    const petMessage = $("pet-message");
    if (!settings().emotionMemory) petMessage.hidden = true;
    if (featureCode !== code) {
      petMessage.hidden = true;
      featureCode = code;
      lastFeatureQuote = 0;
      wasOpen = false;
      emotion = new EmotionMemory({ state: readJson("niulai:emotion-memory-v1:" + code) || readJson("niulai:emotion-memory-v1") });
      session = new DailySessionTracker({ state: readJson("niulai:daily-session-v1:" + code) });
      alerts = new AlertTriggerEngine({ triggers: data.state.alerts });
    }
    emotion.configure({ enabled: settings().emotionMemory });
    alerts.configure(data.state.alerts);
    const marketOpen = marketSession(code) === "\u5E38\u89C4\u4EA4\u6613\u65F6\u6BB5";
    const sampleKey = [entry?.quote?.quotedAt ?? entry?.received, entry?.quote?.price, entry?.quote?.changePct].join(":");
    if (entry?.quote && quoteHealth(entry, settings().interval).actionable && sampleKey !== lastFeatureQuote) {
      lastFeatureQuote = sampleKey;
      const result = position(selectedStock(), entry.quote);
      const held = result ? { totalPnl: result.total, todayPnl: result.today, totalPct: result.percent, shares: selectedStock().shares } : null;
      const events = liveMood === "surge" ? [{ type: "RAPID_RISE" }] : liveMood === "drop" ? [{ type: "RAPID_FALL" }] : [];
      emotion.update({ quote: entry.quote, position: held, marketOpen, events });
      session.update({ quote: entry.quote, position: held, marketOpen });
      storeJson("niulai:emotion-memory-v1:" + code, emotion.snapshot());
      storeJson("niulai:daily-session-v1:" + code, session.snapshot());
      for (const hit of alerts.evaluate({ quote: entry.quote, position: held, events })) {
        const label = hit.type === "pnl_amount" ? `\u7D2F\u8BA1\u76C8\u4E8F${hit.comparator === "lte" ? "\u8DCC\u81F3" : "\u8FBE\u5230"} ${currency(code)} ${fmt(hit.value)}` : hit.label;
        proWorkspace?.recordAlert(code, hit, label, entry);
        toast(selectedStock().name + " \xB7 " + label);
        if (document.hidden && !data.suspended) api.notify(selectedStock().name + " \xB7 " + label).catch(() => {
        });
        if (hit.presentation === "2d") api.window("preview", hit.direction > 0 ? "clap" : "cover");
        if (hit.sound && !settings().muted && !quiet() && !data.suspended) {
          stopAudio();
          const sound = sounds[hit.direction > 0 ? "rise" : "fall"];
          sound.volume = settings().volume;
          sound.play().catch(() => {
          });
        }
      }
      if (settings().emotionMemory && Date.now() > previewUntil) {
        setText(petMessage, emotion.quips(marketOpen ? "flat" : "closed")[0]);
        petMessage.hidden = false;
      }
    }
    if (wasOpen && !marketOpen && settings().closeSummary && !session.snapshot().shown) {
      const summary = session.summary(emotion.snapshot().label);
      if (summary) {
        const content = $("summary-content");
        content.replaceChildren(element("p", summary.day + " \xB7 " + selectedStock().name, "muted"));
        for (const [label, value] of [["\u6536\u76D8\u6DA8\u8DCC\u5E45", signed(summary.changePct) + "%"], ["\u4ECA\u65E5\u76C8\u4E8F", money(summary.todayPnl)], ["\u6700\u5927\u6D6E\u76C8", money(summary.maxFloatingProfit)], ["\u6700\u5927\u56DE\u64A4", money(summary.maxDrawdown)]]) content.append(element("p", label + "\u3000" + value, "footnote"));
        content.append(element("p", summary.comment, "footnote"));
        session.markShown();
        storeJson("niulai:daily-session-v1:" + code, session.snapshot());
        openDialog("summary-dialog");
      }
    }
    wasOpen = marketOpen;
  }
  function openMotions() {
    openDialog("motion-dialog");
    previewMotion(liveMood);
  }
  function previewMotion(id) {
    $("motion-dialog").scrollTop = 0;
    motionPreview = id;
    const spec = catalog.find((item) => item.id === id);
    $("motion-name").textContent = spec.label;
    $("motion-action").textContent = spec.action;
    gallery.replay(id);
    for (const button2 of document.querySelectorAll("[data-motion]")) button2.classList.toggle("selected", button2.dataset.motion === id);
  }
  function knock() {
    perform(api.knock());
  }
  api.onKnock(({ counts, reset }) => {
    if (!data) return;
    data.counts = counts;
    renderCounts();
    if (!reset) {
      wood.replay("muyu");
      if (tab === "muyu" && !document.hidden && settings().motion && settings().muyuEffects) {
        const layer = $("wood-feedback");
        if (layer.children.length >= 6) layer.firstChild.remove();
        const feedback = element("span", "\u725B\u6C14\uFF0B1 \u{1F4C8}", "wood-pulse");
        layer.append(feedback);
        setTimeout(() => feedback.remove(), 760);
      }
    }
  });
  api.onSnapshot(applySnapshot);
  api.onMamaVoice(({ volume: volume2 }) => {
    if (data && lastMarketScene && settings().mamaSound && !settings().muted && !quiet()) {
      stopAudio();
      mamaVoice.play(volume2).catch(() => {
      });
    }
  });
  for (const button2 of document.querySelectorAll("[data-tab]")) button2.onclick = () => {
    if (tab === "orderbook" && button2.dataset.tab === tab && activePlugin) changePlugin(null);
    else changeTab(button2.dataset.tab);
  };
  document.querySelector(".brand").onclick = (event) => {
    event.preventDefault();
    changeTab("home");
  };
  for (const button2 of document.querySelectorAll(".add-stock")) button2.onclick = openSearch;
  $("header-search").onclick = openSearch;
  $("all-stocks").onclick = $("select-stock").onclick = () => changeTab("watchlist");
  $("quote-retry").onclick = () => $("refresh").click();
  function stepQuote(delta) {
    const { stocks, selected } = data.state;
    const index = stocks.findIndex((stock) => stock.code === selected);
    if (stocks.length > 1 && index >= 0) selectStock(stocks[(index + delta + stocks.length) % stocks.length].code);
  }
  for (const button2 of $("quote-step").children) button2.onclick = () => stepQuote(Number(button2.dataset.step));
  $("refresh").onclick = async () => {
    if (refreshRequested || !data) return;
    refreshRequested = true;
    renderManualRefresh();
    try {
      if (tab === "home") {
        if (!marketChart.loading) marketChart.load(true);
        updateMarketPanels(true);
      }
      const entry = await api.refresh(true), health = quoteHealth(entry, settings().interval);
      let message = health.warning ? "\u5DF2\u83B7\u53D6\u62A5\u4EF7\uFF0C" + health.message : "\u884C\u60C5\u5DF2\u5237\u65B0";
      if (entry?.error || !entry?.quote) message = entry?.quote ? "\u5237\u65B0\u5931\u8D25\uFF0C\u5DF2\u4FDD\u7559\u4E0A\u6B21\u62A5\u4EF7" : "\u6682\u672A\u83B7\u53D6\u62A5\u4EF7\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5";
      toast(message);
    } catch (error) {
      toast(error.message);
    } finally {
      refreshRequested = false;
      renderManualRefresh();
    }
  };
  $("privacy-toggle").onclick = () => perform(api.settings({ private: !settings().private }));
  $("hide-dashboard").onclick = () => perform(api.window("hide"));
  $("open-quote").onclick = () => perform(api.window("external"));
  $("edit-position").onclick = $("portfolio-edit").onclick = () => openPosition();
  $("reset-overlays").onclick = () => perform(api.window("reset"), () => toast("\u684C\u9762\u7EC4\u4EF6\u5DF2\u5F52\u4F4D"));
  $("motions-open").onclick = openMotions;
  $("confirm-cancel").onclick = () => $("confirm-dialog").close();
  document.addEventListener("change", (event) => {
    const control = event.target;
    if (control.dataset.setting) {
      const key = control.dataset.setting;
      const value = control.type === "checkbox" ? control.checked : control.type === "range" || key === "interval" ? Number(control.value) : control.value;
      perform(api.settings({ [key]: value }));
    }
    if (control.dataset.quiet) {
      const value = control.type === "checkbox" ? control.checked : control.value;
      perform(api.settings({ quietOffice: { ...settings().quietOffice, [control.dataset.quiet]: value } }));
    }
  });
  for (const dialog of document.querySelectorAll("dialog")) {
    dialog.querySelector(".close-dialog").onclick = () => dialog.close();
    dialog.addEventListener("close", syncMotion);
    dialog.addEventListener("click", (event) => {
      const bounds = dialog.getBoundingClientRect();
      if (event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) dialog.close();
    });
  }
  $("position-form").onsubmit = (event) => {
    event.preventDefault();
    perform(api.stock("position", { code: positionCode, cost: Number($("cost").value), shares: Number($("shares").value) }), () => {
      $("position-dialog").close();
      toast("\u6301\u4ED3\u5DF2\u4FDD\u5B58");
    });
  };
  $("clear-position").onclick = () => perform(api.stock("position", { code: positionCode, cost: 0, shares: 0 }), () => $("position-dialog").close());
  $("search-form").onsubmit = (event) => {
    event.preventDefault();
    clearTimeout(searchTimer);
    search();
  };
  $("search-input").oninput = (event) => {
    ++searchEpoch;
    clearTimeout(searchTimer);
    $("search-results").replaceChildren();
    $("search-message").textContent = $("search-input").value.trim() ? "\u6B63\u5728\u641C\u7D22\u2026" : "\u652F\u6301 A \u80A1\u3001\u6E2F\u80A1\u548C\u7F8E\u80A1";
    if (!event.isComposing && !searchComposing && $("search-input").value.trim()) searchTimer = setTimeout(search, 350);
  };
  $("search-input").addEventListener("compositionstart", () => {
    searchComposing = true;
    ++searchEpoch;
    clearTimeout(searchTimer);
  });
  $("search-input").addEventListener("compositionend", () => {
    searchComposing = false;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(search, 350);
  });
  $("search-input").addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.isComposing && !searchComposing && event.keyCode !== 229) {
      const first = $("search-results").querySelector(".search-result");
      if (first) {
        event.preventDefault();
        first.click();
      }
    }
  });
  $("search-dialog").addEventListener("keydown", (event) => {
    if (event.isComposing || searchComposing || event.altKey || event.ctrlKey || event.metaKey || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
    if (event.target !== $("search-input") && !event.target.closest(".search-result")) return;
    const buttons = [...$("search-results").querySelectorAll(".search-result:not(:disabled)")];
    if (!buttons.length) return;
    event.preventDefault();
    const index = buttons.indexOf(document.activeElement);
    const step = event.key === "ArrowDown" ? 1 : -1;
    let next = (index + step + buttons.length) % buttons.length;
    if (index < 0) next = step > 0 ? 0 : buttons.length - 1;
    buttons[next].focus();
  });
  $("search-dialog").addEventListener("close", () => {
    ++searchEpoch;
    searchComposing = false;
    clearTimeout(searchTimer);
  });
  for (const button2 of document.querySelectorAll("[data-code]")) button2.onclick = () => addStock(button2.dataset.code);
  var taps = [];
  $("pet").onclick = () => {
    const now = Date.now();
    taps = taps.filter((at) => now - at < 1150);
    taps.push(now);
    const id = taps.length >= 3 ? "annoyed" : "wave";
    if (id === "annoyed") taps = [];
    bull.interact(id);
    previewUntil = now + 3200;
    playPetVoice();
  };
  $("wood-tap").onclick = () => {
    knock();
    if (settings().muyuSound && !settings().muted && !quiet()) {
      voice.volume = settings().volume;
      voice.play().catch(() => toast("\u58F0\u97F3\u672A\u80FD\u64AD\u653E"));
    }
  };
  $("wood-round").onclick = () => perform(api.newRound());
  $("wood-floating").onclick = () => perform(api.settings({ petEnabled: true, petMode: "muyu" }), () => toast("\u684C\u5BA0\u6728\u9C7C\u5DF2\u5F00\u542F"));
  for (const spec of catalog) {
    const button2 = element("button", "", "motion-option");
    button2.dataset.motion = spec.id;
    button2.append(element("strong", spec.label), element("small", spec.action));
    button2.onclick = () => previewMotion(spec.id);
    $("motion-list").append(button2);
  }
  $("preview-floating").onclick = () => perform(api.window("preview", motionPreview));
  document.addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    if (event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey && tab === "home" && data?.state && ["ArrowUp", "ArrowDown"].includes(event.key) && !document.querySelector("dialog[open]") && !event.target.closest("input,select,textarea,[contenteditable],.market-chart")) {
      event.preventDefault();
      if (!event.repeat) stepQuote(event.key === "ArrowUp" ? -1 : 1);
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      openSearch();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && /^[1-4]$/.test(event.key) && !document.querySelector("dialog[open]")) {
      event.preventDefault();
      changeTab(["home", "watchlist", "portfolio", "muyu"][Number(event.key) - 1]);
      return;
    }
    if (event.code === "Space" && tab === "muyu" && !document.querySelector("dialog[open]") && !event.target.closest("input, select, button, textarea")) {
      event.preventDefault();
      $("wood-tap").click();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopAudio();
      if (data?.state) setMarketQuotePrice($("price"), currentEntry(), data.state.selected, { active: false });
    }
    render();
  });
  window.addEventListener("online", () => perform(api.refresh()));
  paintIcons();
  var legacyValues = {};
  for (const key of ["niulai:pet-settings", "niulai:saved-stocks-v1", "niulai:portfolio", "niulai:selected-symbol", "niulai:alert-triggers-v1"]) {
    try {
      legacyValues[key] = localStorage.getItem(key);
    } catch {
    }
  }
  api.bootstrap(import_desktop_state.default.migrateLegacy(legacyValues)).then((next) => {
    applySnapshot(next);
    api.updates("status").then(paintUpdate).catch(() => {
    });
    setInterval(() => {
      if (!document.hidden && tab === "home") renderStocks("home-stocks");
      if (!document.hidden && tab === "watchlist") renderStocks("watch-stocks");
      renderQuoteStatus();
      updateMood();
      processFeatures();
    }, 1e3);
    window.__NIULAI_RENDERER_READY__ = true;
  }).catch((error) => toast("\u542F\u52A8\u5931\u8D25 \xB7 " + error.message));
})();
