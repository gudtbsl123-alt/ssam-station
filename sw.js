// 한 번 본 화면과 자료를 이 기기에 담아 두어 인터넷이 끊겨도 열리게 한다.
const V = 'gyosil-26', BIG = 'gyosil-files', KEEP = 40;
const CORE = ['./', 'index.html', 'app.js', 'admin.js', 'page.js', 'fx.js', 'intro.js', 'sea.js', 'data/site.json', 'font/font.css', 'font/jua-a.woff2', 'font/a500-a.woff2', 'font/a700-a.woff2', 'img/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => Promise.all(CORE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('gyosil-') && x !== V && x !== BIG).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
const put = async (name, req, res) => { if (!res.ok || res.status === 206) return; const c = await caches.open(name); await c.put(req, res); if (name === BIG) { const k = await c.keys(); for (const x of k.slice(0, Math.max(0, k.length - KEEP))) await c.delete(x); } };
// 연결은 됐는데 답이 없으면 4초 뒤 담아 둔 것을 준다. 새것은 뒤에서 마저 받아 담는다
const slow = (old, got) => Promise.race([got, new Promise(ok => setTimeout(async () => { const r = await old(); if (r) ok(r); }, 4000))]);
// 받아 두지 않은 것을 인터넷 없이 열려고 할 때
const away = (p, q) => q.mode !== 'navigate' ? null : p === '' || p === 'index.html' ? caches.match('index.html') : /^r\/[\w-]+\//.test(p) ? Response.redirect(self.registration.scope + 'index.html#go-' + p.split('/')[1]) : new Response('<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="display:grid;place-items:center;min-height:90vh;font:700 20px/1.6 sans-serif;color:#25385c;text-align:center">아직 이 기기에 받아 두지 않은 자료입니다.<br>인터넷에 연결한 뒤 한 번 열면 다음부터는 끊겨도 열립니다.', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope) || q.headers.has('range')) return;
  const p = u.href.slice(self.registration.scope.length).split(/[?#]/)[0], name = p.startsWith('files/') ? BIG : V;
  // 사진, 글꼴, 소리는 담아 둔 것을 먼저 쓰고, 나머지는 새것이 있는지 서버에 물어 먼저 받는다
  const old = () => caches.match(q, { ignoreSearch: true });
  const net = () => fetch(q, { cache: 'no-cache' }).then(async r => { const c = r.clone(); const w = put(name, q, c).catch(() => {}); try { e.waitUntil(w); } catch { /* 이미 답을 준 뒤 */ } return r; });
  const got = /^(img|font|snd)\//.test(p) ? null : net(); if (got) e.waitUntil(got.catch(() => {}));
  e.respondWith(/^(img|font|snd)\//.test(p) ? old().then(r => r || net()) : slow(old, got).catch(async err => await old() || away(p, q) || Promise.reject(err)));
});
