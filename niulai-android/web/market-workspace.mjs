import { MarketChart } from '../../renderer-modules/market-chart.js';
import { MarketDetails, MarketNews } from '../../renderer-modules/market-insights.js';
import detailsApi from '../../main-modules/market-insights.cjs';
import { MobileNewsFeed, interval } from './news-feed.mjs';
import { chartSymbol } from './market-chart-data.mjs';
import { marketForSymbol, MAX_NEWS_FOLLOWS } from './core.mjs';
import { request } from './bridge.mjs';

const { parseMarketDetails, parseTencentMinutes, parseYahooMinutes } = detailsApi;
const $ = id => document.getElementById(id);
const native = () => window.NiulaiNative;

export class MobileMarkets extends MobileNewsFeed {
  constructor(state, { persist, select, toast }) {
    super(state);
    this.persist = persist;
    this.generation = 0;
    this.onNewsMerged = (key, result) => {
      const panel = this.news.resource.cache.get(key);
      if (panel) {
        panel.result = result;
        if (this.news.active && this.news.resource.key === key) this.news.render(panel);
      }
    };
    this.chart = new MarketChart($('market-chart'), {
      history: value => request('history', value),
      minutes: async code => {
        const data = JSON.parse(await request('minutes', code));
        if (marketForSymbol(code) === 'us') return parseYahooMinutes(data, code, code.slice(3).toUpperCase().replace('.', '-'));
        return parseTencentMinutes(data, marketForSymbol(code), chartSymbol(code));
      }
    });
    this.details = new MarketDetails($('market-book-panel'), async code => {
      const symbol = chartSymbol(code);
      return parseMarketDetails(await request('book', symbol), code, symbol);
    });
    this.news = new MarketNews($('market-news'), {
      request: (scope, code, force) => {
        if (scope === 'market') return this.loadNews(null, force);
        const stock = this.state.stocks.find(item => item.code === code);
        return stock ? this.loadNews(stock, force) : Promise.reject(new Error('股票不在自选中'));
      },
      translate: ids => this.translate(ids), save: (operation, value) => this.save(operation, value), select,
      open: id => {
        const article = this.findArticle(id);
        if (!article || !native()?.openNewsArticle?.(article.url)) toast('未找到可打开的新闻链接');
      }
    });
    $('market-chart').tabIndex = -1;
    $('show-chart').onclick = () => this.reveal('market-chart');
    $('show-book').onclick = () => this.reveal('market-book-panel', 'market-details-title');
    $('show-news').onclick = () => this.revealNews();
    const openTarget = code => {
      if (!this.state.stocks.some(stock => stock.code === code)) return;
      select(code);
      this.revealNews();
    };
    window.__niulaiNewsTarget = openTarget;
    window.__niulaiNotificationsChanged = () => this.schedule(0);
    const savedTarget = native()?.newsTarget?.();
    if (savedTarget) setTimeout(() => openTarget(savedTarget), 0);
  }

  revealNews() {
    this.news.setScope('stock');
    this.reveal('market-news', 'market-news-title');
  }

  reveal(section, focus = section) {
    $(section).scrollIntoView({ block: 'start' });
    $(focus).focus({ preventScroll: true });
  }

  update(stock, visible, active) {
    this.chart.update(stock.code, visible);
    this.details.update(stock.code, visible, { custom: false, interval: Math.max(25, this.state.interval) });
    this.news.update(stock, visible, this.state.news, this.state.stocks);
    if (this.active !== active) {
      this.active = active;
      this.generation++;
      this.schedule(0);
    }
  }

  async translate(ids) {
    const output = {};
    if (!this.active || !this.state.news.autoTranslate) return output;
    for (let start = 0; start < ids.length && this.active; start += 3) {
      await Promise.all(ids.slice(start, start + 3).map(async id => {
        const article = this.findArticle(id);
        if (article) output[id] = await this.headline(article);
      }));
    }
    return output;
  }

  async save(operation, value) {
    const preferences = this.state.news;
    if (operation === 'test') {
      if (!native()?.testNewsNotification) return false;
      native().testNewsNotification();
      return null;
    }
    if (operation === 'permissions') { native()?.newsSettings?.(); return true; }
    if (operation === 'follow') {
      if (preferences.followed.includes(value)) this.remove(value);
      else {
        if (preferences.followed.length >= MAX_NEWS_FOLLOWS) throw new Error('最多关注 ' + MAX_NEWS_FOLLOWS + ' 只股票');
        preferences.followed.push(value);
        if (preferences.notifications) preferences.cursors[value] = { since: Date.now(), seen: [] };
      }
    } else if (operation === 'notifications' || operation === 'autoTranslate') {
      if (operation === 'notifications' && value !== preferences.notifications) {
        preferences.cursors = {};
        if (value) {
          const since = Date.now();
          for (const code of preferences.followed) preferences.cursors[code] = { since, seen: [] };
        }
      }
      preferences[operation] = value;
    }
    this.persist();
    if (operation === 'notifications' && value && !native()?.newsPermission?.()) native()?.newsSettings?.();
    const stock = this.state.stocks.find(item => item.code === this.state.selected);
    if (stock) this.news.update(stock, this.news.active, preferences, this.state.stocks);
    if (operation !== 'autoTranslate') {
      this.generation++;
      this.schedule(0);
    }
    return true;
  }

  remove(code) {
    const preferences = this.state.news;
    preferences.followed = preferences.followed.filter(value => code !== value);
    delete preferences.cursors[code];
  }

  schedule(delay = interval) {
    clearTimeout(this.timer);
    if (this.active && this.state.news.notifications && this.state.news.followed.length) {
      this.timer = setTimeout(() => this.checkFollowed(), delay);
    }
  }

  async checkFollowed() {
    if (this.checking) return;
    this.checking = true;
    const generation = this.generation;
    const allowed = () => this.active && this.state.news.notifications && generation === this.generation;
    try {
      for (const code of [...this.state.news.followed]) {
        if (!allowed()) break;
        const stock = this.state.stocks.find(item => item.code === code);
        if (!stock) continue;
        await this.checkStock(stock, allowed).catch(() => {});
      }
    } finally {
      this.checking = false;
      this.schedule(generation === this.generation ? interval : 0);
    }
  }
}
