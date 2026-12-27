// 바다: 그림에서 바다 자리만 골라 물결을 일으키고, 배를 지나가게 한다. WebGL이 없으면 그림 그대로 둔다.
window.SEA = (() => {
  const Y0 = 444 / 1152, Y1 = 760 / 1152, TW = 2048, TH = 316;
  const VS = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x,1.-a.y);gl_Position=vec4(a*2.-1.,0.,1.);}';
  // v: 바다 칸 안의 자리(왼쪽 위 0,0). d: 0 수평선, 1 앞바다
  const FS = `precision highp float;varying vec2 v;uniform sampler2D P,M,B;uniform float t,cell,dark;uniform vec4 b0,b1;uniform vec2 px;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec4 boat(vec4 b,float row,vec2 p,float flip){vec2 q=(p-b.xy)*vec2(${TW}.,${TH}.)/b.z;float a=sin(t*.9+row*2.)*.022;q=vec2(q.x*cos(a)+q.y*sin(a),q.y*cos(a)-q.x*sin(a));if(b.w<0.)q.x=-q.x;
 float up=flip>0.?-q.y:q.y*1.15;if(abs(q.x)>126.||up<-2.||up>130.)return vec4(0.);
 return texture2D(B,vec2((cell*256.+128.+q.x)/1536.,((row+1.)*160.-24.-up)/320.));}
void main(){
 float m=texture2D(M,v).r;if(m<.02){gl_FragColor=vec4(0.);return;}
 float d=clamp((v.y-.03)/.6,0.,1.),z=1./(d+.09);vec2 w=vec2((v.x-.5)*z*7.,z*5.);
 // 멀리서는 잔잔하고 앞으로 올수록 크게 일렁인다
 float s1=sin(w.y*2.6+t*1.15+sin(w.x*.9+t*.35)*1.3),s2=sin(w.x*2.3-t*.8+w.y*1.7),r=n(vec2(w.x*3.2+t*.55,w.y*4.-t*.7))-.5,r2=n(vec2(w.x*7.-t*.8,w.y*9.+t*.9))-.5;
 vec2 o=vec2((s2*1.5+r*7.+r2*4.)*(.3+d*1.5),(s1*1.9+r*3.4+r2*2.)*(.22+d*1.15));
 vec2 u=v+o*px;float k=texture2D(M,u).r;u=v+o*px*smoothstep(.55,.95,k);
 vec3 c=texture2D(P,u).rgb;float l=dot(c,vec3(.3,.6,.1));
 float sw=s1*.55+r*1.1+r2*.7;c*=1.+sw*(.05+.13*d)*(1.-.35*dark);
 // 빛이 닿은 물결은 반짝인다
 float g=n(vec2(w.x*13.+t*.6,w.y*17.-t*1.1))*n(vec2(w.x*9.-t*.9,w.y*11.+t*.7));c+=(c+.12)*smoothstep(.42,.72,g)*(.25+1.5*smoothstep(.45,.95,l))*(.35+.65*d);
 for(int i=0;i<2;i++){vec4 b=i==0?b0:b1;if(b.z<=0.)continue;float R=float(i);vec2 e=(v-b.xy)*vec2(${TW}.,${TH}.)/b.z;
  // 물에 비친 배, 배 밑 그늘, 뒤로 끌리는 물살
  if(e.y>0.&&e.y<150.){vec4 q=boat(b,R,vec2(v.x+(r*9.+r2*7.+s1*2.)*(.4+e.y*.014)*px.x*b.z,v.y),0.);float f=(1.-e.y/125.)*.62*(.75+r);q.rgb=mix(q.rgb,q.rgb*q.rgb*1.5,dark);c=mix(c,q.rgb/max(q.a,.001)*.92,clamp(q.a*f,0.,1.));}
  c*=1.-.3*exp(-pow(e.x/88.,4.)-pow((e.y-3.)/5.,2.));
  float bk=-e.x*sign(b.w),tr=smoothstep(60.,96.,bk)*exp(-max(0.,bk-90.)/170.),sp=1.6+max(0.,bk-70.)*.028;
  c+=(vec3(.75,.8,.86)*(1.-.72*dark)+c*.5)*tr*.55*exp(-pow((abs(e.y-1.)-sp*1.1)/(1.4+sp*.3),2.))*(.55+n(vec2(bk*.12+t*2.,e.y*.3))*.8);
  vec4 q=boat(b,R,v,1.);c=mix(c,q.rgb/max(q.a,.001),q.a);}
 gl_FragColor=vec4(c,1.)*m;}`;
  const CELL = { dawn: 0, day: 1, noon: 2, sunset: 3, dusk: 4, night: 5 };
  // 건물에 가려진 가운데는 얼른 지나가고, 양옆 트인 바다는 천천히 지난다
  const way = (t, T) => { const u = ((t / T) % 1 + 1) % 1; return u < .46 ? -.05 + u / .46 * .25 : u < .54 ? .2 + (u - .46) / .08 * .6 : .8 + (u - .54) / .46 * .25; };
  const boats = t => { const x0 = way(t + 22, 104), x1 = 1 - way(t + 17, 88); return [[x0, .185 + Math.sin(t * 1.1) * .0032, .5, 1], [x1, .262 + Math.sin(t * .9 + 2) * .0045, .66, -1]]; };
  const pixels = async u => { // 다른 출처로 취급되는 곳에서도 그림을 읽을 수 있게 한다
    try { const r = await fetch(u); if (r.ok) return await createImageBitmap(await r.blob()); } catch (e) {}
    const i = new Image(); i.src = u; await i.decode(); return i;
  };
  function engine(cv, gl) {
    const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('link'); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const U = {}; for (const n of ['P', 'M', 'B', 't', 'cell', 'dark', 'b0', 'b1', 'px']) U[n] = gl.getUniformLocation(p, n);
    gl.uniform1i(U.P, 0); gl.uniform1i(U.M, 1); gl.uniform1i(U.B, 2); gl.uniform2f(U.px, 1 / TW, 1 / TH);
    const tex = src => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; };
    return { tex, premul: v => gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, v), draw(P, M, B, t, name) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      [P, M, B].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); }); const [b0, b1] = boats(t);
      gl.uniform1f(U.t, t % 3600); gl.uniform1f(U.cell, CELL[name]); gl.uniform1f(U.dark, { night: 1, dusk: .55, dawn: .5, sunset: .3 }[name] || 0); gl.uniform4f(U.b0, ...b0); gl.uniform4f(U.b1, ...b1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } };
  }
  // skies: .sky 요소들. url(e): 그 장면 그림 주소. mask(e): 바다 자리 그림 주소
  async function start({ skies, url, mask, atlas, calm, seen }) {
    const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return null;
    let E, B; const crop = document.createElement('canvas'); crop.width = TW; crop.height = TH; const cx = crop.getContext('2d');
    try { E = engine(cv, gl); E.premul(true); B = E.tex(await pixels(atlas)); E.premul(false); } catch (e) { return null; }
    const masks = {}, S = skies.map(e => { const c = document.createElement('canvas'); c.className = 'sea'; e.firstElementChild.after(c); return { e, c, x: c.getContext('2d'), key: '', P: null, M: null, until: 0 }; });
    const load = async s => { const k = url(s.e), mk = mask(s.e); if (s.key === k) return; s.key = k; s.P = null; try { const im = await pixels(k); masks[mk] ??= pixels(mk).then(E.tex); const M = await masks[mk]; if (s.key !== k) return; cx.drawImage(im, 0, im.height * Y0, im.width, im.height * (Y1 - Y0), 0, 0, TW, TH); s.P = E.tex(crop); s.M = M; } catch (e) { s.dead = true; } };
    let last = 0, gap = 33, slow = 0; cv.addEventListener('webglcontextlost', () => { gap = Infinity; S.forEach(s => s.c.remove()); });
    const frame = now => {
      if (gap === Infinity) return; requestAnimationFrame(frame); if (now - last < gap - 4 || document.hidden || !seen()) return; const dt = now - last; last = now;
      // 버거운 기기에서는 그리는 횟수를 줄인다
      slow = slow * .95 + (dt > gap * 2.2 ? 1 : 0) * .05; if (slow > .5 && gap < 66) { gap = 66; slow = 0; }
      const w = Math.min(1600, Math.round(S[0].c.clientWidth * Math.min(1.25, window.devicePixelRatio || 1))); if (!w) return; const ht = Math.round(w * TH / TW); if (cv.width !== w) { cv.width = w; cv.height = ht; }
      for (const s of S) { if (s.dead) continue; if (s.e.classList.contains('on')) s.until = now + 3200; if (now > s.until || !s.e.firstElementChild.src) continue; load(s); if (!s.P) continue;
        if (s.c.width !== w) { s.c.width = w; s.c.height = ht; } E.draw(s.P, s.M, B, calm ? 8 : now / 1000, s.e.dataset.t); s.x.clearRect(0, 0, w, ht); s.x.drawImage(cv, 0, 0); }
    };
    requestAnimationFrame(frame); return { refresh: () => S.forEach(s => { s.key = ''; s.c.width = s.c.width; }) };
  }
  return { start, engine, Y0, Y1, TW, TH, VS, FS };
})();
