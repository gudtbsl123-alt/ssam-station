// 사람이 열면 그 자료로 바로 보낸다. 뒤에 붙은 차시 번호(#3)도 함께 넘긴다. 검색 로봇은 이 소개 쪽을 그대로 읽는다
const n = /^#(\d+)$/.exec(location.hash); if (!/bot|crawl|spider|slurp|yeti/i.test(navigator.userAgent)) location.replace(document.getElementById('go').href + (n ? '/' + n[1] : ''));
