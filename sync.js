/* 기기 간 동기화 (2026-12-07 사장님: "모바일, 내 브라우저 다 동기화할 수 있어?")
 * - 서버: https://etude-sync.vercel.app (비공개 Vercel Blob). 키는 사장님 링크의 #k=<키> 로 한 번 열면 이 브라우저에 저장.
 * - 기록(S): 열 때·앱으로 돌아올 때 당겨와 합치고, 저장할 때마다 3초 뒤 올림. 합치는 규칙은 서버 api/state.js 와 같음.
 *   곡별로 마지막 연습(last)이 더 최근인 기록이 이김 + 테스트 기록은 합침 + 최고 템포는 큰 값, 날짜별 연습 시간은 큰 값.
 * - 기기마다 다른 값(박자 보정, 악보 크기)은 올리지 않음.
 * - 악보: 서버 묶음(교재 1~100, 곡 모음)이 바뀌면 자동으로 받아 이 기기 IndexedDB 에 넣음. 파일 가져오기 필요 없음.
 * index.html 에 필요한 것: save() 끝에서 window.__epSaved?.() 호출, 이 파일을 메인 스크립트 뒤에 로드.
 */
(function () {
  'use strict';
  const API = 'https://etude-sync.vercel.app';
  const LK = 'ep.sync.key', VK = 'ep.sync.sheets', AK = 'ep.sync.at';
  const LOCAL_ONLY = ['calib', 'calibDone', 'migrated', 'cur', 'lesson', 'tab'];
  const m = /[#&?]k=([A-Za-z0-9_-]{16,})/.exec(location.hash + '&' + location.search);
  if (m) localStorage.setItem(LK, m[1]);
  const key = () => localStorage.getItem(LK);

  function mergeState(a, b) { // api/state.js 와 같은 규칙
    if (!a || typeof a !== 'object') return b || {};
    if (!b || typeof b !== 'object') return a;
    const out = { ...a, ...b };
    const songs = { ...(a.songs || {}) };
    for (const [id, s] of Object.entries(b.songs || {})) {
      const p = songs[id];
      if (!p) { songs[id] = s; continue; }
      const newer = (s.last || 0) >= (p.last || 0) ? s : p, older = newer === s ? p : s;
      const x = { ...older, ...newer };
      const seen = new Set();
      x.tests = [...(p.tests || []), ...(s.tests || [])].filter(t => { const k = t && t.t; if (seen.has(k)) return false; seen.add(k); return true; }).sort((u, v) => (u.t || 0) - (v.t || 0));
      x.best = Math.max(p.best || 0, s.best || 0);
      x.runs = Math.max(p.runs || 0, s.runs || 0);
      songs[id] = x;
    }
    out.songs = songs;
    out.order = [...new Set([...(a.order || []), ...(b.order || [])])].filter(id => songs[id]);
    const days = { ...(a.days || {}) };
    for (const [d, v] of Object.entries(b.days || {})) { const p = days[d]; days[d] = !p ? v : ((v?.sec || 0) >= (p?.sec || 0) ? { ...p, ...v } : { ...v, ...p }); }
    out.days = days;
    if (a.pr || b.pr) {
      const pa = a.pr || {}, pb = b.pr || {};
      const log = { ...(pa.log || {}) };
      for (const [d, v] of Object.entries(pb.log || {})) log[d] = log[d] && typeof log[d] === 'object' && typeof v === 'object' ? { ...log[d], ...v } : v;
      out.pr = { ...pa, ...pb, log };
    }
    return out;
  }
  function outgoing() {
    const o = JSON.parse(JSON.stringify(S));
    for (const k of LOCAL_ONLY) delete o[k];
    if (o.opts) delete o.opts.zoom;
    if (o.songs) delete o.songs['builtin:scale'];
    if (o.order) o.order = o.order.filter(id => id !== 'builtin:scale');
    return o;
  }
  function absorb(remote) {
    if (!remote) return;
    const keep = {}; for (const k of LOCAL_ONLY) if (k in S) keep[k] = S[k];
    const zoom = S.opts?.zoom;
    const merged = mergeState(outgoing(), remote);
    for (const k of Object.keys(S)) if (!(k in merged) && !LOCAL_ONLY.includes(k)) delete S[k];
    Object.assign(S, merged, keep);
    if (S.opts && zoom != null) S.opts.zoom = zoom;
    if (!S.songs['builtin:scale']) S.order = S.order.filter(id => id !== 'builtin:scale');
  }

  let busy = false, timer = null, status = '', inPull = false;
  function setStatus(t) {
    status = t;
    let el = document.getElementById('syncTxt');
    if (!el) {
      const card = document.getElementById('calBtn')?.closest('.card');
      if (!card) return;
      const row = document.createElement('div'); row.className = 'row'; row.style.marginTop = '8px';
      row.innerHTML = '<button id="syncBtn">지금 동기화</button><span class="mute" id="syncTxt"></span>';
      card.appendChild(row);
      row.querySelector('#syncBtn').onclick = () => pull(true);
      el = document.getElementById('syncTxt');
    }
    el.textContent = t;
  }
  const hhmm = d => d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
  async function call(path, opt = {}) {
    const r = await fetch(API + path, { ...opt, headers: { 'x-sync-key': key(), ...(opt.body ? { 'content-type': 'application/json' } : {}) } });
    if (r.status === 401) throw new Error('키가 맞지 않아요');
    if (!r.ok) throw new Error('서버 ' + r.status);
    return r.json();
  }
  async function push(keepalive) {
    if (!key()) return;
    clearTimeout(timer); timer = null;
    try {
      const body = JSON.stringify({ state: outgoing() });
      if (keepalive && body.length < 60000) { fetch(API + '/api/state', { method: 'POST', keepalive: true, headers: { 'x-sync-key': key(), 'content-type': 'application/json' }, body }); return; }
      const r = await call('/api/state', { method: 'POST', body });
      inPull = true; absorb(r.state); save(); inPull = false;
      localStorage.setItem(AK, Date.now()); setStatus('동기화됨 ' + hhmm(new Date()));
    } catch (e) { inPull = false; setStatus('동기화 못 함: ' + e.message); }
  }
  async function sheets() {
    const idx = await call('/api/sheets');
    const have = JSON.parse(localStorage.getItem(VK) || '{}');
    let n = 0;
    for (const p of idx.packs || []) {
      if (have[p.name] === p.ver) continue;
      setStatus(`악보 받는 중: ${p.title} (${p.count}곡)`);
      const pack = await call('/api/sheets?name=' + encodeURIComponent(p.name));
      const list = pack.pieces.map((x, i) => ({ id: (pack.prefix || 'pk:') + x.id, title: x.title, lesson: x.lesson ?? null, ord: x.ord ?? i, xml: x.xml, conf: x.confidence, page: x.page }));
      await addPieces(list); n += list.length;
      have[p.name] = p.ver; localStorage.setItem(VK, JSON.stringify(have));
    }
    if (n && S.songs['builtin:scale'] && S.order.length > 1) { S.order = S.order.filter(x => x !== 'builtin:scale'); delete S.songs['builtin:scale']; if (S.cur === 'builtin:scale') S.cur = S.order[0]; }
    return n;
  }
  async function pull(manual) {
    if (!key()) { setStatus('이 브라우저는 아직 연결 안 됨. 사장님 동기화 링크로 한 번 열어 주세요.'); return; }
    if (busy) return; busy = true;
    try {
      setStatus('동기화 중…');
      const r = await call('/api/state');
      inPull = true; absorb(r.state); save(); inPull = false;
      const n = await sheets();
      await push();
      setStatus('동기화됨 ' + hhmm(new Date()) + (n ? ` · 악보 ${n}곡 받음` : ''));
      if (!document.getElementById('home').classList.contains('hide')) renderHome();
    } catch (e) { inPull = false; setStatus('동기화 못 함: ' + e.message + (manual ? '' : ' (기록은 이 기기에 그대로 있어요)')); }
    busy = false;
  }
  window.__epSaved = () => { if (inPull || !key()) return; clearTimeout(timer); timer = setTimeout(() => push(), 3000); };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { if (timer) push(true); }
    else if (Date.now() - (+localStorage.getItem(AK) || 0) > 60000) pull();
  });
  window.__epSync = { pull, push, mergeState, outgoing, get status() { return status; } };
  setTimeout(() => pull(), 300);
})();
