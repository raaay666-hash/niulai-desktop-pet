import newsApi from '../../main-modules/market-news.cjs';
import { request } from './bridge.mjs';

const { parseNews, newsRequest, stockNewsTerms, newsMatchesStock, globalNewsRequests, mergeNews,
  containsHan, translationUrl, parseTranslation, newsNotificationBatch } = newsApi;
export const interval = 300000;

function newsId(value) {
  let first = 2166136261, second = 608135816;
  for (let index = 0; index < value.length; index++) {
    const unit = value.charCodeAt(index);
    first = Math.imul(first ^ unit, 16777619);
    second = Math.imul(second ^ unit, 1597334677);
  }
  return [first, second].map(part => ('00000000' + (part >>> 0).toString(16)).slice(-8)).join('');
}

export class MobileNewsFeed {
  constructor(state) {
    this.state = state;
    this.feeds = new Map();
    this.translations = new Map();
    this.aliases = new Map();
    this.googleCooldownUntil = 0;
    this.active = false;
  }

  async fetchTranslation(title, target) {
    try { return parseTranslation(JSON.parse(await request('news-translation', translationUrl(title, target)))) || ''; }
    catch { return ''; }
  }

  stockTerms(stock, skipRemote = false) {
    if (!stock) return Promise.resolve([]);
    if (!containsHan(stock.name) || skipRemote) return Promise.resolve(stockNewsTerms(stock.code, stock.name));
    if (!this.aliases.has(stock.name)) {
      const name = stock.code.startsWith('gb_') && stock.name.length <= 2 ? stock.name + '公司' : stock.name;
      const promise = Promise.all(['en', 'ja'].map(language => this.fetchTranslation(name, language))).then(aliases => {
        if (!aliases.some(Boolean)) this.aliases.delete(stock.name);
        return aliases;
      });
      this.aliases.set(stock.name, promise);
      if (this.aliases.size > 24) this.aliases.delete(this.aliases.keys().next().value);
    }
    return this.aliases.get(stock.name).then(aliases => stockNewsTerms(stock.code, stock.name, aliases));
  }

  async loadNews(stock, force = false) {
    const key = stock?.code || 'market';
    const previous = this.feeds.get(key);
    if (previous?.pending) return previous.pending;
    if (previous?.data && Date.now() - previous.data.received < (force ? 8000 : interval)) return previous.data;
    const primary = newsRequest(stock?.code, stock?.name);
    const record = { data: previous?.data };
    this.feeds.delete(key);
    this.feeds.set(key, record);
    if (this.feeds.size > 22) this.feeds.delete(this.feeds.keys().next().value);
    let aborted = false;
    const load = async feed => {
      try { return parseNews(await request('news-feed', feed.url), feed.kind, Date.now(), feed, newsId); }
      catch (error) {
        if (!this.active || /暂停/.test(String(error?.message || ''))) aborted = true;
        return null;
      }
    };
    const buildResult = (local, world, terms) => {
      const articles = mergeNews([local, ...world].filter(Boolean).map(items => stock ? items.filter(article => newsMatchesStock(article, terms)) : items));
      const source = [local ? primary.source : '', articles.some(item => item.international) ? 'Google News' : ''].filter(Boolean).join(' / ');
      return { articles, source, received: Date.now() };
    };
    const cooling = !force && Date.now() < this.googleCooldownUntil;
    record.pending = (async () => {
      const localPromise = load(primary);
      const termsPromise = this.stockTerms(stock, cooling);
      const globalPromise = cooling ? Promise.resolve([]) : termsPromise.then(terms => Promise.all(globalNewsRequests(terms).map(load)));
      try {
        const local = await localPromise;
        let world = null;
        if (local && !cooling) {
          let timer;
          const settled = await Promise.race([
            globalPromise.then(items => ({ done: true, items })),
            new Promise(resolve => { timer = setTimeout(() => resolve({ done: false }), 1500); })
          ]);
          clearTimeout(timer);
          if (settled.done) world = settled.items;
        } else {
          world = await globalPromise;
        }
        const terms = await (world === null ? Promise.resolve(stock ? stockNewsTerms(stock.code, stock.name) : []) : termsPromise);
        if (world !== null) {
          if (!cooling && !aborted && this.active && world.length && !world.some(Boolean)) this.googleCooldownUntil = Date.now() + 300000;
          else if (world.some(Boolean)) this.googleCooldownUntil = 0;
          if (!local && !world.some(Boolean)) throw new Error('新闻源暂不可用');
          return (record.data = buildResult(local, world, terms));
        }
        // Local Chinese feed is ready while international feeds are still in flight:
        // render local news immediately and merge international items when they settle.
        record.data = buildResult(local, [], terms);
        record.complete = Promise.all([globalPromise, termsPromise]).then(([lateWorld, lateTerms]) => {
          if (lateWorld.length && !lateWorld.some(Boolean)) {
            if (!aborted && this.active) this.googleCooldownUntil = Date.now() + 300000;
          } else if (lateWorld.some(Boolean)) {
            this.googleCooldownUntil = 0;
            record.data = buildResult(local, lateWorld, lateTerms);
            if (this.feeds.get(key) === record) this.onNewsMerged?.(key, record.data);
          }
          return record.data;
        }).catch(() => record.data);
        return record.data;
      } finally { record.pending = null; }
    })();
    return record.pending;
  }

  findArticle(id) {
    for (const record of this.feeds.values()) {
      const article = record.data?.articles.find(item => item.id === id);
      if (article) return article;
    }
    return null;
  }

  headline(article) {
    if (article.language === 'zh') return Promise.resolve('');
    if (!this.translations.has(article.id)) {
      const promise = this.fetchTranslation(article.title, 'zh-CN').then(translated => {
        if (!translated) this.translations.delete(article.id);
        return translated;
      });
      this.translations.set(article.id, promise);
      if (this.translations.size > 150) this.translations.delete(this.translations.keys().next().value);
    }
    return this.translations.get(article.id);
  }

  async checkStock(stock, allowed) {
    const bridge = window.NiulaiNative;
    const { code } = stock, preferences = this.state.news;
    const managed = Boolean(bridge?.acceptNewsBatch && bridge.newsCursor);
    let expected = managed ? bridge.newsCursor(code) : null;
    let previous = managed ? JSON.parse(expected) : preferences.cursors[code];
    if (managed && !previous) return;
    const initial = await this.loadNews(stock);
    const result = await (this.feeds?.get(code)?.complete || initial);
    if (!allowed() || !preferences.followed.includes(code)) return;

    // Foreground and background requests can return different headlines. If the
    // other reader commits first, retry once using only the still-unseen items.
    for (let attempt = 0; attempt < 2; attempt++) {
      const { cursor, eligible } = newsNotificationBatch(previous, result.articles, Date.now(), newsId);
      if (attempt && !eligible.length) return;
      let title = '', body = '';
      if (eligible.length) {
        if (!bridge?.newsPermission?.()) return;
        const [latest] = eligible;
        const translated = preferences.autoTranslate ? await this.headline(latest) : '';
        if (!allowed() || !preferences.followed.includes(code)) return;
        const extra = eligible.length > 1 ? ' · 另有 ' + (eligible.length - 1) + ' 条' : '';
        title = stock.name + ' · ' + latest.publisher + extra;
        body = translated || latest.title;
      }
      if (!managed) {
        if (eligible.length && !bridge?.showStockNews?.(code, title, body)) return;
        preferences.cursors[code] = cursor;
        this.persist();
        return;
      }
      if (bridge.acceptNewsBatch(code, expected, JSON.stringify(cursor), title, body)) return;
      if (!allowed() || !bridge.newsPermission()) return;
      const current = bridge.newsCursor(code);
      const latestCursor = JSON.parse(current);
      if (!latestCursor || latestCursor.since !== previous.since) return;
      if (current === expected || attempt) throw new Error('系统未接受新闻通知');
      expected = current;
      previous = latestCursor;
    }
  }
}
