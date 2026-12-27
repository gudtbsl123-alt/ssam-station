// 쌤스테이션: 화면 그리기, 움직임, 소리. 자료는 data/site.json 한 파일에 들어 있다.
const G = window.G = { data: null, admin: false, blobs: {}, calm: false }; // 윈도우의 애니메이션 설정과 관계없이 늘 움직인다(2026-12-28 정함). 멈추려면 첫 화면의 일시정지 단추를 쓴다
const $ = id => document.getElementById(id);
const WHEN = { start: '새 학기', mid: '학기 중', end: '학기 말', break: '방학 앞두고' };

// 흰 글자가 잘 읽히도록 노선 색을 필요한 만큼만 진하게 만든다(대비 4.6 이상)
const lum = q => q.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
const deeps = {}, deep = G.deep = x => deeps[x] ??= (() => { const q = [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)); let k = 0, o = q; while (1.05 / (lum(o) + .05) < 4.6 && k < 1) { k += .02; o = q.map((v, i) => Math.round(v * (1 - k) + [13, 27, 58][i] * k)); } return '#' + o.map(v => v.toString(16).padStart(2, '0')).join(''); })();
// 브라우저가 저장을 막아도 멈추지 않는다
const keep = G.keep = { get(k, box = 'localStorage') { try { return window[box].getItem('gyosil-' + k); } catch { return null; } }, set(k, v, box = 'localStorage') { try { window[box].setItem('gyosil-' + k, v); } catch { /* 저장이 막힌 브라우저 */ } } };

// h('div', {class:'a', onclick:f}, 자식…): 글자는 늘 글자로만 넣는다
const h = G.h = (tag, at = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(at)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'c') { e.style.setProperty('--c', v); e.style.setProperty('--d', deep(v)); }
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(Infinity).filter(x => x != null && x !== false));
  return e;
};
const s = (tag, at = {}, ...kids) => {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(at)) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : e.setAttribute(k, v);
  e.append(...kids);
  return e;
};
const ICON = {
  app: 'M5 7a3 3 0 0 1 3-3h16a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM5 11h22M9 7.500h.1M13 7.500h.1M10 17h12M10 22h7',
  sheet: 'M5 6h22v20H5zM5 13h22M5 19.500h22M13 6v20',
  doc: 'M8 4h11l6 6v18H8zM19 4v6h6M12 16h9M12 21h9',
  slide: 'M4 6h24v16H4zM16 22v6M10 28h12M13 10l7 4-7 4z',
  web: 'M16 4a12 12 0 1 0 0 24 12 12 0 0 0 0-24M4 16h24M16 4c-8 8-8 16 0 24 8-8 8-16 0-24',
  skill: 'M7 25l13-13M18 6l1.500 4.500L24 12l-4.500 1.500L18 18l-1.500-4.500L12 12l4.500-1.500zM26 19v5M23.500 21.500h5',
  pen: 'M6 26l1.500-6L21 6.500l4.500 4.500L12 24.500zM18 9.500l4.500 4.500',
  prev: 'M20 7l-9 9 9 9', next: 'M12 7l9 9-9 9', up: 'M7 20l9-9 9 9', down: 'M7 12l9 9 9-9',
  star: 'M16 4.500l3.500 7.500 8 1-6 5.600 1.600 8.100L16 22.600l-7.100 4.100 1.600-8.100-6-5.600 8-1z', share: 'M16 19V5M11 9.500L16 4.500l5 5M9 14H6v13h20V14h-3', get: 'M16 5v15M10 14.500l6 6 6-6M6 26h20', out: 'M18 6h8v8M26 6L15 17M22 18v8H6V10h8',
  on: 'M5 12v8h5l7 6V6l-7 6zM21 12a6 6 0 0 1 0 8M24.500 8.500a11 11 0 0 1 0 15', off: 'M5 12v8h5l7 6V6l-7 6zM22 13l6 6M28 13l-6 6'
};
const icon = G.icon = n => s('svg', { viewBox: '0 0 32 32', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, s('path', { d: ICON[n] }));
const kindIcon = t => /시트|표/.test(t) ? 'sheet' : /슬라이드|체험|영상/.test(t) ? 'slide' : /사이트/.test(t) ? 'web' : /스킬|프롬프트/.test(t) ? 'skill' : /문서|활동지|양식|서식/.test(t) ? 'doc' : 'app';

// 웹 주소나 이 사이트 안의 파일만 연다
G.link = u => {
  if (!u) return '';
  if (G.blobs[u]) return G.blobs[u];
  if (/^(files|img)\/[\w.\-]+$/.test(u)) return u;
  try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; }
};
const cat = id => G.data.cats.find(c => c.id === id);
const shown = () => G.data.items.filter(i => G.admin || i.state !== 'hidden');
const ready = G.ready = i => i.state !== 'soon' && !!(G.link(i.url) || i.files?.length);
// 지금 열 수 있는 자료를 앞에 둔다. 관리할 때는 저장된 차례 그대로 보여 준다
const of = id => { const l = shown().filter(i => i.cat === id); return G.admin ? l : [...l.filter(ready), ...l.filter(i => !ready(i))]; };
// 번호는 저장된 차례를 따라 관리 화면과 방문자 화면에서 같다
const code = it => `${G.data.cats.findIndex(c => c.id === it.cat) + 1}-${String(G.data.items.filter(i => i.cat === it.cat).indexOf(it) + 1).padStart(2, '0')}`;
const LAB = /claude|localhost|127\.0\.0/.test(location.hostname) || !location.hostname, net = navigator.connection || {}, SLOW = !!net.saveData || /2g/.test(net.effectiveType || '');
const MOBILE = innerWidth <= 760, file = u => G.bg?.[u] || u;

/* ---------- 소리: 파일 없이 브라우저가 바로 만든다 ---------- */
const Snd = G.Snd = {
  on: keep.get('sound') !== 'off', ctx: null,
  init() {
    if (this.ctx) return this.ctx;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    this.ctx = new C();
    this.out = this.ctx.createGain(); this.out.gain.value = this.on ? .55 : 0; this.out.connect(this.ctx.destination);
    return this.ctx;
  },
  bell(f, at, len = 1.1, v = .3) {
    const c = this.ctx;
    [[1, 1], [2, .35], [3.01, .12]].forEach(([m, a]) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = f * m;
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v * a, at + .012); g.gain.exponentialRampToValueAtTime(.0001, at + len / Math.sqrt(m));
      o.connect(g).connect(this.out); o.start(at); o.stop(at + len + .05);
    });
  },
  hiss(at, len, v, f0, f1, q = .8) {
    const c = this.ctx, n = Math.ceil(c.sampleRate * len), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    src.buffer = b; fl.type = 'bandpass'; fl.Q.value = q;
    fl.frequency.setValueAtTime(f0, at); fl.frequency.exponentialRampToValueAtTime(f1, at + len);
    g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(v, at + len * .2); g.gain.exponentialRampToValueAtTime(.0001, at + len);
    src.connect(fl).connect(g).connect(this.out); src.start(at);
  },
  // 열차 도착음: 들어오는 소리, 도착 가락, 문 열리는 소리. from초부터 이어서 낼 수 있다
  arrive(from = 0) {
    const t = this.ctx.currentTime + .03 - from, ok = x => x >= from;
    if (ok(.0)) this.hiss(t, 1.9, .5, 620, 130);
    for (let i = 0, x = .05; i < 9; i++) { x += .1 + i * .02; if (ok(x)) this.hiss(t + x, .07, .35, 260, 120, 2); }
    [[1.5, 659.26], [1.7, 783.99], [1.9, 1046.5], [2.1, 987.77], [2.3, 783.99], [2.5, 880], [2.7, 1174.66], [2.95, 1046.5]].forEach(([x, f]) => ok(x) && this.bell(f, t + x, 1.3, .24));
    if (ok(3.0)) this.hiss(t + 3.0, .6, .3, 3200, 900);
    [[3.05, 1318.5], [3.35, 1046.5]].forEach(([x, f]) => ok(x) && this.bell(f, t + x, 1.5, .2));
  },
  play(name) {
    if (!this.on || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + .01;
    if (name === 'tap') this.bell(880, t, .35, .12);
    if (name === 'open') { this.bell(783.99, t, .6, .16); this.bell(1046.5, t + .1, .8, .16); }
    if (name === 'punch') { this.hiss(t, .06, .8, 2400, 700, 1.5); this.bell(1318.5, t + .05, .5, .12); }
    if (name === 'new') [523.25, 659.26, 783.99, 1046.5, 1318.5].forEach((f, i) => this.bell(f, t + i * .09, .9, .2));
    const st = /^st(\d+)$/.exec(name); if (st) this.bell([523.25, 587.33, 659.26, 783.99, 880, 1046.5, 1174.66, 1318.5][st[1] % 8], t, .7, .16);
  }
};
const soundButton = () => { $('sound').replaceChildren(icon(Snd.on ? 'on' : 'off')); $('sound').setAttribute('aria-pressed', Snd.on);  };
$('sound').addEventListener('click', () => { Snd.on = !Snd.on; keep.set('sound', Snd.on ? 'on' : 'off'); Snd.init(); Snd.ctx?.resume(); if (Snd.out) Snd.out.gain.value = Snd.on ? .55 : 0; soundButton(); if (Snd.on) setTimeout(() => Snd.play('open'), 60); });
soundButton();

/* ---------- 인트로: intro.js의 장면을 튼다. snd/chime.mp3가 있으면 배경음으로 깔고, 없으면 만든 가락을 낸다 ---------- */
const chime = { buf: null, src: null, async load() { if (this.p) return this.p; return this.p = (async () => { try { const r = await fetch(G.chime || 'snd/chime.mp3'); if (r.ok) this.raw = await r.arrayBuffer(); } catch {} })(); }, async ready() { await this.load(); if (!this.buf && this.raw && Snd.ctx) try { this.buf = await Snd.ctx.decodeAudioData(this.raw.slice(0)); } catch {} return this.buf; }, stop() { try { this.src?.stop(); } catch {} this.src = null; }, play(from) { this.stop(); const c = Snd.ctx, s = this.src = c.createBufferSource(), g = c.createGain(); s.buffer = this.buf; g.gain.value = 1.5; s.connect(g).connect(Snd.out); if (from < this.buf.duration) s.start(0, from); } };
const load1 = u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = u; });
// 장면은 원래 크기의 좌표로 그림을 오려 쓴다. 가볍게 줄인 그림은 원래 크기의 판에 옮겨 쓴다
const FULL = { track: [960, 1024], win: [2048, 1152], mid: [1861, 480], cab: [1920, 1080], far: [1600, 475], side: [1714, 856], lead: [2041, 480] };
const whole = (n, i) => { const [w, h] = FULL[n] || []; if (!w || !i || i.naturalWidth === w) return i; const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(i, 0, 0, w, h); return c; };
// 새로 고침해도 브라우저가 예전 자리로 끌고 내려가지 않게 한다
try { history.scrollRestoration = 'manual'; } catch {}
const toTop = () => { try { scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch { scrollTo(0, 0); } };
async function intro(done, again) {
  // 노선도나 분야를 눌러 주소에 남은 표시는 새로 고침할 때 지운다. 남이 보내 준 주소는 그대로 따른다
  if (!again && performance.getEntriesByType?.('navigation')[0]?.type === 'reload' && /^#(c-|find$|line$|new$|top$)/.test(location.hash)) hist('replaceState', null, location.pathname + location.search);
  if (!again && !/^#./.test(location.hash)) toTop();
  const box = $('open'), root = document.documentElement;
  // 자료 주소로 바로 들어온 사람에게는 인트로를 건너뛰어 보여 준다
  if (!again && (G.calm || SLOW || /^#(go-|c-|s\?|find$|line$|new$)/.test(location.hash))) { done(); return; }
  // 같은 창에서 다시 열면 열차가 지나가는 뒷부분만 짧게 보여 준다. 소리는 처음부터 난다
  const from = !again && keep.get('intro') ? 4.6 : 0; keep.set('intro', '1');
  const I = INTRO.list[0], cv = box.querySelector('canvas'), x = cv.getContext('2d'); if (!x) { done(); return; }
  const me = G.introId = (G.introId || 0) + 1; chime.stop(); Snd.hush?.(); box.hidden = false; box.style.background = ''; cv.style.opacity = 0; box.classList.remove('bye'); $('depart').hidden = true; $('wait').hidden = false; root.style.overflow = 'hidden'; toTop(); chime.load();
  const others = [...document.body.children].filter(e => e !== box && e.tagName !== 'SCRIPT'), hold = v => others.forEach(e => { e.inert = v; }); hold(true); if (!again) { G.draw(); G.drawn = true; } $('skip').focus({ preventScroll: true });
  // 그림을 받는 동안에도 건너뛸 수 있다
  const leave = () => { if (me !== G.introId) return; G.introId++; hold(false); $(again ? 'again' : 'name').focus({ preventScroll: true }); box.hidden = true; root.style.overflow = ''; toTop(); done(); }; G.skip = leave; $('skip').onclick = e => { e.stopPropagation(); leave(); };
  const bg = n => file(`img/bg/${n}${MOBILE && !G.bg ? '-m' : ''}.webp`), wait = ms => new Promise(r => setTimeout(r, ms));
  const pi = n => { const u = `img/intro/${n}.webp`; return G.bg?.[u] || (MOBILE && !G.bg ? `img/intro/${n}-m.webp` : u); }, got = await Promise.race([Promise.all([load1(bg('winter-dusk')), ...I.need.map(n => load1(pi(n))), document.fonts?.load('400 90px Jua', '쌤스테이션SAMION다음역은선생님의입니어서타세요번계').catch(() => {})]), wait(2000).then(() => null)]);
  if (me !== G.introId) return;
  // 그림을 다 받지 못하면 인트로 없이 바로 첫 화면을 보여 준다
  if (!got || got.slice(0, 1 + I.need.length).some(i => !i)) { leave(); return; }
  const img = { scene: got[0] }; I.need.forEach((n, i) => { img[n] = whole(n, got[i + 1]); });
  const r = Math.min(1.5, window.devicePixelRatio || 1, 2100 / innerWidth), W = innerWidth, HH = innerHeight; cv.width = W * r; cv.height = HH * r; x._base = [r, 0, 0, r, 0, 0]; x.setTransform(...x._base);
  const draw = I.make({ W, H: HH, img }); let fr = 0, last = 0, slow = 0;
  // 브라우저가 첫 누름 전까지 소리를 막는 컴퓨터에서는 출발 화면을 먼저 보여 주고, 누르면 소리와 화면을 함께 시작한다
  if (!again && Snd.on) {
    const c = Snd.init(), ran = ms => Promise.race([new Promise(ok => { const f = () => { if (c.state === 'running') ok(); }; c.addEventListener('statechange', f); f(); }), wait(ms)]);
    if (c) {
      c.resume().catch(() => {}); await ran(250); if (me !== G.introId) return;
      if (c.state !== 'running') {
        x.setTransform(...x._base); draw(x, 1); cv.style.opacity = 1; $('wait').hidden = true; $('depart').hidden = false; $('depgo').focus({ preventScroll: true });
        await new Promise(ok => { box.onclick = () => { box.onclick = null; c.resume().catch(() => {}); ok(); }; }); if (me !== G.introId) return;
        await Promise.all([ran(500), Promise.race([chime.ready(), wait(900)])]); if (me !== G.introId) return; $('depart').hidden = true; $('skip').focus({ preventScroll: true });
      }
    }
  }
  let ended = false, shown = false, sounding = false, t0 = performance.now() - from * 1000; const at = () => (performance.now() - t0) / 1000;
  // 배경음은 화면이 열린 뒤에도 끝까지 이어진다
  const sound = async () => {
    if (sounding || !Snd.on || me !== G.introId || ended && at() > 20) return; const c = Snd.init(); if (!c) return;
    c.resume().catch(() => {}); await Promise.race([chime.ready(), wait(700)]); if (sounding || c.state !== 'running' || me !== G.introId) return; sounding = true; off();
    Snd.chime = !!chime.buf; const p = at(); if (chime.buf) chime.play(ended ? 0 : Math.max(0, p - from));
    if (!ended && p < 1.2) { const g = Snd.out, bus = c.createGain(); bus.connect(g); Snd.hush = () => { try { bus.disconnect(); } catch {} }; Snd.out = bus; const base = c.currentTime + .03 - p; I.sound({ chime: Snd.chime, bell: (f, a, l, v) => a > c.currentTime && Snd.bell(f, a, l, v), hiss: (a, ...q) => a > c.currentTime - .01 && Snd.hiss(Math.max(a, c.currentTime), ...q) }, a => base + a); Snd.out = g; }
    else if (!chime.buf) Snd.arrive(1.45);
  };
  const first = () => sound(), off = () => { for (const e of ['pointerup', 'keydown']) removeEventListener(e, first, true); };
  for (const e of ['pointerup', 'keydown']) addEventListener(e, first, true);
  sound(); Snd.ctx?.addEventListener?.('statechange', sound);
  // 인트로가 다 걷힐 때까지는 첫 화면에 머문다
  const stay = e => { if (e.cancelable) e.preventDefault(); };
  const reveal = () => { if (shown) return; shown = true; hold(false); $(again ? 'again' : 'name').focus({ preventScroll: true }); G.opening = true; box.style.background = 'transparent'; root.style.overflow = ''; toTop(); for (const e of ['wheel', 'touchmove']) addEventListener(e, stay, { passive: false }); done(); };
  const end = () => { if (ended) return; ended = true; reveal(); for (const e of ['wheel', 'touchmove']) removeEventListener(e, stay); box.hidden = true; G.opening = false; };
  const skip = () => { if (ended) return; if (!sounding) { sounding = true; off(); } Snd.hush?.(); /* 소리가 막혀 있던 채로 건너뛰면 뒤늦게 울리지 않는다 */ reveal(); box.classList.add('bye'); const a = cv.animate([{ opacity: cv.style.opacity || 1 }, { opacity: 0 }], { duration: 380, fill: 'both' }); a.finished.then(() => { end(); a.cancel?.(); }); };
  $('skip').onclick = e => { e.stopPropagation(); skip(); }; G.skip = skip;
  // 느린 기기에서는 그림의 해상도를 낮춰 움직임을 지킨다
  const ease = now => { if (last) { slow += now - last; if (++fr === 14) { if (slow / fr > 27 && x._base[0] > .55) { const q = Math.max(.5, x._base[0] * .6); cv.width = W * q; cv.height = HH * q; x._base = [q, 0, 0, q, 0, 0]; } fr = 0; slow = 0; } } last = now; };
  const f = now => { if (ended || me !== G.introId) return; ease(now); const t = at(); if (t >= I.T) { end(); return; } if (t >= I.reveal - .85) reveal(); x.setTransform(...x._base); $('wait').hidden = true; cv.style.opacity = draw(x, t); requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('open').hidden) G.skip?.(); });

/* ---------- 계절: 한국 달력을 따른다. 주소 끝에 ?season=spring 처럼 붙이면 미리 볼 수 있다 ---------- */
const SEASON = G.season = (() => { const q = /[?&]season=(spring|summer|autumn|winter)\b/.exec(location.search); if (q) return q[1]; const m = +new Intl.DateTimeFormat('en', { month: 'numeric', timeZone: 'Asia/Seoul' }).format(new Date()); return m === 12 || m <= 2 ? 'winter' : m <= 5 ? 'spring' : m <= 8 ? 'summer' : 'autumn'; })();
document.documentElement.dataset.season = SEASON;
const pic = t => file(`img/bg/${SEASON}-${t}${MOBILE && !G.bg ? '-m' : ''}.webp`);
const TOP = { winter: { dawn: '#3b65c1', day: '#3d98f3', noon: '#2590f3', sunset: '#c39b7f', dusk: '#313493', night: '#04143b' }, spring: { dawn: '#1b57c2', day: '#57aefc', noon: '#3aa3fc', sunset: '#b98e90', dusk: '#414296', night: '#051a40' }, summer: { dawn: '#2e75d1', day: '#37a3fc', noon: '#1c8af5', sunset: '#b37564', dusk: '#2b469e', night: '#071638' }, autumn: { dawn: '#0f4ba9', day: '#3a9af6', noon: '#2b87ef', sunset: '#a0544e', dusk: '#1f2460', night: '#03163b' } }[SEASON];

/* ---------- 첫 화면: 노선 버튼과 하루 풍경 ---------- */
const drawChips = () => $('chips').replaceChildren(...G.data.cats.map((c, n) => h('a', { href: '#c-' + c.id, c: c.color }, h('b', {}, n + 1), c.name)));
function dayCycle() {
  const sc = $('scene'), skies = [...sc.querySelectorAll('.sky')], bs = [...$('day').querySelectorAll('[data-t]')], hold = $('hold');
  if (!G.calm) { skies.forEach(e => e.classList.toggle('on', e.dataset.t === 'dusk')); sc.dataset.t = document.documentElement.dataset.time = 'dusk'; bs.forEach(b => b.setAttribute('aria-pressed', b.dataset.t === 'dusk')); }
  document.documentElement.dataset.time = sc.dataset.t;
  let i = skies.findIndex(e => e.classList.contains('on')), run = !G.calm && !SLOW, seen = true, timer = 0;
  const load = (n, ahead) => { if (ahead && SLOW) return Promise.resolve(); const e = skies[n % skies.length], m = e.firstElementChild; if (!m.src) m.src = pic(e.dataset.t); return m.decode ? m.decode().catch(() => {}) : Promise.resolve(); };
  const icon2 = () => { hold.innerHTML = !G.still ? '<svg viewBox="0 0 18 18"><rect x="3" y="2" width="4" height="14" rx="1.500" fill="#fff"/><rect x="11" y="2" width="4" height="14" rx="1.500" fill="#fff"/></svg>' : '<svg viewBox="0 0 18 18"><path d="M4 2.500v13l11-6.500z" fill="#fff"/></svg>'; hold.setAttribute('aria-label', !G.still ? '움직임 모두 멈추기' : '움직임 다시 켜기'); };
  const wait = () => { clearTimeout(timer); if (run) timer = setTimeout(() => seen && !document.hidden ? go(i + 1) : wait(), 9000); };
  let turn = 0;
  const go = async n => { const me = ++turn; G.wake = performance.now() + 5000; n %= skies.length; clearTimeout(timer); await load(n); if (me !== turn) return;
    // 새 풍경을 맨 위에서 서서히 띄우고, 아래 풍경은 다 덮인 뒤에 끈다
    const old = skies[i], now = skies[n]; if (old !== now) { skies.forEach(e => { e.style.zIndex = e === now ? 1 : 0; if (e !== now && e !== old) e.classList.remove('on'); }); void now.offsetWidth; now.classList.add('on'); setTimeout(() => { if (skies[i] !== old) old.classList.remove('on'); }, 3000); }
    i = n; sc.dataset.t = document.documentElement.dataset.time = now.dataset.t; G.weather?.turn(); bs.forEach(b => b.setAttribute('aria-pressed', b.dataset.t === now.dataset.t)); if (run) load(n + 1, true); wait(); };
  // 시간을 직접 고르면 그 시간에 머문다
  bs.forEach((b, n) => b.addEventListener('click', () => { Snd.play('tap'); run = false; go(n); }));
  // 멈춤 단추는 열차, 물결, 배, 날씨까지 되풀이되는 움직임을 모두 멈춘다
  hold.addEventListener('click', () => { G.still = !G.still; keep.set('still', G.still ? '1' : ''); run = !G.still; document.body.classList.toggle('still', G.still); icon2(); wait(); });
  if (window.IntersectionObserver) new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe($('hero'));
  for (const e of skies) if (TOP[e.dataset.t]) e.style.setProperty('--s', TOP[e.dataset.t]);
  load(i); icon2(); wait(); if (run) setTimeout(() => load(i + 1, true), 6000);
}

/* ---------- 노선도 ---------- */
let trains = [], mapSeen = true, line1 = null, named = null;
/* ---------- 한 바퀴 순환선 ---------- */
let ringWait = 0;
const pol = (x, y, r, a, ry = r) => [x + r * Math.sin(a * Math.PI / 180), y - ry * Math.cos(a * Math.PI / 180)].map(v => +v.toFixed(2));
const arcd = (x, y, r, a, b, ry = r) => { const n = Math.max(1, Math.ceil(Math.abs(b - a) / 120)); let d = 'M' + pol(x, y, r, a, ry).join(' '); for (let i = 1; i <= n; i++) d += `A${r} ${ry} 0 0 1 ${pol(x, y, r, a + (b - a) * i / n, ry).join(' ')}`; return d; };
const stroke = (d, color, w, more) => s('path', { class: 'ln', d, fill: 'none', stroke: color, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...more });
const word = (t, x, y, size, more) => Object.assign(s('text', { x, y, 'text-anchor': 'middle', 'font-size': size, ...more }), { textContent: t });
const lines2 = n => n.split(' ').reduce((l, w) => { const p = l[l.length - 1]; if (p && (p + w).length <= 5) l[l.length - 1] = p + ' ' + w; else l.push(w); return l; }, []);
const dim = (x, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(x.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
// 교과 수업 노선은 역 이름 앞에 과목을 함께 적는다. 이름에 과목이 이미 있으면 되풀이하지 않는다
const subj = it => it.cat === 'lesson' && it.subject && !(it.short || it.title).includes(it.subject) ? it.subject : '';
const count = l => l.filter(ready).length + '/' + l.length;
function drawMap(play) {
  const svg = $('map'), box = $('mapbox'), BW = box.clientWidth, wide = BW >= 1080, narrow = BW < 640, side = wide, cats = G.data.cats, panel = narrow || side;
  box.classList.toggle('side', side); $('picks').hidden = !panel; svg.replaceChildren(); trains = [];
  const under = s('g'), rail = s('g'), cars = s('g'), dots = s('g'), top = s('g'), R0 = narrow ? 8 : 12, fs = 19;
  const size = (w, h) => { svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.style.setProperty('--h', narrow ? '11px' : '16px'); };
  const run = (path, color, z, loop, n) => { if (G.calm || !path.getPointAtLength) return; const set = [0, 1, 2].map(j => { const g = s('g', {}, s('rect', { x: -12 * z, y: -9 * z, width: 24 * z, height: 18 * z, rx: 6 * z, fill: '#fff', stroke: '#2c4b7e', 'stroke-width': 2 }), s('rect', { x: -8 * z, y: -5 * z, width: 6.5 * z, height: 6 * z, rx: 2, fill: color }), s('rect', { x: 1.5 * z, y: -5 * z, width: 6.5 * z, height: 6 * z, rx: 2, fill: j ? color : '#ffd86b' })); cars.append(g); return g; }); const L = path.getTotalLength(); trains.push({ path, L, set, z, loop, t0: performance.now() + (play ? 1800 : 0) + n * 700, T: loop ? 6000 + L * 14 : 5200 + L * 5 }); };
  const line = (c, l, kids) => s('a', { class: 'cat', href: '#c-' + c.id, 'aria-label': `${c.name} 노선, 자료 ${l.length}개 가운데 지금 열 수 있는 자료 ${l.filter(ready).length}개`, onclick: e => { if (panel) { e.preventDefault(); Snd.play('tap'); pick(c.id); } } }, ...kids);
  const badge = (n, c, x, y, r) => [s('circle', { cx: x, cy: y, r, fill: G.deep(c.color), stroke: '#fff', 'stroke-width': r / 7 }), word(n + 1, x, y + r * .4, r * 1.15, { style: 'fill:#fff' })];
  // 역 하나. a는 원 위의 각도이고, 이름은 원 바깥으로 부챗살처럼 펼친다. a가 없으면 가로 노선의 역이다.
  let laid = 0; const stop = (it, c, i, list, x, y, a, m, near, into) => {
    const ok = ready(it); let tx = x + (m || 1) * 3, ty = y - 21, rot = -(m || 1) * 42, right = (m || 1) > 0;
    if (a !== null) { const ux = Math.sin(a * Math.PI / 180), uy = -Math.cos(a * Math.PI / 180), e = Math.asin(uy) * 180 / Math.PI; right = ux > -1e-6; rot = (right ? 1 : -1) * e * .55; tx = x + ux * 23; ty = y + uy * 23; }
    const g = s('g', { class: 'st' + (ok ? '' : ' wait'), tabindex: i ? -1 : 0, role: 'button', 'data-s': it.id, 'aria-label': (subj(it) && subj(it) + ', ') + it.title + (ok ? '' : ', 준비 중'),
      onpointerenter: e => { if (e.pointerType === 'touch' || narrow) return; tip(it, g, i); if (side) { clearTimeout(ringWait); ringWait = setTimeout(() => pick(c.id, it.id, true), 160); } }, onpointerleave: () => { clearTimeout(ringWait); $('tip').classList.remove('on'); }, onfocus: () => { if (panel) pick(c.id, it.id, true); if (!narrow) tip(it, g); }, onblur: () => $('tip').classList.remove('on'),
      onclick: () => { if (narrow && named !== it.id) { pick(c.id, it.id); Snd.play('st' + i); } else openItem(it.id); },
      onkeydown: e => { const to = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openItem(it.id); } else if (to) { e.preventDefault(); const o = [...dots.querySelectorAll('.st')].find(q => q.dataset.s === list[i + to * (m || 1)]?.id); if (o) { g.setAttribute('tabindex', -1); o.setAttribute('tabindex', 0); o.focus(); } } } },
      s('circle', { cx: x, cy: y, r: Math.max(12, Math.min(26, near / 2)), fill: 'transparent' }),
      s('circle', { class: 'o', cx: x, cy: y, r: R0, fill: ok ? '#fff' : '#eef2f8', stroke: ok ? '#2c4b7e' : '#7387a8', 'stroke-width': ok ? (narrow ? 3 : 5) : narrow ? 2 : 3 }));
    const name = it.short || (it.title.length > 9 ? it.title.slice(0, 8) + '…' : it.title);
    if (!narrow) g.append(s('text', { class: 'nm', x: tx, y: ty + (a === null ? 0 : 6), transform: `rotate(${rot.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)})`, 'text-anchor': right ? 'start' : 'end', 'font-size': fs, ...(ok ? {} : { style: 'fill:#5b6c8b' }) }, ...(subj(it) ? [Object.assign(s('tspan', { style: 'fill:' + deep(c.color) }), { textContent: subj(it) + ' ' })] : []), name));
    into.append(g); laid++; if (play && !G.calm) { g.style.transformOrigin = `${x}px ${y}px`; g.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 480, delay: 700 + laid * 45, easing: 'cubic-bezier(.3,1.9,.5,1)', fill: 'backwards' }); }
  };
  const draw = (p, n) => { if (!play || G.calm || !p.getTotalLength) return; const L = p.getTotalLength(); p.animate([{ strokeDasharray: L, strokeDashoffset: L }, { strokeDasharray: L, strokeDashoffset: 0 }], { duration: 900, delay: 100 + n * 160, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'backwards' }); };
  const hub = (x, y, r) => top.append(s('circle', { cx: x, cy: y, r, fill: '#fff', stroke: '#2c4b7e', 'stroke-width': r / 7 }), s('circle', { cx: x, cy: y, r: r * .83, fill: 'none', stroke: '#c9d6e8', 'stroke-width': r / 28 }), word('교실', x, y + r * .22, r * .6));

    // 한 바퀴: 모든 역이 원 하나에 놓이고 노선마다 색이 바뀐다
    const W = narrow ? 380 : 800, R = narrow ? 160 : 268, H = narrow ? 372 : 730, x0 = W / 2, y0 = H / 2, sw = narrow ? 16 : 28; size(W, H);
    // 자료가 많아지면 노선마다 앞쪽 역 몇 개만 세우고 나머지는 「외 n개」로 묶는다
    const total = shown().length, cap = total > 48 ? Math.max(3, Math.floor(42 / cats.length)) : 99, ls = cats.map(c => of(c.id)), ss = ls.map(l => l.length > cap ? l.slice(0, cap) : l), len = ss.map((l, i) => Math.max(1, l.length) + (ls[i].length > l.length ? 1 : 0)), all = len.reduce((n, l) => n + l + 1, 0) || 1, u = 360 / all; let a = 0;
    under.append(s('circle', { cx: x0, cy: y0, r: R, fill: '#fff' }));
    const defs = s('defs'); svg.append(defs);
    cats.forEach((c, n) => {
      const l = ls[n], k = len[n] + 1, tone = s('radialGradient', { id: 'mg' + n, gradientUnits: 'userSpaceOnUse', cx: x0, cy: y0, r: R }, s('stop', { offset: '.25', 'stop-color': deep(c.color) }), s('stop', { offset: '1', 'stop-color': dim(deep(c.color), .84) })), b = a + k * u, mid = (a + b) / 2, p = stroke(arcd(x0, y0, R, a, b), c.color, sw, { 'stroke-linecap': 'butt' });
      defs.append(tone); under.append(s('path', { class: 'sec', 'data-c': c.id, d: arcd(x0, y0, R, a, b) + `L${x0} ${y0}Z`, fill: `url(#mg${n})`, stroke: '#fff', 'stroke-width': narrow ? 3 : 4, 'stroke-linejoin': 'round' })); rail.append(p); draw(p, n);
      const [tx, ty] = pol(x0, y0, R * (k * u < 45 ? .7 : .64), mid), t = lines2(c.name), f = narrow ? 15.5 : 25, h0 = ty - (t.length * f * 1.12 + f * .8) / 2 + f * .85;
      const ink = { style: 'fill:#fff' };
      top.append(line(c, l, [s('path', { d: arcd(x0, y0, R - sw, a, b) + `L${x0} ${y0}Z`, fill: 'transparent' }), ...t.map((q, i) => word(q, tx, h0 + i * f * 1.12, f, ink)), word(count(l), tx, h0 + t.length * f * 1.12 - f * .1, f * .76, ink), ...badge(n, c, ...pol(x0, y0, R, a), narrow ? 14 : 25)]));
      const g0 = s('g', { role: 'group', 'aria-label': `${n + 1} ${c.name} 노선의 역` }); dots.append(g0);
      ss[n].forEach((it, i) => stop(it, c, i, ss[n], ...pol(x0, y0, R, a + (i + 1) * u), a + (i + 1) * u, 0, u * R * Math.PI / 180, g0));
      if (l.length > ss[n].length && !narrow) { const q = a + len[n] * u, [mx, my] = pol(x0, y0, R + 23, q), rt = Math.sin(q * Math.PI / 180) >= 0; g0.append(s('a', { class: 'cat', href: '#c-' + c.id, 'aria-label': `${c.name} 자료 모두 보기` }, Object.assign(s('text', { x: mx, y: my + 6, 'text-anchor': rt ? 'start' : 'end', 'font-size': 16 }), { textContent: `외 ${l.length - ss[n].length}개` }))); }
      a = b;
    });
    under.append(s('circle', { cx: x0, cy: y0, r: R - sw / 2 - (narrow ? 2 : 4.5), fill: 'none', stroke: '#fff', 'stroke-width': narrow ? 4 : 9 }));
    hub(x0, y0, narrow ? 33 : 58);
    const loop = stroke(arcd(x0, y0, R, 0, 360), 'none', 0); rail.append(loop); run(loop, '#2c4b7e', narrow ? .7 : 1.25, true, 0); run(loop, '#2c4b7e', narrow ? .7 : 1.25, true, 0); if (trains[1]) trains[1].half = .5;
  svg.append(under, rail, cars, top, dots); svg.style.opacity = 1;
  if (panel && cats.length) pick(cats.some(c => c.id === line1) ? line1 : cats[0].id);
}
// 좁은 화면: 고른 노선의 역 이름을 노선도 아래에 펼친다
function pick(id, item, look) {
  const tab = $('picks').contains(document.activeElement); line1 = id; if (!look) named = item || null; const c = cat(id), n = G.data.cats.indexOf(c), l = of(id), face = $('mapbox').classList.contains('side') && (l.find(i => i.id === item) || l[0]);
  document.querySelectorAll('#map .sec').forEach(e => e.classList.toggle('off', e.dataset.c !== id));
  $('picks').replaceChildren(h('div', { class: 'tabs', role: 'group', 'aria-label': '노선 고르기' }, G.data.cats.map((x, i) => h('button', { type: 'button', c: x.color, 'aria-pressed': String(x === c), 'aria-label': `${i + 1} ${x.name}`, onclick: () => { Snd.play('tap'); pick(x.id); } }, i + 1))),
    ...(!face ? [] : [h('div', { class: 'face', c: c.color }, face.img && h('img', { src: G.link(face.img), alt: '' }), h('h3', {}, face.title), face.desc && h('p', {}, face.desc), h('button', { class: 'btn', type: 'button', onclick: () => openItem(face.id) }, ready(face) ? '열기' : '알아보기'))]),
    h('p', { c: c.color }, h('b', {}, c.name), h('a', { href: '#c-' + id }, '모두 보기')),
    h('ul', { c: c.color }, l.slice(0, 14).map(it => h('li', {}, h('button', { type: 'button', class: (it.id === item ? 'on' : '') + (ready(it) ? '' : ' wait'), onclick: () => openItem(it.id) }, subj(it) && h('i', {}, subj(it)), it.short || it.title, !ready(it) && h('small', {}, '준비 중'))))));
  if (tab) $('picks').querySelectorAll('.tabs button')[n].focus({ preventScroll: true });
  document.querySelectorAll('#map .st').forEach(g => g.classList.toggle('sel', g.dataset.s === item));
}
function tip(it, g, i) {
  const t = $('tip'), a = g.getBoundingClientRect(), b = $('line').getBoundingClientRect();
  t.textContent = it.title; const half = Math.min(170, t.offsetWidth / 2 + 8);
  t.style.left = Math.max(half, Math.min(b.width - half, a.left - b.left + a.width / 2)) + 'px';
  t.style.top = a.top - b.top + a.height / 2 + 'px'; t.classList.add('on');
  if (i != null) Snd.play('st' + i);
}
const ease = x => x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2;
function tick(now) {
  if (mapSeen && !G.still && !document.hidden) for (const a of trains) {
    // 순환선은 한 방향으로 쉬지 않고 돈다
    if (a.loop) { const q = Math.max(0, now - a.t0) / a.T + (a.half || 0); a.set.forEach((g, j) => { const d = (((q % 1) * a.L - j * 26 * a.z) % a.L + a.L) % a.L, A = a.path.getPointAtLength(d), B = a.path.getPointAtLength((d + 1) % a.L); g.setAttribute('transform', `translate(${A.x} ${A.y}) rotate(${Math.atan2(B.y - A.y, B.x - A.x) * 180 / Math.PI})`); }); continue; }
    let u = ((now - a.t0) % (a.T * 2 + 2400)); const wait = now < a.t0;
    // 가고, 쉬고, 돌아오고, 쉰다
    let p = wait ? 0 : u < a.T ? ease(u / a.T) : u < a.T + 1200 ? 1 : u < a.T * 2 + 1200 ? 1 - ease((u - a.T - 1200) / a.T) : 0;
    const back = !wait && u >= a.T + 1200, span = 52 * a.z;
    a.set.forEach((g, j) => {
      const d = Math.max(0, Math.min(a.L, span + p * (a.L - span) - (back ? 2 - j : j) * 26 * a.z));
      const A = a.path.getPointAtLength(d), B = a.path.getPointAtLength(Math.min(a.L, d + 1)), C = a.path.getPointAtLength(Math.max(0, d - 1));
      g.setAttribute('transform', `translate(${A.x} ${A.y}) rotate(${Math.atan2(B.y - C.y, B.x - C.x) * 180 / Math.PI})scale(${back ? -1 : 1} ${B.x < C.x ? -1 : 1})`);
      g.setAttribute('opacity', wait ? 0 : 1);
    });
  }
  requestAnimationFrame(tick);
}

/* ---------- 목록 ---------- */
const F = { when: '', kind: '', sub: '', use: '', grade: '', sort: '', ready: false }, open8 = new Set(); let seen;
const KIND = { 앱: /앱|시트|사이트/, '수업 자료': /슬라이드|체험|영상|ppt|피피티/i, '문서와 양식': null, 'Claude 도구': /스킬|프롬프트/ };
const kindOf = it => Object.keys(KIND).find(k => KIND[k]?.test(it.type)) || '문서와 양식';
// 띄어쓰기와 가운뎃점은 무시하고, 학교에서 줄여 쓰는 말도 알아듣는다
const norm = t => t.toLowerCase().replace(/[\s.·,「」~()\-]/g, ''), SAME = { 통지표: '생기부', 미디어: 'ai', 친구관계: '교우관계', 중독: '과의존', 나이스: '생기부', 안내장: '가정통신문', 한국사: '역사', 챗gpt: 'ai', 지피티: 'ai', 인공지능: 'ai', 육이오: '625', 방학숙제: '방학', 현장학습: '기안', 친구: '교우', 폭력예방: '학교폭력', 가통: '가정통신문', 생활기록부: '생기부', 행발: '생기부', 세특: '생기부', 학폭: '학교폭력', ppt: '슬라이드', 피피티: '슬라이드', 파워포인트: '슬라이드', 광복절: '광복', 통신문: '가정통신문', 독서: '책', 교우관계: '관계', 한국전쟁: '625', 설문: '조사', 설문조사: '만족도', 스킬: 'claude', 클로드: 'claude', 학급경영: '학급운영', 새학기: '새학기', 행동특성: '생기부', 종합의견: '생기부', 행동특성및종합의견: '생기부', 생활지도: '생활', 주안: '주간학습', 학습지: '활동지', 품의서: '품의', 품의: '기안', 도덕: '인성', 체험학습: '기안', 현장체험학습: '기안', 성교육: '성폭력', 프린트: '활동지', 왕따: '따돌림', 욕설: '언어폭력' };
// 제목, 짧은 이름, 찾는 말, 교과에서 먼저 찾고, 하나도 없을 때만 노선 이름과 설명까지 넓힌다
const hay = it => norm([it.title, it.short, it.tags, it.subject, it.grade, it.info, it.badge, it.type, it.use, ...(it.files || []).map(f => f.name.replace(/\.html?$/i, ''))].filter(Boolean).join('|')), wide = it => hay(it) + norm([it.desc, it.need, cat(it.cat)?.name, cat(it.cat)?.desc, ...it.when.map(w => WHEN[w])].filter(Boolean).join('|')), EMPTY = new Set(['초등', '수업', '자료', '초등학교', '선생님', '학년', '무료']);
const reveal = els => { if (G.calm || !window.IntersectionObserver) { els.forEach(e => e.classList.add('in')); return; } seen ??= new IntersectionObserver(es => es.forEach((e, i) => { if (e.isIntersecting) { e.target.style.transitionDelay = Math.min(i, 6) * 70 + 'ms'; e.target.classList.add('in'); seen.unobserve(e.target); setTimeout(() => { e.target.style.transitionDelay = ''; e.target.classList.remove('up', 'in'); }, 1300); } }), { rootMargin: '0px 0px -8% 0px' }); els.forEach(e => seen.observe(e)); };
const heavy = f => f?.size > 3e6 ? ' ' + size(f.size) : '';
const isPage = f => /\.html?$/i.test(f?.path || ''), pages = it => (it.files || []).filter(isPage), label = f => f.name.replace(/\.(html?|pdf|zip|xlsx|hwpx?|docx|pptx)$/i, '');
const KINDS = { pdf: 'PDF', zip: '압축 파일', xlsx: '엑셀', hwpx: '한글', hwp: '한글', docx: '워드', pptx: '파워포인트' }, extOf = f => (/\.([a-z0-9]+)$/i.exec(f.path)?.[1] || '').toLowerCase();
/* ---------- 자료 보기: 이 사이트 안의 웹페이지를 화면 가득 연다 ---------- */
const view = $('view'); let vPush = false;
function openPage(it, f) {
  const all = pages(it), k = all.indexOf(f), c = cat(it.cat), box = h('div', { class: 'stage' }, h('p', { class: 'wait' }, '자료를 여는 중입니다' + heavy(f)));
  // 관리 중에는 자료 쪽이 이 사이트의 저장소를 볼 수 없게 가둔다
  const fr = h('iframe', { src: G.link(f.path), title: `${it.title} ${all.length > 1 ? label(f) : ''}`.trim(), allow: 'fullscreen; autoplay; clipboard-write', allowfullscreen: true, sandbox: (G.admin || G.locked?.()) && 'allow-scripts allow-popups allow-forms allow-modals allow-downloads allow-presentation', onload: () => { box.classList.add('on'); if (!fr.isConnected) return; fr.focus();
    // 자료 안을 누르고 있을 때도 Esc로 닫힌다
    try { fr.contentWindow.addEventListener('keydown', e => { if (e.key === 'Escape' && !document.fullscreenElement && !fr.contentDocument.fullscreenElement) setTimeout(() => { if (!e.defaultPrevented) view.close(); }); }); } catch { /* 가둔 자료 */ } } });
  const spot = '#go-' + it.id + (all.length > 1 ? '/' + (k + 1) : ''); recent(it.id);
  const go = d => all[k + d] && openPage(it, all[k + d]);
  box.append(fr);
  if ($('toast').parentNode === view) document.body.append($('toast'));
  view.replaceChildren(h('div', { class: 'vb', c: c.color }, h('h2', { id: 'v-h' }, h('b', {}, it.title), all.length > 1 && h('span', {}, label(f))),
    all.length > 1 && h('button', { type: 'button', disabled: !k, class: 'st1', 'aria-label': '이전 자료', onclick: () => go(-1) }, icon('prev'), h('span', {}, '이전 자료')), all.length > 1 && h('button', { type: 'button', disabled: k === all.length - 1, class: 'st1', 'aria-label': '다음 자료', onclick: () => go(1) }, h('span', {}, '다음 자료'), icon('next')),
    document.fullscreenEnabled && h('button', { type: 'button', onclick: () => { Promise.resolve(document.fullscreenElement ? document.exitFullscreen() : fr.requestFullscreen()).catch(() => {}); fr.focus(); } }, '전체 화면'),
    /문서|활동지/.test(it.type) && h('button', { type: 'button', class: 'far', onclick: () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch { G.toast('이 자료는 새 창으로 열어 인쇄해 주세요.'); } } }, '인쇄'),
    !G.admin && !G.locked?.() && h('a', { class: 'far', href: G.link(f.path), target: '_blank', rel: 'noopener', 'aria-label': '새 창으로 열기', title: '새 창으로' }, icon('out')), h('button', { type: 'button', 'aria-label': '공유하기', title: '공유', onclick: e => share(it, all.length > 1 && k + 1, e.currentTarget) }, icon('share')),
    h('button', { type: 'button', class: 'end', onclick: () => view.close() }, '닫기')), box);
  Snd.play('punch');
  if (!view.open) { view.showModal(); vPush = hist('pushState', { ...(history.state || {}), view: 1 }, spot); } else hist('replaceState', history.state, spot);
  view.querySelector('.end').focus({ preventScroll: true });
}
for (const d of ['view', 'form', 'ticket']) $(d).addEventListener('close', () => { if ($('toast').parentNode === $(d)) document.body.append($('toast')); });
view.addEventListener('close', () => { view.replaceChildren(); if (vPush && history.state?.view) { quiet = true; setTimeout(() => { quiet = false; }, 400); history.back(); } vPush = false; });
addEventListener('popstate', () => { if (view.open && !history.state?.view) { vPush = false; quiet = true; setTimeout(() => { quiet = false; }, 400); view.close(); } });
// 파일 받기: 클로드 화면 안에서는 내려받기 기능을 빌려 쓰고, 보통 웹에서는 브라우저가 바로 받는다
const grab = (f, it) => async e => {
  Snd.play('punch'); if (it) recent(it.id); if (!window.claude?.use) return; e.preventDefault(); const a = e.currentTarget;
  if (a.dataset.busy) return; a.dataset.busy = 1;
  try { const b = await (await fetch(G.link(f.path))).blob(), d = await window.claude.use('downloads'); if (!d) throw 0; await d.save({ filename: f.name, data: b }); } catch { G.toast('여기서는 파일을 받을 수 없습니다. 사이트를 공개한 뒤에는 바로 받을 수 있습니다.'); } finally { delete a.dataset.busy; }
};
/* ---------- 공유와 내 정기권 ---------- */
// 공개한 사이트에서는 미리보기가 뜨는 소개 쪽 주소를, 그 밖에서는 지금 주소에 자료 이름을 붙여 준다
const addr = (it, n) => LAB || G.blobs[it.img] || !/^[\w-]+$/.test(it.id) ? location.href.split('#')[0] + '#go-' + it.id + (n ? '/' + n : '') : new URL(`r/${it.id}/`, location.href.split(/[?#]/)[0]).href + (n ? '#' + n : '');
const copy = (text, b, box) => Promise.resolve().then(() => navigator.clipboard.writeText(text)).then(() => { if (b?.dataset.say) { const was = b.textContent; b.textContent = b.dataset.say; setTimeout(() => { b.textContent = was; }, 2400); } else G.toast('주소를 복사했습니다.'); }, () => { box ? box.replaceWith(h('input', { value: text, readonly: true, 'aria-label': '복사할 내용', onfocus: x => x.target.select() })) : G.toast(text); });
const share = (it, n, b) => { const url = addr(it, n), title = it.title + (n ? ` ${label(pages(it)[n - 1])}` : ''); if (navigator.share && matchMedia('(pointer:coarse)').matches) navigator.share({ title, text: it.desc || title, url }).catch(e => { if (e?.name !== 'AbortError') copy(url, b, b); }); else copy(url, b, b?.dataset.say && b); };
const list1 = k => { try { const l = JSON.parse(keep.get(k) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
const starred = id => list1('star').includes(id);
const recent = id => { keep.set('recent', JSON.stringify([id, ...list1('recent').filter(x => x !== id)].slice(0, 8))); drawMine(); };
const paintStar = b => { const v = starred(b.dataset.star); b.setAttribute('aria-pressed', String(v)); if (b.classList.contains('btn')) b.lastChild.textContent = v ? '정기권에 담음' : '정기권에 담기'; };
const star = (it, cls = 'star') => { const b = h('button', { class: cls, type: 'button', 'data-star': it.id, 'aria-label': it.title + ' 내 정기권에 담기', title: '내 정기권에 담기', onclick: () => { const l = list1('star'), v = l.includes(it.id); keep.set('star', JSON.stringify(v ? l.filter(x => x !== it.id) : [it.id, ...l])); Snd.play(v ? 'tap' : 'open'); document.querySelectorAll('[data-star]').forEach(paintStar); drawMine(); } }, icon('star'), cls !== 'star' && h('span', {}, '')); paintStar(b); return b; };
function drawMine() {
  const look = l => l.map(id => shown().find(i => i.id === id)).filter(Boolean), a = look(list1('star')), b = look(list1('recent')).filter(i => !a.includes(i)).slice(0, 4), box = $('mine'); if (!box) return; box.hidden = !a.length && !b.length;
  const part = (t, l) => l.length > 0 && h('div', {}, h('h3', {}, t), h('ul', {}, l.map(it => h('li', {}, h('button', { type: 'button', c: cat(it.cat).color, onclick: () => openItem(it.id) }, it.img ? h('img', { src: G.link(it.img), alt: '', loading: 'lazy' }) : h('i', {}), h('span', {}, it.title))))));
  box.replaceChildren(...[part('내 정기권', a), part('최근 연 자료', b)].filter(Boolean)); $('pass').hidden = !a.length; $('pass').textContent = `내 정기권 ${a.length}`;
}
const openLink = (it, cls, text) => { const u = G.link(it.url) || G.link(it.files?.[0]?.path); return h('a', { class: cls, href: u, target: '_blank', rel: 'noopener', 'aria-label': `${it.title} ${text}`, onclick: () => { Snd.play('punch'); recent(it.id); } }, text); };
const about = it => [it.grade, it.subject].filter(Boolean).join(' · ');
const tools = it => { const same = G.data.items.filter(i => i.cat === it.cat), k = same.indexOf(it); return G.admin && h('div', { class: 'tl' }, h('button', { type: 'button', disabled: k === 0, 'aria-label': it.title + ' 앞으로 옮기기', onclick: () => G.move(it.id, -1) }, icon('prev')), h('button', { type: 'button', disabled: k === same.length - 1, 'aria-label': it.title + ' 뒤로 옮기기', onclick: () => G.move(it.id, 1) }, icon('next')), h('button', { type: 'button', 'aria-label': it.title + ' 고치기', onclick: () => G.editItem(it.id) }, icon('pen'))); };
const openText = it => it.demo ? '체험하기' : '바로 열기', getText = it => '파일 받기', how1 = it => /스킬/.test(it.type) ? '설치 방법' : '쓰는 법 보기';
// 차시 이름에서 찾았으면 그 차시로 바로 가는 단추를 카드에 붙인다
let sought = []; const lesson = it => { if (!sought.length) return null; const top = norm([it.title, it.short, it.tags, it.subject].filter(Boolean).join('|')), ps = pages(it); if (ps.length < 2 || sought.every(w => top.includes(w))) return null; const f = ps.find(f => sought.every(w => { const t = norm(f.name); return t.includes(w) || SAME[w] && t.includes(norm(SAME[w])) || top.includes(w); })); return f && h('button', { class: 'jump', type: 'button', onclick: () => openPage(it, f) }, label(f) + ' 열기'); };
function card(it, span) {
  const c = cat(it.cat), src = G.link(it.img), ok = ready(it), ps = pages(it), f = !it.url && !ps.length && it.files?.length === 1 && it.files[0];
  const el = h('li', { class: `card up${span > 5 ? ' wide' : ''}${span > 11 ? ' solo' : ''}${ok ? '' : ' soon'}${it.state === 'hidden' ? ' hid' : ''}`, 'data-id': it.id, c: c.color, style: `--n:${span}` },
    !G.admin && star(it), h('div', { class: 'top' }, h('div', { class: 'pic' }, src ? h('img', { src, alt: '', loading: 'lazy' }) : h('span', { class: 'ico' }, icon(kindIcon(it.type))), it.shots?.[0] && h('img', { class: 'real', src: G.link(it.shots[0]), alt: '', loading: 'lazy' })),
      h('div', { class: 'txt' }, h('p', { class: 'kind' }, h('b', {}, code(it)), about(it) || it.use || ''), h('h3', {}, h('button', { class: 'hit', type: 'button', onclick: e => openItem(it.id, e.currentTarget.closest('.card').querySelector('.pic')) }, it.title)), it.desc && h('p', {}, it.desc), it.badge && h('p', { class: 'bd' }, it.badge), lesson(it))),
    h('div', { class: 'foot' }, h('span', {}, it.state === 'hidden' ? '숨긴 자료' : [it.demo && '체험판', it.type].filter(Boolean).join(' · ')), !ok ? h('span', { class: 'wait' }, it.state === 'soon' ? '만드는 중' : '준비 중') : it.how?.length || it.live ? h('button', { class: 'go', type: 'button', 'aria-label': `${it.title} ${it.live ? '안내 보기' : how1(it)}`, onclick: () => openItem(it.id) }, it.live ? '안내 보기' : how1(it)) : f ? h('a', { class: 'go', href: G.link(f.path), download: f.name, 'aria-label': `${it.title} 파일 받기`, onclick: grab(f, it) }, getText(it)) : it.url ? openLink(it, 'go', '바로 열기') : ps.length === 1 ? h('button', { class: 'go', type: 'button', 'aria-label': `${it.title} ${openText(it)}`, onclick: () => openPage(it, ps[0]) }, openText(it)) : ps.length ? h('button', { class: 'go', type: 'button', 'aria-label': `${it.title} ${ps.length}개 가운데 고르기`, onclick: () => openItem(it.id) }, /차시/.test(it.title) ? `${ps.length}차시 보기` : `${ps.length}가지 보기`) : h('button', { class: 'go', type: 'button', onclick: () => openItem(it.id) }, `파일 ${it.files.length}개`)),
    tools(it));
  if (!G.calm && matchMedia('(hover:hover)').matches) {
    el.addEventListener('pointermove', e => { if (G.still) return; const r = el.getBoundingClientRect(); el.style.transform = `perspective(900px) rotateX(${(.5 - (e.clientY - r.top) / r.height) * 5}deg) rotateY(${((e.clientX - r.left) / r.width - .5) * 6}deg) translateY(-6px)`; });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  }
  return el;
}
// 아직 열 수 없는 자료는 자리를 적게 차지하는 줄로 모아 둔다
const laters = (l, open) => h('details', { class: 'later' + (l.length < 3 ? ' few' : ''), open: open || !MOBILE, ontoggle: () => stops() }, h('summary', {}, `준비 중 ${l.length}개`), h('ul', {}, l.map(wait1)));
const wait1 = it => { const src = G.link(it.img); return h('li', { 'data-id': it.id, c: cat(it.cat).color }, h('button', { type: 'button', onclick: () => openItem(it.id) }, src ? h('img', { src, alt: '', loading: 'lazy' }) : h('i', {}), h('span', {}, h('small', {}, code(it) + (it.state === 'soon' ? ' · 만드는 중' : '')), it.title))); };
// 첫 자료는 크게, 나머지는 줄마다 빈칸이 생기지 않게 나눈다(12칸 기준)
const spans = n => { const A = [6, 3, 3], head = n === 1 ? [12] : n === 2 ? [6, 6] : n % 4 === 3 ? A : n % 4 === 2 ? [...A, 4, 4, 4] : n % 4 === 1 ? [...A, 6, 6] : []; return Array.from({ length: n }, (_, i) => head[i] || 3); };
function drawLines(quick) {
  const words = $('q').value.trim().toLowerCase().replace(/([1-6]학년)(?=\S)/g, '$1 ').replace(/(^|\s)(국어|사회|수학|안전|인성|평균)(?=ppt|피피티|슬라이드|수업|자료)/g, '$1$2 ').split(/\s+/).map(norm).filter(x => x && !EMPTY.has(x) && !/^[1-6]학년$/.test(x) || shown().some(i => i.grade && norm(i.grade) === x)), cats = G.data.cats, box = $('lines'); let n = 0, can = 0;
  const fits = (w, t) => t.includes(w) && !(w === '성교육' && !t.includes('성폭력')) || SAME[w] && t.includes(norm(SAME[w])), done = sought = words, some = f => shown().some(it => words.every(w => fits(w, f(it)))), look = words.length && !some(hay) ? wide : hay;
  const want = /[1-6]학년/.exec($('q').value)?.[0];
  const base = it => (!want || !it.grade || it.grade === want) && (!F.when || it.when.includes(F.when)) && (!F.kind || kindOf(it) === F.kind) && (!F.sub || it.subject === F.sub) && (!F.use || it.use === F.use) && (!F.ready || ready(it)) && (!words.length || words.every(w => fits(w, look(it))));
  const hit = it => (!F.grade || it.grade === F.grade) && base(it), free = F.grade ? shown().filter(it => !it.grade && base(it)) : [];
  const filtering = !!(F.when || F.kind || F.sub || F.use || F.grade || F.ready || $('q').value.trim()), up = quick === true ? '' : ' up';
  // 차례를 바꾸면 노선 구분 없이 한 줄로 이어서 보여 준다
  // 교과가 여럿인 노선은 교과마다 소제목을 달아 묶는다
  const plain = it => { const e = card(it, 3); e.classList.remove('up'); return e; };
  const bunch = (list, tail) => { const m = [...new Set(list.map(i => i.subject))]; if (G.admin || list.length < 6 || m.length < 2 || !list.every(i => i.subject)) { const sp = spans(list.length); return h('ul', { class: 'cards' }, list.map((it, k) => { const e = card(it, sp[k]); if (!up) e.classList.remove('up'); return e; }), tail); }
    return m.map(x => { const l = list.filter(i => i.subject === x), sp = spans(l.length); return h('div', { class: 'bunch' }, h('h3', {}, x, h('small', {}, `${l.length}개`)), h('ul', { class: 'cards' }, l.map((it, k) => { const e = card(it, sp[k]); if (!up) e.classList.remove('up'); e.querySelector('h3').setAttribute('aria-level', 4); return e; }))); }); };
  if (F.sort) { const l = shown().filter(hit).sort(F.sort === 'new' ? (a, b) => ready(b) - ready(a) || (b.date || '').localeCompare(a.date || '') : (a, b) => a.title.localeCompare(b.title, 'ko', { numeric: true })), g = G.admin ? l : l.filter(ready), z = G.admin ? [] : l.filter(i => !ready(i)); n = l.length; can = l.filter(ready).length; box.replaceChildren(h('section', { class: 'stop flat', 'aria-label': F.sort === 'new' ? '새 자료부터' : '이름 차례' }, h('ul', { class: 'cards' }, g.map(plain)), z.length > 0 && laters(z, filtering))); }
  else box.replaceChildren(...cats.map((c, i) => {
    let list = of(c.id).filter(hit); n += list.length; const all = list.length, okay = list.filter(ready).length; can += okay;
    if (!all && filtering) return '';
    const later = G.admin ? [] : list.filter(i => !ready(i)); if (!G.admin) list = list.filter(ready);
    // 자료가 아주 많은 노선은 새 자료 여덟 개만 보이고 나머지는 단추로 펼친다
    const more = !filtering && !G.admin && list.length > (MOBILE ? 5 : 12) && !open8.has(c.id); if (more) list = MOBILE ? list.slice(0, 4) : [...list].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 8);
    const a = cats[i - 1], b = cats[i + 1], n0 = okay;
    return h('section', { class: 'stop', id: 'c-' + c.id, c: c.color, 'aria-labelledby': 'h-' + c.id },
      h('div', { class: 'sign' + up }, h('span', { class: 'no', 'aria-hidden': 'true' }, i + 1), h('div', { class: 'nm' }, h('h2', { id: 'h-' + c.id, tabindex: -1 }, c.name), h('p', {}, c.desc)),
        h('p', { class: 'cnt' }, h('b', {}, okay), ` / ${all}`, h('small', {}, '지금 열 수 있는 자료')),
        !filtering && h('nav', { 'aria-label': '이웃 노선' }, a && h('a', { href: '#c-' + a.id, 'aria-label': '이전 노선 ' + a.name }, icon('up')), b && h('a', { href: '#c-' + b.id, 'aria-label': '다음 노선 ' + b.name }, icon('down'))),
        G.admin && h('div', { class: 'tl' }, h('button', { type: 'button', 'aria-label': c.name + ' 카테고리 고치기', onclick: () => G.editCat(c.id) }, icon('pen')))),
      (list.length > 0 || G.admin) && bunch(list, G.admin && h('li', { class: 'new', style: '--n:12' }, h('button', { class: 'add', type: 'button', onclick: () => G.editItem(null, c.id) }, '여기에 자료 추가'))),
      more && h('button', { class: 'btn soft all', type: 'button', onclick: () => { open8.add(c.id); drawLines(true); $('h-' + c.id).focus({ preventScroll: true }); } }, `${c.name} 자료 ${n0}개 모두 보기`),
      later.length > 0 && laters(later, filtering || !n0),
      !all && !G.admin && h('p', { class: 'empty' }, '곧 첫 자료가 올라옵니다.'));
  }));
  if (free.length) { box.append(h('section', { class: 'stop flat free', 'aria-labelledby': 'h-free' }, h('h2', { id: 'h-free' }, '학년 상관없는 자료'), h('p', {}, `${F.grade}에서도 그대로 쓸 수 있는 자료 ${free.length}개입니다.`), h('ul', { class: 'cards' }, free.map(plain)))); }
  if (G.broken) return;
  const near = n || free.length || words.length < 2 ? [] : shown().map(it => [it, words.filter(w => fits(w, wide(it))).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]);
  if (near.length) box.append(h('section', { class: 'stop flat free', 'aria-labelledby': 'h-near' }, h('h2', { id: 'h-near' }, '비슷한 자료'), h('p', {}, '적은 낱말 가운데 일부가 맞는 자료입니다.'), h('ul', { class: 'cards' }, near.map(plain))));
  const reset = h('button', { class: 'btn soft', type: 'button', onclick: () => { clear(); $('q').focus({ preventScroll: true }); } }, '전체 보기'), on = filtering || F.sort, gu = G.link(G.data.site.gameUrl), game = /게임|놀이|퀴즈/.test($('q').value) && gu;
  const tries = ['평균', '안전', '학폭', '방학'];
  $('msg').replaceChildren(...(n || free.length ? [h('span', {}, F.grade ? `${F.grade} 자료 ${n}개, 학년 상관없는 자료 ${free.length}개` : want && !shown().some(i => i.grade === want) ? `${want}만을 위한 자료는 아직 없습니다. 학년 상관없이 쓸 수 있는 자료 ${n}개를 보여 드립니다.` : on ? `찾은 자료 ${n}개, 지금 열 수 있는 자료 ${can}개` : `모두 ${n}개, 지금 열 수 있는 자료 ${can}개`), on ? reset : ''] : [h('span', {}, game ? '수업 게임은 에듀플레이에 따로 모아 두었습니다.' : near.length ? '꼭 맞는 자료는 없어서 비슷한 자료를 아래에 모았습니다.' : '맞는 자료가 없습니다. 이런 낱말은 어떠세요?'), ...(game ? [h('a', { class: 'btn', href: gu, target: '_blank', rel: 'noopener' }, '에듀플레이 열기')] : tries.map(w => h('button', { class: 'btn soft', type: 'button', onclick: () => { clear(); $('q').value = w; drawLines(true); $('q').focus({ preventScroll: true }); } }, w))), reset]));
  if (n && !can && filtering) $('msg').append(h('span', {}, '지금 열 수 있는 자료는 이런 낱말로 찾을 수 있습니다.'), ...tries.slice(0, 3).map(w => h('button', { class: 'btn soft', type: 'button', onclick: () => { clear(); $('q').value = w; drawLines(true); $('q').focus({ preventScroll: true }); } }, w)));
  // 찾은 상태를 주소에 남겨 그대로 나눌 수 있게 한다
  const v = new URLSearchParams(Object.entries({ q: $('q').value.trim(), ...F, ready: F.ready ? '1' : '' }).filter(x => x[1])).toString(); if (quick === true && !location.hash.startsWith('#go-')) { if (v) hist('replaceState', history.state, '#s?' + v); else if (location.hash.startsWith('#s?')) hist('replaceState', history.state, location.pathname + location.search); }
  reveal([...box.querySelectorAll('.up')]); stops();
}
function clear() { Object.assign(F, { when: '', kind: '', sub: '', use: '', grade: '', sort: '', ready: false }); $('q').value = ''; sync(); drawLines(true); }
const sync = () => { for (const k of ['when', 'sub', 'use', 'grade', 'sort']) $('x-' + k).value = F[k]; $('x-ready').checked = F.ready; if (F.when || F.use || F.ready) $('x-more').open = true; for (const b of $('kinds').children) b.setAttribute('aria-pressed', b.dataset.k === F.kind); };
// 달력을 보고 이맘때 쓰는 자료를 먼저 권한다
const nowList = () => {
  const m = +new Intl.DateTimeFormat('en', { month: 'numeric', timeZone: 'Asia/Seoul' }).format(new Date()), k = m === 12 || m === 7 || m === 1 ? 'break' : m === 3 || m === 9 ? 'start' : m === 2 || m === 6 ? 'end' : 'mid';
  const l = shown().filter(i => ready(i) && i.when.includes(k) && i.when.length < 4).sort((a, b) => a.when.length - b.when.length || (b.date || '').localeCompare(a.date || '')).slice(0, 3); return { k, l };
};
function drawNow() {
  const { k, l } = nowList(); $('now').hidden = !l.length;
  $('now').replaceChildren(h('h3', {}, '이맘때 쓰는 자료'), h('ul', {}, l.map(it => h('li', {}, h('button', { type: 'button', c: cat(it.cat).color, onclick: () => openItem(it.id) }, it.img && h('img', { src: G.link(it.img), alt: '', loading: 'lazy' }), h('span', {}, h('small', {}, WHEN[k]), it.title))))));
}
function drawTools() {
  $('kinds').replaceChildren(...['', ...Object.keys(KIND)].map(k => h('button', { type: 'button', 'data-k': k, 'aria-pressed': String(F.kind === k), onclick: e => { F.kind = k; for (const x of $('kinds').children) x.setAttribute('aria-pressed', x === e.currentTarget); Snd.play('tap'); drawLines(true); } }, k || '전체', h('small', {}, (l => `${l.filter(ready).length}/${l.length}`)(k ? shown().filter(i => kindOf(i) === k) : shown())))));
  for (const [k, key, all] of [['sub', 'subject', '교과·영역 전체'], ['use', 'use', '쓰임 전체'], ['grade', 'grade', '학년 전체']]) { const l = shown().map(i => i[key]).filter(Boolean), e = $('x-' + k); e.replaceChildren(h('option', { value: '' }, all), ...[...new Set(l)].map(x => h('option', { value: x }, `${x} (${l.filter(y => y === x).length})`))); e.value = F[k]; if (e.value !== F[k]) { F[k] = ''; e.value = ''; } }
}
const GL = '가나다라마바사아자차카타파하고노도로모보소오조초코토포호';
function drawBoard() {
  // 한 노선의 자료가 한꺼번에 올라와도 안내판을 다 차지하지 않게 노선마다 둘까지만 싣는다
  const many = {}, top = shown().filter(i => i.date && ready(i)).sort((a, b) => b.date.localeCompare(a.date)).filter(i => (many[i.cat] = (many[i.cat] || 0) + 1) <= 2).slice(0, MOBILE ? 3 : 5);
  $('new').hidden = !top.length;
  $('board').replaceChildren(...top.map(it => { const c = cat(it.cat); return h('li', { c: c.color }, h('button', { type: 'button', onclick: () => openItem(it.id) }, h('span', { class: 'd' }, it.date.slice(5).replace('-', '.')), h('span', { class: 'no', 'aria-hidden': 'true' }, G.data.cats.indexOf(c) + 1), it.img ? h('img', { src: G.link(it.img), alt: '', loading: 'lazy' }) : h('i', {}), h('span', { class: 't' }, it.title), h('span', { class: 'k' }, about(it) || it.type))); }));
  if (G.calm || !window.IntersectionObserver) return;
  // 출발 안내판처럼 글자가 넘어가다 제자리를 찾는다
  const io = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; io.disconnect();
    $('board').querySelectorAll('.t').forEach((el, r) => { const text = el.textContent; el.setAttribute('aria-label', text);
      const sp = [...text].map(ch => h('span', { class: 'flip', 'aria-hidden': 'true', style: ch === ' ' ? 'white-space:pre' : null }, ch)); el.replaceChildren(...sp);
      sp.forEach((e, i) => { const ch = e.textContent; if (ch === ' ') return; let k = 4 + i + r * 3; const id = setInterval(() => { e.classList.remove('run'); void e.offsetWidth; e.classList.add('run'); e.textContent = --k > 0 ? GL[Math.random() * GL.length | 0] : ch; if (k <= 0) { clearInterval(id); if (i === sp.length - 1) el.textContent = text; } }, 55); });
    }); }, { threshold: .25 });
  io.observe($('board'));
}
// 노선은 화면에 들어올 때 한 번만 그려지기 시작한다
const entrance = () => { if (G.calm || !window.IntersectionObserver) { drawMap(); return; } drawMap(); $('map').style.opacity = 0; const o = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { o.disconnect(); drawMap(true); } }, { rootMargin: '0px 0px -18% 0px' }); o.observe($('mapbox')); drawLines(); };
G.draw = play => {
  const d = G.data.site; document.title = d.name + ' | 초등 교사가 만든 수업 자료와 업무 도구';
  $('nm').textContent = d.name; $('en').textContent = d.en || ''; $('title').textContent = d.title; $('intro').textContent = d.intro;
  $('gt').textContent = d.gameTitle; $('gx').textContent = d.gameText; const u = G.link(d.gameUrl); $('gu').hidden = !u; if (u) $('gu').href = u; $('game').hidden = !d.gameTitle;
  $('ft').textContent = d.name; $('fl').replaceChildren(...G.data.cats.map((c, n) => h('li', {}, h('a', { href: '#c-' + c.id, c: c.color }, h('b', {}, n + 1), c.name, h('small', {}, `${of(c.id).filter(ready).length}/${of(c.id).length}`)))));
  document.body.classList.toggle('ed', G.admin);
  const last = shown().filter(i => i.date && ready(i)).sort((a, b) => b.date.localeCompare(a.date))[0]; $('fresh').hidden = !last;
  const T = [['만든 사람', d.maker], ['쓰는 조건', d.terms], ['물어볼 곳', d.contact]].filter(x => x[1]); $('about').replaceChildren(...T.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))); $('about').hidden = !T.length;
  $('menu').replaceChildren(...G.data.cats.map((c, n) => h('a', { href: '#c-' + c.id, 'data-id': c.id, c: c.color }, h('b', {}, n + 1), c.name, h('small', { 'aria-label': '지금 열 수 있는 자료' }, `${of(c.id).filter(ready).length}/${of(c.id).length}`))), h('a', { href: '#line' }, '노선도'), h('a', { href: '#find' }, '자료 찾기'), h('a', { href: '#new' }, '새로 도착한 자료'));
  const nowOne = nowList().l[0], tag1 = nowOne || last; if (tag1) $('fresh').replaceChildren(h('b', {}, nowOne ? '이맘때' : '새로 도착'), h('span', {}, tag1.title)), $('fresh').onclick = () => openItem(tag1.id);
  drawChips(); drawBoard(); drawTools(); drawMine(); drawNow(); drawLines(!play);
  if (play) entrance(); else drawMap();
  stops();
};

/* ---------- 승차권 창 ---------- */
const size = G.size = b => b > 1048576 ? (b / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(b / 1024)) + 'KB';
const hist = (how, v, u) => { try { history[how](v, '', u); return true; } catch { return false; } };
function openItem(id, from) {
  if (G.broken) return;
  const it = G.data.items.find(i => i.id === id); if (!it || it.state === 'hidden' && !G.admin) { G.toast('지금은 볼 수 없는 자료입니다. 다른 자료를 골라 주세요.'); return; }
  const c = cat(it.cat), dlg = $('ticket'), files = it.files || [], ok = ready(it), src = G.link(it.img), ps = pages(it);
  // 이름 앞이 같은 웹페이지와 PDF는 한 줄에 나란히 둔다
  const mates = new Map(); for (const f of ps) { const k = /^\S+ \d+/.exec(f.name)?.[0], m = k && files.find(x => /\.pdf$/i.test(x.path) && (x.name + ' ').startsWith(k + ' ')); if (m) mates.set(f, m); }
  const shots = it.shots?.length > 0 && h('ul', { class: 'shots', 'aria-label': '실제 화면' }, it.shots.map((u, i) => h('li', {}, h('img', { src: G.link(u), alt: `${it.title} 실제 화면 ${i + 1}`, loading: 'lazy' }))));
  const punch = h('i', { class: 'punch' });
  const stamp = () => { punch.classList.remove('run'); void punch.offsetWidth; punch.classList.add('run'); Snd.play('punch'); };
  const row = (k, v) => v && h('div', {}, h('dt', {}, k), h('dd', {}, v));
  const near = shown().filter(i => i !== it && ready(i)).map(i => [i, (i.cat === it.cat) * 2 + (!!it.subject && i.subject === it.subject) * 3]).sort((a, b) => b[1] - a[1] || (b[0].date || '').localeCompare(a[0].date || '')).filter(x => !ok || x[1] > 1).map(x => x[0]).slice(0, 3);
  dlg.setAttribute('aria-labelledby', 't-h');
  if ($('toast').parentNode === dlg) document.body.append($('toast'));
  dlg.replaceChildren(h('div', { class: 'tk', c: c.color },
    h('header', {}, h('span', { class: 'no', 'aria-hidden': 'true' }, G.data.cats.indexOf(c) + 1), h('span', { class: 'way' }, '교실', icon('next'), c.name), h('span', { class: 'cd' }, code(it))),
    h('button', { class: 'x', type: 'button', 'aria-label': '닫기', onclick: () => dlg.close() }, '×'),
    src && h('div', { class: 'ph' + (it.shots?.length ? ' low' : '') }, h('img', { src, alt: '' })),
    h('div', { class: 'in' }, h('h2', { id: 't-h', tabindex: -1 }, it.title), it.desc && h('p', {}, it.desc),
      h('dl', {}, row('종류', [it.demo && '체험판', it.type].filter(Boolean).join(' ')), row('분량', it.info), row(it.grade ? '대상' : '교과·영역', [it.grade, it.subject].filter(Boolean).join(' ')), row('쓰임', it.use), row('쓰는 때', it.when.length === 4 ? '언제나' : it.when.map(w => WHEN[w]).join(', ')), row('필요한 것', it.need), row('올린 날', ok && it.date && it.date.replaceAll('-', '. ') + '.')), it.note && h('p', { class: 'note' }, it.note), ps.length < 3 && shots,
      it.how?.length > 0 && h('div', { class: 'howto' }, h('h3', {}, '쓰는 법'), h('ol', {}, it.how.map(x => h('li', {}, x))), it.say && h('p', { class: 'say' }, h('q', {}, it.say), h('button', { class: 'btn soft', type: 'button', 'data-say': '복사했습니다', onclick: e => copy(it.say, e.currentTarget, e.currentTarget) }, '말 복사')))),
    (k => ok && k.length > 0 && h('div', { class: 'files' }, k.map(f => { const u = G.link(f.path), mate = isPage(f) && k.length > 2 && mates.get(f); if ([...mates.values()].includes(f)) return null; return u && (isPage(f) ? h('div', { class: 'two' }, h('button', { type: 'button', onclick: () => { stamp(); openPage(it, f); } }, h('span', {}, label(f)), h('small', {}, '열기' + heavy(f))), mate ? h('a', { class: 'dl pdf', href: G.link(mate.path), download: mate.name, 'aria-label': label(mate) + ' PDF 받기', onclick: grab(mate, it) }, 'PDF') : h('a', { class: 'dl', href: u, download: f.name, 'aria-label': label(f) + ' 파일 받기', title: '파일 받기', onclick: grab(f, it) }, icon('get'))) : h('a', { href: u, download: f.name, onclick: grab(f, it) }, h('span', {}, label(f)), h('small', {}, `${KINDS[extOf(f)] || '파일'} ${size(f.size || 0)}`))); })))(ps.length === 1 ? files.filter(f => !isPage(f)) : !ps.length && files.length === 1 ? [] : files),
    ps.length > 2 && shots && h('div', { class: 'in more' }, h('h3', {}, '안쪽 화면'), shots),
    h('div', { class: 'cut' }),
    h('div', { class: 'act' }, ok && !G.link(it.url) && !ps.length && files.length === 1 && h('a', { class: 'btn', href: G.link(files[0].path), download: files[0].name, onclick: e => { stamp(); return grab(files[0], it)(e); } }, icon('get'), `${KINDS[extOf(files[0])] || '파일'} 받기 ${size(files[0].size || 0)}`), G.link(it.url) && ok && h('a', { class: 'btn', href: G.link(it.url), target: '_blank', rel: 'noopener', onclick: () => { stamp(); recent(it.id); } }, it.live ? '화면 보기' : '바로 열기'), ok && !G.link(it.url) && ps.length === 1 && h('button', { class: 'btn', type: 'button', onclick: () => { stamp(); openPage(it, ps[0]); } }, openText(it) + heavy(ps[0])),
      ok && !G.link(it.url) && ps.length === 1 && h('a', { class: 'btn soft', href: G.link(ps[0].path), download: it.title + '.html', onclick: grab({ ...ps[0], name: it.title + '.html' }, it) }, '파일 받기'),
      !ok && h('p', { class: 'nope' }, it.state === 'soon' ? '아직 만들고 있는 자료입니다. 다 되면 이곳에서 열 수 있습니다.' : '아직 열 수 없습니다. 준비되면 이곳에서 열 수 있습니다.'),
      ok && h('button', { class: 'btn soft', type: 'button', 'data-say': '주소를 복사했습니다', onclick: e => share(it, 0, e.currentTarget) }, '공유하기'), star(it, 'btn soft'),
      G.admin && h('button', { class: 'btn soft', type: 'button', onclick: () => { dlg.close(); G.editItem(id); } }, '고치기'), h('i', { class: 'bar', 'aria-hidden': 'true' }), punch, ok && G.link(it.url) && h('p', { class: 'ext' }, `새 창에서 ${new URL(G.link(it.url), location.href).hostname} 페이지가 열립니다.`), G.data.site.terms && h('p', { class: 'ext' }, G.data.site.terms)),
    near.length > 0 && h('div', { class: 'near' }, h('h3', {}, ok ? '이어서 볼 자료' : '지금 열 수 있는 다른 자료'), h('ul', {}, near.map(x => h('li', {}, h('button', { type: 'button', c: cat(x.cat).color, onclick: () => openItem(x.id) }, h('b', {}, code(x)), x.title)))))));
  // 휴대전화의 뒤로 단추로도 승차권을 닫을 수 있다
  const u = '#go-' + id; if (dlg.open) { hist('replaceState', history.state, u); dlg.scrollTop = 0; $('t-h').focus({ preventScroll: true }); } else { if (location.hash !== u) hist('pushState', { go: 1 }, u); const ph = dlg.querySelector('.ph');
    if (from && ph && !G.calm && !G.still && document.startViewTransition) { from.style.viewTransitionName = 'photo'; dlg.classList.add('vt'); document.startViewTransition(() => { from.style.viewTransitionName = ''; ph.style.viewTransitionName = 'photo'; dlg.showModal(); }).finished.catch(() => {}).then(() => { ph.style.viewTransitionName = ''; dlg.classList.remove('vt'); }); } else dlg.showModal(); }
  $('tip').classList.remove('on'); Snd.play('open');
}
G.openItem = openItem; let quiet = false;
$('ticket').addEventListener('close', () => { if (!location.hash.startsWith('#go-')) return; quiet = true; setTimeout(() => { quiet = false; }, 400); if (history.state?.go) history.back(); else hist('replaceState', null, location.pathname + location.search); });
addEventListener('popstate', () => { if (!view.open && $('ticket').open && !location.hash.startsWith('#go-')) { quiet = true; setTimeout(() => { quiet = false; }, 400); $('ticket').close(); } });
$('ticket').addEventListener('click', e => { if (e.target === $('ticket')) $('ticket').close(); });

/* ---------- 새 역이 생길 때 터지는 색종이 ---------- */
G.burst = (x = innerWidth / 2, y = innerHeight / 2) => {
  Snd.play('new'); if (G.calm) return;
  for (let i = 0; i < 46; i++) {
    const a = Math.random() * 6.283, r = 120 + Math.random() * 260, e = h('i', { class: 'bit', style: `left:${x}px;top:${y}px;background:${G.data.cats[i % G.data.cats.length].color}` });
    document.body.append(e);
    e.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r - 90}px) rotate(${r * 2}deg)`, opacity: 1, offset: .6 }, { transform: `translate(${Math.cos(a) * r * 1.1}px,${Math.sin(a) * r + 190}px) rotate(${r * 4}deg)`, opacity: 0 }], { duration: 1300 + Math.random() * 500, easing: 'cubic-bezier(.15,.7,.5,1)' }).finished.then(() => e.remove());
  }
};
G.toast = (text, act, fn, over) => {
  // 알림이 사라질 때 해야 할 일(올렸던 파일 지우기)은 되돌리기를 누르지 않았을 때만 한다
  const t = $('toast'), end = () => { const f = G.te; G.te = null; f?.(); }; clearTimeout(G.tt); end(); G.te = over || null;
  t.replaceChildren(h('span', {}, text), act ? h('button', { type: 'button', onclick: () => { t.classList.remove('on'); t.inert = true; G.te = null; clearTimeout(G.tt); fn(); } }, act) : '');
  // 창이 떠 있으면 그 위에 보이도록 알림을 창 안으로 옮긴다
  const on = ['view', 'form', 'ticket'].map($).find(d => d.open) || document.body; if (t.parentNode !== on) on.append(t);
  t.inert = false; void t.offsetWidth; t.classList.add('on'); const bye = () => { if (t.matches(':hover') || t.contains(document.activeElement)) { G.tt = setTimeout(bye, 1500); return; } t.classList.remove('on'); t.inert = true; end(); }; G.tt = setTimeout(bye, act ? 9000 : 3600);
};

/* ---------- 바다: 물결과 지나가는 배 ---------- */
function sea() {
  const hero = $('hero'), at = u => G.bg?.[u] || u; let live = true; if (window.IntersectionObserver) new IntersectionObserver(e => { live = e[0].isIntersecting; }).observe(hero);
  return window.SEA?.start({ skies: [...$('scene').querySelectorAll('.sky')], url: e => pic(e.dataset.t), mask: () => at(`img/bg/sea-${SEASON}.webp`), atlas: at('img/bg/boats.webp'), calm: G.calm, seen: () => live && (!(G.still || G.calm) || performance.now() < G.wake) && ($('open').hidden || !!G.opening) });
}

/* ---------- 날씨: 계절마다 자주 오는 날씨가 다르다 ---------- */
function weather() {
  const cv = $('season'), sc = $('scene'), bs = [...$('sky').children]; if (G.calm) { $('sky').hidden = true; return; }
  const cars = sc.querySelector('.cars'), hero = $('hero'), odds = { winter: ['snow', 'snow', 'clear', 'snow', 'snow', 'rain', 'snow', 'clear'], spring: ['clear', 'clear', 'rain', 'clear'], summer: ['clear', 'rain', 'clear', 'rain'], autumn: ['clear', 'clear', 'clear', 'rain'] }[SEASON];
  let auto = true, n = 0, live = true, last = 0, pos = null, poll = 0;
  const fx = FX.make({ canvas: cv, season: SEASON, look: () => ({ t: sc.dataset.t, pic: sc.querySelector('.sky.on img'), train: pos }) }); if (!fx) return;
  const mark = k => { bs.forEach(b => b.setAttribute('aria-pressed', b.dataset.k === (auto ? 'auto' : k))); sc.dataset.w = k; };
  G.weather = { turn() { if (auto && ++n % 2 === 0) { const k = odds[(n / 2) % odds.length]; fx.set(k); mark(k); } } };
  bs.forEach(b => b.addEventListener('click', () => { auto = b.dataset.k === 'auto'; const k = auto ? odds[(n >> 1) % odds.length] : b.dataset.k; G.wake = performance.now() + 5000; fx.set(k); mark(k); Snd.play('tap'); }));
  fx.fit(); fx.now(odds[0]); mark(odds[0]); let w0 = innerWidth, h0 = hero.offsetHeight; addEventListener('resize', () => { if (innerWidth !== w0 || Math.abs(hero.offsetHeight - h0) > 80) { w0 = innerWidth; h0 = hero.offsetHeight; fx.fit(); } });
  const f = t => { requestAnimationFrame(f); if (!live || G.still && performance.now() > G.wake || document.hidden || !$('open').hidden && !G.opening) { last = t; return; } const ms = t - last; last = t; if (++poll % 3 === 0 && fx.kind === 'snow') { const a = cars.getBoundingClientRect(), b = hero.getBoundingClientRect(); pos = { left: a.left - b.left, right: a.right - b.left, bottom: a.bottom - b.top, h: a.height }; } fx.frame(ms / 1000); if (ms < 200) fx.slow(ms); };
  requestAnimationFrame(f); if (window.IntersectionObserver) new IntersectionObserver(e => { live = e[0].isIntersecting; }).observe(hero);
}

/* ---------- 시작 ---------- */
G.lag = 120; let typing = 0; $('q').addEventListener('input', () => { clearTimeout(typing); if (G.lag) typing = setTimeout(() => drawLines(true), G.lag); else drawLines(true); });
$('ask').addEventListener('submit', e => { e.preventDefault(); const v = $('hq').value; clear(); $('q').value = v; drawLines(true); $('tools').scrollIntoView(); $('msg').focus({ preventScroll: true }); });
for (const [id, k] of [['x-when', 'when'], ['x-sub', 'sub'], ['x-use', 'use'], ['x-grade', 'grade'], ['x-sort', 'sort']]) $(id).addEventListener('change', e => { F[k] = e.target.value; drawLines(true); });
$('x-ready').addEventListener('change', e => { F.ready = e.target.checked; drawLines(true); });
// 거르기를 해 둔 채 노선을 누르면 먼저 풀어 준다. 옮겨 간 뒤에는 그 제목부터 읽히게 한다
document.addEventListener('click', e => { const a = e.target.closest?.('a[href^="#c-"]'); if (!a || e.defaultPrevented) return; Snd.play('tap'); if (F.when || F.kind || F.sub || F.use || F.grade || F.sort || F.ready || $('q').value) clear(); const id = a.getAttribute('href').slice(3); setTimeout(() => $('h-' + id)?.focus({ preventScroll: true }), 30); });
$('again').addEventListener('click', () => { Snd.init(); intro(() => {}, true); });
// 위쪽 선로의 색과 표지는 실제 노선 위치를 따라간다
let marks = [], tick1 = 0;
const stops = () => { const top = scrollY, all = Math.max(1, document.documentElement.scrollHeight - innerHeight); marks = [...document.querySelectorAll('.stop')].map(e => ({ id: e.id.slice(2), y: e.getBoundingClientRect().top + top - 170, b: e.getBoundingClientRect().bottom + top - 170 }));
  const q = y => (Math.max(0, Math.min(1, y / all)) * 100).toFixed(2) + '%'; document.documentElement.style.setProperty('--rainbow', marks.length ? `linear-gradient(90deg,#8fb4e8 ${q(marks[0].y)},${marks.map(m => { const c = cat(m.id)?.color || '#8fb4e8'; return `${c} ${q(m.y)} ${q(m.b)}`; }).join(',')},#8fb4e8 ${q(marks.at(-1).b)})` : '#3b82e6'); track(); };
const track = () => { tick1 = 0; const y = scrollY, p = Math.min(1, y / Math.max(1, document.documentElement.scrollHeight - innerHeight)); $('track').firstElementChild.style.clipPath = `inset(0 ${100 - p * 100}% 0 0)`; $('track').lastElementChild.style.transform = `translateX(${p * (innerWidth - 46)}px)`;
  const m = marks.find(m => y >= m.y && y < m.b), c = m && cat(m.id), e = $('here'); if (e.dataset.id !== (m?.id || '')) { e.dataset.id = m?.id || ''; e.classList.toggle('in', !!c); if (c) e.style.setProperty('--d', deep(c.color)); for (const a of $('menu').querySelectorAll('[data-id]')) { if (a.dataset.id === m?.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
    e.setAttribute('aria-label', c ? `지금 ${G.data.cats.indexOf(c) + 1} ${c.name}, 다른 노선 고르기` : '노선 고르기'); $('hn').replaceChildren(...(c ? [h('b', {}, G.data.cats.indexOf(c) + 1), h('span', {}, c.name)] : ['노선'])); } $('gotop').classList.toggle('on', y > innerHeight * 1.2); };
addEventListener('scroll', () => { tick1 ||= requestAnimationFrame(track); }, { passive: true });
// 지금 노선 표지를 누르면 다른 노선으로 갈아탈 수 있다
const menu = v => { $('menu').hidden = !v; $('here').setAttribute('aria-expanded', String(v)); };
$('here').addEventListener('click', () => menu($('menu').hidden)); document.addEventListener('click', e => { if (!e.target.closest?.('#here') && !$('menu').hidden) menu(false); }); addEventListener('keydown', e => { if (e.key === 'Escape' && !$('menu').hidden) { menu(false); $('here').focus(); } });
$('air').addEventListener('click', () => $('air').setAttribute('aria-expanded', String($('hero').classList.toggle('set'))));
$('gotop').addEventListener('click', () => { scrollTo({ top: 0 }); $('name').focus({ preventScroll: true }); });
let ww = innerWidth; addEventListener('resize', () => { if (ww !== innerWidth && G.data) { ww = innerWidth; drawMap(); stops(); } else track(); });
const byHash = () => { const x = location.hash; if (quiet) return; if (!x || x === '#') { if (F.when || F.kind || F.sub || F.use || F.grade || F.sort || F.ready || $('q').value) clear(); return; } if (x.startsWith('#s?')) { const p = new URLSearchParams(x.slice(3)); for (const k of ['when', 'kind', 'sub', 'use', 'grade', 'sort']) F[k] = p.get(k) || ''; if (!(F.kind in KIND)) F.kind = ''; if (!(F.when in WHEN)) F.when = ''; if (!/^(new|name)$/.test(F.sort)) F.sort = ''; for (const [k, key] of [['sub', 'subject'], ['use', 'use'], ['grade', 'grade']]) if (!shown().some(i => i[key] === F[k])) F[k] = ''; F.ready = p.get('ready') === '1'; $('q').value = p.get('q') || ''; sync(); drawLines(true); $('find').scrollIntoView(); } else if (x.startsWith('#go-')) { let id = x.slice(4); try { id = decodeURIComponent(id); } catch { /* 깨진 주소는 없는 자료로 알린다 */ } const m = /^(.*)\/(\d+)$/.exec(id), it = m && G.data.items.find(i => i.id === m[1]); if (m) { hist('replaceState', { ...(history.state || {}), view: 0 }, '#go-' + encodeURIComponent(m[1])); id = m[1]; } openItem(id); const f = it && (it.state !== 'hidden' || G.admin) && ready(it) && pages(it)[m[2] - 1]; if (f) openPage(it, f); } else if (/^#(c-|find$|line$|new$)/.test(x)) document.getElementById(x.slice(1))?.scrollIntoView(); };
addEventListener('hashchange', byHash);
G.start = async () => {
  G.wake = performance.now() + 6000;
  // 목록을 받지 못하면 지난번에 받아 둔 목록을 쓰고, 그것도 없으면 풍경은 그대로 두고 알려 준다
  try { G.data = await G.load(); keep.set('last', JSON.stringify(G.data)); } catch (e) { console.error(e); try { G.data = JSON.parse(keep.get('last')); if (!G.data?.items?.length) throw e; setTimeout(() => G.toast('인터넷이 끊겨 지난번에 받아 둔 목록을 보여 드립니다.'), 1500); } catch { G.broken = true; G.data = { site: { name: '쌤스테이션', title: $('title').textContent, intro: $('intro').textContent }, cats: [], items: [] }; for (const x of ['now', 'line', 'new', 'tools', 'game', 'chips', 'ask']) $(x).hidden = true; $('msg').replaceChildren('자료 목록을 불러오지 못했습니다.', h('button', { class: 'btn soft', type: 'button', onclick: () => location.reload() }, '다시 불러오기')); } }
  if (G.broken) $('open').hidden = true; else intro(() => { if (G.drawn) entrance(); else G.draw(true); byHash(); });
  dayCycle(); sea()?.catch(() => {}); weather(); if (window.IntersectionObserver) new IntersectionObserver(e => { mapSeen = e[0].isIntersecting; }).observe($('mapbox'));
  if (!G.calm) requestAnimationFrame(tick); if (keep.get('still') === '1' && !G.calm) $('hold').click();
};

// 인터넷 없이도 열리게 한다. 클로드 화면 안에서는 쓰지 않는다
if (!LAB && location.protocol === 'https:') navigator.serviceWorker?.register?.('sw.js').catch(() => {});
