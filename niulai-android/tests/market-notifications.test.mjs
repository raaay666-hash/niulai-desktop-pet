import assert from 'node:assert/strict';
import test from 'node:test';

globalThis.window = {};
const { MobileMarkets } = await import('../web/market-workspace.mjs');
const { MobileNewsFeed } = await import('../web/news-feed.mjs');
const niulaiResult = globalThis.window.__niulaiResult;

test('news remains eligible until Android accepts the notification', async t => {
  const code = 's_sh600519';
  const now = Date.now();
  const original = { since: now - 60_000, seen: [] };
  const article = { id: '1', title: '贵州茅台最新公告', publisher: '交易所', publishedAt: now };
  const preferences = { notifications: true, followed: [code], cursors: { [code]: original } };
  let permission = false;
  let accepted = false;
  let attempts = 0;
  globalThis.window = { NiulaiNative: {
    newsPermission: () => permission,
    showStockNews(symbol, title, headline) {
      assert.equal(symbol, code);
      assert.equal(title, '贵州茅台 · 交易所');
      assert.equal(headline, article.title);
      attempts++;
      return accepted;
    }
  } };
  t.after(() => { delete globalThis.window; });

  const markets = Object.assign(Object.create(MobileMarkets.prototype), {
    state: { news: preferences, stocks: [{ code, name: '贵州茅台' }] },
    generation: 0,
    active: true,
    loadNews: async () => ({ articles: [article] }),
    persist() {},
    schedule() {}
  });

  await markets.checkFollowed();
  assert.equal(attempts, 0);
  assert.equal(preferences.cursors[code], original);
  permission = true;
  await markets.checkFollowed();
  assert.equal(attempts, 1);
  assert.equal(preferences.cursors[code], original);
  accepted = true;
  await markets.checkFollowed();
  assert.equal(preferences.cursors[code].seen.length, 1);
  await markets.checkFollowed();
  assert.equal(attempts, 2);
});

test('failed translations are not permanently cached and retry after failure', async () => {
  let calls = 0;
  const markets = Object.assign(Object.create(MobileMarkets.prototype), {
    translations: new Map(),
    aliases: new Map(),
    async fetchTranslation() {
      calls++;
      return calls === 1 ? '' : '苹果扩大开发者计划';
    }
  });
  const article = { id: 'a1', language: 'en', title: 'Apple expands program' };
  assert.equal(await markets.headline(article), '');
  assert.equal(markets.translations.has('a1'), false);
  assert.equal(await markets.headline(article), '苹果扩大开发者计划');
  assert.equal(markets.translations.has('a1'), true);
  assert.equal(calls, 2);
});

test('background pause errors do not trigger Google News cooldown', async t => {
  globalThis.window = {
    __niulaiResult: niulaiResult,
    NiulaiNative: {
      request(id) {
        setTimeout(() => niulaiResult(id, null, '刷新已暂停'), 5);
      }
    }
  };
  t.after(() => { delete globalThis.window; });
  const markets = Object.assign(Object.create(MobileMarkets.prototype), {
    feeds: new Map(),
    aliases: new Map(),
    translations: new Map(),
    googleCooldownUntil: 0,
    active: true,
    news: { active: true, resource: { cache: new Map(), key: '' } }
  });
  await assert.rejects(() => markets.loadNews({ code: 'gb_aapl', name: 'Apple' }), /新闻源暂不可用/);
  assert.equal(markets.googleCooldownUntil, 0);
});

test('new subscriptions retain reports published before the first successful fetch', async t => {
  const code = 's_sh600519', name = '贵州茅台', now = Date.now();
  const preferences = { followed: [], notifications: false, cursors: {} };
  const sent = [];
  globalThis.window = { NiulaiNative: {
    newsPermission: () => true,
    showStockNews(_code, _title, body) { sent.push(body); return true; }
  } };
  t.after(() => { delete globalThis.window; });
  const markets = Object.assign(Object.create(MobileMarkets.prototype), {
    state: { selected: code, news: preferences, stocks: [{ code, name }] },
    active: true, generation: 0, persist() {}, schedule() {},
    news: { update() {} },
    loadNews: async () => ({ articles: [
      { id: 'new', title: '新公告', publishedAt: now + 30000 },
      { id: 'old', title: '旧公告', publishedAt: now - 30000 }
    ] })
  });
  await markets.save('follow', code);
  await markets.save('notifications', true);
  assert.ok(preferences.cursors[code].since >= now);
  await markets.checkFollowed();
  await markets.checkFollowed();
  assert.deepEqual(sent, ['新公告']);
  await markets.save('follow', code);
  assert.equal(preferences.cursors[code], undefined);
  await markets.save('follow', code);
  assert.ok(preferences.cursors[code].since >= now);
});

test('a foreground check racing a background job uses one native delivery and the complete feed', async t => {
  const stock = { code: 'gb_aapl', name: 'Apple' }, now = Date.now();
  const article = { id: 'a1', title: 'Apple announces results', publisher: 'Reuters', publishedAt: now };
  let cursor = JSON.stringify({ since: now - 10000, seen: [] }), attempts = 0;
  const posted = [];
  globalThis.window = { NiulaiNative: {
    newsPermission: () => true,
    newsCursor: () => cursor,
    acceptNewsBatch(code, expected, next, title, body) {
      attempts++;
      assert.equal(code, stock.code);
      if (cursor !== expected) return false;
      if (body) posted.push([title, body]);
      cursor = next;
      return true;
    }
  } };
  t.after(() => { delete globalThis.window; });
  const state = { news: { followed: [stock.code], cursors: {}, notifications: true }, stocks: [stock] };
  const feeds = [new MobileNewsFeed(state), new MobileNewsFeed(state)];
  for (const feed of feeds) {
    feed.loadNews = async () => ({ articles: [] });
    feed.feeds.set(stock.code, { complete: Promise.resolve({ articles: [article] }) });
  }
  await Promise.all(feeds.map(feed => feed.checkStock(stock, () => true)));
  assert.equal(attempts, 2);
  assert.deepEqual(posted, [['Apple · Reuters', article.title]]);
  await feeds[0].checkStock(stock, () => true);
  assert.equal(posted.length, 1);
  assert.deepEqual(state.news.cursors, {});
});
