/* 방과후 올팍 (시연판) 화면 동작. 데이터: data.js(window.OLPARK), data2.js(window.OLPARK_X), 아이콘: icons.js */
(function () {
  'use strict';
  const D = window.OLPARK;
  const X = window.OLPARK_X || { dongs: [], places: [], join_fee: 5000, sources: [], counts: {}, alt_why: {} };
  const IC = window.OLPARK_ICONS || {};
  const CENTERS = D.meta.centers;
  const CMAP = Object.fromEntries(CENTERS.map(c => [c.id, c]));
  const SGG = { olpark: ['서울 송파구', '서울 강동구', '서울 광진구'], swim: ['서울 송파구', '서울 강동구', '서울 광진구'], ilsan: ['경기 고양시'], bundang: ['경기 성남시'] };
  const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
  const APPLY_URL = 'https://www.ksponco.or.kr/spm';
  D.courses.forEach((c, i) => { c._i = i; });

  /* ---------- 종목 (고르는 칸) ---------- */
  const SPORTS = [
    { k: 'swim', c: '#4d8dff', n: '수영', keys: ['수영', '아쿠아', '수구', '아티스틱', '싱크로', '다이빙'] },
    { k: 'badminton', c: '#22d3b4', n: '배드민턴', keys: ['배드민턴'] },
    { k: 'pingpong', c: '#ff5468', n: '탁구', keys: ['탁구'] },
    { k: 'squash', c: '#ff66b8', n: '스쿼시', keys: ['스쿼시'] },
    { k: 'tennis', c: '#ffd23a', n: '테니스', keys: ['테니스'] },
    { k: 'basketball', c: '#ff7a3d', n: '농구', keys: ['농구'] },
    { k: 'soccer', c: '#3ccf7a', n: '축구', keys: ['축구', '풋살'] },
    { k: 'gym', c: '#b6c2d1', n: '헬스', keys: ['헬스', 'TRX', '서킷', 'HIIT', '스피닝', '러닝', '바디', '트램폴린', '점핑', '사이클', '워킹', '다이어트체조', '매쉬업'] },
    { k: 'yoga', c: '#ad8bff', n: '필라테스·요가', keys: ['필라테스', '요가', 'S.N.P.E', 'SNPE', '스트레칭'] },
    { k: 'dance', c: '#e06cf7', n: '댄스', keys: ['댄스', '발레', '줌바', '에어로빅', '방송', '라인댄스', '벨리', '훌라', '스텝', '로빅'] },
    { k: 'kendo', c: '#8088ff', n: '검도', keys: ['검도'] },
    { k: 'skate', c: '#3fd5f2', n: '스케이트', keys: ['스케이트', '피겨', '인라인'] },
    { k: 'golf', c: '#8fdc4a', n: '골프', keys: ['골프'] },
  ];
  const SP = Object.fromEntries(SPORTS.map(s => [s.k, s]));
  /* 겹치는 낱말 때문에 맞춰 보는 순서는 따로 (기구필라테스(서킷)는 필라테스, 아쿠아로빅은 수영) */
  const MATCH = ['swim', 'badminton', 'pingpong', 'squash', 'tennis', 'basketball', 'soccer', 'yoga', 'skate', 'dance', 'gym', 'kendo', 'golf'].map(k => SP[k]);
  const sportCache = new Map();
  function sportOf(c) {
    if (sportCache.has(c)) return sportCache.get(c);
    const s = c.s + ' ' + c.n;
    const f = MATCH.find(x => x.keys.some(k => s.includes(k)));
    const r = f ? f.k : null; sportCache.set(c, r); return r;
  }
  /* 예전 공유 주소(cat=물,라켓 …)도 열리게 */
  const LEGACY = { '물': ['swim'], '라켓': ['badminton', 'pingpong', 'squash', 'tennis'], '팀·구기': ['basketball', 'soccer'], '몸만들기': ['gym', 'yoga'], '춤·리듬': ['dance'], '무도': ['kendo'], '빙상': ['skate'], '골프': ['golf'] };

  /* ---------- 이어서 운동할 곳: 강좌 종목 → 공간 종목 (data2.js places[].g 이름) ---------- */
  const GROUPS = [
    ['수영', ['수영', '수구', '아쿠아']], ['헬스·체력', ['헬스', 'TRX', '서킷', 'HIIT', '스피닝', '러닝']],
    ['필라테스·요가', ['필라테스', '요가', 'S.N.P.E', '스트레칭']], ['스쿼시', ['스쿼시']], ['스케이트', ['스케이트']],
    ['골프', ['골프']], ['농구', ['농구']], ['댄스', ['댄스', '발레', '벨리', '훌라', '스텝']], ['배드민턴', ['배드민턴']],
    ['검도', ['검도']], ['테니스', ['테니스']], ['탁구', ['탁구']], ['실내축구', ['축구']],
  ];
  const groupOf = s => { const f = GROUPS.find(([, ks]) => ks.some(k => s.includes(k))); return f ? f[0] : null; };
  const LAYER = {
    1: { name: '청소년 공간', tip: '수련관·문화의집' },
    2: { name: '공공체육시설', tip: '요금이 있을 수 있어요' },
    3: { name: '빌려 쓰는 공간', tip: '다목적실·연습실, 대관 신청' },
  };

  /* ---------- 도우미 ---------- */
  const keyOf = c => [c.c, c.n, c.t, (c.d || []).join(''), c.p].join('|');
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const won = n => n == null ? '' : Number(n).toLocaleString('ko-KR');
  const gradeName = g => g <= 6 ? `초${g}` : g <= 9 ? `중${g - 6}` : `고${g - 9}`;
  const icon = (n, cls) => `<svg class="i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || IC.run || ''}</svg>`;
  const sportIcon = k => icon(k || 'run');
  /* 종목 색: 카드·종목 칸·상세 창 머리에 같은 색을 써서 한눈에 구분 */
  const scStyle = k => SP[k] ? ` style="--sc:${SP[k].c}"` : '';
  function km(a, b, c, d) {
    const R = 6371, r = Math.PI / 180;
    const dp = (c - a) * r, dl = (d - b) * r;
    const x = Math.sin(dp / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(dl / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  const walkMin = d => Math.max(3, Math.round(d / 4.2 * 60));
  const travelShort = d => d <= 1.3 ? `도보 ${walkMin(d)}분` : `${d.toFixed(1)}km`;
  const travelLong = d => d <= 1.3 ? `걸어서 약 ${walkMin(d)}분 (직선 ${(d * 1000).toFixed(0)}m)` : `직선 ${d.toFixed(1)}km · 버스·지하철·자전거`;
  const kname = s => String(s || '').replace(/[,/]/g, ' ').replace(/\s+/g, ' ').trim();
  const kakaoMap = (n, lat, lng) => `https://map.kakao.com/link/map/${encodeURIComponent(kname(n))},${lat},${lng}`;
  const kakaoTo = (n, lat, lng) => `https://map.kakao.com/link/to/${encodeURIComponent(kname(n))},${lat},${lng}`;
  const kakaoSearch = q => `https://map.kakao.com/link/search/${encodeURIComponent(kname(q))}`;
  const ext = 'target="_blank" rel="noopener"';

  /* 강좌 이름 다듬기: 시각·요일·괄호를 걷어내고 종목 + 단계만 */
  const LEVEL = /(초중상급|기초|초급|중급|고급|상급|연수|교정|입문)\s?([0-9]|[A-C](?![a-z]))?/;
  const KIND = ['피겨', '스피드', '학교단체'];
  function cleanName(n) {
    return n.replace(/^\(?[^)]*재등록만\)?/, '').replace(/^\d+\.\s*/, '').replace(/\d{1,2}(시|:\d{2})(\d{2}분)?\s*/g, '')
      .replace(/[(\[][^)\]]*[)\]]/g, ' ').split('/')[0].replace(/\s+/g, ' ').trim().slice(0, 18) || n.slice(0, 18);
  }
  function titleOf(c) {
    let s = ['기타', '특별강습', '방학특강'].includes(c.s) ? cleanName(c.n) : c.s;
    const kind = KIND.filter(k => c.n.includes(k) && !s.includes(k));
    const m = c.n.match(LEVEL);
    const parts = [s].concat(kind);
    if (m && !s.includes(m[1])) parts.push(m[0].replace(/\s/g, ''));
    return parts.join(' ');
  }
  function daysText(c) {
    const d = c.d || [];
    let s = d.join('·');
    if (d.length === 7) s = '매일';
    else if (d.length >= 5 && ['월', '화', '수', '목', '금'].every(x => d.includes(x))) s = '월~금' + (d.length > 5 ? '·' + d.filter(x => x === '토' || x === '일').join('·') : '');
    if (!s) s = '요일 확인';
    if (c.o && c.o.length) s += ` (${c.o.join('·')} 골라서)`;
    return s;
  }
  const timeText = c => String(c.t || '').replace(/\s/g, '').replace('-', '~');
  const startText = c => timeText(c).split('~')[0] || '시간 확인';
  function tagsOf(c) {
    const t = [];
    if (c.tg === '청소년 전용') t.push('<span class="badge teen">청소년반</span>');
    else if (c.tg === '어린이') t.push('<span class="badge teen">어린이반</span>');
    else if (c.tg === '청소년 가능') t.push('<span class="badge">성인과 함께</span>');
    else t.push('<span class="badge warn">대상 미표기</span>');
    if (/재등록만/.test(c.n)) t.push('<span class="badge warn">재등록만</span>');
    return t;
  }
  function videoFor(c) {
    const keys = D.videoKeys[c.s] || Object.entries(D.videoKeys).find(([k]) => c.s.includes(k))?.[1];
    if (!keys) return null;
    return D.videos.filter(v => keys.some(k => v.t.includes(k))).sort((a, b) => b.v - a.v)[0] || null;
  }
  function descFor(c) {
    const m = D.desc[c.c]; if (!m) return null;
    const s = c.s.replace(/\s/g, '');
    if (m[s]) return m[s];
    const k = Object.keys(m).find(k => s.includes(k) || k.includes(s));
    return k ? m[k] : null;
  }

  /* ---------- 지도 ---------- */
  const isLight = () => document.documentElement.dataset.theme === 'light';
  const TILE_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
  function baseMap(el) {
    const m = L.map(el, { scrollWheelZoom: false, zoomControl: true, attributionControl: true });
    /* OpenStreetMap 기본 지도. 어두운 화면에서는 CSS 필터로 밤 지도처럼 */
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: TILE_ATTR }).addTo(m);
    return m;
  }
  const mkOrigin = () => L.divIcon({ className: 'mk', html: '<div class="mk-o"></div>', iconSize: [20, 20], iconAnchor: [10, 10] });
  const mkCenter = on => L.divIcon({ className: 'mk', html: `<div class="mk mk-c ${on ? 'on' : ''}">${icon('building')}</div>`, iconSize: [30, 30], iconAnchor: [15, 15] });
  const mkPlace = (n, p, on) => L.divIcon({ className: 'mk', html: `<div class="mk mk-p l${p.L} ${on ? 'on' : ''}">${n}</div>`, iconSize: [26, 26], iconAnchor: [13, 13] });

  /* ---------- 상태 ---------- */
  const state = { origin: null, grade: 7, budget: 80000, slot: '방과후', sports: new Set(), active: null, showUnknown: false, limit: 10, showMap: false };

  /* 고정 아이콘 채우기 */
  document.querySelectorAll('svg[data-ic]').forEach(s => { s.innerHTML = IC[s.dataset.ic] || ''; });
  { const fa = document.querySelector('.fallback-art'); if (fa) fa.innerHTML = ['basketball', 'tennis', 'swim', 'badminton', 'pingpong', 'gym'].map(k => `<span>${icon(k)}</span>`).join(''); }

  /* ---------- 탭 ---------- */
  function showView(v) {
    document.querySelectorAll('.tab').forEach(x => { const on = x.dataset.view === v; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
    document.querySelectorAll('.view').forEach(el => el.classList.toggle('on', el.id === 'view-' + v));
    if (v === 'find' && resMap) setTimeout(() => resMap.invalidateSize(), 60);
    if (v === 'my') renderMy();
    window.scrollTo({ top: 0 });
  }
  document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => showView(t.dataset.view)));

  /* ---------- 밝은·어두운 화면 ---------- */
  const themeBtn = $('#theme');
  function syncThemeBtn() {
    const light = isLight();
    themeBtn.innerHTML = icon(light ? 'moon' : 'sun');
    themeBtn.setAttribute('aria-label', light ? '어두운 화면으로 바꾸기' : '밝은 화면으로 바꾸기');
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = light ? '#f1f3f5' : '#0b0d10';
  }
  themeBtn.addEventListener('click', () => {
    document.documentElement.dataset.theme = isLight() ? 'dark' : 'light';
    try { localStorage.setItem('olpark.theme', document.documentElement.dataset.theme); } catch (e) { /* 저장 못 해도 화면은 바뀜 */ }
    syncThemeBtn(); render(); if (sheetState) renderSheet(); if ($('#view-my').classList.contains('on')) renderMy();
  });
  syncThemeBtn();

  /* ---------- 학교·동네 찾기 ---------- */
  const input = $('#school'), list = $('#school-list');
  let hits = [], act = -1;
  function showList(q) {
    q = q.trim();
    if (q.length < 1) { list.hidden = true; return; }
    const dg = X.dongs.filter(d => d.n.includes(q)).slice(0, 6).map(d => ({ ...d, ty: 'dong' }));
    const sc = D.schools.filter(s => s.n.includes(q)).slice(0, 8).map(s => ({ ...s, ty: 'school' }));
    hits = dg.concat(sc).slice(0, 12);
    if (!hits.length) { list.innerHTML = '<li aria-disabled="true">센터 10km 안의 학교와 동네만 찾을 수 있어요</li>'; list.hidden = false; return; }
    act = -1;
    list.innerHTML = hits.map((s, i) => `<li role="option" data-i="${i}"><span class="ty">${icon(s.ty === 'dong' ? 'home' : 'school')}</span><span><b>${esc(s.n)}</b><small>${s.ty === 'dong' ? '동네' : '학교'} · ${esc(s.a)}</small></span></li>`).join('');
    list.hidden = false;
  }
  function pick(i, scroll) {
    const s = hits[i]; if (!s) return;
    input.value = s.n; list.hidden = true;
    if (s.ty === 'dong') { setOrigin({ type: 'dong', name: s.n, lat: s.lat, lng: s.lng, sub: s.a }, scroll); return; }
    const lvl = s.k === '초' ? 1 : s.k === '중' ? 7 : 10;
    /* 학년 '상관없음'이면 그대로 두고, 고른 학년이 학교와 안 맞을 때만 맞춰 줌 */
    if (state.grade && ((lvl === 1 && state.grade > 6) || (lvl === 7 && (state.grade < 7 || state.grade > 9)) || (lvl === 10 && state.grade < 10))) {
      state.grade = lvl === 1 ? 5 : lvl; $('#grade').value = String(state.grade);
    }
    setOrigin({ type: 'school', name: s.n, lat: s.lat, lng: s.lng, sub: s.a }, scroll);
  }
  input.addEventListener('input', () => showList(input.value));
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') { if (list.hidden) showList(input.value); pick(act < 0 ? 0 : act, true); e.preventDefault(); return; }
    if (list.hidden) return;
    const items = list.querySelectorAll('li[data-i]');
    if (e.key === 'ArrowDown') { act = Math.min(act + 1, items.length - 1); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { act = Math.max(act - 1, 0); e.preventDefault(); }
    else if (e.key === 'Escape') { list.hidden = true; return; }
    items.forEach((li, i) => li.classList.toggle('act', i === act));
  });
  list.addEventListener('mousedown', e => { const li = e.target.closest('li[data-i]'); if (li) { e.preventDefault(); pick(+li.dataset.i, true); } });
  document.addEventListener('click', e => { if (!e.target.closest('.combo')) list.hidden = true; });
  $('#go').addEventListener('click', () => { if (!input.value.trim()) { input.focus(); return; } showList(input.value); pick(0, true); });
  /* 센터 바로가기 4곳: 이름·지역·청소년 강좌 수를 보여 주는 카드. 누르면 조건을 모두 풀고 그 센터 강좌 전체를 보여 줌 */
  /* 지역은 짧게: 서울 송파구 / 경기 고양시 / 경기 성남시 */
  const areaOf = addr => String(addr || '').split(' ').slice(0, 2).join(' ');
  $('#quick').innerHTML = CENTERS.map(c => `<button type="button" class="qc" data-center="${c.id}">
      <span class="qi">${icon(c.id === 'swim' ? 'swim' : 'building')}</span>
      <span class="qt"><b>${esc(c.name)}</b><small>${esc(areaOf(c.addr))} · 강좌 ${won((D.meta.byCenter[c.id] || {}).teen)}개</small></span>
      ${icon('right')}</button>`).join('');
  document.querySelectorAll('#quick .qc').forEach(b => b.addEventListener('click', () => {
    input.value = '';
    state.sports.clear(); state.grade = 0; state.slot = ''; state.budget = 0;
    $('#grade').value = '0'; $('#slot').value = ''; $('#budget').value = '0';
    setOrigin(centerOrigin(CMAP[b.dataset.center]), true);
  }));
  /* 센터를 바로 고른 경우: 출발점이 아니라 '그 센터 강좌 보기' */
  function centerOrigin(c) {
    return { type: 'center', id: c.id, name: c.name, lat: c.lat, lng: c.lng, sub: c.addr };
  }
  function setOrigin(o, scroll) {
    state.origin = o; state.active = null; state.limit = 10; render();
    if (scroll) setTimeout(() => $('#pick').scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }

  /* ---------- 조건 ---------- */
  $('#grade').addEventListener('change', e => { state.grade = +e.target.value; state.limit = 10; render(); });
  $('#budget').addEventListener('change', e => { state.budget = +e.target.value; state.limit = 10; render(); });
  $('#slot').addEventListener('change', e => { state.slot = e.target.value; state.limit = 10; render(); });
  $('#cat').addEventListener('click', e => {
    const b = e.target.closest('.sport'); if (!b) return;
    const k = b.dataset.k;
    if (!k) state.sports.clear();
    else state.sports.has(k) ? state.sports.delete(k) : state.sports.add(k);
    state.limit = 10; render();
  });

  function fits(c, ignoreSport) {
    if (c.tg === '대상 미표기') { if (!state.showUnknown) return false; }
    else if (!c.g || (state.grade && (state.grade < c.g[0] || state.grade > c.g[1]))) return false; /* 학년 0 = 상관없음(초1~고3 강좌 모두) */
    if (state.slot && !c.sl.includes(state.slot)) return false;
    if (state.budget && (c.p == null || c.p > state.budget)) return false;
    if (!ignoreSport && state.sports.size && !state.sports.has(sportOf(c))) return false;
    return true;
  }

  function renderSports(counts, poolN) {
    const all = !state.sports.size;
    const sum = counts ? poolN : null;
    /* 맨 앞 '전체' 칸: 아무 종목도 안 골랐을 때 켜져 있고, 누르면 고른 종목을 모두 풂 */
    $('#cat').innerHTML = `<button type="button" class="sport all ${all ? 'on' : ''}" data-k="" aria-pressed="${all}">
        <span class="ic">${icon('grid')}</span>전체${sum != null ? `<span class="n">${sum}</span>` : ''}</button>`
      + SPORTS.map(s => {
      const n = counts ? counts[s.k] || 0 : null;
      const on = state.sports.has(s.k);
      return `<button type="button" class="sport sc ${on ? 'on' : ''} ${n === 0 && !on ? 'zero' : ''}" data-k="${s.k}" aria-pressed="${on}" style="--sc:${s.c}">
        <span class="ic">${sportIcon(s.k)}</span>${esc(s.n)}${n != null ? `<span class="n">${n}</span>` : ''}</button>`;
    }).join('');
  }

  /* ---------- 결과 ---------- */
  let resMap = null;
  function render() {
    const R = $('#result');
    if (resMap) { resMap.remove(); resMap = null; }
    const o = state.origin;
    if (!o) {
      renderSports(null);
      R.innerHTML = `<div class="empty">
        <h2>학교나 동네부터 넣어 주세요</h2>
        ${state.sports.size ? `<p>고른 종목 <b>${esc([...state.sports].map(k => SP[k].n).join(' · '))}</b> · 학교나 동네를 넣으면 이 종목 강좌가 나와요.</p>` : ''}
        <p>네 센터 강좌 ${won(D.meta.counts.courses_current)}개 가운데 청소년이 들을 수 있는 강좌 ${won(D.meta.counts.teen)}개에서 찾아요.</p>
        <div class="steps3">
          <div><span class="ic">${icon('search')}</span><b><em>01</em>찾기</b><p>학교나 동네를 넣으면 가까운 센터 강좌가 나와요.</p></div>
          <div><span class="ic">${icon('play')}</span><b><em>02</em>배우기</b><p>강좌를 누르면 시간, 비용, 어떤 운동인지 나와요.</p></div>
          <div class="key"><span class="ic">${icon('pin')}</span><b><em>03</em>이어가기</b><p><mark>수업 없는 날 연습할 곳</mark>을 지도와 카카오맵으로 볼 수 있어요.</p></div>
        </div></div>`;
      return;
    }
    const atCenter = o.type === 'center';
    /* 센터를 고르면 그 센터만, 학교·동네면 15km 안 센터를 가까운 순으로 */
    const centers = CENTERS.map(c => ({ ...c, dist: km(o.lat, o.lng, c.lat, c.lng) })).filter(c => atCenter ? c.id === o.id : c.dist <= 15).sort((a, b) => a.dist - b.dist);
    document.querySelectorAll('#quick .qc').forEach(b => b.classList.toggle('on', atCenter && b.dataset.center === o.id));
    const pool = D.courses.filter(c => centers.some(x => x.id === c.c) && fits(c, true));
    const counts = {}; pool.forEach(c => { const k = sportOf(c); if (k) counts[k] = (counts[k] || 0) + 1; });
    renderSports(counts, pool.length);
    const per = Object.fromEntries(centers.map(c => [c.id, pool.filter(x => x.c === c.id && fits(x))]));
    if (!state.active || !per[state.active]) {
      const first = centers.find(c => per[c.id].length) || centers[0];
      state.active = first ? first.id : null;
    }
    const total = centers.reduce((n, c) => n + per[c.id].length, 0);
    const ac = centers.find(c => c.id === state.active);
    const items = ac ? per[ac.id].slice().sort((a, b) => (a.tg === '청소년 전용' ? 0 : 1) - (b.tg === '청소년 전용' ? 0 : 1) || (a.st ?? 9999) - (b.st ?? 9999) || (a.p ?? 1e9) - (b.p ?? 1e9)) : [];
    const shown = items.slice(0, state.limit);
    const saved = new Set(J.courses.map(x => x.key));

    R.innerHTML = `
      <div class="res-head">
        <div class="from">${atCenter ? '고른 센터' : '출발점'}<b>${esc(o.name)}</b>${atCenter ? '학교나 동네를 넣으면 거기서 센터까지 거리도 나와요' : esc(o.sub)}</div>
        <div class="total"><b class="num">${won(total)}</b><span>개 강좌가 맞아요</span></div>
      </div>
      ${centers.length ? '' : '<div class="none-box">15km 안에 센터가 없어요.</div>'}
      <div class="layout">
        <div>
          ${atCenter && centers.length < 2 ? '' : `<div class="centers" role="tablist" aria-label="센터">${centers.map(c => `
            <button class="ctab ${c.id === state.active ? 'on' : ''} ${per[c.id].length ? '' : 'none'}" data-c="${c.id}" role="tab" aria-selected="${c.id === state.active}">
              <b>${esc(atCenter ? c.name : c.short)}</b>
              <span class="cn">${per[c.id].length ? `<em class="num">${per[c.id].length}</em>개 강좌` : '맞는 강좌 없음'}</span>
              ${atCenter ? '' : `<span class="dist">${icon(c.dist <= 1.3 ? 'walk' : 'route')}${esc(o.name)}에서 ${travelShort(c.dist)}</span>`}
            </button>`).join('')}
          </div>`}
          ${ac ? `<p class="center-line"><a href="${kakaoMap(ac.name, ac.lat, ac.lng)}" ${ext}>${icon('pin')}${esc(ac.addr)}</a><a href="tel:${esc(ac.tel)}">${icon('phone')}${esc(ac.tel)}</a>${ac.voucher ? '<span class="tag-v">스포츠강좌이용권 가맹</span>' : ''}</p>` : ''}
          ${shown.length ? `<p class="hint-pt">${icon('pin')}<span>강좌를 누르면 <mark>수업 없는 날 연습할 곳</mark>도 지도로 나와요</span></p>` : ''}
          <div class="cards">${shown.length ? shown.map((c, i) => cardHtml(c, i, saved.has(keyOf(c)))).join('') : `<div class="none-box">이 센터에는 맞는 강좌가 없어요. 시간이나 비용을 바꿔 보세요.</div>`}</div>
          ${items.length > shown.length ? `<button class="more" id="more">강좌 ${items.length - shown.length}개 더 보기</button>` : ''}
          ${ac && ac.id === 'olpark' ? `<label class="unk"><input type="checkbox" id="unk" ${state.showUnknown ? 'checked' : ''}><span>수강대상 칸이 비어 있는 강좌(${won(D.meta.byCenter.olpark.unknown)}개)도 보기. 들을 수 있는지 센터에 물어봐야 해요.</span></label>` : ''}
        </div>
        <aside class="aside ${state.showMap ? 'showmap' : ''}">
          <button type="button" class="btn map-toggle" id="map-toggle">${icon('mapRoute')}${state.showMap ? '지도 접기' : '지도에서 센터 보기'}</button>
          <div class="box mapbox">
            <h3>${icon('mapRoute')}센터 위치</h3>
            <div class="map" id="res-map"></div>
            <div class="map-legend">${atCenter ? '' : `<span><i style="background:var(--accent)"></i>출발점 (${esc(o.name)})</span>`}<span><i style="background:var(--text);border-radius:3px"></i>${centers.length > 1 ? '센터 · 누르면 그 센터 강좌로 바뀌어요' : '센터'}</span></div>
          </div>
          <div class="box">
            <h3>${icon('coin')}강좌비가 부담되면</h3>
            <p><b>스포츠강좌이용권</b>은 만 5~18세 저소득층 청소년의 강좌비를 한 달 <b>10만 5천 원</b>까지(최대 12개월) 지원하는 국민체육진흥공단 제도예요. 비용을 ‘이용권 지원액 이내’로 고르면 지원액 안에 드는 강좌만 나와요. 이용권으로 낼 수 있는 강좌인지는 센터에 꼭 확인하세요.</p>
            <a class="ext" href="https://svoucher.kspo.or.kr" ${ext}>이용권 누리집 ${icon('ext')}</a>
          </div>
        </aside>
      </div>`;

    R.querySelectorAll('.ctab').forEach(b => b.addEventListener('click', () => { state.active = b.dataset.c; state.limit = 10; render(); }));
    const more = $('#more'); if (more) more.addEventListener('click', () => { state.limit += 12; render(); });
    const unk = $('#unk'); if (unk) unk.addEventListener('change', e => { state.showUnknown = e.target.checked; render(); });
    $('#map-toggle').addEventListener('click', () => { state.showMap = !state.showMap; render(); });
    R.querySelectorAll('.ccard').forEach(b => b.addEventListener('click', () => openSheet(D.courses[+b.dataset.i], { from: b })));
    drawResMap(o, centers);
  }

  function cardHtml(c, i, saved) {
    const k = sportOf(c);
    return `<button type="button" class="ccard sc" data-i="${c._i}" style="--i:${i};--sc:${SP[k] ? SP[k].c : 'var(--accent)'}" aria-label="${esc(titleOf(c))} 자세히 보기">
      <span class="ic">${sportIcon(k)}</span>
      <span class="body">
        <span class="t">${esc(titleOf(c))}</span>
        <span class="m"><span>${icon('calendar')}${esc(daysText(c))}</span><span>${icon('clock')}${esc(startText(c))}</span>${tagsOf(c).join('')}</span>
      </span>
      <span class="p">${c.p != null ? `<b class="num">${won(c.p)}</b><small>원 / 한 달</small>` : '<span class="ask">금액 확인</span>'}</span>
      ${saved ? `<span class="saved" title="내 운동에 담음">${icon('check')}</span>` : ''}
    </button>`;
  }

  function drawResMap(o, centers) {
    const el = $('#res-map');
    if (!el || !window.L) { if (el) el.innerHTML = '<p class="note">지도를 불러오지 못했어요.</p>'; return; }
    if (getComputedStyle(el.closest('.mapbox')).display === 'none') return;
    resMap = baseMap(el);
    const atCenter = o.type === 'center';
    resMap.setView([o.lat, o.lng], atCenter ? 15 : 12);
    const pts = atCenter ? [] : [[o.lat, o.lng]];
    if (!atCenter) L.marker([o.lat, o.lng], { icon: mkOrigin(), keyboard: false }).bindTooltip(esc(o.name), { direction: 'top', offset: [0, -10] }).addTo(resMap);
    centers.forEach(c => {
      const m = L.marker([c.lat, c.lng], { icon: mkCenter(c.id === state.active) }).bindTooltip(esc(atCenter ? c.name : c.short), { direction: 'top', offset: [0, -14] }).addTo(resMap);
      m.on('click', () => { state.active = c.id; state.limit = 10; render(); });
      if (atCenter || c.id === state.active) pts.push([c.lat, c.lng]);
    });
    if (!pts.length) return;
    setTimeout(() => { if (!resMap) return; resMap.invalidateSize(); resMap.fitBounds(pts, { padding: [36, 36], maxZoom: 14 }); }, 40);
  }

  /* ---------- 이어서 운동할 곳 ---------- */
  function placesFor(sport, lat, lng, per) {
    const g = groupOf(sport); if (!g) return { g: null, list: [], alt: false };
    const take = test => {
      const all = X.places.filter(test).map(p => ({ ...p, dist: km(lat, lng, p.lat, p.lng) }))
        .filter(p => p.dist <= 10).sort((a, b) => (a.L - b.L) || (a.dist - b.dist));
      return [1, 2, 3].flatMap(L => all.filter(p => p.L === L).slice(0, per || 2));
    };
    let list = take(p => p.g.includes(g)), alt = false;
    /* 같은 종목 공간이 없으면 비슷하게 이어갈 수 있는 곳(스쿼시 → 실내 배드민턴장, 검도 → 실내 체육관) */
    if (!list.length && X.alt_why && X.alt_why[g]) { list = take(p => (p.a || []).includes(g)).map(p => ({ ...p, alt: true })); alt = list.length > 0; }
    return { g, list, alt };
  }
  /* 데이터에는 옛 이름이 남은 곳: 확인된 것만 (분당서현청소년수련관 → 서현유스센터, 2025.2.) */
  const RENAMED = { '분당서현청소년수련관': '서현유스센터' };
  X.places.forEach(p => { if (RENAMED[p.n]) { p.old = p.n; p.n = RENAMED[p.n]; } });
  const placeName = p => p.L === 1 && p.s && p.s !== p.n ? `${p.n} ${p.s}` : p.n;
  function placeRow(p, n, from) {
    const free = p.fee === '무료';
    const rows = [
      ['주소', p.ad ? esc(p.ad) : '주소 정보 없음'],
      p.old ? ['옛 이름', esc(p.old)] : null,
      p.L === 1 && p.s ? ['공간', esc(p.s)] : p.s ? ['시설 종류', esc(p.s)] : null,
      p.hr ? ['이용 시간', esc(p.hr)] : null,
      ['요금', p.fee ? esc(p.fee) : '시설에 확인'],
      p.how ? ['이용 방법', esc(p.how)] : null,
      p.tel ? ['전화', `<a href="tel:${esc(p.tel)}">${esc(p.tel)}</a>`] : null,
      ['거리', `${esc(from)}에서 ${travelLong(p.dist)}`],
    ].filter(Boolean);
    const mapLink = p.ap ? kakaoSearch(p.n) : kakaoMap(p.n, p.lat, p.lng);
    return `<li class="place l${p.L}" data-n="${n}">
      <button type="button" class="pl-row" aria-expanded="false">
        <span class="pl-no">${n}</span>
        <span class="pl-main"><b>${esc(p.n)}</b><small>${esc([p.L === 1 ? p.s : p.s, free ? '무료' : '', p.alt ? '비슷한 운동' : ''].filter(Boolean).join(' · '))}</small></span>
        <span class="pl-d">${travelShort(p.dist)}</span>${icon('down')}
      </button>
      <div class="pl-body" hidden>
        <dl>${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
        <div class="pl-acts">
          <a class="btn sm pri" href="${mapLink}" ${ext}>${icon('pin')}카카오맵에서 보기</a>
          ${p.ap ? '' : `<a class="btn sm" href="${kakaoTo(p.n, p.lat, p.lng)}" ${ext}>${icon('nav')}길찾기</a>`}
          ${p.url ? `<a class="btn sm" href="${esc(p.url)}" ${ext}>${icon('ext')}대관 안내</a>` : ''}
        </div>
        ${p.ap ? '<p class="pl-note">이 시설은 주소로 위치를 어림해서 지도 점이 조금 다를 수 있어요. 카카오맵은 이름으로 찾아 줘요.</p>' : ''}
      </div>
    </li>`;
  }
  /* 공간 목록 HTML (겹마다 제목) */
  function placesHtml(r, originName) {
    if (!r.g) return '<p class="lead">이 종목은 이어서 운동할 곳을 따로 찾지 않아요.</p>';
    if (!r.list.length) return `<p class="lead">출발점에서 10km 안에 <b>${esc(r.g)}</b>를 할 수 있는 곳을 찾지 못했어요. 센터의 자유이용·일일입장을 물어보세요.</p>`;
    let n = 0;
    const by = [1, 2, 3].map(L => {
      const ps = r.list.filter(p => p.L === L); if (!ps.length) return '';
      return `<div class="layer-h l${L}"><span class="dot l${L}"></span>${LAYER[L].name}<small>${LAYER[L].tip}</small></div>
        <ul class="places">${ps.map(p => placeRow(p, ++n, originName)).join('')}</ul>`;
    }).join('');
    return (r.alt ? `<div class="altnote">${icon('info')}<span>${esc(X.alt_why[r.g])}.</span></div>` : '')
      + `<p class="lead">수업 전에 먼저 해 보거나, <mark>수업 없는 날</mark>이나 강좌가 끝난 뒤에 <b>${esc(r.g)}</b>를 할 수 있는 곳이에요. ${esc(originName)}에서 10km 안, 가까운 순서예요.</p>`
      + `<div class="minimap"></div>` + by
      + '<p class="note">이용 시간·요금·예약 방법은 가기 전에 시설에 꼭 확인하세요.</p>';
  }
  /* 목록과 작은 지도를 서로 이어 줌: 줄을 누르면 지도 점이 커지고, 점을 누르면 그 줄이 열림 */
  function mountPlaces(root, r, o, center, openFirst) {
    const maps = [];
    const rows = [...root.querySelectorAll('.place')];
    const mapEl = root.querySelector('.minimap');
    let mm = null, openIdx = -1; const marks = [];
    if (mapEl && window.L && r.list.length) {
      mm = baseMap(mapEl); maps.push(mm);
      mm.setView([o.lat, o.lng], 13);
      const pts = [[o.lat, o.lng]];
      if (o.type !== 'center') L.marker([o.lat, o.lng], { icon: mkOrigin(), keyboard: false }).bindTooltip(esc(o.name), { direction: 'top', offset: [0, -10] }).addTo(mm);
      if (center) { L.marker([center.lat, center.lng], { icon: mkCenter(false), keyboard: false }).bindTooltip(esc(center.short) + ' 센터', { direction: 'top', offset: [0, -14] }).addTo(mm); pts.push([center.lat, center.lng]); }
      r.list.forEach((p, i) => {
        const m = L.marker([p.lat, p.lng], { icon: mkPlace(i + 1, p, false), riseOnHover: true }).bindTooltip(esc(placeName(p)), { direction: 'top', offset: [0, -12] }).addTo(mm);
        m.on('click', () => { toggle(i, true); rows[i].scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
        marks.push(m); pts.push([p.lat, p.lng]);
      });
      mm.fitBounds(pts, { padding: [26, 26], maxZoom: 15, animate: false });
      setTimeout(() => { if (!mm._container || !mm._loaded) return; mm.invalidateSize(); if (openIdx < 0) mm.fitBounds(pts, { padding: [26, 26], maxZoom: 15 }); }, 80);
    }
    function toggle(i, force) {
      rows.forEach((li, j) => {
        const open = j === i ? (force === true ? true : !li.classList.contains('open')) : false;
        li.classList.toggle('open', open);
        li.querySelector('.pl-body').hidden = !open;
        li.querySelector('.pl-row').setAttribute('aria-expanded', open);
        if (marks[j]) { marks[j].setIcon(mkPlace(j + 1, r.list[j], open)); if (open) marks[j].setZIndexOffset(500); else marks[j].setZIndexOffset(0); }
        if (open) openIdx = j;
        if (open && mm && mm._loaded) mm.panTo([r.list[j].lat, r.list[j].lng], { animate: true });
      });
    }
    rows.forEach((li, i) => li.querySelector('.pl-row').addEventListener('click', () => toggle(i)));
    if (openFirst != null && rows[openFirst]) toggle(openFirst, true);
    return maps;
  }

  /* ---------- 상세 창 ---------- */
  const sheet = $('#sheet'), sheetBody = $('#sheet-body');
  let sheetState = null, sheetMaps = [];
  function openSheet(c, opt) {
    opt = opt || {};
    sheetState = { c, tab: opt.tab || 'next', from: opt.from || document.activeElement, origin: opt.origin || state.origin, place: opt.place };
    sheet.hidden = false; document.body.classList.add('lock');
    renderSheet();
    setTimeout(() => sheet.querySelector('.sheet-panel').focus({ preventScroll: true }), 30);
  }
  function closeSheet() {
    sheetMaps.forEach(m => m.remove()); sheetMaps = [];
    sheet.hidden = true; document.body.classList.remove('lock');
    const f = sheetState && sheetState.from; sheetState = null;
    if (f && f.focus && document.body.contains(f)) f.focus();
  }
  sheet.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheetState) closeSheet(); });

  function renderSheet() {
    sheetMaps.forEach(m => m.remove()); sheetMaps = [];
    const { c, tab } = sheetState;
    const cen = CMAP[c.c], k = sportOf(c);
    /* 센터를 바로 골랐으면 이어서 운동할 곳은 그 강좌의 센터에서 잼 */
    const so = sheetState.origin;
    const o = so && so.type !== 'center' ? so : { name: cen.name, lat: cen.lat, lng: cen.lng, type: 'center' };
    const saved = J.courses.some(x => x.key === keyOf(c));
    const v = videoFor(c), ds = descFor(c);
    const sport = c.s + ' ' + c.n;
    const r = placesFor(sport, o.lat, o.lng, 3);
    let pane = '';
    if (tab === 'next') pane = placesHtml(r, o.name);
    else if (tab === 'about') {
      pane = (ds ? `<p class="desc">${esc(ds.t)}</p>${ds.u ? `<p class="desc-src"><a href="${esc(ds.u)}" ${ext}>센터 누리집에서 보기</a></p>` : ''}` : '<p class="lead">이 강좌에는 이어 둔 운동 설명이 없어요.</p>')
        + (v ? `<a class="video" href="${esc(v.u)}" ${ext}><span class="play">${icon('play')}</span><span><b>강습 영상 · ${esc(v.t)}</b><small>한국체육산업개발 온라인 강습 · 조회 ${won(v.v)}회</small></span></a>` : '');
    } else {
      pane = `<dl class="kv">
          <div><dt>센터</dt><dd>${esc(cen.name)}</dd></div>
          <div><dt>주소</dt><dd>${esc(cen.addr)}</dd></div>
          ${o.type === 'center' ? '' : `<div><dt>거리</dt><dd>${esc(o.name)}에서 ${travelLong(km(o.lat, o.lng, cen.lat, cen.lng))}</dd></div>`}
          <div><dt>전화</dt><dd><a href="tel:${esc(cen.tel)}" style="color:var(--accent-text);font-weight:600;text-decoration:none">${esc(cen.tel)}</a></dd></div>
          <div><dt>등록</dt><dd>${esc(cen.reg)}</dd></div>
          ${cen.voucher ? '<div><dt>이용권</dt><dd>스포츠강좌이용권 가맹 센터</dd></div>' : ''}
        </dl>
        <div class="pl-acts" style="margin-top:16px">
          <a class="btn sm pri" href="${kakaoMap(cen.name, cen.lat, cen.lng)}" ${ext}>${icon('pin')}카카오맵에서 보기</a>
          <a class="btn sm" href="${kakaoTo(cen.name, cen.lat, cen.lng)}" ${ext}>${icon('nav')}길찾기</a>
          <a class="btn sm" href="${esc(cen.url)}" ${ext}>${icon('ext')}센터 누리집</a>
        </div>`;
    }
    sheetBody.innerHTML = `
      <div class="sh-head">
        <span class="ic sc"${scStyle(k)}>${sportIcon(k)}</span>
        <div><p class="kicker">${esc(cen.name)}</p><h2 id="sh-title">${esc(titleOf(c))}</h2></div>
      </div>
      <div class="sh-tags">${tagsOf(c).join('')}${c.g ? `<span class="badge">${gradeName(c.g[0])}~${gradeName(c.g[1])}</span>` : ''}${c.cap ? `<span class="badge">정원 ${c.cap}명</span>` : ''}</div>
      <p class="sh-raw">센터 표기: ${esc(c.n)}</p>
      <div class="facts">
        <div class="fact"><span>${icon('calendar')}요일</span><b>${esc(daysText(c))}</b></div>
        <div class="fact"><span>${icon('clock')}시간</span><b class="num">${esc(timeText(c) || '확인')}</b></div>
        <div class="fact"><span>${icon('coin')}한 달</span>${c.p != null ? `<b class="num">${won(c.p)}원</b>` : '<b>센터에 확인</b>'}</div>
        <div class="fact hi"><span>${icon('flame')}첫 달</span>${c.p != null ? `<b class="num">${won(c.p + X.join_fee)}원</b><small>입회비 ${won(X.join_fee)}원 포함, 처음 한 번</small>` : '<b>센터에 확인</b>'}</div>
      </div>
      <div class="acts">
        <a class="btn pri" href="${APPLY_URL}" ${ext}>수강신청 ${icon('ext')}</a>
        <button type="button" class="btn ${saved ? 'on' : ''}" id="sh-save">${icon(saved ? 'check' : 'bookmarkPlus')}${saved ? '내 운동에 담았어요' : '내 운동에 담기'}</button>
      </div>
      <div class="seg" role="tablist" aria-label="자세히">
        <button type="button" role="tab" data-tab="next" class="${tab === 'next' ? 'on' : ''}" aria-selected="${tab === 'next'}">이어서 운동할 곳${r.list.length ? ` ${r.list.length}` : ''}</button>
        <button type="button" role="tab" data-tab="about" class="${tab === 'about' ? 'on' : ''}" aria-selected="${tab === 'about'}">어떤 운동?</button>
        <button type="button" role="tab" data-tab="center" class="${tab === 'center' ? 'on' : ''}" aria-selected="${tab === 'center'}">센터 위치</button>
      </div>
      <div class="pane">${pane}</div>`;
    sheetBody.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => { sheetState.tab = b.dataset.tab; sheetState.place = null; renderSheet(); }));
    $('#sh-save').addEventListener('click', () => {
      const key = keyOf(c);
      J.courses.some(x => x.key === key) ? removeCourse(key) : saveCourse(c, sheetState.origin);
      renderSheet(); render();
    });
    if (tab === 'next') sheetMaps = mountPlaces(sheetBody.querySelector('.pane'), r, o, cen, sheetState.place);
  }

  /* ---------- 센터 운영 ---------- */
  function renderOps() {
    const m = D.meta, bc = m.byCenter;
    const teen = Object.values(bc).reduce((n, x) => n + x.teen, 0);
    const after = Object.values(bc).reduce((n, x) => n + x.after, 0);
    const kpi = (v, t, hi) => `<div class="kpi ${hi ? 'hi' : ''}"><b class="num">${v}</b><span>${t}</span></div>`;
    const hours = Array.from({ length: 17 }, (_, i) => i + 6);
    const cards = CENTERS.map(c => {
      const x = bc[c.id];
      const mx = Math.max(1, ...hours.map(h => x.hours[h] || 0));
      const pop = (SGG[c.id] || []).map(g => `${g} ${won(m.pop[g])}명`).join(', ');
      const ratio = x.teen ? Math.round(x.after / x.teen * 100) : 0;
      return `<div class="ops-card">
        <h2>${icon('building')}${esc(c.name)}</h2>
        <div class="stat-row">
          <div><b class="num">${won(x.teen)}<small> / ${won(x.all)}</small></b><span>청소년 가능 / 전체</span></div>
          <div><b class="num">${won(x.teen_only)}</b><span>청소년 전용반</span></div>
          <div><b class="num">${ratio}%</b><span>방과후(15~19시)</span></div>
        </div>
        <div class="bars" aria-label="평일 시작 시각별 청소년 강좌 수">${hours.map((h, i) => `<div class="${h >= 15 && h < 19 ? 'after' : ''}" style="height:${(x.hours[h] || 0) / mx * 100}%;--i:${i}" title="${h}시 ${x.hours[h] || 0}개"></div>`).join('')}</div>
        <div class="bar-axis">${hours.map(h => `<span>${h % 3 === 0 ? h + '시' : ''}</span>`).join('')}</div>
        <p class="legend"><i></i>방과후 시간대 · 막대는 평일 시작 시각별 청소년 강좌 수</p>
        <p class="note">반경 3km 학교 ${x.schools3}곳 · 청소년 운동공간 ${x.spaces3}곳 · 9~24세 인구 ${pop}${x.unknown ? ` · <b style="color:var(--warn)">수강대상 미표기 ${won(x.unknown)}개</b>` : ''}</p>
      </div>`;
    }).join('');
    $('#ops').innerHTML = `
      <div class="kpis">
        ${kpi(won(m.counts.courses_current), '2026년 12월 운영 강좌')}
        ${kpi(won(teen) + `<small>${Math.round(teen / m.counts.courses_current * 100)}%</small>`, '청소년이 들을 수 있는 강좌', true)}
        ${kpi(won(after), '평일 방과후 청소년 강좌')}
        ${kpi(won(m.counts.schools), '센터 10km 안 초·중·고')}
      </div>
      <div class="ops-grid">${cards}</div>
      <div class="box dq">
        <h3>${icon('info')}공개 데이터 보완 제안</h3>
        <ul>
          <li>올림픽공원스포츠센터 강좌 ${won(bc.olpark.unknown)}개의 <b>수강대상</b> 칸이 비어 있어 청소년 강좌로 안내할 수 없어요.</li>
          <li>일산스포츠센터 파일의 <b>시작월</b> 값이 실제 기간과 달라요(예: 2024년 12월 강좌가 ‘2026-12-24’). 시작종료일자로 보정했어요.</li>
          <li>분당스포츠센터 파일에 100만 원이 넘는 <b>금액</b>(학교단체 생존수영 단체 계약 등)이 있어 ‘금액 확인’으로 표시했어요.</li>
          <li>지난 방학특강 ${won(m.excluded['지난 방학특강'] || 0)}개가 운영 기간 ‘9999-12-31’로 남아 있어 뺐어요.</li>
          <li>강좌별 <b>잔여석</b>이 공개되면 빈자리 알림까지 만들 수 있어요.</li>
        </ul>
      </div>`;
  }

  /* ---------- 데이터 ---------- */
  function renderAbout() {
    const m = D.meta;
    const use = {
      '15101610': '수영장 강좌 시간·요일·대상·금액', '15110953': '올림픽공원스포츠센터 강좌', '15114776': '일산 강좌', '15118652': '분당 강좌(출생연도로 학년 계산)',
      '15147992': '‘어떤 운동?’ 설명', '15119388': '강습 영상 연결',
      '15171648': '이어서 운동할 곳: 같은 종목 청소년 공간', '15021148': '학교 찾기·거리 계산(977곳), 동네 위치 어림(' + X.dongs.length + '곳)', pop: '센터 주변 9~24세 인구(센터 운영 화면)',
    };
    const clean = s => String(s || '').replace(/\s*—\s*/g, ', ');
    $('#about').innerHTML = `
      <p style="margin:0 0 16px;color:var(--muted)">한국체육산업개발 공공데이터 <b style="color:var(--text)">6종</b>을 중심으로 청소년·체육시설·교육·인구 데이터를 이어 붙였어요. 기준: ${esc(m.month)} 운영 강좌, ${esc(m.built)} 내려받기.</p>
      <div class="tablewrap"><table class="src">
        <thead><tr><th>제공기관</th><th>데이터</th><th>쓰는 곳</th></tr></thead>
        <tbody>${m.sources.filter(s => s.id !== '15098997').concat(X.sources || []).map(s => `<tr><td>${esc(s.org)}</td><td>${s.id ? `<a href="https://www.data.go.kr/data/${s.id}/fileData.do" ${ext}>${esc(clean(s.name))}</a><br><small>data.go.kr ${s.id}</small>` : `${esc(clean(s.name))}<br><small>주민등록 인구통계</small>`}</td><td>${esc(clean(s.use || use[s.id || 'pop'] || ''))}</td></tr>`).join('')}</tbody>
      </table></div>
      <div class="box" style="margin-top:16px">
        <h3>${icon('route')}처리 방법</h3>
        <ul class="about-list">
          <li>강좌 4종 ${won(m.counts.courses_all)}행을 같은 형식으로 맞추고, 2026년 12월에 운영 중인 강좌 ${won(m.counts.courses_current)}개를 골랐어요.</li>
          <li>강습반·수강대상과 강좌명 속 출생연도(예: ‘19년~11년생’)로 들을 수 있는 학년을 계산했어요. 성인·유아 대상 ${won(m.excluded['성인·유아 대상'] || 0)}개는 뺐어요.</li>
          <li>평일 15~19시 시작은 ‘방과후’, 19~21시는 ‘저녁’, 토·일이 들어가면 ‘주말’로 나눴어요.</li>
          <li>거리는 출발점(학교·동네)과 센터 사이 직선거리예요. 1.3km 이하만 걷는 시간을 어림했어요. 동네 위치는 그 동에 있는 학교들의 위치 평균이에요.</li>
          <li>이어서 운동할 곳은 청소년 공간 ${won(X.counts.L1 || 0)}곳, 공공체육시설 ${won(X.counts.L2 || 0)}곳, 빌려 쓰는 공간 ${won(X.counts.L3 || 0)}곳에서 출발점 10km 안을 찾아요. 공간 이름·소개·장비·시설 종류에 적힌 종목으로 짝을 지었어요.</li>
          <li>장소의 ‘카카오맵에서 보기’와 ‘길찾기’는 카카오맵 링크로 열려요. 지도 API를 부르지 않아 비용이 들지 않아요.</li>
          <li>‘내 운동’과 연습 약속은 이 기기(브라우저)에만 저장돼요. 시설 예약이나 출석 기록과는 관계없어요.</li>
          <li>모든 계산은 브라우저 안에서 하고, 학생 개인정보는 저장하거나 보내지 않아요.</li>
        </ul>
      </div>`;
  }

  /* ---------- 공유 주소: #dong=서현동&grade=7&slot=방과후&budget=105000&cat=라켓&view=my&sheet=1 ---------- */
  function fromHash() {
    const h = new URLSearchParams(decodeURIComponent(location.hash.slice(1)).replace(/^\?/, ''));
    if (![...h.keys()].length) return {};
    if (h.get('grade')) { state.grade = +h.get('grade'); $('#grade').value = h.get('grade'); }
    if (h.has('budget')) { state.budget = +h.get('budget'); $('#budget').value = h.get('budget'); }
    if (h.has('slot')) { state.slot = h.get('slot'); $('#slot').value = state.slot; }
    if (h.get('cat')) {
      h.get('cat').split(',').forEach(v => {
        v = v.trim();
        if (LEGACY[v]) LEGACY[v].forEach(k => state.sports.add(k));
        else if (SP[v]) state.sports.add(v);
        else { const s = SPORTS.find(x => x.n === v || x.n.split('·').includes(v)); if (s) state.sports.add(s.k); }
      });
    }
    const sc = h.get('school') && D.schools.find(s => s.n === h.get('school'));
    const ce = h.get('center') && CMAP[h.get('center')];
    if (sc) { input.value = sc.n; state.origin = { type: 'school', name: sc.n, lat: sc.lat, lng: sc.lng, sub: sc.a }; }
    else if (ce) state.origin = centerOrigin(ce);
    const dn = h.get('dong') && X.dongs.find(d => d.n === h.get('dong'));
    if (!sc && dn) { input.value = dn.n; state.origin = { type: 'dong', name: dn.n, lat: dn.lat, lng: dn.lng, sub: dn.a }; }
    return { view: h.get('view'), demo: h.get('demo'), stage: h.get('stage'), sheet: h.get('sheet'), tab: h.get('tab'), place: h.get('place') };
  }

  /* ---------- 내 운동 (이 기기에만 저장) ---------- */
  const STORE = 'olpark.journey.v1';
  let J = { courses: [], plans: [] };
  try { const s = JSON.parse(localStorage.getItem(STORE) || 'null'); if (s && s.courses && s.plans) J = s; } catch (e) { /* 저장소를 못 쓰면 화면에서만 유지 */ }
  function persist() { try { localStorage.setItem(STORE, JSON.stringify(J)); } catch (e) { /* 무시 */ } badge(); }
  function badge() { const b = $('#my-count'); if (b) b.textContent = J.courses.length ? String(J.courses.length) : ''; }
  function saveCourse(c, o) {
    J.courses.push({ key: keyOf(c), c: c.c, n: c.n, s: c.s, t: c.t, d: c.d, p: c.p, stage: '전',
      o: o && o.type !== 'center' ? { name: o.name, lat: o.lat, lng: o.lng } : null });
    persist();
  }
  /* 시연용 예시: 분당 청소년 탁구(화·목) + 서현동 출발 + 다음 토요일 15시 연습 약속 */
  function seedDemo(stage) {
    const c = D.courses.find(x => x.c === 'bundang' && x.n.includes('청소년 탁구') && x.d.join('') === '화목');
    const dn = X.dongs.find(d => d.n === '서현동');
    if (!c || !dn) return;
    if (!J.courses.some(x => x.key === keyOf(c))) {
      saveCourse(c, { name: dn.n, lat: dn.lat, lng: dn.lng, type: 'dong' });
      const pl = placesFor(c.s + ' ' + c.n, dn.lat, dn.lng, 3).list[0];
      const sat = nextDates(['토'], 1)[0];
      if (pl && sat) J.plans.push({ id: 'demo1', key: keyOf(c), date: ymd(sat), time: '15:00', place: placeName(pl), lat: pl.lat, lng: pl.lng, pn: pl.n, ap: pl.ap || 0 });
    }
    const jc = J.courses.find(x => x.key === keyOf(c));
    if (stage && jc) jc.stage = stage;
    persist();
  }
  function removeCourse(key) { J.courses = J.courses.filter(x => x.key !== key); J.plans = J.plans.filter(x => x.key !== key); persist(); }
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  function nextDates(dayNames, n) {
    const out = [], d = new Date(); d.setHours(0, 0, 0, 0);
    for (let i = 1; i <= 35 && out.length < n; i++) {
      const x = new Date(d); x.setDate(d.getDate() + i);
      if (dayNames.includes(DAYS[(x.getDay() + 6) % 7])) out.push(x);
    }
    return out;
  }
  const dayOf = s => DAYS[(new Date(s + 'T00:00:00').getDay() + 6) % 7];
  const dateLabel = s => { const d = new Date(s + 'T00:00:00'); return `${d.getMonth() + 1}월 ${d.getDate()}일 (${DAYS[(d.getDay() + 6) % 7]})`; };

  let myMaps = [];
  function renderMy() {
    const M = $('#my'); if (!M) return;
    myMaps.forEach(m => m.remove()); myMaps = [];
    if (!J.courses.length) {
      M.innerHTML = `<div class="my-empty"><span class="ic">${icon('bookmark')}</span><h2>아직 담은 강좌가 없어요</h2>
        <p>‘강좌 찾기’에서 강좌를 눌러 <b>내 운동에 담기</b>를 누르면 여기에 모여요.</p>
        <button type="button" class="btn pri" id="demo-journey">${icon('play')}예시로 보기 · 서현동 중학생의 청소년 탁구</button></div>`;
      $('#demo-journey').addEventListener('click', () => { seedDemo(); renderMy(); render(); });
      return;
    }
    const today = ymd(new Date());
    M.innerHTML = J.courses.map((jc, ji) => {
      const cen = CMAP[jc.c], o = jc.o || { name: cen.name, lat: cen.lat, lng: cen.lng, type: 'center' };
      const sport = jc.s + ' ' + jc.n;
      const r = placesFor(sport, o.lat, o.lng, 3);
      const k = sportOf({ s: jc.s, n: jc.n });
      const plans = J.plans.filter(p => p.key === jc.key).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
      const planDays = new Set(plans.filter(p => p.date >= today).map(p => dayOf(p.date)));
      const free = DAYS.filter(d => !jc.d.includes(d));
      const sug = nextDates(free.includes('토') ? ['토'] : free.slice(0, 1), 3);
      const si = { 전: 0, 중: 1, 후: 2 }[jc.stage] || 0;
      const stage = `<div class="stage" role="tablist" aria-label="단계"><span class="fill" style="width:${si * 33.4}%"></span>${['전', '중', '후'].map((s, i) => `<button type="button" role="tab" class="${i < si ? 'done' : ''} ${i === si ? 'on' : ''}" data-stage="${s}" data-key="${esc(jc.key)}" aria-selected="${i === si}"><i>${i < si ? icon('check') : i + 1}</i>${{ 전: '수강 전', 중: '수강 중', 후: '수료 후' }[s]}</button>`).join('')}</div>`;
      const title = titleOf({ s: jc.s, n: jc.n });
      const planForm = r.list.length ? `
        <div class="planform" data-key="${esc(jc.key)}">
          <label>연습할 곳<select class="pf-place">${r.list.map((p, i) => `<option value="${i}">${esc(placeName(p))} · ${LAYER[p.L].name} · ${travelShort(p.dist)}</option>`).join('')}</select></label>
          <div class="pf-row"><label>날짜<input type="date" class="pf-date" value="${sug[0] ? ymd(sug[0]) : ''}"></label>
          <label>시간<select class="pf-time">${[10, 11, 13, 14, 15, 16, 17, 18, 19].map(h => `<option ${h === 15 ? 'selected' : ''}>${h}:00</option>`).join('')}</select></label></div>
          <div class="chips">${sug.map(d => `<button type="button" class="chip pf-sug" data-d="${ymd(d)}">${d.getMonth() + 1}/${d.getDate()} (${DAYS[(d.getDay() + 6) % 7]})</button>`).join('')}</div>
          <button type="button" class="btn pri pf-save">${icon('calendar')}연습 약속 저장</button>
          <p class="note" style="margin:0">내 계획을 적어 두는 칸이에요. 시설 예약은 따로 해야 해요.</p>
        </div>` : `<p class="note">10km 안에 같은 종목 운동할 곳이 없어 약속 장소를 고를 수 없어요. 센터의 자유이용·일일입장을 물어보세요.</p>`;
      const planList = plans.length ? `<ul class="plans">${plans.map(p => {
        const link = p.lat && !p.ap ? kakaoMap(p.pn || p.place, p.lat, p.lng) : kakaoSearch(p.pn || p.place);
        return `<li><span class="ic">${icon('calendar')}</span><div><b>${esc(dateLabel(p.date))} ${esc(p.time)}</b><small>${esc(p.place)}<a href="${link}" ${ext}>카카오맵</a></small></div><button type="button" class="del" data-del="${esc(p.id)}">지우기</button></li>`;
      }).join('')}</ul>` : '';
      let body = '';
      if (jc.stage === '전' || !jc.stage) {
        body = `<h3>먼저 가볍게 해 보기</h3><div class="pane" data-ji="${ji}">${placesHtml(r, o.name)}</div>
          <h3>등록한다면</h3><p class="cost">${jc.p != null ? `한 달 ${won(jc.p)}원 + 입회비 ${won(X.join_fee)}원 = <b>첫 달 ${won(jc.p + X.join_fee)}원</b>` : '금액은 센터에서 확인하세요'}<small>운동복·용품은 따로예요. 입회비는 처음 등록할 때 한 번 내요.</small></p>
          <div class="pl-acts"><a class="btn sm pri" href="${APPLY_URL}" ${ext}>${icon('ext')}온라인 수강신청</a><span class="note" style="margin:0;align-self:center">${esc(cen.reg)}</span></div>`;
      } else if (jc.stage === '중') {
        body = `<h3>이번 주 ${esc(r.g || jc.s)}</h3>
          <div class="week">${DAYS.map(d => { const st = esc(String(jc.t).split(/[-~]/)[0]); const les = jc.d.includes(d), pl = !les && planDays.has(d); return `<div class="${les ? 'les' : pl ? 'pl' : ''}"><b>${d}</b><small class="lg">${les ? st + ' 강습' : pl ? '연습 약속' : '쉬는 날'}</small><small class="sm">${les ? st : pl ? '연습' : '·'}</small></div>`; }).join('')}</div>
          <h3>수업 없는 날, 한 번 더</h3>${planList}${planForm}`;
      } else {
        body = `<h3>강좌가 끝나도 ${esc(r.g || jc.s)}</h3>
          <p class="note" style="margin:-4px 0 12px">다음 달 강좌를 쉬는 동안에도 저장한 약속은 그대로 있어요. 다음 약속을 더해 보세요.</p>${planList}${planForm}
          <p class="note"><button type="button" class="linkbtn" data-again="${esc(jc.key)}">다시 배우고 싶을 때: 같은 종목 강좌 보기</button></p>`;
      }
      return `<div class="jcard">
        <div class="jhead"><span class="ic sc"${scStyle(k)}>${sportIcon(k)}</span><div><h2>${esc(title)}</h2><p>${esc(cen.name)} · ${esc(daysText({ d: jc.d, o: [] }))} ${esc(String(jc.t).replace('-', '~'))} · ${jc.p != null ? '한 달 ' + won(jc.p) + '원' : '금액 확인'}${jc.o ? ' · 출발점 ' + esc(jc.o.name) : ''}</p></div>
          <button type="button" class="linkbtn rm" data-rm="${esc(jc.key)}">빼기</button></div>
        ${stage}
        <div class="jbody">${body}</div>
      </div>`;
    }).join('') + `<p class="note">이 화면의 내용은 이 기기(브라우저)에만 저장돼요. 회원가입이 없고 서버로 보내지 않아요.</p>`;

    M.querySelectorAll('.pane[data-ji]').forEach(el => {
      const jc = J.courses[+el.dataset.ji], cen = CMAP[jc.c];
      const o = jc.o || { name: cen.short + ' 센터', lat: cen.lat, lng: cen.lng };
      myMaps = myMaps.concat(mountPlaces(el, placesFor(jc.s + ' ' + jc.n, o.lat, o.lng, 3), o, cen, null));
    });
    M.querySelectorAll('[data-stage]').forEach(b => b.addEventListener('click', () => { const jc = J.courses.find(x => x.key === b.dataset.key); if (jc) { jc.stage = b.dataset.stage; persist(); renderMy(); } }));
    M.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', () => { removeCourse(b.dataset.rm); renderMy(); render(); }));
    M.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => { J.plans = J.plans.filter(p => p.id !== b.dataset.del); persist(); renderMy(); }));
    M.querySelectorAll('.pf-sug').forEach(b => b.addEventListener('click', () => {
      const f = b.closest('.planform'); f.querySelector('.pf-date').value = b.dataset.d;
      f.querySelectorAll('.pf-sug').forEach(x => x.classList.toggle('on', x === b));
    }));
    M.querySelectorAll('.pf-save').forEach(b => b.addEventListener('click', () => {
      const f = b.closest('.planform'), jc = J.courses.find(x => x.key === f.dataset.key); if (!jc) return;
      const date = f.querySelector('.pf-date').value; if (!date) { f.querySelector('.pf-date').focus(); return; }
      const cen = CMAP[jc.c], o = jc.o || { lat: cen.lat, lng: cen.lng };
      const pl = placesFor(jc.s + ' ' + jc.n, o.lat, o.lng, 3).list[+f.querySelector('.pf-place').value];
      J.plans.push({ id: String(Date.now()) + Math.random().toString(36).slice(2, 6), key: jc.key, date, time: f.querySelector('.pf-time').value,
        place: placeName(pl), pn: pl.n, lat: pl.lat, lng: pl.lng, ap: pl.ap || 0 });
      persist(); renderMy();
    }));
    M.querySelectorAll('[data-again]').forEach(b => b.addEventListener('click', () => {
      const jc = J.courses.find(x => x.key === b.dataset.again); if (!jc) return;
      const k = sportOf({ s: jc.s, n: jc.n });
      state.sports = new Set(k ? [k] : []); state.slot = ''; $('#slot').value = '';
      if (!state.origin && jc.o) state.origin = { type: 'dong', name: jc.o.name, lat: jc.o.lat, lng: jc.o.lng, sub: '' };
      showView('find'); render();
      setTimeout(() => $('#pick').scrollIntoView({ behavior: 'smooth' }), 80);
    }));
  }

  /* ---------- 시작 ---------- */
  const [yy, mm] = D.meta.month.split('-');
  $('#kicker-month').textContent = `한국체육산업개발 스포츠센터 4곳 · ${yy}년 ${+mm}월 강좌`;
  const H = fromHash();
  if (H.demo) seedDemo({ 전: '전', 중: '중', 후: '후' }[H.stage] || null);
  badge(); render(); renderOps(); renderAbout();
  if (H.view && document.querySelector(`.tab[data-view="${H.view}"]`)) showView(H.view);
  if (H.sheet && state.origin) {
    const first = document.querySelector('#result .ccard');
    if (first) openSheet(D.courses[+first.dataset.i], { tab: ['next', 'about', 'center'].includes(H.tab) ? H.tab : 'next', place: H.place ? +H.place - 1 : null });
  }
})();
