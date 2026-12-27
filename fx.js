// 날씨: 눈, 비, 맑음. 캔버스 한 장에 깊이가 다른 알갱이를 겹쳐 그린다. 그림 파일은 쓰지 않는다
(() => {
  const TAU = Math.PI * 2, R = Math.random, rnd = (a, b) => a + R() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  /* ---------- 미리 그려 두는 알갱이 ---------- */
  const soft = (size, edge, rgb = '255,255,255') => { // 초점이 안 맞은 눈송이: edge가 클수록 둥근 빛망울에 가깝다
    const c = mk(size, size), x = c.getContext('2d'), r = size / 2, g = x.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(edge, `rgba(${rgb},.82)`); g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g; x.fillRect(0, 0, size, size); return c;
  };
  const flake = seed => { // 여섯 갈래 눈 결정. 씨앗마다 가지 모양이 다르다
    const S = 96, c = mk(S, S), x = c.getContext('2d'), n = 3 + seed % 3, len = 41, br = [];
    for (let i = 0; i < n; i++) br.push([.3 + i * (.62 / n), (.42 - i * .07) * (seed % 2 ? 1 : .8)]);
    x.translate(S / 2, S / 2); x.strokeStyle = '#fff'; x.lineCap = 'round'; x.shadowColor = 'rgba(190,220,255,.9)'; x.shadowBlur = 5;
    for (let k = 0; k < 6; k++) {
      x.save(); x.rotate(k * TAU / 6); x.lineWidth = 2.6; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -len); x.stroke();
      x.lineWidth = 1.7;
      for (const [p, l] of br) for (const d of [-1, 1]) { x.beginPath(); x.moveTo(0, -len * p); x.lineTo(d * len * l * .86, -len * (p + l * .5)); x.stroke(); }
      if (seed % 3 === 0) { x.beginPath(); x.arc(0, -len, 2.6, 0, TAU); x.fillStyle = '#fff'; x.fill(); }
      x.restore();
    }
    x.lineWidth = 1.6; x.beginPath(); for (let k = 0; k <= 6; k++) x.lineTo(Math.sin(k * TAU / 6) * 9, -Math.cos(k * TAU / 6) * 9); x.stroke();
    return c;
  };
  const petal = tone => {
    const c = mk(64, 64), x = c.getContext('2d'), g = x.createLinearGradient(32, 58, 32, 4);
    g.addColorStop(0, tone ? '#f08fb0' : '#f7a9c3'); g.addColorStop(.45, '#fdd5e2'); g.addColorStop(1, '#fff4f8');
    x.fillStyle = g; x.beginPath(); x.moveTo(32, 60); x.bezierCurveTo(4, 44, 8, 10, 27, 5); x.lineTo(32, 13); x.lineTo(37, 5); x.bezierCurveTo(56, 10, 60, 44, 32, 60); x.fill();
    x.strokeStyle = 'rgba(226,120,156,.35)'; x.lineWidth = 1.2; for (const d of [-9, 0, 9]) { x.beginPath(); x.moveTo(32, 56); x.quadraticCurveTo(32 + d * .6, 34, 32 + d, 18); x.stroke(); }
    return c;
  };
  const leaf = kind => { // 0 은행잎, 1 단풍잎, 2 느티나무 잎
    const c = mk(80, 80), x = c.getContext('2d'); x.translate(40, 44);
    const g = x.createRadialGradient(0, 14, 2, 0, 0, 42), P = [['#e79a16', '#ffd84a'], ['#a3210f', '#ee5a24'], ['#8a4a14', '#d98a33']][kind];
    g.addColorStop(0, P[0]); g.addColorStop(1, P[1]); x.fillStyle = g; x.beginPath();
    if (kind === 0) { x.moveTo(0, 20); x.bezierCurveTo(-10, 6, -30, 2, -34, -10); x.bezierCurveTo(-26, -28, -10, -32, -2, -28); x.lineTo(0, -18); x.lineTo(2, -28); x.bezierCurveTo(10, -32, 26, -28, 34, -10); x.bezierCurveTo(30, 2, 10, 6, 0, 20); }
    if (kind === 1) for (let i = 0; i <= 14; i++) { const a = -Math.PI * .5 + (i - 7) * .385, r = i % 2 ? (i === 7 ? 38 : 34 - Math.abs(i - 7) * 1.6) : 14; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    if (kind === 2) { x.moveTo(0, 24); x.bezierCurveTo(-24, 8, -18, -20, 0, -34); x.bezierCurveTo(18, -20, 24, 8, 0, 24); }
    x.closePath(); x.fill(); x.strokeStyle = 'rgba(90,40,8,.5)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, 34); x.lineTo(0, kind ? -26 : 4);
    for (const d of [-1, 1]) for (const k of kind === 1 ? [22] : [10, 18]) { x.moveTo(0, kind ? 8 : 18); x.lineTo(d * k, kind ? -8 : -18); } x.stroke(); return c;
  };

  const FX = window.FX = {
    /* o: { canvas, season, look(): {t: 시간대, pic: 배경 그림, train: 열차 위치} } */
    make(o) {
      const cv = o.canvas, x = cv.getContext('2d'); if (!x) return null;
      let W = 0, H = 0, kind = 'clear', season = o.season, time = 0, gust = 0, q = 1, slow = 0, fade = 1, want = null;
      const S = { dot: soft(32, .25), blur: soft(64, .55), bokeh: soft(128, .78), puff: soft(128, .02), warm: soft(64, .1, '255,226,160'), fly: soft(64, .12, '214,255,130'), flakes: [0, 1, 2, 3, 4, 5].map(flake), petals: [petal(0), petal(1)], leaves: [leaf(0), leaf(1), leaf(2)] };
      let P = [], sp = [], puffs = [], drops = [], lens = null, lensOf = null, star = null;
      const area = () => Math.min(1.5, Math.max(.32, W * H / 1.1e6)) * q;

      const newSnow = (i, y) => { // z는 눈까지의 거리: 가까울수록 크고 빠르고 흐리다
        const u = i % 100, z = u < 58 ? rnd(2.6, 5) : u < 90 ? rnd(1.2, 2.6) : rnd(.38, .9);
        return { z, x: rnd(-.1, 1.1) * W, y: y ?? rnd(-.1, 1) * H, r: rnd(2.6, 5) / z, a: rnd(0, TAU), w: rnd(.5, 1.7), k: rnd(.6, 1.4), f: (z > .9 && z < 2.1 && u % 3 === 0) ? S.flakes[i % 6] : null, s: rnd(-1, 1) };
      };
      const newRain = () => { const z = rnd(.5, 3.4); return { z, x: rnd(-.15, 1.25) * W, y: rnd(-1, 1) * H, v: rnd(1500, 1900) / z ** .62, l: rnd(.028, .05), g: H * clamp(1.02 - z * .1 + rnd(-.03, .03), .66, 1.04) }; };
      const newFlat = i => ({ z: i % 9 === 0 ? rnd(.42, .75) : rnd(.95, 2.6), x: rnd(-.1, 1.1) * W, y: rnd(-1, 1) * H, a: rnd(0, TAU), b: rnd(0, TAU), va: rnd(-1.6, 1.6), vb: rnd(1.4, 3.6), p: rnd(0, TAU), im: null });
      const newMote = () => ({ x: R() * W, y: R() * H, r: rnd(1, 3.4), a: rnd(0, TAU), v: rnd(4, 16), p: rnd(.4, 1.6) });
      const newDrop = first => ({ x: rnd(0, 1) * W, y: rnd(first ? 0 : -.1, .92) * H, r: rnd(3.5, 12), run: R() < .3, v: 0, wait: rnd(1, 9), s: rnd(.8, 1.12), j: rnd(-.22, .22), m: rnd(.08, .26), life: rnd(8, 20), age: first ? rnd(1, 8) : 0 });

      const seed = () => {
        P = []; sp = []; puffs = []; drops = []; const A = area();
        if (kind === 'snow') P = Array.from({ length: Math.round(980 * A) }, (_, i) => newSnow(i));
        if (kind === 'rain') { P = Array.from({ length: Math.round(640 * A) }, newRain); drops = Array.from({ length: Math.round(20 * A) }, () => newDrop(true)); }
        if (kind === 'clear') {
          if (season === 'spring') P = Array.from({ length: Math.round(90 * A) }, (_, i) => Object.assign(newFlat(i), { im: S.petals[i % 2], sz: 15 }));
          if (season === 'autumn') P = Array.from({ length: Math.round(58 * A) }, (_, i) => Object.assign(newFlat(i), { im: S.leaves[i % 5 === 0 ? 1 : i % 5 === 1 ? 2 : i % 2 ? 0 : 1], sz: 22 }));
          if (season === 'winter' || season === 'summer') P = Array.from({ length: Math.round((season === 'winter' ? 130 : 70) * A) }, newMote);
        }
      };
      const fit = () => { const r = Math.min(1.5, window.devicePixelRatio || 1); W = cv.clientWidth || cv.width; H = cv.clientHeight || cv.height; cv.width = Math.round(W * r); cv.height = Math.round(H * r); x.setTransform(r, 0, 0, r, 0, 0); seed(); };

      /* ---------- 눈 ---------- */
      const snow = (dt, L) => {
        const dark = L.t === 'dusk' || L.t === 'night', wind = 26 + gust * 170;
        let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, dark ? 'rgba(30,40,74,.4)' : 'rgba(150,168,192,.58)'); g.addColorStop(.55, dark ? 'rgba(44,56,96,.24)' : 'rgba(206,216,230,.42)'); g.addColorStop(1, dark ? 'rgba(30,40,74,.08)' : 'rgba(226,234,244,.1)'); x.globalAlpha = 1; x.fillStyle = g; x.fillRect(0, 0, W, H);
        // 먼 눈보라 결이 화면을 천천히 가로지른다
        x.globalAlpha = (dark ? .05 : .1) * (.6 + gust); for (let i = 0; i < 4; i++) { const w = W * .9, px = ((time * (18 + i * 9) + i * W * .47) % (W + w)) - w; x.drawImage(S.puff, px, H * (.18 + i * .17), w, H * .5); }
        for (let i = 0; i < P.length; i++) {
          const p = P[i], n = 1 / p.z; p.a += p.w * dt;
          p.x += (wind * p.k * n * .8 + Math.sin(p.a * 1.3 + p.z * 9) * 17 * n) * dt; p.y += (46 + 34 * p.k) * n * (1 + Math.sin(p.a) * .16) * dt;
          if (p.y > H + 40) { Object.assign(p, newSnow(i, -30)); } if (p.x > W * 1.12) p.x = -W * .1; if (p.x < -W * .12) p.x = W * 1.1;
          if (p.f) { const s = 15 * n, c = Math.abs(Math.cos(p.a * .9)) * .55 + .45; x.globalAlpha = .92; x.save(); x.translate(p.x, p.y); x.rotate(p.a * p.s * .8); x.scale(c, 1); x.drawImage(p.f, -s / 2, -s / 2, s, s); x.restore(); continue; }
          const near = p.z < .9, s = p.r * (near ? 3.3 : 2.5); x.globalAlpha = near ? (dark ? .17 : .3) : p.z > 2.6 ? .62 : .88;
          // 가까운 눈은 떨어지는 쪽으로 살짝 늘어난다
          if (near) { x.save(); x.translate(p.x, p.y); x.rotate(-.35 - gust * .5); x.drawImage(S.bokeh, -s / 2, -s * .58, s, s * 1.16); x.restore(); } else x.drawImage(p.z > 2.6 ? S.dot : S.blur, p.x - s / 2, p.y - s / 2, s, s);
        }
        // 열차가 지나가면 선로의 눈가루가 휘날린다
        const T = L.train;
        if (T && T.right > 0 && T.left < W) {
          const a = Math.max(0, T.left), b = Math.min(W, T.right);
          for (let k = 0; k < 3 * q; k++) if (puffs.length < 130) { const nose = R() < .3 && T.left > -20; puffs.push({ x: nose ? T.left + rnd(-6, 40) : rnd(a, b), y: T.bottom - rnd(0, 7), vx: rnd(40, 130) + (nose ? -60 : 40), vy: -rnd(10, nose ? 95 : 48), r: rnd(9, 22), t: 0, d: rnd(.7, 1.7), s: R() < .3 }); }
          if (T.right < W) for (let k = 0; k < 4; k++) if (puffs.length < 150) puffs.push({ x: T.right + rnd(-20, 50), y: T.bottom - rnd(0, T.h * .7), vx: -rnd(60, 190), vy: -rnd(4, 60), r: rnd(16, 38), t: 0, d: rnd(1, 2.4), s: false });
        }
        puffs = puffs.filter(p => (p.t += dt) < p.d);
        for (const p of puffs) { const u = p.t / p.d; p.x += p.vx * dt * (1 - u * .6); p.y += p.vy * dt * (1 - u); const s = p.s ? 3.4 : p.r * (1 + u * 2.6); x.globalAlpha = (1 - u) * (p.s ? .95 : dark ? .07 : .13); x.drawImage(p.s ? S.dot : S.puff, p.x - s, p.y - s * (p.s ? 1 : .7), s * 2, s * (p.s ? 2 : 1.4)); }
      };

      /* ---------- 비 ---------- */
      const rain = (dt, L) => {
        const dark = L.t === 'dusk' || L.t === 'night', sl = .13 + gust * .16;
        x.globalAlpha = 1; let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, dark ? 'rgba(10,16,30,.42)' : 'rgba(44,58,78,.62)'); g.addColorStop(.6, dark ? 'rgba(12,20,36,.3)' : 'rgba(70,86,104,.44)'); g.addColorStop(1, dark ? 'rgba(10,16,30,.34)' : 'rgba(46,58,72,.42)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
        x.globalAlpha = dark ? .12 : .2; for (let i = 0; i < 4; i++) { const w = W * 1.1, px = ((time * (14 + i * 7) + i * W * .5) % (W + w)) - w; x.drawImage(S.puff, px, H * (.32 + i * .1), w, H * .34); }
        x.lineCap = 'round';
        for (const p of P) {
          p.y += p.v * dt; p.x -= p.v * sl * dt; const n = 1 / p.z, l = p.v * p.l;
          if (p.y > p.g) { if (sp.length < 190 * q && p.x > 0 && p.x < W) sp.push({ x: p.x, y: p.g, t: 0, n, d: rnd(.32, .5), k: (R() * 3 | 0) + 2 }); Object.assign(p, newRain(), { y: rnd(-.5, -.05) * H }); continue; }
          const x2 = p.x + l * sl, y2 = p.y - l, gr = p.z < 1.5; x.globalAlpha = clamp(.5 * n + .1, .14, .52); x.lineWidth = clamp(1.7 * n, .6, 2.6);
          if (gr) { const k = x.createLinearGradient(p.x, p.y, x2, y2); k.addColorStop(0, 'rgba(236,244,255,.95)'); k.addColorStop(1, 'rgba(200,218,240,0)'); x.strokeStyle = k; } else x.strokeStyle = 'rgba(214,226,242,.8)';
          x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(x2, y2); x.stroke();
        }
        // 땅에 닿은 비: 퍼지는 물결과 튀는 물방울
        sp = sp.filter(s => (s.t += dt) < s.d); x.strokeStyle = '#eaf2ff'; x.fillStyle = '#f4f9ff';
        for (const s of sp) { const u = s.t / s.d, r = (2 + u * 13) * s.n; x.globalAlpha = (1 - u) * .55; x.lineWidth = Math.max(.6, 1.1 * s.n); x.beginPath(); x.ellipse(s.x, s.y, r, r * .3, 0, 0, TAU); x.stroke();
          for (let i = 0; i < s.k; i++) { const a = (i / s.k - .5) * 1.9 + Math.sin(s.x + i) * .4, d = u * 17 * s.n; x.globalAlpha = (1 - u) * .8; x.beginPath(); x.arc(s.x + Math.sin(a) * d, s.y - (Math.cos(a) * 26 * u - 30 * u * u) * s.n, .95 * s.n + .25, 0, TAU); x.fill(); } }
        glass(dt, L);
      };
      // 유리창에 맺힌 물방울: 뒤집힌 풍경이 방울 안에 비친다
      const glass = (dt, L) => {
        if (L.pic && L.pic !== lensOf && (L.pic.complete ?? true) && (L.pic.naturalWidth || L.pic.width)) { try { lens = mk(480, 270); const c = lens.getContext('2d'); c.translate(480, 270); c.rotate(Math.PI); c.drawImage(L.pic, 0, 0, 480, 270); lensOf = L.pic; } catch { lens = null; } }
        if (!lens) return;
        drops.forEach((d, i) => {
          d.age += dt; if (d.age > d.life || d.y > H + 40) { drops[i] = newDrop(false); return; }
          if (d.run && d.age > d.wait) { d.v = Math.min(260, d.v + (R() < .04 ? 190 : -28) * dt * 8); if (d.v < 8) d.v = 8; d.y += d.v * dt; d.x += Math.sin(d.y * .045) * d.v * .06 * dt; }
          const grow = Math.min(1, d.age * 1.6) * Math.min(1, (d.life - d.age) * 1.5), r = d.r * grow; if (r < 1) return;
          const st = 1 + Math.min(.7, d.v / 260), rx = r * d.s, ry = r * st;
          x.save(); x.beginPath(); x.moveTo(d.x + rx * d.j, d.y - ry); x.bezierCurveTo(d.x + rx * (.9 + d.j), d.y - ry * (1 - d.m), d.x + rx * 1.12, d.y + ry * .5, d.x + rx * .42, d.y + ry * .92); x.bezierCurveTo(d.x - rx * .1, d.y + ry * 1.1, d.x - rx * 1.02, d.y + ry * .9, d.x - rx * .98, d.y + ry * d.m); x.bezierCurveTo(d.x - rx * .95, d.y - ry * .6, d.x - rx * .5, d.y - ry * 1.02, d.x + rx * d.j, d.y - ry); x.globalAlpha = .86; x.clip();
          const sx = clamp(480 - d.x / W * 480 - 60, 0, 360), sy = clamp(270 - d.y / H * 270 - 40, 0, 190); x.drawImage(lens, sx, sy, 120, 80, d.x - rx, d.y - ry, rx * 2, ry * 2);
          const g = x.createRadialGradient(d.x - rx * .2, d.y - ry * .35, r * .1, d.x, d.y, ry * 1.02); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(.62, 'rgba(120,140,165,.05)'); g.addColorStop(1, 'rgba(8,16,30,.4)'); x.fillStyle = g; x.fillRect(d.x - rx, d.y - ry, rx * 2, ry * 2); x.restore();
          x.globalAlpha = .9 * grow; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(d.x - rx * .36, d.y - ry * .46, rx * .17, ry * .12, -.6, 0, TAU); x.fill();
          x.globalAlpha = .26 * grow; x.strokeStyle = '#fff'; x.lineWidth = 1; x.beginPath(); x.ellipse(d.x, d.y, rx * .8, ry * .8, 0, .5, 1.9); x.stroke();
        });
      };

      /* ---------- 맑음 ---------- */
      const SUN = { dawn: [.5, .5, '255,176,160', .3], day: [.03, .08, '255,240,206', .75], noon: [.66, -.04, '255,252,236', .75], sunset: season === 'winter' ? [.753, .345, '255,196,110', .6, 1] : [.745, .355, '255,196,110', .6, 1] };
      const sun = L => {
        const s = SUN[L.t]; if (!s) return; const pw = Math.max(W, 820), sx = s[4] ? Math.min(0, W / 2 - 410) + s[0] * pw : s[0] * W, sy = s[4] ? H - (1 - s[1]) * pw * .5625 : s[1] * H, D = Math.hypot(W, H); x.save(); x.globalCompositeOperation = 'screen';
        let g = x.createRadialGradient(sx, sy, 0, sx, sy, D * .62); g.addColorStop(0, `rgba(${s[2]},${.74 * s[3]})`); g.addColorStop(.07, `rgba(${s[2]},${.4 * s[3]})`); g.addColorStop(.3, `rgba(${s[2]},${.13 * s[3]})`); g.addColorStop(1, `rgba(${s[2]},0)`); x.globalAlpha = 1; x.fillStyle = g; x.fillRect(0, 0, W, H);
        // 빛줄기: 폭과 밝기가 제각각 천천히 숨 쉰다
        const mid = Math.atan2(H * .8 - sy, W * .45 - sx); g = x.createRadialGradient(sx, sy, 0, sx, sy, D * .95); g.addColorStop(0, `rgba(${s[2]},.5)`); g.addColorStop(.5, `rgba(${s[2]},.16)`); g.addColorStop(1, `rgba(${s[2]},0)`); x.fillStyle = g;
        for (let i = 0; i < 13; i++) { const a = mid + (i - 6) * .155 + Math.sin(time * .07 + i * 2.1) * .06, w = .035 + .05 * (Math.sin(time * .16 + i * 1.7) * .5 + .5); for (const [m, al] of [[1, .1], [.72, .1], [.46, .1], [.22, .08]]) { x.globalAlpha = al * s[3] * (.4 + .6 * (Math.sin(time * .23 + i * 3.3) * .5 + .5)); x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + Math.cos(a - w * m) * D, sy + Math.sin(a - w * m) * D); x.lineTo(sx + Math.cos(a + w * m) * D, sy + Math.sin(a + w * m) * D); x.fill(); } }
        // 렌즈에 맺히는 빛
        const cx = W / 2 - sx, cy = H * .52 - sy; for (const [k, r, a, c] of [[.55, .035, .16, '160,220,255'], [.95, .02, .2, '255,220,170'], [1.28, .055, .1, '190,255,220'], [1.62, .028, .14, '255,190,210'], [1.9, .085, .07, '180,200,255']]) { const px = sx + cx * k, py = sy + cy * k, rr = r * D * .8; g = x.createRadialGradient(px, py, rr * .5, px, py, rr); g.addColorStop(0, `rgba(${c},${a * .55 * s[3]})`); g.addColorStop(.86, `rgba(${c},${a * s[3]})`); g.addColorStop(1, `rgba(${c},0)`); x.globalAlpha = 1; x.fillStyle = g; x.beginPath(); x.arc(px, py, rr, 0, TAU); x.fill(); }
        x.restore();
      };
      const flat = dt => { // 꽃잎과 낙엽: 종이처럼 뒤집히며 바람을 탄다
        for (const p of P) { const n = 1 / p.z; p.a += p.va * dt; p.b += p.vb * dt; p.p += dt; const lift = Math.cos(p.b);
          p.x += (24 + gust * 210 + Math.sin(p.p * 1.1 + p.z * 5) * 40) * n * dt; p.y += (30 + 26 * Math.abs(lift) - gust * 26) * n * dt * (season === 'autumn' ? 1.25 : 1);
          if (p.y > H + 50) { p.y = -50; p.x = rnd(-.2, 1) * W; } if (p.x > W + 60) { p.x = -50; p.y = rnd(-.1, .9) * H; }
          const s = p.sz * n * 1.25; x.globalAlpha = p.z < .8 ? .55 : .96; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.transform(1, Math.sin(p.b) * .35, 0, lift * .9 + (lift < 0 ? -.1 : .1), 0, 0); x.drawImage(p.im, -s / 2, -s / 2, s, s); x.globalAlpha *= .22 * (1 - Math.abs(lift)); x.restore(); }
      };
      const motes = (dt, L) => {
        const night = L.t === 'dusk' || L.t === 'night', ff = season === 'summer' && night; x.save(); x.globalCompositeOperation = 'lighter';
        for (const p of P) { p.a += dt * p.p; p.x += (Math.sin(p.a) * 9 + 5 + gust * 40) * dt; p.y += ((season === 'winter' ? 1 : -.4) * p.v + Math.cos(p.a * .7) * 8) * dt; if (p.x > W + 10) p.x = -8; if (p.y > H + 10) p.y = -8; if (p.y < -12) p.y = H + 8;
          if (season === 'winter') { // 얼음 안개: 햇빛을 받은 순간에만 반짝인다
            const k = Math.max(0, Math.sin(p.a * 3.1 + p.r * 9)) ** 14; x.globalAlpha = .1 + k * .9; const s = p.r * (1.1 + k * 2.2); x.drawImage(S.dot, p.x - s, p.y - s, s * 2, s * 2); if (k > .35) { x.globalAlpha = k * .8; x.fillStyle = '#fff'; x.fillRect(p.x - s * 2.6, p.y - .4, s * 5.2, .8); x.fillRect(p.x - .4, p.y - s * 2.6, .8, s * 5.2); } }
          else if (ff) { if (p.y < H * .5) p.y = rnd(.6, .96) * H; const k = Math.max(0, Math.sin(p.a * 1.6)) ** 2; x.globalAlpha = k; const s = 5 + p.r * 4; x.drawImage(S.fly, p.x - s, p.y - s, s * 2, s * 2); }
          else { x.globalAlpha = .28 + .28 * Math.sin(p.a * 2); const s = p.r * 2; x.drawImage(S.warm, p.x - s, p.y - s, s * 2, s * 2); } }
        x.restore();
      };
      const shooting = (dt, L) => { // 밤하늘 별똥별
        if (L.t !== 'night' || kind !== 'clear') { star = null; return; }
        if (!star && R() < dt * .16) star = { x: rnd(.35, .95) * W, y: rnd(.03, .2) * H, t: 0 };
        if (star) { star.t += dt; const u = star.t / .9; if (u > 1) { star = null; return; } const d = W * .26 * u, px = star.x - d, py = star.y + d * .36, l = W * .1 * Math.sin(u * Math.PI); const g = x.createLinearGradient(px, py, px + l, py - l * .36); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(180,210,255,0)'); x.globalAlpha = 1; x.strokeStyle = g; x.lineWidth = 2.2; x.lineCap = 'round'; x.beginPath(); x.moveTo(px, py); x.lineTo(px + l, py - l * .36); x.stroke(); }
      };

      const api = {
        fit,
        set(k, s) { if (s) season = s; if (k === kind && !s) { want = null; return; } want = k; },
        now(k, s) { kind = k; want = null; if (s) season = s; seed(); },
        get kind() { return want || kind; },
        frame(dt) {
          dt = Math.min(.05, dt); time += dt; const L = o.look();
          // 바람은 가끔 세게 분다
          gust = Math.max(0, Math.sin(time * .21) * .5 + Math.sin(time * .47 + 1.3) * .35 + Math.sin(time * 1.13) * .15) ** 1.5;
          if (want) { fade -= dt * 1.4; if (fade <= 0) { fade = 0; kind = want; want = null; seed(); } } else if (fade < 1) fade = Math.min(1, fade + dt * 1.1);
          x.clearRect(0, 0, W, H); if (kind === 'snow') snow(dt, L); else if (kind === 'rain') rain(dt, L); else { sun(L); if (season === 'spring' || season === 'autumn') flat(dt); else motes(dt, L); shooting(dt, L); }
          x.globalAlpha = 1; cv.style && (cv.style.opacity = fade);
        },
        // 느린 컴퓨터에서는 알갱이 수를 줄인다
        slow(ms) { slow = slow * .95 + ms * .05; if (slow > 27 && q > .4) { q *= .75; slow = 16; seed(); } }
      };
      return api;
    },
    _mk(f) { mk = f; }
  };
})();
