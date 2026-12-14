import { loadState } from './core.mjs';
import { MobileNewsFeed } from './news-feed.mjs';

export async function checkSubscriptions(bridge, createFeed = state => new MobileNewsFeed(state)) {
  if (!bridge.newsPermission()) return false;
  const state = loadState({ getItem: () => bridge.restoreAppState() });
  if (!state.news.notifications) return false;
  const feed = createFeed(state);
  feed.active = true;
  let retry = false;
  for (const code of state.news.followed) {
    if (!bridge.newsPermission()) return false;
    const stock = state.stocks.find(stock => stock.code === code);
    if (!stock) continue;
    try {
      await feed.checkStock(stock, () => bridge.newsPermission());
    } catch {
      retry = true;
    }
  }
  return retry;
}

const bridge = window.NiulaiNative;
if (bridge) {
  checkSubscriptions(bridge).then(retry => bridge.finishNewsJob(retry), () => bridge.finishNewsJob(true));
}
