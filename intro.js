// 인트로. 기관사 눈으로 숲과 마을을 달린 뒤 옆 창문으로 물러나, 학교 앞을 지나는 신칸센을 바라본다.
// 캔버스에 그리고, 끝나면 뒤에 있던 첫 화면이 그대로 드러난다
(() => {
  const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u;
  const seg = (t, a, b) => clamp((t - a) / (b - a)), io = u => u * u * (3 - 2 * u), out = u => 1 - (1 - u) ** 3, inn = u => u * u * u;
  const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  let mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const F = (s) => `400 ${s}px Jua, "Gothic A1", sans-serif`;
  const glow = (() => { let c; return () => { if (c) return c; c = mk(256, 256); const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.55)'); g.addColorStop(.45, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return c; }; })();
  const warm = (() => { let c; return () => { if (c) return c; c = mk(256, 256); const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,240,205,1)'); g.addColorStop(.16, 'rgba(255,206,130,.6)'); g.addColorStop(.45, 'rgba(255,160,70,.16)'); g.addColorStop(1, 'rgba(255,140,50,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return c; }; })();
  // 첫 화면의 풍경과 똑같은 자리에 그림을 놓는다
  const place = (W, H, top) => { const cut = 410; const w = Math.max(W, 820), h = w * .5625, hero = Math.max(W <= 760 ? 740 : Math.min(H - 75, W * .62), W <= 760 ? H - 75 : 560); return { w, h, x: Math.min(0, W / 2 - cut), y: top + hero - h }; };


  /* ---------- 함께 쓰는 것 ---------- */
  const NIGHT = '#313493';
  // 그림 im의 한 점(fx, fy)을 화면의 (sx, sy)에 놓고 너비 w로 그린다
  const at0 = (x, im, fx, fy, sx, sy, w) => { if (!im) return; const h = w * im.height / im.width; x.drawImage(im, sx - fx * w, sy - fy * h, w, h); };
  // 빠르게 다가가는 느낌: 조금씩 키운 그림을 겹친다
  const rush = (x, im, fx, fy, sx, sy, w, amt, n = 6) => { if (amt < .004) { at0(x, im, fx, fy, sx, sy, w); return; } const a = x.globalAlpha; for (let i = 0; i < n; i++) { x.globalAlpha = a / (i + 1); at0(x, im, fx, fy, sx, sy, w * (1 + amt * (i / (n - 1) - .3))); } x.globalAlpha = a; };
  const slide = (x, im, fx, fy, sx, sy, w, dx, n = 9) => { if (Math.abs(dx) < 3) { at0(x, im, fx, fy, sx, sy, w); return; } const a = x.globalAlpha; for (let i = 0; i < n; i++) { x.globalAlpha = a / (i + 1); at0(x, im, fx, fy, sx + dx * (i / (n - 1) - .5), sy, w); } x.globalAlpha = a; };
  const TOWER = { side: [.5, .4] };

  // 앞을 보며 달리는 풍경. 단위는 미터이고, 열차가 실제로 앞으로 나아간 거리 d로 모든 것을 움직인다.
  // 선로는 위에서 본 19.2미터짜리 바닥을 한 줄씩 원근에 맞춰 깔고, 나무와 집과 전철주는 제자리에 서 있다가 다가와 스쳐 간다
  const OBJ = [[4, 127, 521, 295], [533, 36, 438, 386], [979, 2, 316, 420], [1303, 2, 397, 420], [4, 450, 513, 400], [525, 450, 593, 400], [1126, 430, 77, 420], [1211, 478, 499, 372]], TALL = [1.3, 1.9, 9.5, 9, 7, 5.6, 4.4, 1.7];
  const dist = t => 60 * t + 3 * t * t, FOC = .45, EYE = 1.9;
  const forward = (W, H, img) => {
    const tk = img.track, im = img.side, LEN = 19.2, WIDE = 20.84;
    // 셔터가 열린 동안 흐른 만큼 미리 번지게 한 바닥. 멀수록 더 많이 번진 것을 쓴다
    const TW = 960, TH = 1024, PM = TH / LEN, PAD = 160, blur = [.2, .9, 3, 9].map(m => { const c = mk(TW, TH + PAD), x = c.getContext('2d'), n = Math.min(24, Math.max(3, Math.round(m * PM / 3))); for (let i = 0; i < n; i++) { x.globalAlpha = 1 / (i + 1); const o = (i / (n - 1) - .5) * m * PM; for (let k = -1; k < 2; k++) x.drawImage(tk, 0, o + k * TH, TW, TH); } return c; });
    // 멀리 있는 것은 저녁 공기에 물든다
    const hazy = mk(im.width, im.height); { const c = hazy.getContext('2d'); c.drawImage(im, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(92,92,176,.62)'; c.fillRect(0, 0, im.width, im.height); }
    // 숲을 빠져나와 마을을 지난다
    const things = []; const put = (Z, X, k, s = 1) => things.push({ Z, X, k, s, f: hash(Z * 3.1 + X) > .5 });
    for (let i = 0; i < 62; i++) { const Z = 7 + i * 2.05, l = i % 2 ? 1 : -1, r = hash(i + 5); put(Z, l * (5.2 + r * 3), r > .3 ? 2 : 3, .75 + hash(i + 9) * .5); if (i % 2) put(Z + 1, -l * (10 + hash(i + 40) * 8), 2, 1 + hash(i + 44) * .4); }
    for (let i = 0; i < 58; i++) { const Z = 134 + i * 6.4, l = i % 2 ? 1 : -1; put(Z, l * (10.5 + hash(i + 210) * 8), hash(i + 220) > .55 ? 4 : 5); if (i % 2) put(Z + 3, -l * (6 + hash(i + 230) * 9), 3, .8); }
    for (let i = 0; i < 64; i++) put(132 + i * 5.6, (i % 2 ? 1 : -1) * 4.3, 6);
    for (let i = 0; i < 235; i++) put(6 + i * 2.1, (hash(i + 300) > .5 ? 1 : -1) * (3.1 + hash(i + 310) ** 2 * 9), [0, 1, 7][i % 3], .7 + hash(i + 320) * .6);
    for (let i = 0; i < 17; i++) things.push({ Z: 22 + i * 30, mast: 1 }); things.sort((a, b) => b.Z - a.Z);
    const sn = Array.from({ length: 210 }, (_, i) => ({ X: (hash(i + 31) - .5) * 13, Y: (hash(i + 71) - .7) * 7, z: hash(i + 111) * 30 }));
    return (x, t, sx, sy, w, flow, wind = 1) => {
      const d = dist(t), v = 60 + 6 * t, f = w * FOC, sh = v / 95; sy += Math.sin(t * 23) * .8 + Math.sin(t * 9.7) * 1.4; const P = (X, Y, z) => [sx + X * f / z, sy + (EYE - Y) * f / z];
      // 하늘과 산과 학교: 아주 천천히 커진다
      { const s = img.scene, vw = B0(W, H) * (.58 + .035 * t * t), vh = vw * .5625, X = sx - vw * .5, Y = sy - vh * .705; x.drawImage(s, 0, 0, s.width, 3, 0, -2, W, Math.max(0, Y) + 4); for (const k of [-2, -1, 0, 1, 2]) { const x0 = X + k * vw; if (x0 > W || x0 + vw < 0) continue; const q = s.height * .715; if (k % 2) { x.save(); x.translate(x0 + vw, 0); x.scale(-1, 1); x.drawImage(s, 0, 0, s.width, q, 0, Y, vw + 1, vh * .715); x.restore(); } else x.drawImage(s, 0, 0, s.width, q, x0, Y, vw + 1, vh * .715); } }
      { const s = img.far, y0 = 0, vw = Math.max(W, w) * 1.3; x.drawImage(s, 0, y0, s.width, s.height - y0, sx - vw / 2, sy, vw, Math.max(H - sy + 4, vw * .29)); }
      // 바닥
      const step = 1; for (let y = Math.max(0, sy + 2); y < H; y += step) { const z = EYE * f / (y + .5 - sy), dz = z * z / (EYE * f) * step; if (z > 190) continue; const b = dz < .35 ? 0 : dz < 1.4 ? 1 : dz < 4.5 ? 2 : 3, ww = WIDE * f / z, r = ((-(d + z) % LEN) + LEN) % LEN * PM; x.globalAlpha = clamp((190 - z) / 90); x.drawImage(blur[b], 0, r, TW, Math.min(PAD - 2, Math.max(1, dz * PM)), sx - ww / 2, y, ww, step + .6); }
      // 레일에 비친 노을
      x.globalCompositeOperation = 'lighter'; for (const X of [-.72, .72]) { const a = P(X, .1, 3.2), b = P(X, .1, 160), g = x.createLinearGradient(0, b[1], 0, a[1]); g.addColorStop(0, 'rgba(255,170,110,.75)'); g.addColorStop(.5, 'rgba(255,140,90,.34)'); g.addColorStop(1, 'rgba(255,140,90,.12)'); x.fillStyle = g; x.beginPath(); x.moveTo(b[0] - .4, b[1]); x.lineTo(b[0] + .5, b[1]); x.lineTo(a[0] + .035 * f / 3.2, a[1]); x.lineTo(a[0] - .035 * f / 3.2, a[1]); x.fill(); } x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
      // 길가의 것들과 전철주
      x.lineCap = 'butt'; for (const o of things) { const z = o.Z - d; if (z < 1.15 || z > 230) continue; const vis = clamp((230 - z) / 60); 
        if (o.mast) {
          // 문처럼 선로를 넘는 전철주
          const z2 = z + sh * .5, n = Math.min(9, 1 + (f * 3 / z - f * 3 / z2) / 5 | 0); for (let i = 0; i < n; i++) { const q = mix(z, z2, n > 1 ? i / (n - 1) : 0), a = P(-3.9, 0, q), b = P(3.9, 6.4, q), pw = Math.max(.8, .15 * f / q), bh = Math.max(.7, .3 * f / q); x.globalAlpha = vis / (i + 1); x.fillStyle = z > 70 ? '#4d4a83' : '#25264a'; x.fillRect(a[0] - pw / 2, b[1], pw, a[1] - b[1]); x.fillRect(b[0] - pw / 2, b[1], pw, a[1] - b[1]); x.fillRect(a[0], b[1], b[0] - a[0], bh * .45); x.fillRect(a[0], b[1] + bh * 1.6, b[0] - a[0], bh * .45); x.fillStyle = '#dcd8f4'; x.fillRect(a[0], b[1] - bh * .3, b[0] - a[0], bh * .3); x.fillStyle = 'rgba(255,150,120,.55)'; x.fillRect(a[0] + pw * .3, b[1], pw * .2, a[1] - b[1]); x.fillRect(b[0] + pw * .3, b[1], pw * .2, a[1] - b[1]); }
          x.globalAlpha = 1; continue;
        }
        const c = OBJ[o.k], hh = TALL[o.k] * o.s, wd = hh * c[2] / c[3], q0 = P(o.X, 0, z); if (q0[0] + wd * f / z < -40 || q0[0] - wd * f / z > W + 40) continue;
        const z2 = z + sh * .5, mv = Math.abs(o.X) * f * (1 / z - 1 / z2), n = Math.min(8, 1 + mv / 7 | 0), hz = clamp((z - 25) / 120);
        for (let i = 0; i < n; i++) { const q = mix(z, z2, n > 1 ? i / (n - 1) : 0), p = P(o.X, -.05, q), s = f / q, W1 = wd * s, H1 = hh * s; const dr = (m, a) => { x.globalAlpha = a; if (o.f) { x.save(); x.translate(p[0] + W1 / 2, 0); x.scale(-1, 1); x.drawImage(m, ...c, 0, p[1] - H1, W1, H1); x.restore(); } else x.drawImage(m, ...c, p[0] - W1 / 2, p[1] - H1, W1, H1); }; dr(im, vis / (i + 1)); if (hz > .02) dr(hazy, vis * hz / (i + 1)); }
        if (o.k === 6) { const p = P(o.X, hh * .86, z), s = 1.5 * f / z; x.globalCompositeOperation = 'lighter'; x.globalAlpha = vis * .75; x.drawImage(warm(), p[0] - s, p[1] - s, s * 2, s * 2); x.globalCompositeOperation = 'source-over'; }
      }
      x.globalAlpha = 1;
      // 전선
      x.strokeStyle = 'rgba(38,36,78,.75)'; for (const [X, Y] of [[-2.6, 5.9], [2.6, 5.9], [2.1, 5.1]]) { const a = P(X, Y, 1.4), b = P(X, Y, 220); x.lineWidth = 1.2; x.beginPath(); x.moveTo(...b); x.lineTo(...a); x.stroke(); }
      // 열차가 가르는 눈
      if (wind > 0) { x.lineCap = 'round'; for (const s of sn) { const z = ((s.z - d) % 30 + 30) % 30 + .6, z2 = z + sh * 1.5, a = [sx + s.X * f / z, sy + s.Y * f / z], b = [sx + s.X * f / z2, sy + s.Y * f / z2]; if (b[0] < -60 || b[0] > W + 60 || b[1] < -60 || b[1] > H + 60) continue; const g = x.createLinearGradient(...b, ...a); g.addColorStop(0, 'rgba(240,238,255,0)'); g.addColorStop(1, 'rgba(250,248,255,.8)'); x.globalAlpha = wind * clamp((30 - z) / 12) * clamp(z / 2); x.strokeStyle = g; x.lineWidth = Math.min(4.5, .022 * f / z + .3); x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); } x.globalAlpha = 1; }
    };
  };
  const B0 = (W, H) => Math.max(W, H * 16 / 9);
  // 옆 창 앞을 스쳐 가는 눈 덮인 덤불 띠. 미리 옆으로 번지게 해 둔다
  const hedge = img => { const c0 = mk(1800, 260), a = c0.getContext('2d'); for (let i = 0; i < 46; i++) { const k = [0, 1, 7][i % 3], c = OBJ[k], h = 90 + hash(i + 7) * 120, w = h * c[2] / c[3], X = hash(i + 17) * 1800; for (const o of [0, -1800]) a.drawImage(img.side, ...c, X + o, 262 - h, w, h); } const c = mk(1800, 640), x = c.getContext('2d'); for (let i = 0; i < 24; i++) { x.globalAlpha = 1 / (i + 1); for (const o of [-1800, 0, 1800]) x.drawImage(c0, o + (i / 23 - .5) * 130, 0); }
    // 덤불 밑으로 번져 흐르는 눈밭
    const g = x.createLinearGradient(0, 205, 0, 640); g.addColorStop(0, 'rgba(142,136,206,0)'); g.addColorStop(.12, 'rgba(140,136,208,1)'); g.addColorStop(1, 'rgba(98,98,176,1)'); x.globalAlpha = 1; x.fillStyle = g; x.fillRect(0, 200, 1800, 440); for (let i = 0; i < 260; i++) { const y = 225 + hash(i + 1) ** .8 * 410, l = 160 + hash(i + 2) * 520, X = hash(i + 3) * 1800, th = 1 + hash(i + 4) * (y - 200) * .035, dk = hash(i + 5) > .5; for (const o of [0, -1800]) { const k = x.createLinearGradient(X + o, 0, X + o + l, 0), col = dk ? '58,52,104' : '214,208,246'; k.addColorStop(0, `rgba(${col},0)`); k.addColorStop(.5, `rgba(${col},${.16 + hash(i + 6) * .3})`); k.addColorStop(1, `rgba(${col},0)`); x.fillStyle = k; x.fillRect(X + o, y, l, th); } } return c; };

  // 운전실: 유리 자리가 뚫린 그림. 운전대의 흔들림과 계기 불빛이 함께 온다
  const cabin = (W, H, img) => { const B = Math.max(W, H * 16 / 9), CX = .5, CY = .435; return { B, sx: W * .5, sy: H * .5, draw(x, t, sx, sy, k, amt, a = 1) { if (a <= 0) return; const j = Math.sin(t * 47) * .9 + Math.sin(t * 29) * 1.3, w = B * k; x.globalAlpha = a; rush(x, img.cab, CX, CY, sx, sy + j, w, amt, 11); x.globalAlpha = 1; } }; };
  const open0 = (x, W, H, t) => { const a = 1 - io(seg(t, .05, .75)); if (a > 0) { x.globalAlpha = a; x.fillStyle = '#04050b'; x.fillRect(0, 0, W, H); x.globalAlpha = 1; } };

  // 바깥에서 본 마지막 장면. u는 이 장면의 시계: 1.15에 열차가 들어오고 5.4에 첫 화면으로 물러난다
  const outside = (W, H, img, T0, run) => {
    const q = place(W, H, 75), fx = q.x + q.w * TOWER.side[0], fy = q.y + q.h * TOWER.side[1], S0 = Math.max(1.5, (H + 60) / q.h * 1.05), CY = Math.max(H * .27, H + 10 - (1 - TOWER.side[1]) * q.h * S0);
    const h = Math.min(H * .66, W * .5), A = img.lead, M = img.mid, cars = []; let L = 0; if (A && M) for (const [i, fl] of [[A, 0], [M, 0], [M, 0], [M, 0], [M, 0], [A, 1]]) { const w = i.width * h / i.height; cars.push([i, L, w, fl]); L += w - 1; }
    const sn = Array.from({ length: 300 }, (_, i) => ({ x: hash(i), y: hash(i + 400), z: .4 + hash(i + 800) * 2.8, k: hash(i + 1200) }));
    const pos = run || (u => mix(W + 60, -L - W * .4, clamp((u - 1.15) / 2.3) ** 1.1));
    // 시계탑이 놓일 자리와 크기
    const pose = u => { const z = mix(S0 + .1 * seg(u, 0, 4.2), 1, io(seg(u, 4.2, 5.55))), k = seg(z, 1, S0); return { z, X: mix(fx, W * .5, k), Y: mix(fy, CY, k), w: q.w * z }; };
    const back = (x, u, p = pose(u)) => { const on = pos(u) < W && pos(u) + L > 0, s = on ? 1 : 0; const X = p.X + Math.sin(u * 73) * 2.2 * s, Y = p.Y + Math.sin(u * 91) * 2.8 * s; if (Y - TOWER.side[1] * p.w * .5625 > 0) { x.fillStyle = NIGHT; x.fillRect(0, 0, W, H); } at0(x, img.scene, TOWER.side[0], TOWER.side[1], X, Y, p.w); { const yt = Y - TOWER.side[1] * p.w * .5625, gh = p.w * .5625 * .14; if (yt > 0) { const g = x.createLinearGradient(0, yt, 0, yt + gh), c = [1, 3, 5].map(i => parseInt(NIGHT.slice(i, i + 2), 16)).join(); g.addColorStop(0, `rgba(${c},1)`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(0, yt - 1, W, gh + 1); } } const yb = Y + (1 - TOWER.side[1]) * p.w * .5625; if (yb < H) { x.fillStyle = '#5cb2ef'; x.fillRect(0, yb - 1, W, H); } };
    const front = (x, u, hh = h, py = null, cut = null) => {
      const px = pos(u), tail = px + L * hh / h, on = px < W && tail > 0, sy = on ? Math.sin(u * 91) * 3 : 0;
      const hl = io(seg(u, .35, 1.15)) * (1 - seg(u, 1.2, 1.5)); if (hl > 0 && !run) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = hl * .8; const s = H * (.4 + hl * .7); x.drawImage(warm(), W * (1.12 - .1 * hl) - s, H * .66 - s, s * 2, s * 2); x.globalAlpha = hl * .5; x.drawImage(warm(), W * .1, H * .66 - s * .16, W * 1.6, s * .32); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }
      const ta = 1 - io(seg(u, 4.4, 4.9)); if (u > 1.4 && ta > 0 && tail < W * 1.2) { const fs = Math.min(W * .17, H * .24); x.save(); x.beginPath(); x.rect(tail - h * .1, 0, W * 3, H); x.clip(); x.fillStyle = `rgba(16,18,66,${.34 * ta})`; x.fillRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'middle'; x.translate(W / 2, H * (W < H ? .12 : .47)); const w = 1 + .06 * (1 - out(seg(u, 3, 4))); x.scale(w, w); x.globalAlpha = ta; x.font = F(fs); x.shadowColor = 'rgba(255,190,100,.9)'; x.shadowBlur = fs * .28; x.fillStyle = '#fffaf0'; x.fillText('쌤스테이션', 0, 0); x.shadowBlur = 10; x.shadowColor = 'rgba(10,14,40,.9)'; x.globalAlpha = ta * io(seg(u, 3.35, 3.8)); x.font = F(Math.max(17, fs * .23)); try { x.letterSpacing = fs * .05 + 'px'; } catch {} x.fillText('SSAM STATION', 0, fs * .72); try { x.letterSpacing = '0px'; } catch {} x.font = F(Math.max(20, fs * .17)); x.fillText('선생님, 어서 타세요', 0, fs * .72 + Math.max(32, fs * .34)); x.restore(); }
      if (on && cars.length) { x.save(); if (cut !== null) { x.beginPath(); x.rect(cut, 0, W * 9, H); x.clip(); } const y = (py ?? H * .95 - hh) + sy, k = hh / h, v = pos(u) - pos(u + .012), n = Math.abs(v) < 2 ? 1 : 11; x.fillStyle = 'rgba(8,10,40,.5)'; const gs = x.createLinearGradient(0, y + hh * .8, 0, H); gs.addColorStop(0, 'rgba(8,10,40,0)'); gs.addColorStop(.5, 'rgba(8,10,40,.75)'); gs.addColorStop(1, 'rgba(8,10,40,.95)'); x.fillStyle = gs; x.fillRect(px + hh * .3, y + hh * .8, L * k - hh * .6, H - y - hh * .8);
        for (let i = 0; i < n; i++) { x.globalAlpha = 1 / (i + 1); const dx = v * 1.25 * (n > 1 ? i / (n - 1) - .5 : 0); for (const [im, a, w, fl] of cars) { const X = px + a * k + dx, ww = w * k; if (X > W || X + ww < 0) continue; if (fl) { x.save(); x.translate(X + ww, y); x.scale(-1, 1); x.drawImage(im, 0, 0, ww + 1, hh); x.restore(); } else x.drawImage(im, X, y, ww + 1, hh); if (a > 0) { x.fillStyle = 'rgba(14,16,28,.94)'; x.fillRect(X - hh * .03, y + hh * .07, hh * .06, hh * .8); x.fillStyle = 'rgba(90,98,130,.35)'; x.fillRect(X - hh * .004, y + hh * .07, hh * .008, hh * .8); } } } x.globalAlpha = 1;
        x.globalCompositeOperation = 'lighter'; const V = clamp(Math.abs(v) / 26); const lo = Math.max(0, px), hi = Math.min(W, tail), tr = Math.max(900, W); for (let i = 0; i < 22; i++) { const yy = y + hh * (.33 + .1 * hash(i + 60)), X = ((hash(i + 3) * tr * 2 - u * 5200 * (.7 + hash(i) * .6)) % (tr * 2) + tr * 2) % (tr * 2) - tr * .5; if (X < lo + hh || X + tr * .34 > hi) continue; x.globalAlpha = .13 * V; x.fillStyle = '#ffd58a'; x.fillRect(X, yy, tr * .34, 1.5 + 2.6 * hash(i + 8)); }
        if (px > -hh && cut === null) { const s = hh * .75, ly = y + hh * .41; x.globalAlpha = .62; x.drawImage(warm(), px + hh * .11 - s, ly - s, s * 2, s * 2); x.globalAlpha = .5; x.drawImage(warm(), px - W * .7, ly - hh * .1, W * .9, hh * .2); }
        // 바퀴가 차올리는 눈보라
        for (let i = 0; i < 26; i++) { const e = (hash(i) + u * 1.7) % 1, X = mix(lo, hi, hash(i + 20)) + e * V * 200, r = hh * (.1 + .32 * e); x.globalAlpha = .13 * V * (1 - e) * clamp(e * 6); x.fillStyle = '#fff'; x.drawImage(glow(), X - r * 1.8, y + hh * (.99 - .22 * e) - r, r * 3.6, r * 2); } x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.restore(); }
    };
    const snow = (x, u, a = 1) => { const t = u, on = pos(u) < W && pos(u) + L > 0, wind = on ? 2400 * clamp((u - 1) * 3) : 2400 * Math.exp(-Math.max(0, t - 3.5) * 2.4) * (t > 3.5), W2 = W + 200; for (const s of sn) { const k = 1 / s.z, drift = t < 1.15 ? t * 60 : 69 + (Math.min(t, 3.5) - 1.15) * 1500 + (t > 3.5 ? 900 * (1 - Math.exp(-(t - 3.5) * 2.4)) + (t - 3.5) * 60 : 0), X = ((s.x * W2 - drift * k * (.6 + s.k)) % W2 + W2) % W2 - 100, Y = (((s.y * H + t * (70 + 60 * s.k) * k + Math.sin(t * 3 + s.k * 20) * 12 * k) % (H + 20)) + H + 20) % (H + 20) - 10, r = 3.6 * k + .7, st = 1 + wind * .0048 * k; x.globalAlpha = a * (k > 1.4 ? .4 : .85) * (1 - seg(t, 5.5, 6.2)); x.drawImage(glow(), X - r * st, Y - r * 1.5, r * 2 * st, r * 3); } x.globalAlpha = 1; };
    return { pose, back, front, snow, pos, h, L, end: u => 1 - io(seg(u, 5.45, 6.15)) };
  };
  // 두 그림의 시계탑을 한 점에 맞춰 놓고, 다가가면서 하나로 바꾼다
  const between = (a, b, k) => ({ X: mix(a.X, b.X, k), Y: mix(a.Y, b.Y, k), w: a.w * (b.w / a.w) ** k });
  const ready = i => i.scene && i.far && i.track && i.side && i.cab && i.lead && i.mid;
  const noise = (S, at, T0, out) => { const h = (a, l, v, f0, f1, q) => S.hiss(at(a), l, v * (S.chime ? .34 : 1), f0, f1, q), b = (a, f, l, v) => S.chime || S.bell(f, at(a), l, v);
    // 운전실의 낮은 울림과 이음매 소리, 창밖으로 나올 때 트이는 바람, 지나가는 열차
    h(0, out + .2, .5, 90, 130, .8); for (let x = .3; x < out; x += .42) { h(x, .06, .5, 190, 90, 2.4); h(x + .1, .05, .36, 210, 95, 2.4); } h(out - .15, 1.5, .6, 300, 2200, .5);
    h(T0 + .8, 1, .9, 260, 1500, .5); h(T0 + 1.35, 2.3, .9, 1300, 160, .5); h(T0 + 1.2, 2.4, .6, 110, 80, .8); for (let x = 1.35; x < 3.4; x += .29) { h(T0 + x, .06, .7, 240, 100, 2); h(T0 + x + .09, .06, .55, 230, 100, 2); } h(T0 + 3.4, 1.6, .3, 900, 200, .5);
    [[.3, 523.25], [.6, 659.26], [.9, 783.99], [1.3, 1046.5]].forEach(([a, f]) => b(a, f, 2, .14)); [[3.45, 659.26], [3.65, 783.99], [3.85, 1046.5], [4.05, 987.77], [4.25, 1174.66], [4.5, 1318.5]].forEach(([a, f]) => b(T0 + a, f, 1.8, .2)); };
  const NEED = ['cab', 'far', 'track', 'side', 'lead', 'mid'];

  /* ---------- 옆 창문으로 물러나 열차를 떠나보낸다 ---------- */
  const window2 = {
    name: '옆 창문으로', need: [...NEED, 'win'], T: 10.7, reveal: 9.95,
    make({ W, H, img }) {
      if (!ready(img) || !img.win) return () => 0; const T0 = 3.6, F0 = forward(W, H, img), C = cabin(W, H, img), B = Math.max(W, H * 16 / 9);
      // 바깥 옆모습 그림: 창은 (.5465, .3455)에 있고 너비의 .379를 차지한다. 이 그림이 열차의 앞머리가 되고, 뒤로 객차가 이어진다
      const HX = .5465, HY = .3455, hx = W * .5, hy = H * .44, go = 4.0, h0 = Math.min(H * .66, W * .5), w1 = h0 * .2385 / .182, cy1 = H * .95 - .59 * h0;
      const wid = t => mix(B * mix(1.02, 4.4, (1 - io(seg(t, 3.0, 4.25))) ** 1.6), w1, io(seg(t, 4.3, 5.6))), hgt = w => w * .182 / .2385, cyy = t => mix(hy, cy1, io(seg(t, 4.3, 5.6)));
      let O = null; const far = W * 1.2 + (O ? 0 : 0), go2 = t => { const k = clamp((t - go) / 3.05); return ((O ? O.L : W * 7) + far) * k ** 2.05; };
      const left = t => hx - HX * wid(t) - go2(t), seam = t => left(t) + .994 * wid(t), run = u => seam(u + T0) - 1.22 * hgt(wid(u + T0)); O = outside(W, H, img, T0, run);
      const D = W * 1.3, ON = .9, hg = hedge(img);
      return (x, tt) => {
        const t = tt - ON;
        x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; const u = t - T0, sw = v => io(seg(v, 1.95, 2.7)), pan = sw(t), dx = (sw(t + .025) - sw(t - .025)) * D;
        if (pan < 1) { const s = pan * D; x.fillStyle = '#0a0c1c'; x.fillRect(0, 0, W, H); if (s < W) { x.save(); x.beginPath(); x.rect(s + W * .5 - B * .53 - Math.abs(dx) * .4, 0, W * 3, H); x.clip(); F0(x, tt, C.sx + s * .72, H * .45, C.B * (1.12 + .03 * tt), 1, 1); x.restore(); } slide(x, img.cab, .5, .435, C.sx + s, C.sy + Math.sin(t * 47) * 1.5, C.B * 1.15 * (1 + .02 * t), dx, 13); const g = x.createLinearGradient(s - W * .3, 0, s - W * .21, 0); g.addColorStop(0, '#0a0c1c'); g.addColorStop(.6, '#0a0c1c'); g.addColorStop(1, 'rgba(10,12,28,0)'); x.fillStyle = g; x.fillRect(s - W * .3, 0, W * .09, H); }
        if (pan > 0) {
          const off = (pan - 1) * D, p = O.pose(Math.max(u, 0)), inside = t < 4.75, w = wid(t), L0 = left(t), T1 = cyy(t) - HY * w * .5625, sp = go2(t) - go2(t - .012);
          x.save(); if (off) { x.beginPath(); x.rect(off, 0, W, H); x.clip(); } O.back(x, u, { X: p.X + off, Y: p.Y, w: p.w });
          if (inside) {
            // 맞은편 창 너머로 학교가 흘러간다. 물러날수록 그 창은 가까운 창 안으로 작아진다
            const q = (1 - io(seg(t, 2.85, 4.2))) ** 1.5, fw = mix(.56, 2.3, q) * B, bx = mix(L0 + HX * w, W * .5, seg(q, 0, .5)) + off, oy = mix(cyy(t), H * .5, q), ride = (1 - seg(t, 2.2, 4.6)) * W * -.16, hh = fw * .5625, a0 = bx - .5 * fw, ex = t > 2.98;
            x.save(); if (ex) { x.beginPath(); x.rect(L0 + .35 * w, T1 + .17 * w * .5625, .394 * w, .35 * w * .5625); x.clip(); { const pw = Math.max(mix(.4, 1, q) * p.w, Math.min(W, L0 + .745 * w) - Math.max(0, L0 + .35 * w) + 6); O.back(x, u, { X: Math.max(Math.min(W, L0 + .745 * w) - (1 - TOWER.side[0]) * pw + 1, Math.min(mix(bx, p.X, q) + ride * mix(.4, 1, q), Math.max(0, L0 + .35 * w) + TOWER.side[0] * pw)), Y: mix(oy - .1 * hh, p.Y, q), w: pw }); } } else O.back(x, u, { X: p.X + off + ride, Y: p.Y, w: p.w });
            { /* 창밖 가까이로 휙휙 지나가는 덤불과 기둥 */ const qw = ex ? Math.max(mix(.4, 1, q) * p.w, 1) : p.w, cx = ex ? mix(oy - .1 * hh, p.Y, q) : p.Y, by = cx + (.80 - TOWER.side[1]) * qw * .5625, bh = qw * .5625 * .24, bw = bh * 1800 / 260, mo = ((-tt * 3.1 * qw) % bw + bw) % bw; for (let X = mo - bw; X < W; X += bw) x.drawImage(hg, X, by - bh, bw + 1, bh * 640 / 260); const pg = qw * 1.9, m2 = ((-tt * 3.6 * qw) % pg + pg) % pg; for (let X = m2 - pg; X < W + pg; X += pg) { const g = x.createLinearGradient(X, 0, X + qw * .07, 0); g.addColorStop(0, 'rgba(30,28,66,0)'); g.addColorStop(.5, 'rgba(30,28,66,.62)'); g.addColorStop(1, 'rgba(30,28,66,0)'); x.fillStyle = g; x.fillRect(X, 0, qw * .07, H * 2); } }
            x.fillStyle = '#07080f'; x.fillRect(-W, -H, W * 3, Math.max(0, H + oy - .35 * hh + 1)); x.fillRect(-W, oy + .65 * hh - 1, W * 3, H * 2); x.fillRect(a0 + fw - 1, 0, W * 2, H); slide(x, img.cab, .5, .35, bx, oy, fw, dx, 13); if (a0 > 0) { x.save(); x.translate(a0 + 1, 0); x.scale(-1, 1); at0(x, img.cab, 0, .35, 0, oy, fw); x.restore(); } x.restore();
          }
          x.restore();
          // 앞유리와 옆 창 사이의 기둥: 빠르게 지나가므로 가장자리를 번지게 하고 가운데에 옅은 빛을 준다
          if (pan < 1) { const s = pan * D, b = W * .012 + Math.abs(dx) * .55, a = s - W * .3 - b, z = s - W * .2 + b, g = x.createLinearGradient(a, 0, z, 0), k = b * 1.7 / (z - a); g.addColorStop(0, 'rgba(9,8,14,0)'); g.addColorStop(Math.min(.42, k), '#0b0a12'); g.addColorStop(.52, '#1c1a28'); g.addColorStop(Math.max(.6, 1 - k), '#0b0a10'); g.addColorStop(1, 'rgba(9,8,12,0)'); x.fillStyle = g; x.fillRect(a, 0, z - a, H); }
          if (t > 2.98 && t < 7.4) { const e = u; if (seam(t) < W * 1.1 && t > 3.6) O.front(x, e, hgt(w), cyy(t) - .41 * hgt(w), seam(t) - 2); if (seam(t) > -W * .3) { /* roofline: 그림에서 잘린 지붕을 객차 지붕으로 잇는다 */ const gh = hgt(w), y0 = cyy(t) - .41 * gh, xa = L0 + .335 * w, xb = L0 + .43 * w, xc = L0 + .994 * w; if (T1 > 0) { x.save(); x.beginPath(); x.moveTo(xa, T1 + 2); x.quadraticCurveTo(xa + (xb - xa) * .5, y0, xb, y0); x.lineTo(xc, y0); x.lineTo(xc, T1 + 2); x.clip(); x.drawImage(img.lead, 640, 0, 420, (T1 + 2 - y0) / gh * 480, xa, y0, xc - xa, T1 + 2 - y0); x.restore(); } } if (seam(t) > -W * .3) slide(x, img.win, 0, 0, L0, T1, w, sp * 1.2, 11); if (t > 3.6 && seam(t) > -W * .1 && seam(t) < W * 1.1) { /* 앞차와 다음 차 사이의 고무 연결막 */ const gh = hgt(w), y0 = cyy(t) - .41 * gh, q = seam(t), m = gh * .035 + Math.abs(sp) * .4, g = x.createLinearGradient(q - m, 0, q + m, 0); g.addColorStop(0, 'rgba(12,13,24,0)'); g.addColorStop(.25, 'rgba(12,13,24,.96)'); g.addColorStop(.5, 'rgba(48,52,76,1)'); g.addColorStop(.75, 'rgba(12,13,24,.96)'); g.addColorStop(1, 'rgba(12,13,24,0)'); x.fillStyle = g; x.fillRect(q - m, y0 + gh * .06, m * 2, gh * .8); } }
          if (t >= 7.4) O.front(x, u);
        }
        open0(x, W, H, tt); if (u > 0) O.snow(x, u, io(seg(t, 4.3, 5)));
        return O.end(u);
      };
    },
    sound(S, at) { noise(S, at, 4.5, 3.9); }
  };

  window.INTRO = { list: [window2], _mk(f) { mk = f; } };
})();
