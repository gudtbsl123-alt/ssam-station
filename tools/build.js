// 자료 소개 쪽, 사이트맵, 스크립트 없이 보는 목록을 한꺼번에 새로 만든다: node tools/build.js
// 관리 화면에서 저장할 때는 저절로 되므로, 목록 파일을 손으로 고쳤을 때만 쓴다.
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), P = require('../page.js');
const d = JSON.parse(fs.readFileSync(R + '/data/site.json', 'utf8')); let n = 0;
for (const i of d.items) if (i.state !== 'hidden' && P.ok(i.id)) { const f = path.join(R, P.path(i.id)); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, P.html(i, d.cats.find(c => c.id === i.cat), d.site)); n++; }
fs.writeFileSync(R + '/sitemap.xml', P.map(d)); fs.writeFileSync(R + '/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${P.HOME}sitemap.xml\n`);
const h = R + '/index.html'; fs.writeFileSync(h, P.list(fs.readFileSync(h, 'utf8'), d)); console.log(n + '쪽');
