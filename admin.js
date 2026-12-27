// 관리: 자료와 카테고리를 올리고 고치고 지운다.
// 깃허브 페이지에서 열면 저장소에 바로 저장하고, 그 밖의 곳에서는 이 브라우저에만 저장한다(연습).
{
  const { h, icon } = G, $ = id => document.getElementById(id), form = $('form');
  const host = location.hostname, lab = /claude|localhost|127\.0\.0/.test(host) || !host, mine = document.querySelector('meta[name="gyosil-repo"]')?.content.split('/') || [], hubIo = host.endsWith('.github.io'), pages = hubIo || !lab && mine.length === 2 && location.protocol === 'https:';
  const owner = hubIo ? host.split('.')[0] : mine[0], repo = !hubIo ? (pages ? mine[1] : '') : pages ? (q => q && !/\.html?$/.test(q) ? q : host)(location.pathname.split('/')[1]) : '';
  const KEY = 'gyosil-key-' + repo, MAX = 40 * 1048576;
  const store = { get(k) { try { localStorage.removeItem(k); return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* 저장이 막힌 브라우저 */ } }, del(k) { try { sessionStorage.removeItem(k); localStorage.removeItem(k); } catch { /* 저장이 막힌 브라우저 */ } } };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const b64 = async blob => { const u = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
  const utf = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));
  // 목록 파일은 자료마다 한 줄로 저장해 깃허브에서도 읽기 쉽게 한다
  const text = d => JSON.stringify({ v: d.v, site: d.site }).slice(0, -1) + ',\n"cats":[\n' + d.cats.map(x => JSON.stringify(x)).join(',\n') + '\n],\n"items":[\n' + d.items.map(x => JSON.stringify(x)).join(',\n') + '\n]}\n';
  const valid = d => d && d.site && typeof d.site.name === 'string' && Array.isArray(d.cats) && d.cats.length > 0 && Array.isArray(d.items) && d.cats.every(c => c.id && c.name && /^#[0-9a-f]{6}$/i.test(c.color)) && d.items.every(i => i.id && i.title && Array.isArray(i.when) && d.cats.some(c => c.id === i.cat));

  /* 저장하는 곳 1: 깃허브 저장소 */
  let token = pages ? store.get(KEY) : null, sha = null;
  const api = async (path, o = {}) => {
    const r = await fetch(`https://api.github.com/repos/${owner}/${repo}${path}`, { cache: 'no-store', ...o, headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token } });
    if (r.ok) return r.status === 204 ? null : r.json();
    throw Object.assign(new Error(r.status === 401 ? '열쇠가 맞지 않거나 기한이 지났습니다.' : r.status === 403 || r.status === 404 ? '이 저장소에 쓸 수 있는 권한이 없습니다.' : r.status === 409 || r.status === 422 ? '다른 곳에서 먼저 고친 내용이 있습니다.' : `깃허브가 저장을 받지 못했습니다. (${r.status})`), { status: r.status });
  };
  const put = (path, content, message, old) => api('/contents/' + path, { method: 'PUT', body: JSON.stringify({ message, content, ...(old ? { sha: old } : {}) }) });
  const hub = {
    async fresh() { const r = await api('/contents/data/site.json'); sha = r.sha; return JSON.parse(utf(r.content)); },
// 목록, 소개 쪽, 사이트맵, 첫 화면의 글 목록을 커밋 하나로 묶어 저장한다. 도중에 끊겨도 반만 바뀌지 않는다
    async save(d, why, old) {
      const at = (await api('')).default_branch || 'main', now = (await api('/contents/data/site.json')).sha; if (sha && now !== sha) throw Object.assign(new Error('다른 곳에서 먼저 고친 내용이 있습니다.'), { status: 409 });
      const head = (await api('/git/ref/heads/' + at)).object.sha, base = (await api('/git/commits/' + head)).tree.sha, tree = [{ path: 'data/site.json', content: text(d) }, ...await pagesOf(old, d)];
      const t = await api('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: base, tree: tree.map(x => ({ mode: '100644', type: 'blob', ...x })) }) }), c = await api('/git/commits', { method: 'POST', body: JSON.stringify({ message: why, tree: t.sha, parents: [head] }) });
      await api('/git/refs/heads/' + at, { method: 'PATCH', body: JSON.stringify({ sha: c.sha }) }); sha = (await api('/contents/data/site.json?ref=' + c.sha)).sha;
    },
    async file(path, blob) { await put(path, await b64(blob), '파일 올리기: ' + path); },
    async drop(path) { const r = await api('/contents/' + path); await api('/contents/' + path, { method: 'DELETE', body: JSON.stringify({ message: '파일 지우기: ' + path, sha: r.sha }) }); }
  };
  /* 저장하는 곳 2: 이 브라우저 */
  const idb = () => new Promise((ok, no) => { const r = indexedDB.open('gyosil', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const kv = async (mode, f) => { const db = await idb(); return new Promise((ok, no) => { const t = db.transaction('kv', mode), q = f(t.objectStore('kv')); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error); }); };
  const local = {
    save: d => kv('readwrite', s => s.put(JSON.parse(JSON.stringify(d)), 'data')),
    file: (path, blob) => kv('readwrite', s => s.put(blob, path)),
    drop: path => kv('readwrite', s => s.delete(path)),
    async open() {
      const d = await kv('readonly', s => s.get('data')); if (!valid(d)) return null;
      for (const p of d.items.flatMap(i => [i.img, ...(i.files || []).map(f => f.path)])) if (p) { const b = await kv('readonly', s => s.get(p)); if (b) G.blobs[p] = URL.createObjectURL(b); }
      return d;
    }
  };
  const base = () => { const e = $('seed'); return e ? JSON.parse(e.textContent) : fetch('data/site.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('목록 ' + r.status); return r.json(); }); };
  G.load = async () => { if (!pages) { try { const d = await local.open(); if (d) return d; } catch { /* 저장이 막힌 브라우저면 처음 목록을 쓴다 */ } } return base(); };
  const where = pages ? hub : local;

  /* 한 번에 하나씩 저장하고, 실패하면 화면을 되돌린다 */
  let line = Promise.resolve(), busy = 0;
  const state = t => { const e = $('admin').querySelector('span'); if (e) e.textContent = t; };
  const idle = () => pages ? '깃허브에 저장됨' : '연습: 이 브라우저에만 저장';
  const pagesOf = async (a, b) => {
    const was = new Map(a.items.map(i => [i.id, i])), kin = (x, d) => JSON.stringify([x, d.cats.find(c => c.id === x.cat), d.site.name, d.site.terms]), live = i => i.state !== 'hidden' && PAGE.ok(i.id), out = [];
    for (const i of b.items) { const o = was.get(i.id); if (live(i) && (!o || !live(o) || kin(o, a) !== kin(i, b))) out.push({ path: PAGE.path(i.id), content: PAGE.html(i, b.cats.find(c => c.id === i.cat), b.site) }); }
    for (const o of a.items) if (live(o)) { const i = b.items.find(x => x.id === o.id); if (!i || !live(i)) try { await api('/contents/' + PAGE.path(o.id)); out.push({ path: PAGE.path(o.id), sha: null }); } catch (e) { if (e.status !== 403 && e.status !== 404) throw e; } }
    if (out.length) { out.push({ path: 'sitemap.xml', content: PAGE.map(b) }); try { const t = utf((await api('/contents/index.html')).content); if (t.includes('<!--LIST-->')) out.push({ path: 'index.html', content: PAGE.list(t, b) }); } catch { /* 첫 화면 글 목록은 다음에 새로 쓴다 */ } }
    return out;
  };
  const change = (why, fn) => line = line.catch(() => {}).then(async () => {
    const old = structuredClone(G.data); busy++; state('저장하는 중');
    try {
      fn(G.data);
      try { await where.save(G.data, why, old); }
      catch (e) { if (e.status !== 409 && e.status !== 422) throw e; const d = await hub.fresh(), was = structuredClone(d); G.data = d; fn(G.data); await where.save(G.data, why, was); }
      G.draw(); G.sent = true; state(pages ? '저장했습니다. 1~2분 뒤 모두에게 보입니다' : idle());
    } catch (e) { G.data = old; G.draw(); state('저장하지 못함'); G.toast('저장하지 못했습니다. ' + (e.message || '')); if (form.open) err('저장하지 못했습니다. ' + (e.message || '')); throw e; } finally { busy--; }
  });
  G.change = change; G.locked = () => pages && !!(token || store.get(KEY));
  addEventListener('beforeunload', e => { if (busy || dirty && form.open || G.te && G.admin) e.preventDefault(); });
  const upload = async (path, blob) => { await where.file(path, blob); G.blobs[path] = URL.createObjectURL(blob); };
  const later = paths => { for (const p of paths) if (p && /^(files|img)\//.test(p) && !G.data.items.some(i => i.img === p || i.og === p || i.shots?.includes(p) || i.files?.some(f => f.path === p))) line = line.catch(() => {}).then(() => where.drop(p)).catch(() => G.toast(`지운 자료의 파일이 저장소에 남아 있습니다: ${p}`)); };

  /* 창 만들기 */
  let from = null, dirty = false, sure = 0;
  // 적던 내용이 있으면 한 번 더 눌러야 닫힌다
  const leave = () => { if (dirty && Date.now() - sure > 4000) { sure = Date.now(); err('저장하지 않은 내용이 있습니다. 한 번 더 누르면 저장하지 않고 닫습니다.'); return; } dirty = false; form.close(); };
  form.addEventListener('cancel', e => { if (dirty && Date.now() - sure > 4000) { e.preventDefault(); leave(); } });
  form.addEventListener('input', () => { dirty = true; });
  form.addEventListener('close', () => { dirty = false; const id = from?.dataset?.key; (from?.isConnected ? from : id && document.querySelector(id) || $('admin').querySelector('button'))?.focus({ preventScroll: true }); from = null; });
  const open = (title, ...kids) => { if (!form.open) { from = document.activeElement; const c = from?.closest?.('.card'); if (c) from.dataset.key = `[data-id="${c.dataset.id}"] .hit`; } dirty = false; form.setAttribute('aria-labelledby', 'f-h'); form.replaceChildren(h('form', { class: 'form', novalidate: true, onsubmit: e => e.preventDefault() }, h('button', { class: 'x', type: 'button', 'aria-label': '닫기', onclick: leave }, '×'), h('h2', { id: 'f-h' }, title), kids)); if (!form.open) form.showModal(); return form.firstElementChild; };
  const err = (t, at) => { form.querySelector('.err')?.remove(); form.querySelectorAll('[aria-invalid]').forEach(x => { x.removeAttribute('aria-invalid'); x.removeAttribute('aria-describedby'); }); if (t && at) { const e = h('p', { class: 'err', id: 'f-err', role: 'alert' }, t); at.setAttribute('aria-invalid', 'true'); at.setAttribute('aria-describedby', 'f-err'); at.closest('label').after(e); at.focus(); e.scrollIntoView({ block: 'center' }); } else if (t) { const e = h('p', { class: 'err', role: 'alert' }, t); form.querySelector('.end')?.before(e); e.scrollIntoView({ block: 'nearest' }); } };
  const shrink = file => new Promise((ok, no) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { const k = Math.min(1, 1100 / im.naturalWidth), c = document.createElement('canvas'); c.width = im.naturalWidth * k; c.height = im.naturalHeight * k; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(b => b ? ok(b) : no(new Error('사진을 읽지 못했습니다.')), 'image/jpeg', .84); }; im.onerror = () => no(new Error('사진을 읽지 못했습니다. JPG나 PNG로 올려 주세요.')); im.src = u; });
  const guard = async (btn, fn) => { btn.disabled = true; err(); try { await fn(); } catch (e) { err(e.message || '저장하지 못했습니다.', e.at); btn.disabled = false; } };
  const TYPES = ['웹앱', '앱', '웹사이트', '수업 슬라이드', '체험 자료', '활동지', '문서', '양식', '구글 시트', 'Claude 스킬'];

  const byName = (a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true });
  /* 자료 올리기와 고치기 */
  G.editItem = (id, catId, dropped = []) => {
    const it = id ? G.data.items.find(i => i.id === id) : { id: uid(), cat: catId || G.data.cats[0].id, title: dropped[0]?.name.replace(/\.[^.]+$/, '') || '', desc: '', type: '문서', when: [], date: today(), url: '', img: '', files: [], state: 'open' };
    if (!it) return;
    let img = it.img, files = (it.files || []).map(x => ({ ...x })), fresh = [...dropped].sort(byName), shots = [...(it.shots || [])];
    const f = {
      title: h('input', { id: 'f-title', maxlength: 60, value: it.title }), desc: h('textarea', { id: 'f-desc', maxlength: 200 }, it.desc),
      cat: h('select', { id: 'f-cat' }, G.data.cats.map(c => h('option', { value: c.id, selected: c.id === it.cat }, c.name))),
      type: h('input', { id: 'f-type', list: 'f-types', maxlength: 20, value: it.type }), url: h('input', { id: 'f-url', type: 'url', inputmode: 'url', placeholder: 'https://', value: it.url }),
      short: h('input', { id: 'f-short', maxlength: 9, placeholder: '비우면 제목 앞부분', value: it.short || '' }), grade: h('input', { id: 'f-grade', maxlength: 12, placeholder: '예: 5학년', value: it.grade || '' }), subject: h('input', { id: 'f-subject', maxlength: 12, placeholder: '예: 수학, 안전', value: it.subject || '' }),
      use: h('input', { id: 'f-use', list: 'f-uses', maxlength: 12, value: it.use || '' }), need: h('input', { id: 'f-need', maxlength: 40, placeholder: '예: 구글 계정', value: it.need || '' }), tags: h('input', { id: 'f-tags', maxlength: 80, placeholder: '예: 가통 학부모 안내', value: it.tags || '' }),
      info: h('input', { id: 'f-info', maxlength: 40, placeholder: '예: 5단원, 슬라이드 34장', value: it.info || '' }), note: h('input', { id: 'f-note', maxlength: 120, placeholder: '예: 우리 학교 양식에 맞춘 도구입니다', value: it.note || '' }), how: h('textarea', { id: 'f-how', maxlength: 400, placeholder: '한 줄에 한 단계씩' }, (it.how || []).join('\n')), say: h('input', { id: 'f-say', maxlength: 120, value: it.say || '' }), badge: h('input', { id: 'f-badge', maxlength: 14, placeholder: '예: 윈도우 전용', value: it.badge || '' }), live: h('input', { type: 'checkbox', id: 'f-live', checked: !!it.live }), demo: h('input', { type: 'checkbox', id: 'f-demo', checked: !!it.demo }),
      date: h('input', { id: 'f-date', type: 'date', value: it.date || '' }), pic: h('input', { id: 'f-pic', type: 'file', accept: 'image/png,image/jpeg,image/webp' }), shots: h('input', { id: 'f-shots', type: 'file', multiple: true, accept: 'image/png,image/jpeg,image/webp' }), files: h('input', { id: 'f-files', type: 'file', multiple: true })
    };
    const when = Object.entries({ start: '새 학기', mid: '학기 중', end: '학기 말', break: '방학 앞두고' }).map(([k, t]) => h('label', {}, h('input', { type: 'checkbox', id: 'f-w-' + k, value: k, checked: it.when.includes(k) }), t));
    const states = [['open', '공개'], ['soon', '만드는 중'], ['hidden', '목록에서 숨김']].map(([k, t]) => h('label', {}, h('input', { type: 'radio', name: 'st', id: 'f-s-' + k, value: k, checked: it.state === k }), t));
    const list = h('div'), pic = h('div'), scr = h('div');
    const redraw = () => {
      scr.replaceChildren(...shots.map((u, i) => h('div', { class: 'has' }, h('img', { src: G.link(u), alt: `실제 화면 ${i + 1}` }), h('button', { type: 'button', 'aria-label': `실제 화면 ${i + 1} 빼기`, onclick: () => { dirty = true; shots = shots.filter(x => x !== u); redraw(); } }, '빼기'))));
      list.replaceChildren(...files.map((x, i) => h('div', { class: 'has nm' }, h('input', { value: x.name, maxlength: 80, 'aria-label': `파일 이름 ${i + 1}`, onchange: e => { const v = e.target.value.trim(); if (!v) { e.target.value = x.name; return; } const ext = /\.[a-z0-9]{1,5}$/i.exec(x.path)?.[0] || ''; x.name = v.toLowerCase().endsWith(ext.toLowerCase()) ? v : v + ext; e.target.value = x.name; } }), ...[-1, 1].map(d => h('button', { type: 'button', class: 'mv', disabled: !files[i + d], 'aria-label': `${x.name} ${d < 0 ? '위로' : '아래로'}`, onclick: () => { dirty = true; [files[i], files[i + d]] = [files[i + d], files[i]]; redraw(); list.querySelectorAll('.nm')[i + d]?.querySelector('input').focus(); } }, icon(d < 0 ? 'up' : 'down'))), h('button', { type: 'button', 'aria-label': x.name + ' 빼기', onclick: () => { dirty = true; files = files.filter(y => y !== x); redraw(); } }, '빼기'))), ...fresh.map(x => h('div', { class: 'has' }, `${x.name} (${G.size(x.size)})`, h('button', { type: 'button', 'aria-label': x.name + ' 빼기', onclick: () => { dirty = true; fresh = fresh.filter(y => y !== x); redraw(); } }, '빼기'))));
      pic.replaceChildren(...(img ? [h('div', { class: 'has' }, h('img', { src: G.link(img), alt: '지금 대표 사진' }), h('button', { type: 'button', 'aria-label': '대표 사진 빼기', onclick: () => { dirty = true; img = ''; redraw(); } }, '빼기'))] : []));
    };
    f.files.addEventListener('change', () => { fresh.push(...[...f.files.files].sort(byName)); f.files.value = ''; redraw(); });
    const save = h('button', { class: 'btn', type: 'submit' }, id ? '저장' : '올리기');
    const el = open(id ? '자료 고치기' : '새 자료 올리기',
      h('label', {}, '제목 (꼭 적기)', f.title), h('label', {}, '한두 줄 설명', f.desc),
      h('div', { class: 'row' }, h('label', {}, '카테고리', f.cat), h('label', {}, '종류', f.type, h('datalist', { id: 'f-types' }, TYPES.map(t => h('option', { value: t }))))),
      h('div', { class: 'row' }, h('label', {}, '학년', f.grade), h('label', {}, '교과나 영역', f.subject)),
      h('fieldset', {}, h('legend', {}, '쓰는 때'), h('div', { class: 'ck' }, when)),
      h('label', {}, '여는 주소', f.url), h('label', {}, '파일', f.files), list, h('label', {}, '대표 사진', f.pic), pic,
      h('details', {}, h('summary', {}, '자세히 적기 (안 적어도 됩니다)'), h('div', { class: 'row' }, h('label', {}, '노선도에 쓸 짧은 이름', f.short), h('label', {}, '분량', f.info), h('label', {}, '쓰임', f.use, h('datalist', { id: 'f-uses' }, ['교사용', '학생용', '수업용'].map(t => h('option', { value: t })))), h('label', {}, '필요한 것', f.need), h('label', {}, '찾을 때 쓸 낱말', f.tags)), h('label', {}, '실제 화면 그림 (2~3장)', f.shots), scr, h('label', {}, '알아 둘 점', f.note), h('label', {}, '쓰는 법', f.how), h('label', {}, '복사해서 쓸 예문', f.say), h('label', {}, '카드에 붙일 짧은 표시', f.badge), h('div', { class: 'ck' }, h('label', {}, f.demo, '맛보기용 체험판입니다'), h('label', {}, f.live, '구경만 하는 자료입니다'))),
      h('div', { class: 'row' }, h('label', {}, '올린 날', f.date), h('fieldset', {}, h('legend', {}, '보이기'), h('div', { class: 'ck' }, states))),
      h('p', { class: 'hint' }, pages ? '여는 주소나 파일이 없으면 「준비 중」으로 보이고, 「만드는 중」을 고르면 주소가 있어도 열리지 않습니다. 학생 이름이나 연락처가 든 파일은 올리지 마세요. 한 번 올린 파일은 지워도 깃허브 기록에 남습니다.' : '여는 주소나 파일이 없으면 「준비 중」으로 보이고, 「만드는 중」을 고르면 주소가 있어도 열리지 않습니다. 지금은 연습이라 이 브라우저에서만 보입니다.'),
      h('div', { class: 'end' }, save, h('button', { class: 'btn soft', type: 'button', onclick: leave }, '취소'), id && h('button', { class: 'btn red', type: 'button', onclick: () => remove(id) }, '지우기')));
    redraw(); if (dropped.length) dirty = true;
    const paint = () => { const c = G.data.cats.find(x => x.id === f.cat.value); el.style.setProperty('--d', G.deep(c.color)); }; paint(); f.cat.addEventListener('change', paint);
    f.pic.addEventListener('change', () => { const x = f.pic.files[0]; if (x) pic.replaceChildren(h('div', { class: 'has' }, h('img', { src: URL.createObjectURL(x), alt: '새 대표 사진' }), '새 사진')); });
    el.addEventListener('submit', () => guard(save, async () => {
      const title = f.title.value.trim(), url = f.url.value.trim();
      if (!title) throw Object.assign(new Error('제목을 적어 주세요.'), { at: f.title });
      if (url && !G.link(url)) throw Object.assign(new Error('주소는 https://로 시작해야 합니다.'), { at: f.url });
      const big = fresh.find(x => x.size > MAX); if (big) throw new Error(`${big.name} 파일이 40MB보다 큽니다. 구글 드라이브에 올리고 그 주소를 적어 주세요.`);
      const was = [it.img, it.og, ...(it.shots || []), ...(it.files || []).map(x => x.path)];
      for (const x of [...fresh]) {
        save.textContent = '파일 올리는 중'; const ext = (/\.([a-z0-9]{1,8})$/i.exec(x.name)?.[1] || 'bin').toLowerCase(), path = `files/${uid()}.${ext}`;
        await upload(path, x); files.push({ name: x.name, path, size: x.size }); fresh = fresh.filter(y => y !== x);
      }
      if (f.pic.files[0]) { save.textContent = '사진 올리는 중'; const path = `img/${uid()}.jpg`; await upload(path, await shrink(f.pic.files[0])); img = path; f.pic.value = ''; }
      for (const x of [...f.shots.files].slice(0, 4)) { save.textContent = '화면 그림 올리는 중'; const path = `img/${uid()}.jpg`; await upload(path, await shrink(x)); shots.push(path); } f.shots.value = '';
      const more = Object.fromEntries(['short', 'grade', 'subject', 'use', 'need', 'tags', 'info', 'note', 'say', 'badge'].map(k => [k, f[k].value.trim()])), was2 = structuredClone(it);
      const next = { ...it, ...more, og: img === it.img ? it.og : '', how: f.how.value.split('\n').map(x => x.trim()).filter(Boolean), demo: f.demo.checked, live: f.live.checked, shots, id: it.id, cat: f.cat.value, title, desc: f.desc.value.trim(), type: f.type.value.trim() || '자료', when: when.map(l => l.firstChild).filter(c => c.checked).map(c => c.value), date: f.date.value || null, url, img, files, state: states.map(l => l.firstChild).find(r => r.checked)?.value || 'open' };
      save.textContent = '저장하는 중';
      await change((id ? '자료 고치기: ' : '자료 올리기: ') + title, d => { const n = d.items.findIndex(i => i.id === it.id); n < 0 ? d.items.push(next) : d.items[n] = next; });
      form.close();
      // 이번에 빠진 파일만 지운다. 그대로 쓰는 파일은 뒤에 자료를 지웠다 되돌려도 남아 있어야 한다
      const now = [next.img, next.og, ...next.shots, ...next.files.map(x => x.path)];
      if (id) { G.toast('고친 내용을 저장했습니다.', '되돌리기', () => { change('자료 되돌리기: ' + was2.title, d => { const n = d.items.findIndex(i => i.id === id); if (n >= 0) d.items[n] = was2; }).then(() => later(now.filter(p => !was.includes(p))), () => {}); }, () => later(was.filter(p => !now.includes(p)))); }
      else { document.querySelector(`[data-id="${it.id}"]`)?.scrollIntoView({ block: 'center' }); setTimeout(() => G.burst(), 500); G.toast(`「${title}」 역이 생겼습니다.`); }
    }).then(() => { if (save.isConnected && !save.disabled) save.textContent = id ? '저장' : '올리기'; }));
    f.title.focus();
  };
  const remove = async id => {
    const n = G.data.items.findIndex(i => i.id === id), it = G.data.items[n]; if (!it) return;
    form.close();
    try { await change('자료 지우기: ' + it.title, d => { d.items = d.items.filter(i => i.id !== id); }); } catch { return; }
    // 되돌릴 시간을 준 뒤에 파일을 지운다
    
    G.toast(`「${it.title}」 자료를 지웠습니다.`, '되돌리기', () => { change('자료 되돌리기: ' + it.title, d => { if (d.cats.some(c => c.id === it.cat)) d.items.splice(n, 0, it); }).catch(() => {}); }, () => later([it.img, it.og, ...(it.shots || []), ...(it.files || []).map(f => f.path)]));
  };
  G.move = (id, by) => { const same = G.data.items.filter(i => i.cat === G.data.items.find(x => x.id === id)?.cat), k = same.findIndex(i => i.id === id) + by; if (k < 0 || k >= same.length) return Promise.resolve(); return change('자료 차례 바꾸기', d => {
    const a = d.items.findIndex(i => i.id === id), same = d.items.map((x, i) => [x, i]).filter(([x]) => x.cat === d.items[a].cat).map(([, i]) => i), b = same[same.indexOf(a) + by];
    if (b != null) [d.items[a], d.items[b]] = [d.items[b], d.items[a]];
  }).then(() => document.querySelector(`[data-id="${id}"] .tl button:nth-child(${by < 0 ? 1 : 2})`)?.focus({ preventScroll: true }), () => {}); };

  /* 카테고리 */
  const cats = () => open('카테고리',
    h('ul', { class: 'cl' }, G.data.cats.map((c, i) => h('li', { c: c.color }, h('span', { class: 'no' }, i + 1), h('b', {}, `${c.name} (${G.data.items.filter(x => x.cat === c.id).length})`),
      h('span', { class: 'bs' }, h('button', { type: 'button', disabled: i === 0, 'aria-label': c.name + ' 위로', onclick: () => shift(i, -1) }, icon('up')), h('button', { type: 'button', disabled: i === G.data.cats.length - 1, 'aria-label': c.name + ' 아래로', onclick: () => shift(i, 1) }, icon('down')), h('button', { type: 'button', 'aria-label': c.name + ' 고치기', onclick: () => G.editCat(c.id) }, icon('pen')))))),
    h('div', { class: 'end', style: 'margin-top:16px' }, h('button', { class: 'btn', type: 'button', onclick: () => G.editCat() }, '카테고리 추가'), h('button', { class: 'btn soft', type: 'button', onclick: () => form.close() }, '닫기')));
  const shift = (i, by) => { if (!G.data.cats[i + by]) return; change('카테고리 차례 바꾸기', d => { [d.cats[i], d.cats[i + by]] = [d.cats[i + by], d.cats[i]]; }).then(() => { cats(); const b = form.querySelectorAll('.cl li')[i + by]?.querySelectorAll('button'); (by < 0 ? b?.[0] : b?.[1])?.focus(); }, () => {}); };
  const COLORS = ['#3b82e6', '#1e9e72', '#e8701a', '#e2558c', '#1593a8', '#7c63dd', '#c9543f', '#5d8a2f', '#a8578f', '#4666b8'];
  G.editCat = id => {
    const c = id ? G.data.cats.find(x => x.id === id) : { id: 'c' + uid(), name: '', desc: '', color: COLORS.find(x => !G.data.cats.some(y => y.color === x)) || COLORS[0] }; if (!c) return;
    const name = h('input', { id: 'k-name', maxlength: 20, value: c.name }), desc = h('input', { id: 'k-desc', maxlength: 60, value: c.desc }), color = h('input', { id: 'k-color', type: 'color', value: c.color });
    const n = G.data.items.filter(i => i.cat === id).length, rest = G.data.cats.filter(x => x.id !== id);
    const to = h('select', { id: 'k-to' }, rest.map(x => h('option', { value: x.id }, x.name)));
    const save = h('button', { class: 'btn', type: 'submit' }, '저장'), del = h('button', { class: 'btn red', type: 'button' }, '지우기');
    const el = open(id ? '카테고리 고치기' : '카테고리 추가', h('label', {}, '이름', name), h('label', {}, '한 줄 설명', desc), h('label', {}, '노선 색', color),
      id && n > 0 && rest.length > 0 && h('label', {}, `지울 때 자료 ${n}개를 옮길 곳`, to),
      h('div', { class: 'end' }, save, h('button', { class: 'btn soft', type: 'button', onclick: cats }, '목록으로'), id && rest.length > 0 && del));
    el.addEventListener('submit', () => guard(save, async () => {
      if (!name.value.trim()) throw Object.assign(new Error('이름을 적어 주세요.'), { at: name });
      const next = { id: c.id, name: name.value.trim(), desc: desc.value.trim(), color: color.value };
      await change('카테고리 저장: ' + next.name, d => { const i = d.cats.findIndex(x => x.id === c.id); i < 0 ? d.cats.push(next) : d.cats[i] = next; });
      if (!id) G.Snd.play('new'); cats();
    }));
    del.addEventListener('click', () => guard(del, async () => {
      const at = G.data.cats.findIndex(x => x.id === id), moved = G.data.items.filter(i => i.cat === id).map(i => i.id), dest = to.value;
      await change('카테고리 지우기: ' + c.name, d => { d.items.forEach(i => { if (i.cat === id) i.cat = dest; }); d.cats = d.cats.filter(x => x.id !== id); });
      form.close(); G.toast(`「${c.name}」 카테고리를 지웠습니다.`, '되돌리기', () => change('카테고리 되돌리기: ' + c.name, d => { d.cats.splice(at, 0, c); d.items.forEach(i => { if (moved.includes(i.id)) i.cat = id; }); }).catch(() => {}));
    }));
    name.focus();
  };

  /* 사이트 문구 */
  const words = () => {
    const d = G.data.site, F = [['name', '사이트 이름', 20], ['title', '첫 화면 큰 글', 60], ['intro', '첫 화면 소개 글', 160], ['maker', '만든 사람 (비우면 안 보임)', 60], ['terms', '쓰는 조건 (비우면 안 보임)', 160], ['contact', '물어볼 곳 (비우면 안 보임)', 100], ['gameTitle', '아래쪽 안내 제목', 40], ['gameText', '아래쪽 안내 글', 100], ['gameUrl', '아래쪽 단추 주소', 300]];
    const e = Object.fromEntries(F.map(([k, , m]) => [k, k === 'title' || k === 'intro' ? h('textarea', { id: 's-' + k, maxlength: m }, d[k] || '') : h('input', { id: 's-' + k, maxlength: m, value: d[k] || '' })]));
    const save = h('button', { class: 'btn', type: 'submit' }, '저장');
    open('사이트 문구', F.map(([k, t]) => h('label', {}, t, e[k])), h('div', { class: 'end' }, save, h('button', { class: 'btn soft', type: 'button', onclick: leave }, '취소'))).addEventListener('submit', () => guard(save, async () => {
      if (!e.name.value.trim()) throw Object.assign(new Error('사이트 이름을 적어 주세요.'), { at: e.name });
      if (e.gameUrl.value.trim() && !G.link(e.gameUrl.value.trim())) throw Object.assign(new Error('주소는 https://로 시작해야 합니다.'), { at: e.gameUrl });
      const was = structuredClone(G.data.site); await change('사이트 문구 고치기', x => { for (const [k] of F) x.site[k] = e[k].value.trim(); }); form.close(); G.toast('문구를 바꿨습니다.', '되돌리기', () => { change('사이트 문구 되돌리기', x => { x.site = was; }).catch(() => {}); });
    }));
  };

  /* 백업 */
  const backup = () => {
    const area = h('textarea', { id: 'b-text', style: 'min-height:150px', spellcheck: 'false' }, text(G.data)), save = h('button', { class: 'btn', type: 'submit' }, '이 내용으로 바꾸기');
    open('백업', h('p', { class: 'hint' }, '자료 목록 전체입니다. 복사해 두면 나중에 붙여 넣어 되돌릴 수 있습니다. 올린 파일은 들어 있지 않습니다.'), h('label', {}, '자료 목록', area),
      h('div', { class: 'end' }, h('button', { class: 'btn soft', type: 'button', onclick: e => { const b = e.currentTarget; Promise.resolve().then(() => navigator.clipboard.writeText(area.value)).then(() => { b.textContent = '복사했습니다'; }, () => { area.select(); b.textContent = 'Ctrl+C로 복사하세요'; }); } }, '복사'), save,
        !pages && h('button', { class: 'btn red', type: 'button', onclick: async e => { const b = e.currentTarget; if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = '정말 처음으로? 한 번 더 누르기'; setTimeout(() => { b.dataset.sure = ''; b.textContent = '처음 상태로'; }, 4000); return; } try { await kv('readwrite', s => s.clear()); G.data = await base(); G.blobs = {}; G.draw(); form.close(); G.toast('처음 상태로 돌렸습니다.'); } catch { err('처음 상태로 돌리지 못했습니다.'); } } }, '처음 상태로'))).addEventListener('submit', () => guard(save, async () => {
      let d; try { d = JSON.parse(area.value); } catch { throw new Error('목록 모양이 맞지 않습니다. 복사한 내용을 빠짐없이 붙여 넣어 주세요.'); }
      if (!valid(d)) throw new Error('카테고리나 자료 정보가 빠져 있습니다.');
      const was = structuredClone(G.data); await change('백업에서 되돌리기', x => { x.site = d.site; x.cats = d.cats; x.items = d.items; }); form.close(); G.toast('목록을 바꿨습니다.', '되돌리기', () => { change('백업 되돌리기 취소', x => { x.site = was.site; x.cats = was.cats; x.items = was.items; }).catch(() => {}); });
    }));
  };

  /* 관리 켜고 끄기 */
  const on = () => {
    G.admin = true; form.close();
    $('admin').replaceChildren(h('button', { class: 'main', type: 'button', onclick: () => G.editItem() }, '자료 올리기'), h('button', { type: 'button', onclick: cats }, '카테고리'), h('button', { type: 'button', onclick: words }, '사이트 문구'), h('button', { type: 'button', onclick: backup }, '백업'), h('button', { type: 'button', onclick: off }, '끝내기'), h('span', { role: 'status' }, idle()));
    $('admin').hidden = false; $('edit').hidden = true; if ($('view').open) $('view').close(); G.draw(); $('admin').firstElementChild.focus({ preventScroll: true });
  };
  const off = () => { G.admin = false; if (pages) { // 지운 자료의 파일까지 마저 지운 다음에 열쇠를 버린다
      const f = G.te; G.te = null; f?.(); store.del(KEY); $('toast').classList.remove('on'); $('toast').inert = true; line = line.catch(() => {}).then(() => { if (!G.admin) { token = null; sha = null; } }); } $('admin').hidden = true; $('edit').hidden = pages; G.draw(); $('edit2').focus({ preventScroll: true }); };
  const enter = async () => {
    if (!pages) return on();
    if (token) { try { G.data = await hub.fresh(); return on(); } catch (e) { if (e.status === 401) { token = null; store.del(KEY); } else return G.toast('관리 화면을 열지 못했습니다. ' + (e.message || '')); } }
    const key = h('input', { id: 'g-key', type: 'password', autocomplete: 'off', spellcheck: 'false' }), go = h('button', { class: 'btn', type: 'submit' }, '들어가기');
    open('관리 들어가기', h('p', { class: 'hint' }, '깃허브에서 만든 열쇠(토큰)로 들어갑니다. 열쇠가 있는 사람만 이 사이트를 고칠 수 있습니다.'),
      h('ol', { class: 'how' }, h('li', {}, h('a', { href: 'https://github.com/settings/personal-access-tokens/new', target: '_blank', rel: 'noopener' }, '깃허브 열쇠 만들기'), '를 엽니다.'), h('li', {}, `Repository access에서 ${repo} 저장소 하나만 고릅니다.`), h('li', {}, 'Permissions에서 Contents를 Read and write로 바꾸고 만듭니다.')),
      h('label', {}, '열쇠 붙여 넣기', key), h('p', { class: 'hint' }, '열쇠는 이 탭에서만 쓰고, 「끝내기」를 누르거나 탭을 닫으면 지워집니다. 만들 때 기한은 짧게(30일 안) 정해 주세요.'), h('div', { class: 'end' }, go, h('button', { class: 'btn soft', type: 'button', onclick: leave }, '취소'))).addEventListener('submit', () => guard(go, async () => {
      token = key.value.trim(); if (!token) throw Object.assign(new Error('열쇠를 붙여 넣어 주세요.'), { at: key });
      try { const r = await api(''); if (!r.permissions?.push) throw new Error('이 저장소에 쓸 수 있는 권한이 없습니다.'); G.data = await hub.fresh(); } catch (e) { token = null; throw e; }
      store.set(KEY, token); key.value = ''; on();
    }));
  };
  $('edit').addEventListener('click', enter); $('edit2').addEventListener('click', enter);
  $('edit').hidden = pages && !token;

  /* 파일을 화면에 끌어다 놓으면 새 자료 창이 열린다 */
  let depth = 0; const has = e => G.admin && !form.open && [...(e.dataTransfer?.types || [])].includes('Files');
  addEventListener('dragenter', e => { if (has(e)) { e.preventDefault(); depth++; $('drop').hidden = false; } });
  addEventListener('dragover', e => { if (has(e)) e.preventDefault(); });
  addEventListener('dragleave', e => { if (has(e) && --depth <= 0) { depth = 0; $('drop').hidden = true; } });
  addEventListener('drop', e => { if (!has(e)) return; e.preventDefault(); depth = 0; $('drop').hidden = true; const sec = e.target.closest?.('.stop'); G.editItem(null, sec?.id.slice(2), [...e.dataTransfer.files]); });
}
G.start();
