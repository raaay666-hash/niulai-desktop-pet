import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = {};
const { checkSubscriptions } = await import('../web/news-job.mjs');
const { MobileNewsFeed } = await import('../web/news-feed.mjs');
const stocks = [
  { code: 's_sh600519', name: '贵州茅台' },
  { code: 'gb_aapl', name: 'Apple' },
];

const saved = (notifications = true) => JSON.stringify({
  stocks, news: { notifications, autoTranslate: false, followed: [stocks[0].code, 'not-in-watchlist', stocks[1].code] },
});

test('background job does not read news or construct a worker when notifications are blocked', async () => {
  assert.equal(await checkSubscriptions({
    newsPermission: () => false,
    restoreAppState: () => assert.fail('must not read state without notification permission'),
  }, () => assert.fail('must not construct a feed')), false);
  assert.equal(await checkSubscriptions({
    newsPermission: () => true, restoreAppState: () => saved(false),
  }, () => assert.fail('must respect app opt-out')), false);
});

test('one feed failure requests a retry without skipping later subscriptions', async () => {
  const visited = [];
  const retry = await checkSubscriptions({
    newsPermission: () => true, restoreAppState: () => saved(),
  }, state => ({
    async checkStock(stock, allowed) {
      assert.equal(this.active, true);
      assert.equal(state.news.notifications, true);
      assert.equal(allowed(), true);
      visited.push(stock.code);
      if (stock.code === stocks[0].code) throw new Error('feed unavailable');
    },
  }));
  assert.equal(retry, true);
  assert.deepEqual(visited, stocks.map(stock => stock.code));
});

test('revoking permission during background work stops remaining subscriptions', async () => {
  let allowed = true;
  const visited = [];
  assert.equal(await checkSubscriptions({
    newsPermission: () => allowed, restoreAppState: () => saved(),
  }, () => ({
    async checkStock(stock, stillAllowed) {
      visited.push(stock.code);
      allowed = false;
      assert.equal(stillAllowed(), false);
    },
  })), false);
  assert.deepEqual(visited, [stocks[0].code]);
});

test('foreground and background overlap accepts one notification; a failed post can retry', async t => {
  const stock = stocks[0];
  const now = Date.now();
  let cursor = JSON.stringify({ since: now - 60_000, seen: [] });
  let acceptPosts = false;
  const posted = [];
  const native = {
    restoreAppState: () => saved(),
    newsPermission: () => true,
    newsCursor: () => cursor,
    acceptNewsBatch(code, expected, next, _title, body) {
      if (expected !== cursor || (body && !acceptPosts)) return false;
      if (body) posted.push([code, body]);
      if (code === stock.code) cursor = next;
      return true;
    },
  };
  window.NiulaiNative = native;
  t.after(() => { delete window.NiulaiNative; });
  function makeFeed(state) {
    const feed = new MobileNewsFeed(state);
    feed.loadNews = async ({ code }) => ({ articles: code === stock.code ? [
      { id: 'article', title: '最新公告', publisher: '交易所', publishedAt: now },
    ] : [] });
    return feed;
  }
  const build = state => {
    state.news.followed = [stock.code];
    state.stocks = [stock];
    return makeFeed(state);
  };
  const oneSubscription = { ...native, restoreAppState: () => JSON.stringify({
    stocks: [stock], news: { notifications: true, autoTranslate: false, followed: [stock.code] },
  }) };
  assert.equal(await checkSubscriptions(oneSubscription, build), true);
  assert.deepEqual(JSON.parse(cursor).seen, []);
  acceptPosts = true;
  const foreground = build({ news: {}, stocks: [] });
  await Promise.all([
    foreground.checkStock(stock, () => true),
    checkSubscriptions(oneSubscription, build),
  ]);
  assert.deepEqual(posted, [[stock.code, '最新公告']]);
  assert.equal(JSON.parse(cursor).seen.length, 1);
  assert.equal(await checkSubscriptions(oneSubscription, build), false);
  assert.equal(posted.length, 1);
});

test('a competing check cannot swallow a newer report found only by the second reader', async t => {
  const stock = stocks[0], now = Date.now();
  const article = { id: 'first', title: '盘中公告', publisher: '交易所', publishedAt: now - 2000 };
  const newer = { ...article, id: 'second', title: '收盘公告', publishedAt: now - 1000 };
  let cursor = JSON.stringify({ since: now - 60000, seen: [] });
  const posted = [];
  window.NiulaiNative = {
    newsPermission: () => true,
    newsCursor: () => cursor,
    acceptNewsBatch(code, expected, next, title, body) {
      if (expected !== cursor) return false;
      if (body) posted.push([title, body]);
      cursor = next;
      return true;
    }
  };
  t.after(() => { delete window.NiulaiNative; });
  const check = articles => {
    const feed = new MobileNewsFeed({ news: { followed: [stock.code] } });
    feed.loadNews = async () => ({ articles });
    return feed.checkStock(stock, () => true);
  };
  await Promise.all([check([article]), check([newer, article])]);
  assert.deepEqual(posted, [['贵州茅台 · 交易所', article.title], ['贵州茅台 · 交易所', newer.title]]);
  assert.equal(JSON.parse(cursor).seen.length, 2);
  await check([newer, article]);
  assert.equal(posted.length, 2);
});

test('an old fetch cannot deliver into a replacement subscription', async t => {
  const stock = stocks[0], now = Date.now();
  let cursor = JSON.stringify({ since: now - 60000, seen: [] });
  let attempts = 0;
  window.NiulaiNative = {
    newsPermission: () => true,
    newsCursor: () => cursor,
    acceptNewsBatch() { attempts++; return false; }
  };
  t.after(() => { delete window.NiulaiNative; });
  const feed = new MobileNewsFeed({ news: { followed: [stock.code] } });
  feed.loadNews = async () => {
    cursor = JSON.stringify({ since: now - 1000, seen: [] });
    return { articles: [{ id: 'old', title: '旧订阅结果', publisher: '交易所', publishedAt: now }] };
  };
  await feed.checkStock(stock, () => true);
  assert.equal(attempts, 1);
});
