import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright';

// Standalone web entry-point smoke test. Android's bridge and news responses are mocked.
// Run after npm ci: NIULAI_TEST_CHROMIUM=/path/to/chromium node scripts/verify-news-job.mjs
const loaded = await build({
  entryPoints: [fileURLToPath(new URL('../web/news-job.mjs', import.meta.url))],
  bundle: true, minify: true, target: 'chrome58', format: 'iife', write: false,
});
const html = await readFile(new URL('../web/news-job.html', import.meta.url), 'utf8');
const compat = await readFile(new URL('../web/compat.js', import.meta.url), 'utf8');
const origin = 'https://appassets.androidplatform.net';
const code = 'gb_aapl';
const headline = 'Apple reports fixture results';
const now = Date.now();
const rss = '<rss><channel><item><title>' + headline + '</title>' +
  '<link>https://finance.yahoo.com/news/fixture</link><source>Fixture</source>' +
  '<pubDate>' + new Date(now).toUTCString() + '</pubDate></item></channel></rss>';
const bridgeState = JSON.stringify({
  stocks: [{ code, name: 'Apple' }],
  news: { followed: [code], notifications: true, autoTranslate: false },
});
const browser = await chromium.launch({ executablePath: process.env.NIULAI_TEST_CHROMIUM });
try {
  let cursor = JSON.stringify({ since: now - 60000, seen: [] });
  const cases = [
    ['permission denied', { permission: false, mode: 'success' }, false, 0, 0],
    ['feed offline', { permission: true, mode: 'offline' }, true, 5, 0],
    ['Android declines the first post', { permission: true, mode: 'decline' }, true, 5, 0],
    ['retry delivers one report', { permission: true, mode: 'success' }, false, 5, 1],
    ['next job sees persisted receipt and does not repeat', { permission: true, mode: 'success' }, false, 5, 0],
  ];
  for (const [label, options, retry, requests, posted] of cases) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
      await page.route('**/*', route => {
        switch (route.request().url()) {
          case origin + '/news-job.html': return route.fulfill({ contentType: 'text/html', body: html });
          case origin + '/compat.js': return route.fulfill({ contentType: 'text/javascript', body: compat });
          case origin + '/news-job.js': return route.fulfill({ contentType: 'text/javascript', body: loaded.outputFiles[0].text });
          default: return route.abort();
        }
      });
      await page.addInitScript(({ cursor, code, bridgeState, rss, permission, mode }) => {
        window.mockJob = { cursor, requests: [], posted: [], retried: null, finishCount: 0 };
        const log = window.mockJob;
        window.NiulaiNative = {
          newsPermission: () => permission,
          restoreAppState: () => bridgeState,
          newsCursor: () => log.cursor,
          request(id, kind, url) {
            log.requests.push([kind, url]);
            setTimeout(() => {
              const reply = mode === 'offline' ? ['','network unavailable'] :
                [new URL(url).hostname === 'news.google.com' ? '<rss><channel></channel></rss>' : rss, ''];
              window.__niulaiResult(id, ...reply);
            }, 0);
          },
          acceptNewsBatch(symbol, expected, next, title, body) {
            if (symbol !== code || expected !== log.cursor || (body && mode === 'decline')) return false;
            if (body) log.posted.push([title, body]);
            log.cursor = next;
            return true;
          },
          finishNewsJob(result) {
            log.retried = result;
            log.finishCount++;
          },
        };
      }, { cursor, code, bridgeState, rss, ...options });
      await page.goto(origin + '/news-job.html');
      await page.waitForFunction(() => window.mockJob.finishCount > 0, null, { timeout: 12000 });
      const log = await page.evaluate(() => window.mockJob);
      assert.deepEqual(errors, [], label);
      assert.equal(log.finishCount, 1, label);
      assert.equal(log.retried, retry, label);
      assert.equal(log.requests.length, requests, label);
      assert.ok(log.requests.every(([kind]) => kind === 'news-feed'), label);
      assert.equal(log.posted.length, posted, label);
      if (posted) assert.deepEqual(log.posted, [['Apple · Fixture', headline]], label);
      if (!posted) assert.equal(log.cursor, cursor, label);
      cursor = log.cursor;
      console.log('PASS ' + label);
    } finally {
      await page.close();
    }
  }
  assert.equal(JSON.parse(cursor).seen.length, 1);
} finally {
  await browser.close();
}
