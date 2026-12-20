// 离线缓存：下载过的文件存在本机，再次打开直接读本地；GitHub Pages 自带的缓存只有 10 分钟。
// 页面本身先问网络（3 秒没回应就用本地的），所以发了新版本下次打开就能拿到。
// 改了这里的策略就把 CACHE 的版本号加一，旧缓存会被清掉。
const CACHE = 'stonisle-v1';

// 这个请求怎么处理：skip 不管，page 页面本身，versioned 带版本号的脚本，asset 其余资源。
function strategy(method, url, scope, isNavigation, hasRange) {
  if (method !== 'GET' || hasRange) return 'skip';                         // 音频拖动用的分段请求不缓存
  const u = new URL(url), s = new URL(scope);
  if (u.origin !== s.origin || !u.pathname.startsWith(s.pathname)) return 'skip';
  if (u.pathname.slice(s.pathname.length).startsWith('net/')) return 'skip'; // 联机接口必须走网络
  if (isNavigation) return 'page';
  return u.search ? 'versioned' : 'asset';
}

const keep = async (request, response) => {
  if (response.ok && response.status === 200 && response.type === 'basic') (await caches.open(CACHE)).put(request, response.clone());
  return response;
};

// 页面：网络优先，3 秒超时或断网时用本地的。查询参数（?save=1 等）不影响缓存。
async function page(request) {
  const cache = await caches.open(CACHE), key = new URL(request.url).origin + new URL(request.url).pathname;
  try {
    const response = await Promise.race([fetch(request), new Promise((_, no) => setTimeout(no, 3000))]);
    if (response.ok && response.status === 200) cache.put(key, response.clone());
    return response;
  } catch { return (await cache.match(key)) || fetch(request); }
}

// 带版本号的脚本：同一个地址内容永远不变，本地有就用；存新版本时顺手删掉同一个文件的旧版本。
async function versioned(request) {
  const cache = await caches.open(CACHE), hit = await cache.match(request);
  if (hit) return hit;
  const response = await keep(request, await fetch(request));
  for (const old of await cache.keys(request, { ignoreSearch: true })) if (old.url !== request.url) cache.delete(old);
  return response;
}

// 其余资源（图片、字体、配音）：本地有就先用，同时在后台更新一份，下次打开用新的。
async function asset(request, event) {
  const hit = await caches.match(request), fresh = fetch(request).then(r => keep(request, r));
  if (!hit) return fresh;
  event.waitUntil(fresh.catch(() => {}));
  return hit;
}

if (typeof module !== 'undefined') module.exports = { strategy };
else {
  self.addEventListener('install', () => self.skipWaiting());
  self.addEventListener('activate', e => e.waitUntil(caches.keys().then(names => Promise.all(names.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
  self.addEventListener('fetch', e => {
    const r = e.request, kind = strategy(r.method, r.url, self.registration.scope, r.mode === 'navigate', r.headers.has('range'));
    if (kind === 'page') e.respondWith(page(r));
    else if (kind === 'versioned') e.respondWith(versioned(r));
    else if (kind === 'asset') e.respondWith(asset(r, e));
  });
}
