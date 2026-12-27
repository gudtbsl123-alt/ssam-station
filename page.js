// 자료마다 하나씩 두는 소개 쪽(r/자료이름/index.html)과 사이트맵을 만든다.
// 메신저에 주소를 붙이면 이 쪽의 제목, 설명, 사진이 미리보기로 뜨고, 누르면 그 자료가 바로 열린다.
{
  const e = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const HOME = 'https://gudtbsl123-alt.github.io/ssam-station/';
  const PAGE = {
    HOME, ok: id => /^[\w-]+$/.test(id),
    path: id => `r/${id}/index.html`,
    // it: 자료, c: 그 자료의 노선, site: 사이트 문구, home: 사이트 주소
    html(it, c, site, home = HOME) {
      const t = `${it.title} | ${site.name}`, d = [it.desc, [it.grade, it.subject, it.type].filter(Boolean).join(' · ')].filter(Boolean).join(' '), pic = home + (it.og || it.img || 'img/og.jpg'), u = home + `r/${it.id}/`;
      return `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(t)}</title><meta name="description" content="${e(d)}"><link rel="canonical" href="${e(u)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="${e(site.name)}"><meta property="og:locale" content="ko_KR"><meta property="og:url" content="${e(u)}"><meta property="og:title" content="${e(it.title)}"><meta property="og:description" content="${e(d)}"><meta property="og:image" content="${e(pic)}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../../img/icon-192.png"><link rel="stylesheet" href="../../font/font.css"><link rel="stylesheet" href="../page.css"></head>
<body style="--c:${e(c.color)}"><main><p class="k">${e(c.name)}</p>${it.img ? `<img src="../../${e(it.img)}" alt="">` : ''}<h1>${e(it.title)}</h1><p>${e(d)}</p>${it.note ? `<p>${e(it.note)}</p>` : ''}${site.terms ? `<p>${e(site.terms)}</p>` : ''}
<a class="b" id="go" href="../../index.html#go-${e(it.id)}">자료 열기</a><a href="../../index.html">${e(site.name)} 첫 화면</a></main><script src="../go.js"></script></body></html>
`;
    },
    // 스크립트 없이 보는 글 목록
    list: (html, d) => html.replace(/<!--LIST-->[\s\S]*?<!--\/LIST-->/, () => `<!--LIST-->${d.cats.map(c => `<h2>${e(c.name)}</h2><ul>${d.items.filter(i => i.cat === c.id && i.state !== 'hidden' && PAGE.ok(i.id)).map(i => `<li><a href="r/${i.id}/">${e(i.title)}</a> ${e(i.desc)}</li>`).join('')}</ul>`).join('')}<!--/LIST-->`),
    map: (d, home = HOME) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[['', d.items.map(i => i.date || '').sort().at(-1)], ...d.items.filter(i => i.state !== 'hidden' && PAGE.ok(i.id)).map(i => [`r/${i.id}/`, i.date])].map(([p, t]) => `<url><loc>${home}${p}</loc>${t ? `<lastmod>${t}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`
  };
  if (typeof module !== 'undefined') module.exports = PAGE; else window.PAGE = PAGE;
}
