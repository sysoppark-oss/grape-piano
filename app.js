/* 포도알 피아노 · 화면 */
{
const T = window.T, A = window.A, $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const same = (a, b) => { const x = new Set(a), y = new Set(b); return x.size === y.size && [...x].every(v => y.has(v)); };
const pcOf = m => m % 12;

/* ---------- 상태와 저장 ---------- */
const KEY = 'podoal-piano-1';
const UI0 = { tab: 'chord', root: { l: 0, a: 0 }, q: 'maj', inv: 0, find: false, names: 'abc', les: null, step: 0, qt: 'build', ql: 1, key: { n: { l: 4, a: 0 }, mode: 'M' }, prog: 'hymn', song: '', songKey: null, sid: null, src: 'pre', edit: null, drafts: {}, moved: false, wide: false, size: 'm', teach: false, rate: 1, pat: 'two', bpm: 76, click: false, mel: true, comp: {} };
const P0 = { les: {}, grapes: 0, days: {}, weak: {}, best: {}, ts: 0 };
let U = { ...UI0 }, P = structuredClone(P0);
const PAT0 = ['one', 'four', 'two', 'roll', 'waltz', 'flow'], Songs = window.Songs;
const okNote = n => n && Number.isInteger(n.l) && n.l >= 0 && n.l < 7 && Math.abs(n.a) <= 1;
function adopt(d) {
  if (!d) return;
  const u = d.ui || {}; U = { ...UI0, ...u };
  if (!okNote(U.root)) U.root = UI0.root; if (!T.Q[U.q]) U.q = 'maj'; if (!okNote(U.key?.n)) U.key = UI0.key;
  U.inv = Math.min(U.inv | 0, T.invMax(U.q) - 1);
  if (!U.drafts || typeof U.drafts !== 'object') U.drafts = {}; if (!U.comp || typeof U.comp !== 'object') U.comp = {}; if (!u.src && u.prog === 'mine') U.src = 'mine';
  if (!PAT0.includes(U.pat)) U.pat = 'two';
  if (d.p) P = merge(P0, d.p);
  // 첫 판에서 적어 둔 곡은 저장한 곡으로 옮긴다. 번호를 내용에서 만들어 두 번 옮겨지지 않는다
  if (!U.moved && U.song && okNote(U.songKey?.n)) {
    let h = 7; for (const ch of U.song) h = (h * 31 + ch.codePointAt(0)) >>> 0; const id = 'first-' + h.toString(36);
    if (!Songs.get(id)) Songs.put({ id, title: '내 곡 1', text: U.song, srcKey: U.songKey, key: U.prog === 'mine' ? U.key : U.songKey, pat: U.pat, bpm: U.bpm });
    if (U.prog === 'mine') U.sid = id;
  }
  U.moved = true;
}
const maxObj = (a = {}, b = {}) => { const o = { ...a }; for (const k in b) o[k] = Math.max(o[k] || 0, +b[k] || 0); return o; };
const minObj = (a = {}, b = {}) => { const o = { ...a }; for (const k in b) if (+b[k] > 0) o[k] = Math.min(o[k] || Infinity, +b[k]); return o; };
const merge = (a, b) => ({ best: minObj(a.best, b.best), les: maxObj(a.les, b.les), days: maxObj(a.days, b.days), grapes: Math.max(a.grapes || 0, +b.grapes || 0), weak: { ...((b.ts || 0) >= (a.ts || 0) ? b.weak : a.weak) }, ts: Math.max(a.ts || 0, b.ts || 0) });
try { adopt(JSON.parse(localStorage.getItem(KEY))); } catch {}
let cloud = null, cloudT = 0;
function save(progress) {
  if (progress) P.ts = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify({ ui: U, p: P })); } catch {}
  if (progress && cloud) { clearTimeout(cloudT); cloudT = setTimeout(() => cloud.set(structuredClone(P)).catch(() => {}), 1500); }
}
// 진도는 휴대폰과 컴퓨터에서 이어지도록 본인만 보는 자리에 함께 둔다. 안 되면 이 기기에만 남는다.
(async () => {
  try {
    const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]); const id = db && user ? await user.id() : null; if (!id) return Songs.connect(null);
    const doc = db.doc(`data/users/${id}/progress`); Songs.connect(doc); const s = await doc.get();
    if (s.metadata?.fromCache) return;
    if (s.exists) { const before = JSON.stringify(P); P = merge(P, s.data()); if (JSON.stringify(P) !== before) { save(false); drawTop(); if (U.tab === 'learn' && !U.les) render(); } }
    cloud = doc; if (P.ts) save(true);
  } catch {}
})();

/* ---------- 소리 켜짐 표시 ---------- */
A.onload = () => { const e = $('#load'); if (e) e.textContent = loadText(); };
const loadText = () => A.count >= A.total ? (A.failed ? (A.ready ? '' : '피아노 녹음을 받지 못해 간단한 소리로 내고 있어요.') : '') : `피아노 소리 받는 중 ${A.count}/${A.total}`;
const say = t => { $('#live').textContent = ''; setTimeout(() => $('#live').textContent = t, 30); };

/* ---------- 도수 표시: 색과 모양을 함께 쓴다 ---------- */
const SHAPE = { r1: '<circle cx="16" cy="16" r="14"/>', r3: '<path d="M16 2 31 29H1z"/>', r5: '<rect x="3" y="3" width="26" height="26" rx="4"/>', r7: '<path d="M16 0 32 16 16 32 0 16z"/>', rx: '<path d="M16 1 31 12.5 25.5 30H6.5L1 12.5z"/>' };
const mark = (role, label, size) => `<svg viewBox="-1 -1 34 34" width="${size}" height="${size}" style="fill:var(--${role});stroke:#fff;stroke-width:1.5">${SHAPE[role]}${label ? `<text x="16" y="${role === 'r3' ? 21 : 17}" text-anchor="middle" dominant-baseline="central" style="fill:#fff;stroke:none;font:700 ${label.length > 2 ? 11 : label.length > 1 ? 13 : role === 'r3' ? 15 : 17}px 'IBM Plex Sans KR',sans-serif">${label}</text>` : ''}</svg>`;
let NAMES = null; // 강의가 도레미로 적으라고 하면 여기에 둔다
const nm = n => T.name(n, NAMES || U.names);

/* ---------- 건반 ---------- */
// 화면을 돌려 그린 때에도 요소 안의 좌표를 얻는다
const local = (el, e) => { const r = el.getBoundingClientRect(); return document.body.classList.contains('rot') ? [e.clientY - r.top, r.right - e.clientX] : [e.clientX - r.left, e.clientY - r.top]; };
const BLACK = [1, 3, 6, 8, 10], isB = m => BLACK.includes(m % 12);
const LO = 36, HI = 96, WH = []; for (let m = LO; m <= HI; m++) if (!isB(m)) WH.push(m);
const wi = m => WH.findIndex(w => w >= (isB(m) ? m - 1 : m));
const K = {
  n: 10, at: 14, dense: false, marks: new Map(), sel: null, hits: new Set(), bare: false, onHit: null, onSel: null,
  build() {
    const el = $('#keys'); let h = '<div id="track">';
    for (let m = LO; m <= HI; m++) h += `<button type="button" tabindex="-1" class="k ${isB(m) ? 'b' : 'w'}" data-m="${m}"></button>`;
    el.innerHTML = h + '</div>'; this.track = $('#track'); this.el = {}; for (const k of this.track.children) this.el[k.dataset.m] = k;
    // 손가락 자리를 좌표로 계산한다. 검은건반은 눈에 보이는 것보다 조금 넓게 받고, 화면을 돌려도 같은 식을 쓴다
    const pts = new Map(), hit = e => {
      const [x, y] = local(el, e), px = x + this.at * this.w, i = Math.max(0, Math.min(WH.length - 1, Math.floor(px / this.w))), bh = el.clientHeight * .58, hw = this.w * .32 + (this.w > 30 ? 3 : 0);
      if (y < bh + 5) for (const [m, c] of [[WH[i] + 1, (i + 1) * this.w], [WH[i] - 1, i * this.w]]) if (isB(m) && m > LO && m < HI && Math.abs(px - c) <= hw) return m;
      return WH[i];
    };
    el.addEventListener('pointerdown', e => {
      if (e.button > 0) return; e.preventDefault(); e.target.releasePointerCapture?.(e.pointerId);
      const m = hit(e); if (this.sel && pts.size) { // 여러 손가락을 함께 대면 지금 누르고 있는 건반만 답으로 본다
        this.sel.clear(); pts.forEach(v => this.sel.add(v)); }
      pts.set(e.pointerId, m); this.press(m);
    });
    el.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId) || this.sel) return;
      const m = hit(e), old = pts.get(e.pointerId);
      if (m !== old) { if (![...pts].some(([id, v]) => id !== e.pointerId && v === old)) this.lift(old); pts.set(e.pointerId, m); this.press(m); }
    });
    const end = e => { if (pts.has(e.pointerId)) { this.lift(pts.get(e.pointerId)); pts.delete(e.pointerId); } };
    addEventListener('pointerup', end); addEventListener('pointercancel', end); addEventListener('blur', () => { pts.forEach(m => this.lift(m)); pts.clear(); });
    // 건반 위에서는 화면이 밀리거나 커지지 않게 막는다
    for (const t of ['touchstart', 'touchmove']) el.addEventListener(t, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('keydown', e => {
      const m = +e.target.dataset?.m; if (!m) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const t = this.el[m + (e.key === 'ArrowRight' ? 1 : -1)]; if (t) { this.show(+t.dataset.m); this.tab(+t.dataset.m); t.focus({ preventScroll: true }); } }
      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); this.press(m); setTimeout(() => this.lift(m), 350); }
    });
    let rw = 0; new ResizeObserver(() => { this.layout(); if (el.clientWidth !== rw) { rw = el.clientWidth; this.keep(); } }).observe(el);
    $('#kl').onclick = () => this.go(this.at - 7); $('#kr').onclick = () => this.go(this.at + 7);
    const mini = $('#mini'), drag = e => this.go(Math.round(local(mini, e)[0] / mini.clientWidth * WH.length - this.n / 2));
    mini.addEventListener('pointerdown', e => { mini.setPointerCapture(e.pointerId); drag(e); }); mini.addEventListener('pointermove', e => { if (mini.hasPointerCapture(e.pointerId)) drag(e); });
  },
  press(m) {
    if (this.sel) { this.sel.has(m) ? this.sel.delete(m) : this.sel.add(m); if (this.sel.has(m)) A.chord([m], { dur: 1.1, vel: .8 }); this.paint(); this.onSel?.(m); return; }
    A.down(m); this.el[m].classList.add('down'); this.onHit?.(m);
  },
  lift(m) { if (this.sel) return; A.up(m); this.el[m]?.classList.remove('down'); },
  need: 0,
  base(W = $('#keys').clientWidth) { const big = U.size === 'l'; return Math.max(big ? 7 : 8, Math.min(26, Math.floor(W / (big ? 64 : 52)))); }, // 세로 휴대폰은 여덟 건반, 눕히면 열네 건반 안팎
  layout() {
    const W = $('#keys').clientWidth; if (!W) return;
    this.n = this.dense ? 26 : Math.max(this.need, this.base(W));
    this.w = W / this.n; this.tiny = this.w < 30; $('#keys').classList.toggle('dense', this.tiny); const bw = this.w * .64;
    for (const m in this.el) { const s = this.el[m].style, i = wi(+m); if (isB(+m)) { s.left = (i + 1) * this.w - bw / 2 + 'px'; s.width = bw + 'px'; } else { s.left = i * this.w + 'px'; s.width = this.w + 'px'; } }
    this.track.style.width = WH.length * this.w + 'px'; this.go(this.at); this.paint();
  },
  go(i) { this.at = Math.max(0, Math.min(WH.length - this.n, i)); this.track.style.transform = `translateX(${-this.at * this.w}px)`; $('#kl').disabled = this.at === 0; this.tab(); this.mini(); },
  tab(m) { for (const k in this.el) this.el[k].tabIndex = -1; const f = m ?? WH[this.at]; if (this.el[f]) this.el[f].tabIndex = 0; },
  show(lo, hi = lo) { // lo~hi가 보이게. 되도록 가장 낮은 음을 왼쪽 가까이 둔다
    const a = wi(lo), b = wi(hi) + (isB(hi) ? 1 : 0), need = lo === hi ? 0 : Math.min(12, b - a + 1);
    if (!this.dense && need !== this.need && lo !== hi) { this.need = need; this.layout(); }
    if (lo === hi && a >= this.at && b < this.at + this.n) return;
    const room = this.n - (b - a + 1); this.go(a - (this.n > 12 ? Math.floor(room / 2) : Math.min(isB(lo) ? 0 : 1, Math.max(0, room))));
  },
  roam(lo, hi) { const a = wi(lo), n = wi(hi) + (isB(hi) ? 1 : 0) - a + 1; if (this.need) { this.need = 0; this.layout(); } this.go(a - Math.floor(Math.random() * (Math.max(0, this.n - n) + 1))); }, // 답이 늘 같은 자리에 오지 않게 창을 조금씩 옮긴다
  keep() { if (document.body.classList.contains('writing')) return this.show(60, 72); const ms = [...this.marks.keys()].sort((x, y) => x - y); if (ms.length && !this.dense) this.show(ms[0], ms.at(-1)); }, // 폭이 바뀌어도 보던 코드가 화면에 남게
  set(voices = [], { sel = null, bare = false, dense = false, onSel = null, onHit = null } = {}) {
    this.marks = new Map(voices.map(v => [v.midi, v])); this.sel = sel; this.bare = bare; this.onSel = onSel; this.onHit = onHit; this.hits.clear();
    if (dense !== this.dense) { this.dense = dense; this.need = 0; this.layout(); }
    this.paint();
  },
  paint() {
    if (!this.w) return;
    const s = Math.min(34, this.w - 3), sb = Math.min(28, this.w * .64 + 2);
    for (const m in this.el) {
      const k = this.el[m], v = this.marks.get(+m), on = this.sel?.has(+m), b = isB(+m), names = T.spellings(m % 12).map(nm);
      k.className = `k ${b ? 'b' : 'w'}${v ? ' ' + v.role : ''}${on ? ' sel' : ''}${this.hits.has(+m) ? ' hit' : ''}${k.classList.contains('down') && !this.sel ? ' down' : ''}`;
      const key = v ? v.role + v.label + nm(v.n) + (b ? sb : s) : !this.bare && m % 12 === 0 ? 'c' + (NAMES || U.names) : '';
      if (k.dataset.k !== key) { k.dataset.k = key; k.innerHTML = v ? mark(v.role, this.tiny ? '' : v.label, this.tiny ? Math.min(14, this.w - 1) : b ? sb : s) + `<span>${nm(v.n)}</span>` : key ? `<span>${nm(T.note(0))}</span>` : ''; }
      k.setAttribute('aria-label', this.bare ? (b ? '검은건반' : '흰건반') : `${names.join(' 또는 ')} ${Math.floor(m / 12) - 1}옥타브${v ? ', ' + v.label + '도' : ''}`);
      if (this.sel) k.setAttribute('aria-pressed', !!on); else k.removeAttribute('aria-pressed');
    }
    this.mini();
  },
  mini() {
    const n = WH.length; let h = `<svg viewBox="0 0 ${n * 10} 20" preserveAspectRatio="none"><rect width="${n * 10}" height="20" fill="#fffdf8" opacity=".32"/>`;
    h += `<rect x="${this.at * 10}" width="${this.n * 10}" height="20" fill="#fffdf8"/>`;
    for (let m = LO; m <= HI; m++) if (isB(m)) h += `<rect x="${wi(m) * 10 + 7}" width="6" height="11" fill="#211327"/>`;
    const dot = (m, c) => h += `<rect x="${isB(m) ? wi(m) * 10 + 6 : wi(m) * 10 + 1}" y="${isB(m) ? 0 : 11}" width="8" height="9" fill="${c}"/>`;
    this.marks.forEach((v, m) => dot(m, `var(--${v.role})`)); this.sel?.forEach(m => this.marks.has(m) || dot(m, '#7d9524'));
    $('#mini').innerHTML = h + '</svg>';
  },
  light(ms, on) { ms.forEach(m => { on ? this.hits.add(m) : this.hits.delete(m); this.el[m]?.classList.toggle('hit', on); }); },
};

/* ---------- 공통 조각 ---------- */
const ICO = { play: '<svg viewBox="0 0 24 24"><path d="M8 4.500v15l12-7.500z"/></svg>', stop: '<svg viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>', arp: '<svg viewBox="0 0 24 24"><circle cx="5" cy="18" r="3"/><circle cx="12" cy="12" r="3"/><circle cx="19" cy="6" r="3"/></svg>' };
const seg = (id, items, val, label) => `<div class="seg" role="group" aria-label="${label}">${items.map(([v, t]) => `<button type="button" data-${id}="${v}" aria-pressed="${String(v) === String(val)}">${t}</button>`).join('')}</div>`;
const chips = (id, items, val) => `<div class="chips">${items.map(([v, t]) => `<button type="button" data-${id}="${v}" aria-pressed="${String(v) === String(val)}">${t}</button>`).join('')}</div>`;
const head = (big, sub, ask) => { $('#big').textContent = big; $('#big').classList.toggle('ask', !!ask); $('#sub').textContent = sub; };
const acts = h => { $('#acts').innerHTML = h; };
const strip = v => { $('#strip').innerHTML = v.map((t, i) => (i ? `<span class="gap">${t.midi - v[i - 1].midi}칸</span>` : '') + `<span class="t">${mark(t.role, t.label, 32)}${nm(t.n)}</span>`).join(''); };
const msg = (h, c = '') => { $('#strip').innerHTML = `<p class="${c}">${h}</p>`; };
const cap = (h = '', c = '') => { const e = $('#cap'); e.innerHTML = h; e.className = c; };
function ring(v, arp = 0) { const ms = v.map(t => t.midi); A.chord(ms, { arp }); ms.forEach((m, i) => setTimeout(() => { K.light([m], true); setTimeout(() => K.light([m], false), arp ? 420 : 650); }, i * arp * 1000)); }
const bunch = (n, popped) => { const pos = [[34, 40], [58, 40], [82, 40], [106, 40], [46, 61], [70, 61], [94, 61], [58, 82], [82, 82], [70, 103]];
  return `<svg viewBox="0 0 140 122" role="img" aria-label="포도알 열 개 가운데 ${n}개"><path class="stem" d="M70 30V10q0-6 9-6"/><path class="leaf" d="M72 20C80 4 104 2 118 14c-6 12-28 18-46 6z"/>${pos.map(([x, y], i) => i < n ? `<g class="${i === n - 1 && popped ? 'pop' : ''}"><circle class="g1" cx="${x}" cy="${y}" r="12.5"/><ellipse class="gs" cx="${x - 4}" cy="${y - 5}" rx="3.5" ry="2.5"/></g>` : `<circle class="g0" cx="${x}" cy="${y}" r="11.5"/>`).join('')}</svg>`; };
function drawTop() { $('#bunches').innerHTML = `<svg viewBox="0 0 20 24" aria-hidden="true"><path d="M10 7V2" stroke="#c6e24d" stroke-width="2"/><g fill="#d9a8ec"><circle cx="5" cy="10" r="3"/><circle cx="11" cy="10" r="3"/><circle cx="8" cy="15" r="3"/><circle cx="14" cy="15" r="3"/><circle cx="11" cy="20" r="3"/></g></svg>${Math.floor(P.grapes / 10)}송이 ${P.grapes % 10}알`; }
function grape() { P.grapes++; P.days[today()] = (P.days[today()] || 0) + 1; save(true); drawTop(); }

/* ---------- 1. 코드 ---------- */
const GROUP = ['세 음 코드', '네 음 코드(7)', '색을 더한 코드'];
let found = new Set();
const cur = () => T.voice(U.root, U.q, U.inv);
const symNow = () => T.symbol(U.root, U.q, U.inv ? T.tones(U.root, U.q)[U.inv].n : null);
function chordStage(play) {
  const v = cur(), q = T.Q[U.q];
  head(symNow(), q.ko); acts(`<button class="round" id="arp" type="button" aria-label="한 음씩 듣기">${ICO.arp}</button><button class="round go" id="hear" type="button" aria-label="코드 듣기">${ICO.play}</button>`);
  K.set(v); K.show(v[0].midi, v.at(-1).midi); strip(v);
  $('#hear').onclick = () => ring(cur()); $('#arp').onclick = () => ring(cur(), .32);
  if (play) ring(v);
}
function findStage() {
  const ms = [...found].sort((a, b) => a - b), ds = T.detect(ms);
  acts(`<button class="round" id="clr" type="button">지우기</button><button class="round go" id="hear" type="button" aria-label="누른 음 듣기">${ICO.play}</button>`);
  const best = ds[0]; let v = [];
  if (best) { const ts = T.tones(best.root, best.q); v = ms.map(m => ({ ...ts.find(t => t.pc === pcOf(m)), midi: m })); }
  K.set(v, { sel: found, onSel: findStage });
  if (!ms.length) { head('무슨 코드일까요?', '건반을 하나씩 눌러 보세요. 다시 누르면 빠져요', 1); msg('악보나 귀로 찾은 음을 누르면 이름을 알려 드려요.'); }
  else if (best) {
    head(T.symbol(best.root, best.q, best.bass), T.Q[best.q].ko + (best.no5 ? ' · 5도 음 없음' : ''));
    const seen = new Set([T.symbol(best.root, best.q)]), more = ds.slice(1).map(d => T.symbol(d.root, d.q, d.bass)).filter(s => !seen.has(s) && seen.add(s));
    if (more.length) msg(`같은 음을 이렇게도 불러요: <b>${more.slice(0, 4).join(', ')}</b>`); else strip(v);
  } else if (ms.length === 1) { head(T.spellings(pcOf(ms[0])).map(nm).join(' = '), '음 하나'); msg('세 음 이상 누르면 코드 이름이 나와요.'); }
  else { const set = new Set(ms.map(pcOf)); head(set.size === 2 ? T.INTERVAL[(ms.at(-1) - ms[0]) % 12] : '아는 코드가 아니에요', set.size === 2 ? `${ms.at(-1) - ms[0]}칸 떨어진 두 음` : '음 하나를 빼거나 옮겨 보세요', set.size !== 2); msg(ms.map(m => nm(T.spellings(pcOf(m))[0])).join(', ')); }
  $('#clr').onclick = () => { found.clear(); findStage(); }; $('#hear').onclick = () => { if (found.size) A.chord([...found]); };
}
function chordPane() {
  const roots = Array.from({ length: 12 }, (_, p) => { const on = T.pc(U.root) === p, n = on ? U.root : T.bestRoot(p, U.q); return `<button type="button" class="${isB(p) ? 'bk' : ''}" data-root="${n.l},${n.a}" aria-pressed="${on}">${nm(n)}</button>`; }).join('');
  const alt = T.spellings(T.pc(U.root)).find(n => n.l !== U.root.l), inv = T.tones(U.root, U.q).slice(0, T.invMax(U.q));
  $('#pane').innerHTML = `${seg('find', [[0, '코드 보기'], [1, '누른 코드 찾기']], U.find ? 1 : 0, '건반 쓰임')}<p class="note" id="load">${loadText()}</p>` + (U.find ? '<p class="note mt">C6과 Am7처럼 음이 똑같은 코드도 있어요. 그럴 때는 가장 아래 음을 근음으로 보고 먼저 알려 드려요.</p>' : `
    <div class="split"><div><h3>근음</h3><div class="roots">${roots}</div>
    <p class="note mt">${symNow()}: ${T.Q[U.q].mood}예요.</p>
    ${alt ? `<p class="mt"><button type="button" class="btn" id="alt">같은 건반의 다른 이름, ${T.symbol(alt, U.q)}로 보기</button></p>` : ''}
    <h3 class="mt">가장 아래 음</h3>${seg('inv', inv.map((t, i) => [i, `${nm(t.n)}${i ? '' : ' (근음)'}`]), U.inv, '자리바꿈')}</div>
    <div>${GROUP.map((g, i) => `<h3>${g}</h3>${chips('q', T.QID.filter(q => T.Q[q].g === i).map(q => [q, q === 'maj' ? '메이저' : T.Q[q].sym]), U.q)}`).join('')}
    ${U.q === 'dim7' ? `<p class="note mt">넷째 음 ${nm(T.tones(U.root, 'dim7')[3].n)}은 건반으로는 ${nm(T.spellings(T.tones(U.root, 'dim7')[3].pc)[0])}와 같은 자리예요. 7도를 두 번 내린 음이라 이렇게 적어요.</p>` : ''}</div></div>`) + `
    <h3>음이름</h3>${seg('names', [['abc', 'C D E'], ['do', '도 레 미']], U.names, '음이름 표기')}
    <h3>건반 크기</h3>${seg('size', [['m', '보통'], ['l', '크게']], U.size, '건반 크기')}
    <p class="note mt">동그라미는 근음, 세모는 3도, 네모는 5도, 마름모는 7도예요. 색을 가리기 어려워도 모양과 숫자로 읽을 수 있어요. 세 칸 네 칸은 검은건반까지 센 거리예요.</p>
    <p class="note mt">피아노 소리: Salamander Grand Piano, Alexander Holm, <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>. 길이를 줄이고 다시 압축했어요.</p>`;
}
function chordTab(play) { chordPane(); U.find ? findStage() : chordStage(play); }

/* ---------- 2. 배우기 ---------- */
let L = null, TC = null; // TC = 선생님 수업 상태 {greeted, paused, tries, run}
const Voice = window.Voice, CM = k => ({ id: k, text: Voice.COMMON[k] });
const VOICE = { wait: '목소리를 준비하고 있어요.', claude: 'Claude 목소리로 말해요.', device: '이 기기의 목소리로 말해요.', record: '선생님 목소리가 나와요.', text: '이 앱에서는 아직 목소리가 나오지 않아 글로 보여 드려요.' };
// 목록에서는 건반을 접어 고를 자리를 넓히고, 수업 중에는 맨 윗줄을 접는다
const view = v => { document.body.dataset.view = v; if (v !== 'step') document.body.classList.remove('chordsonly', 'writing', 'quiz'); };
const voiceLine = () => Voice.packFail ? '선생님 목소리를 받지 못했어요. 인터넷을 확인한 뒤 ‘다시 말해요’를 눌러 다시 받아 보세요.' : L && U.les && quiet(lessonOf(U.les)) ? '이 강의는 아직 녹음이 없어 글로 알려 드려요.' : Voice.drawn && !Voice.on ? '소리 단추를 누르면 선생님 목소리가 켜져요.' : VOICE[Voice.mode];
function voiceUI() {
  let e = $('#vline');
  // 녹음 묶음을 받지 못하면 수업 화면에도 짧은 안내와 다시 받기 힌트를 남긴다
  if (!e && Voice.packFail && U.tab === 'learn' && document.body.dataset.view === 'step' && $('#fb')) { $('#fb').insertAdjacentHTML('beforebegin', '<p class="note mt" id="vline" role="status"></p>'); e = $('#vline'); }
  if (e) { e.textContent = voiceLine(); e.classList.toggle('warn', !!Voice.packFail); }
  document.body.classList.toggle('talk', Voice.speaking && !!TC);
  const slot = $('#tts'), need = !!(U.tab === 'learn' && U.teach && Voice.tts && Voice.mode !== 'record'); slot.hidden = !need;
}
Voice.onchange = voiceUI;
Voice.onsound = () => { if (TC && L && !L.done) teach(); };
Voice.onstop = () => pauseTeach(true);
const passed = l => (P.les[l.id] || 0) >= l.s.length;
const learned = () => [...new Map(LESSONS.flatMap(l => l.s.filter((s, i) => s.drill && (P.les[l.id] || 0) > i).flatMap(s => s.drill.of)).map(o => [JSON.stringify(o), o])).values()];
const lessonOf = id => id === 'free' ? window.FREE : id === 'rev' ? { ...window.REVIEW, s: window.REVIEW.s.map(s => ({ ...s, drill: { ...s.drill, of: learned() } })) } : LESSONS.find(l => l.id === id);
const LEVELS = window.LEVELS, opened = new Set(); // 펼쳐 둔 단계
const quiet = l => U.teach && Voice.mode === 'record' && !Voice.recorded(l.id); // 목소리는 나오는데 이 강의만 녹음이 없을 때
function learnList() {
  L = null; NAMES = null; TC = null; Voice.hush(); const done = LESSONS.filter(l => (P.les[l.id] || 0) >= l.s.length).length;
  const next = LESSONS.find(l => (P.les[l.id] || 0) < l.s.length);
  head(next ? (done || P.les[next.id] ? '이어서 배워요' : '첫 강의부터 시작해요') : '강의를 모두 마쳤어요', next ? next.t : '반주 화면에서 아는 곡을 쳐 보세요', 1);
  acts(next ? `<button class="round go" id="next" type="button">${done || P.les[next.id] ? '이어서' : '시작'}</button>` : '');
  K.set([]); K.show(60, 71); msg('읽고, 건반을 눌러 답하면 바로 채점돼요.'); cap();
  $('#pane').innerHTML = `<div class="tcard"><div><h3>선생님과 배우기</h3><p class="note">말로 설명하고, 누른 건반을 듣고 이끌어 줘요.</p></div>
      <button type="button" class="sw" id="teach" role="switch" aria-checked="${U.teach}" aria-label="선생님과 배우기"><i></i></button>
      ${U.teach ? `<p class="note full" id="vline">${voiceLine()}</p><div class="row full"><button type="button" class="btn" id="vtest">목소리 들어 보기</button>${seg('rate', [['1', '보통'], ['0.85', '천천히']], U.rate, '말 빠르기')}</div>` : ''}</div>
    ${learned().length ? '<button type="button" class="btn rev" data-les="rev"><b>배운 것 다시 하기</b><span>열 문제, 자주 틀린 것부터</span></button>' : ''}
    ${(P.les.wri || 0) >= 4 ? '<button type="button" class="btn rev" data-les="free"><b>내 곡 쓰기</b><span>멜로디와 코드로 여덟 마디</span></button>' : ''}
    ${LEVELS.map((g, i) => { const ls = g.ids.map(lessonOf), n = ls.filter(passed).length;
      return `<details class="lv" data-lv="${i}" ${opened.has(i) || (next && g.ids.includes(next.id)) ? 'open' : ''}><summary><b>${g.t}</b><span>${!ls.length ? '준비 중' : n === ls.length ? '모두 마쳤어요' : `${ls.length}개 중 ${n}개 마침`}</span></summary><p class="note goal">${g.goal}</p><ul class="les">${ls.map(l => `<li><button type="button" data-les="${l.id}"><b>${l.t}</b><span class="dots" role="img" aria-label="${l.s.length}단계 가운데 ${Math.min(P.les[l.id] || 0, l.s.length)}단계 마침">${l.s.map((_, i) => `<i class="${i < (P.les[l.id] || 0) ? 'on' : ''}"></i>`).join('')}</span><small>${l.d}${quiet(l) ? '<br>아직 녹음이 없어 글로 배워요' : ''}</small></button></li>`).join('')}</ul>${g.more ? `<p class="note goal">앞으로 넣을 강의: ${g.more}</p>` : ''}</details>`; }).join('')}`;
  document.querySelectorAll('.lv').forEach(d => d.ontoggle = () => { d.open ? opened.add(+d.dataset.lv) : opened.delete(+d.dataset.lv); });
  if (next) $('#next').onclick = () => openLesson(next.id); voiceUI(); view('list'); if (document.body.classList.contains('wide')) menu(true);
}
function openLesson(id) { const l = lessonOf(id); U.les = id; U.step = (P.les[id] || 0) % l.s.length; save(); TC = U.teach ? { tries: 0 } : null; lessonStep(); $('#pane').scrollTop = 0; }
const chordOf = s => { const c = T.parse(s); return T.voice(c.root, c.q); };
// 설명이 나오는 동안 건반을 눌러도 설명을 끊거나 오답으로 채점하지 않고, 조용히 안내만 남긴다(건반 소리는 그대로 난다)
const QSAY = '설명을 다 들은 뒤 눌러 보세요.';
function quietSay() {
  const me = L; if (!me) return; me.sel.clear(); K.paint(); if (TC) TC.quiet = true;
  const fb = $('#fb'); if (fb) { fb.textContent = QSAY; fb.className = 'fb mt'; } cap(esc(QSAY)); say(QSAY);
}
function clearQuiet() {
  const me = L; if (!me || !TC?.quiet) return; TC.quiet = false;
  const fb = $('#fb'); if (fb && fb.textContent === QSAY) { fb.textContent = ''; fb.className = 'fb mt'; }
  cap(me.cap0 || '');
}
// 선생님이 한 단계를 이끈다: 인사 → 설명 → 들려주기 → 기다리기
async function teach(again) {
  const l = lessonOf(U.les), i = U.step, s = l.s[i], me = L; if (!TC || !L) return;
  TC.paused = false; teachUI(); clearTimeout(TC.idle);
  const lines = [{ id: `${l.id}-${i + 1}-say`, text: s.say }]; if (!TC.greeted) { TC.greeted = true; lines.unshift(CM('hello')); }
  A.hush(); const token = TC.sayToken = {}; TC.say = true;
  const said = await Voice.say(lines);
  if (TC && TC.sayToken === token) TC.say = false;
  if (L === me) clearQuiet();
  if (!said || L !== me || L.done) return;
  if (s.show) { ring(chordOf(s.show)); await new Promise(r => setTimeout(r, 1700)); } else if (L.demo && (s.play || s.hear || s.hears || s.hb || s.hn || s.tunes || s.beat)) await L.demo();
  if (L === me && !L.done && !s.beat && !s.drill && !s.flow && !s.comp && !s.taste) idle(me);
}
function idle(me) { clearTimeout(TC?.idle); if (TC && !TC.nudged) TC.idle = setTimeout(() => { if (TC && L === me && !L.done && !TC.paused && !Voice.speaking) { TC.nudged = true; tell([CM('idle')], ''); } }, 15000); }
function tell(lines, c) { const t = lines.map(x => x.text).join(' '); if ($('#fb')) { $('#fb').textContent = t; $('#fb').className = 'fb mt ' + c; } cap(esc(t), c); return Voice.say(lines); }
function pauseTeach(p = true) { if (!TC) return; TC.paused = p; clearTimeout(TC.idle); clearTimeout(TC.next); if (p) { L?.stop?.(); Voice.hush(); quietSeq(); A.hush(); teachUI(); } else if (L?.done) goNext(); else teach(); }
function teachUI() { const b = $('#tpause'); if (b) b.textContent = TC?.paused ? '이어서 하기' : '잠깐 멈춤'; }
function goNext() {
  const l = lessonOf(U.les); if (!l) return; Voice.hush(); quietSeq();
  if (U.step + 1 < l.s.length) { U.step++; save(); if (TC) { TC.tries = 0; TC.nudged = false; } lessonStep(); $('#pane').scrollTop = 0; }
  else { const t = !!TC, all = LESSONS.every(x => (P.les[x.id] || 0) >= x.s.length); U.les = null; save(); learnList(); say(l.t + ' 강의를 마쳤어요'); if (t) Voice.say([CM(all ? 'allend' : 'end')]); }
}
/* 차례로 들려주기와 박자. SQ는 지금 울리고 있는 것 하나뿐이고, quietSeq가 모두 멈춘다 */
let SQ = null;
const nap = ms => new Promise(r => setTimeout(r, ms));
function quietSeq() { const q = SQ; if (!q) return; SQ = null; clearInterval(q.iv); q.timers.forEach(clearTimeout); q.notes.forEach(n => n?.kill()); K.light([...K.hits], false); q.end(false); }
const midiOf = x => { const m = /^([A-G][#b]?)(\d)$/.exec(x); return T.pc(T.parse(m[1]).root) + 12 * (+m[2] + 1); };
// list: [{at, ms, dur, on}] 초 단위. 끝까지 울리면 true, 도중에 멈추면 false
function playList(list, { light = true, clicks = 0, spb = 0, sig = 4 } = {}) {
  quietSeq(); A.hush(); const ctx = A.start(); if (!ctx) return Promise.resolve(false);
  return new Promise(res => {
    const t0 = ctx.currentTime + .15, q = SQ = { notes: [], timers: [], end: res }; let k = 0, end = clicks * spb;
    for (const e of list) {
      end = Math.max(end, e.at + e.dur); e.ms.forEach(m => q.notes.push(A.note(m, { at: t0 + e.at, dur: e.dur, vel: e.vel ?? (e.ms.length > 1 ? .55 : .75) })));
      q.timers.push(setTimeout(() => { e.on?.(); if (light && !e.dim) { K.light(e.ms, true); q.timers.push(setTimeout(() => K.light(e.ms, false), Math.max(110, e.dur * 1000 - 70))); } }, (e.at + .15) * 1000));
    }
    if (clicks) q.iv = setInterval(() => { while (k < clicks && t0 + k * spb < ctx.currentTime + .2) { A.click(t0 + k * spb, k % sig === 0); k++; } }, 25);
    q.timers.push(setTimeout(() => { if (SQ === q) { SQ = null; clearInterval(q.iv); K.light([...K.hits], false); res(true); } }, (end + .3) * 1000));
  });
}
// 이어 나오는 코드의 자리: 빗금이 있으면 그 음을, 없으면 근음을 맨 아래에 둔다. up이면 맨 아래가 계속 올라간다
function seqChords(str, { fix, up } = {}) {
  let low = 0;
  return str.split(' ').map(x => {
    const c = T.parse(x), ts = T.tones(c.root, c.q), b = c.bass ? T.pc(c.bass) : ts[0].pc; let base = T.rootMidi(b); while (up && base < low) base += 12; low = base;
    const v = ts.map(t => ({ ...t, midi: base + T.mod(t.pc - b, 12) })).sort((p, q) => p.midi - q.midi);
    return { name: T.symbol(c.root, c.q, c.bass), v, pcs: ts.map(t => t.pc), low: c.bass || fix ? b : null, root: c.root };
  });
}
// 귀로 듣는 문제: 낮은 음을 하나 더해 맨 아래가 또렷하게 들리게 한다
const earChords = str => { let prev = null; return str.split(' ').map(x => { const c = T.parse(x); prev = T.lead(c, prev); return [T.bassMidi(T.pc(c.bass || c.root)), ...prev.map(t => t.midi)]; }); };
function beatPlan(b) {
  const spb = 60 / (b.bpm * (U.teach && U.rate < 1 ? .85 : 1)), div = b.div || 1, ev = [];
  b.bars.forEach((x, i) => x.ev.forEach(([at, ns]) => ev.push({ bar: i, cell: (i * b.sig + at) * div, at: (i * b.sig + at) * spb, ms: ns.split(' ').map(midiOf) })));
  if (b.both) { const low = Math.min(...ev.flatMap(e => e.ms)); ev.forEach(e => e.two = e.ms.length > 1 && e.ms.includes(low)); }
  const total = b.bars.length * b.sig; ev.forEach((e, i) => e.dur = ((ev[i + 1]?.at ?? total * spb) - e.at) * .92);
  return { spb, div, sig: b.sig, total, ev, bars: b.bars.map(x => { const c = T.parse(x.c); return T.tones(c.root, c.q); }), names: b.bars.map(x => x.c), lo: Math.min(...ev.flatMap(e => e.ms)), hi: Math.max(...ev.flatMap(e => e.ms)) };
}
/* 박자 채점. 소리가 기기에서 늦게 나오는 만큼은 모두 똑같이 늦어지므로, 고르게 늦은 것은 0.15초까지 봐준다
   ev: [{at, ms}], hits: [{m, t}] 초. 돌려주는 why는 다시 할 때 들려줄 말 */
function judge(ev, hits, rate = .75) {
  const gap = Math.min(...ev.slice(1).map((e, i) => e.at - ev[i].at)), win = Math.min(.32, gap * .48), tol = Math.min(.14, gap * .3); let stray = 0;
  const near = ev.map(() => []); for (const h of hits) { if (h.t < -win) continue; let b = 0; ev.forEach((e, i) => { if (Math.abs(h.t - e.at) < Math.abs(h.t - ev[b].at)) b = i; }); const d = h.t - ev[b].at; if (Math.abs(d) <= win) near[b].push({ d, ok: ev[b].ms.includes(h.m), low: h.m === ev[b].ms[0] }); else stray++; }
  const med = a => { a = [...a].sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 0; }, first = near.filter(n => n.length).map(n => n[0].d), mid = med(first), bias = Math.max(0, Math.min(.15, mid));
  const on = x => x.ok && Math.abs(x.d - bias) <= tol, good = near.map((n, i) => ev[i].two ? n.some(x => on(x) && x.low) && n.some(x => on(x) && !x.low) : n.some(on)), timed = near.filter(n => n.some(x => Math.abs(x.d - bias) <= tol)).length;
  const wrong = stray + near.flat().filter(x => !x.ok).length, n = good.filter(Boolean).length, need = ev.length * rate;
  const why = timed >= need ? 'beatkey' : first.length < ev.length * .6 ? 'no' : mid < -.07 ? 'fast' : mid > .2 ? 'slow' : 'no';
  return { n, good, wrong, pass: n >= need && wrong <= Math.max(1, ev.length * .25), why };
}
// 빨리 찾기 문제 만들기. 자주 틀린 것(P.weak)을 앞세우고, 같은 문제가 이어지지 않게 한다
const ROLE = ['집', '나들이', '돌아가고 싶은 마음'], ROLES = { 1: 0, 6: 0, 4: 1, 2: 1, 5: 2 };
const eun = w => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c % 28 ? '이에요' : '예요'; }; // 음이름 뒤에 붙는 말
const itsBe = n => T.name(n, 'do') + (n.a ? '이에요' : eun(T.name(n, 'do')));
const heard = (sym) => ({ list: [{ at: 0, ms: earChords(sym)[0], dur: 1.6 }], light: false });
function drillPool(of) {
  const out = new Map(), W = [0, 2, 4, 5, 7, 9, 11], N = ['', '한 칸', '두 칸', '세 칸', '네 칸'], add = x => out.set(x.key, x), Wr = window.W;
  for (const o of of) {
    if (o.k === 'note') for (let p = 0; p < 12; p++) { if (W.includes(p) !== (o.on === 'w')) continue; T.spellings(p).forEach(n => add({ key: `n:${p}:${n.a}`, pc: p, n, note: 1, hint: n.a ? `${T.name({ l: n.l, a: 0 }, 'do')}에서 ${n.a > 0 ? '오른쪽' : '왼쪽'}으로 한 칸이에요.` : `${T.name(n, 'do')} 자리를 찾아보세요.` })); }
    if (o.k === 'gap') for (const p of W) for (const by of o.by) { const m = 60 + p; add({ key: `g:${p}:${by}`, pc: (p + by) % 12, from: m, by, n: T.spellings(p)[0], n2: T.spellings((p + by) % 12)[0], big: `오른쪽 ${N[by]}`, hint: `0이 붙은 건반에서 ${N[by]}이에요.` }); }
    if (o.k === 'chord') for (let p = 0; p < 12; p++) for (const q of o.q) {
      if (o.roots ? !o.roots.some(x => T.pc(T.parse(x).root) === p) : W.includes(p) !== (o.on === 'w')) continue;
      const n = T.bestRoot(p, q), ts = T.tones(n, q);
      for (const inv of o.inv ? [0, 1, 2] : [0]) add({ key: `c:${p}:${q}${o.inv ? ':' + inv : ''}`, pc: p, pcs: ts.map(t => t.pc), low: o.inv ? ts[inv].pc : null, v: T.voice(n, q, inv), big: T.symbol(n, q, inv ? ts[inv].n : null),
        hint: inv ? `${T.symbol(n, q)}의 세 음을 누르고, ${T.name(ts[inv].n, 'do')}${ts[inv].n.a || eun(T.name(ts[inv].n, 'do')) === '이에요' ? '을' : '를'} 맨 아래에 두세요.` : `뿌리 음은 ${itsBe(n)}. 거기서 ${q === 'm' ? '세 칸, 네 칸' : '네 칸, 세 칸'}이에요.` });
    }
    if (o.k === 'deg' || o.k === 'role') for (const k of o.keys) for (const d of o.d || [1, 2, 4, 5, 6]) {
      const key = { n: T.parse(k).root, mode: 'M' }, c = T.abs(key, T.diatonic('M')[d - 1]), kp = T.pc(key.n), kn = T.name(key.n), to = T.name(key.n, 'do');
      if (o.k === 'deg') add({ key: `d:${kp}:${d}`, pc: T.pc(c.root), pcs: T.pcs(c.root, c.q), low: null, v: T.voice(c.root, c.q), big: `${kn}조 ${d}도`, done: T.symbol(c.root, c.q), hint: `${to}${key.n.a || eun(to) === '이에요' ? '을' : '를'} 1로 놓고 세면 ${d}도는 ${itsBe(c.root)}. ${c.q === 'm' ? '어두운' : '밝은'} 코드예요.` });
      else for (const w of ['n', 'c']) add({ key: `r:${kp}:${d}:${w}`, id: `r:${kp}:${d}`, big: w === 'n' ? `${kn}조 ${d}도` : `${kn}조의 ${T.symbol(c.root, c.q)}`, opts: ROLE, ans: [ROLES[d]], v: T.voice(c.root, c.q), hint: w === 'n' ? '1도와 6도는 집, 4도와 2도는 나들이예요. 5도가 돌아가고 싶은 마음이에요.' : `${T.symbol(c.root, c.q)}${/m$/.test(T.symbol(c.root, c.q)) || /[A-G]$/.test(T.symbol(c.root, c.q)) ? '는' : '은'} ${kn}조에서 ${d}도예요.` });
    }
    if (o.k === 'ear') for (let p = 0; p < 12; p++) for (const q of o.q) { const n = T.bestRoot(p, q); add({ key: `e:${p}:${q}`, pc: p, big: '밝을까요, 어두울까요?', opts: ['밝은 코드', '어두운 코드'], ans: [q === 'm' ? 1 : 0], v: T.voice(n, q), play: heard(T.name(n) + (q === 'm' ? 'm' : '')), done: T.symbol(n, q), hint: '가운데 소리가 내려앉으면 어두운 코드예요. 한 번 더 들어 보세요.' }); }
    if (o.k === 'echo') for (const ns of Wr.ECHO[o.len]) add({ key: `h:${ns.join('.')}`, big: '듣고 따라 치세요', run: ns, play: { list: ns.map((m, i) => ({ at: i * .62, ms: [m], dur: .6 })), light: false } });
    if (o.k === 'harm') for (const ns of Wr.HARM) { const fit = Wr.fit(ns); add({ key: `m:${ns.join('.')}`, big: '어떤 코드가 어울릴까요?', tune: ns, fit, play: { list: ns.map((m, i) => ({ at: i * .55, ms: [m], dur: .54 })), light: false } }); }
  }
  return [...out.values()];
}
function drillItems({ of, n }) {
  const idOf = x => x.id ?? x.pc ?? x.key, groups = shuffle(of).map(o => shuffle(drillPool([o]))), seen = new Set(), out = []; let i = 0, guard = 0;
  const weak = drillPool(of).filter(x => P.weak[x.key]); for (const x of shuffle(weak).slice(0, Math.ceil(n * .4))) { seen.add(x.key); out.push(x); }
  while (out.length < n && guard++ < 400) { const g = groups[i++ % groups.length], x = g.find(x => !seen.has(x.key)); if (x) { seen.add(x.key); out.push(x); } else if (groups.every(g => g.every(x => seen.has(x.key)))) seen.clear(); }
  const mix = shuffle(out); for (let k = 1; k < mix.length; k++) if (idOf(mix[k]) === idOf(mix[k - 1])) { const j = mix.findIndex((x, t) => t > k && idOf(x) !== idOf(mix[k - 1])); if (j > 0) [mix[k], mix[j]] = [mix[j], mix[k]]; }
  return mix.map((x, k) => {
    if (x.note) return { ...x, big: T.name(x.n, k % 2 ? 'abc' : 'do') };
    if (!x.tune) return x; // 어울리는 코드를 모두 넣고, 나머지로 세 개를 채운다
    const opts = shuffle([...x.fit, ...shuffle(window.W.CHOICE.filter(c => !x.fit.includes(c)))].slice(0, 3)); return { ...x, opts, ans: opts.flatMap((c, i) => x.fit.includes(c) ? [i] : []) };
  });
}
const FIFTH = T.KEYS;
function figure(names) { // 5도권 그림: 아는 만큼만 이름을 채운다
  const show = new Map(names.split(' ').filter(Boolean).map(x => [T.pc(T.parse(x).root), 1]));
  return `<svg viewBox="0 0 200 200" role="img" aria-label="5도권. 지금 채운 곳: ${names || '아직 없음'}"><circle cx="100" cy="100" r="74"/>${FIFTH.map((n, i) => { const a = i * Math.PI / 6, x = 100 + 74 * Math.sin(a), y = 100 - 74 * Math.cos(a), on = show.has(T.pc(n)); return `<g class="${on ? 'on' : ''}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${on ? 17 : 7}"/>${on ? `<text x="${x.toFixed(1)}" y="${(y + 1).toFixed(1)}">${T.name(n)}</text>` : ''}</g>`; }).join('')}<text class="s" x="100" y="92">5도씩</text><path d="M72 112a30 30 0 0 0 56 0M128 112l3 9M128 112l-9 3"/></svg>`;
}

function lessonStep() {
  const l = lessonOf(U.les), s = l?.s[U.step]; if (!s) { U.les = null; return learnList(); }
  quietSeq(); NAMES = s.names || l.names || null; if (U.teach && !TC) TC = { tries: 0 };
  const wide = document.body.classList.contains('wide'); if (wide && L?.comp && !s.comp) menu(false);
  view('step'); document.body.classList.remove('quiz'); if (TC) Voice.warm(l.id);
  L = { sel: new Set(), done: false, i: 0, fails: 0, comp: !!s.comp }; const me = L, want = s.ask?.split(' ').map(x => T.parse(x).root), key = `${l.id}-${U.step + 1}`;
  const run = s.run?.split(' ').map((x, i) => ({ midi: midiOf(x), n: T.parse(x.slice(0, -1)).root, role: 'r1', label: String(i + 1) })), prog = s.prog && seqChords(s.prog, s), plan = s.beat && beatPlan(s.beat), names = s.labels?.split(' '), drill = s.drill, flow = s.flow, sound = !!drill?.of.some(o => ['ear', 'echo', 'harm'].includes(o.k)), from = s.from && T.parse(s.from).root;
  head(l.t, `${l.s.length}단계 중 ${U.step + 1}단계${TC && quiet(l) ? ' · 아직 녹음 없음' : ''}`, 1);

  /* 듣기 */
  const intro = () => l.id === 'rev' ? `배운 것을 섞어서 ${drill.n}문제를 내요.` : `${{ ear: '듣고 고르는', harm: '듣고 고르는', echo: '듣고 따라 치는', role: '보고 고르는', deg: '번호를 보고 코드를 누르는' }[drill.of[0].k] || '이름을 보고 건반을 누르는'} 연습이에요. ${drill.n}문제예요.`;
  const line = h => { $('#strip').innerHTML = h; };                         // 건반 아래 한 줄
  const both = h => { line(h); cap(h); };                                   // 눕혔을 때는 글 자리에도 보인다
  const walk = () => run ? `<div class="sq">${run.map((_, i) => `<i class="${i < me.i ? 'on' : i === me.i ? 'now' : ''}"></i>`).join('')}</div>` : `<div class="sq">${prog.map((c, i) => `<b class="${i < me.i ? 'on' : i === me.i ? 'now' : ''}">${i < me.i || !names ? c.name : names[i]}</b>`).join('')}</div>`;
  const grid = (now = -1, res) => { const p = plan, n = p.total * p.div, per = p.sig * p.div, at = new Map(p.ev.map((e, i) => [e.cell, i])); return `<div class="bt" style="grid-template-columns:repeat(${n},minmax(0,1fr))">${p.names.map(x => `<em style="grid-column:span ${per}">${x}</em>`).join('')}${Array.from({ length: n }, (_, k) => { const i = at.get(k); return `<i class="${i === undefined ? '' : p.ev[i].ms.length > 1 ? 'R' : 'L'}${k === now ? ' now' : ''}${k % per === 0 && k ? ' bar' : ''}${res && i !== undefined ? res[i] ? ' ok' : ' no' : ''}">${k % p.div ? '' : k / p.div % p.sig + 1}</i>`; }).join('')}</div>`; };
  const barMarks = i => { K.marks = new Map(plan.ev.filter(e => e.bar === i).flatMap(e => e.ms).map(m => { const t = plan.bars[i].find(t => t.pc === pcOf(m)); return [m, { ...t, midi: m }]; })); K.paint(); };
  const light = v => ({ ms: v.map(t => t.midi) });
  me.demo = s.show ? () => { ring(chordOf(s.show)); return nap(900); }
    : s.hear ? () => playList([{ at: 0, ms: earChords(s.hear)[0], dur: 1.6 }], { light: false })
    : s.hears ? () => playList(earChords(s.hears).map((ms, i) => ({ at: i * 1.15, ms, dur: 1.1 })), { light: false })
    : s.hb ? () => { const p = beatPlan(s.hb); return playList(p.ev, { light: false }); }
    : s.hn ? () => playList(s.hn.split(' ').map((x, i) => ({ at: i * 1.5, ms: x.split('+').map(midiOf), dur: 1.35 })), { light: false })
    : s.tunes ? () => playList(s.tunes.split(' | ').flatMap((t, k) => t.split(' ').map((x, i) => ({ at: k * 3 + i * .55, ms: [midiOf(x)], dur: .54, on: i ? null : () => L === me && !me.done && both(`<div class="sq">${['첫째 가락', '둘째 가락'].map((w, j) => `<b class="${j === k ? 'now' : j < k ? 'on' : ''}">${w}</b>`).join('')}</div>`) }))))
    : s.tune ? () => playList(s.tune.split(' ').map((x, i) => ({ at: i * .8, ms: [midiOf(x)], dur: .78 })), { light: false })
    : s.play && run ? () => playList(run.map((t, i) => ({ at: i * .42, ms: [t.midi], dur: .4 })))
    : s.play && prog ? () => playList(prog.map((c, i) => ({ at: i * 1.15, ...light(c.v), dur: 1.1 })))
    : plan ? () => { barMarks(0); return playList(plan.ev.map(e => ({ ...e, on: () => { if (L !== me) return; if (e.at) barMarks(e.bar); both(grid(e.cell)); } })), { clicks: plan.total, spb: plan.spb, sig: plan.sig }).then(ok => { if (L === me && !me.done && !me.on) { barMarks(0); line(grid()); cap(esc(s.say)); } return ok; }); } : null;
  acts(`<button class="round wideonly" id="fwd2" type="button" hidden>다음</button>` + (me.demo && !(TC && plan) ? `<button class="round ${TC || plan ? '' : 'go'}" id="demo" type="button" aria-label="${s.show ? s.show + ' 듣기' : '먼저 듣기'}">${ICO.play}</button>` : '') + (TC ? `<button class="round ${plan || drill || flow || s.comp || s.taste ? '' : 'go'}" id="again" type="button">다시<br>말해요</button>` : '') + (sound || s.taste ? `<button class="round" id="replay" type="button" aria-label="다시 듣기" hidden>${ICO.play}</button>` : '') + (s.comp ? `<button class="round go" id="wplay" type="button" aria-label="처음부터 듣기">${ICO.play}</button>` : '') + (plan || drill || flow ? '<button class="round go" id="start" type="button">시작</button>' : ''));
  if ($('#demo')) $('#demo').onclick = () => { Voice.hush(); me.stop?.(); me.demo(); };
  if (TC) $('#again').onclick = () => { me.stop?.(); teach(true); };

  /* 건반 */
  const low = s.low ? 36 : 0, lo = from ? 60 + T.pc(from) : want ? low || T.rootMidi(T.pc(T.parse(s.show || s.ask.split(' ')[0]).root)) : 60, base = low || (s.hear ? 60 : Math.min(lo, 65));
  // 세는 문제: 시작 건반에 0을 붙이고, 맞히면 지나온 건반에 차례로 번호를 붙인다
  const zero = (m, n) => ({ midi: m, n: n || T.spellings(pcOf(m))[0], role: 'r1', label: '0' });
  const trail = (a, b) => { const d = Math.sign(b - a); return Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => ({ ...zero(a + i * d), role: i && a + i * d !== b ? 'rx' : i ? 'r3' : 'r1', label: String(i) })); };
  const hushAll = () => { if (SQ) quietSeq(); if (TC) { Voice.hush(); idle(me); } };
  const free = m => { L.sel.has(m) ? L.sel.delete(m) : L.sel.add(m); K.paint(); };
  const onAsk = m => {
    if (TC?.say) return quietSay();
    if (s.show && K.marks.size) { K.marks.clear(); K.paint(); }
    if (from && m === lo && !L.done) { L.sel.clear(); K.paint(); return; } // 시작 건반은 눌러 봐도 된다
    if (L.done) return free(m); hushAll();
    const ms = [...L.sel].sort((a, b) => a - b), wp = want.map(T.pc), kinds = new Set(wp).size;
    if (want.length === 1) { if (!L.sel.has(m)) return; if (pcOf(m) === wp[0]) win([m]); else { L.sel.clear(); K.paint(); miss(ms); } return; }
    if (same(ms.map(pcOf), wp) && (kinds === wp.length || ms.length === wp.length) && (!s.bass || pcOf(ms[0]) === T.pc(T.parse(s.bass).root))) win(ms);
    else { clearTimeout(me.late); if (kinds < wp.length ? ms.length >= wp.length : new Set(ms.map(pcOf)).size >= wp.length) me.late = setTimeout(() => { if (L === me && !L.done && same([...L.sel], ms)) miss(ms); }, 220); }
  };
  // 차례로 누르기: 맞으면 한 걸음 나아가고, 틀리면 그 자리에서 기다린다
  const accept = v => {
    clearTimeout(me.late); me.i++; L.sel.clear(); if (TC) TC.tries = 0;
    if (s.sec) { const t = performance.now(); if (me.i > 1) me.times.push(t - me.t); else me.times = []; me.t = t; }
    if (run) { K.marks.set(v.midi, v); K.paint(); } else { K.marks = new Map(v.map(t => [t.midi, t])); K.paint(); ring(v); }
    if (s.fig && s.free) $('#fig').innerHTML = figure(s.fig[1].split(' ').slice(0, me.i).join(' '));
    if (me.i < (run || prog).length) both(walk()); else seqWin();
  };
  const onRun = m => {
    if (TC?.say) return quietSay();
    if (L.done) return free(m); hushAll(); L.sel.clear(); K.paint(); const t = run[me.i];
    const ok = s.apart && K.marks.has(m) ? false : s.free || !me.i ? pcOf(m) === pcOf(t.midi) : m === t.midi + me.shift;
    if (!ok) return miss([m]); if (!me.i) { me.shift = m - t.midi; if (me.shift && !s.free) { const all = run.map(x => x.midi + me.shift); if (Math.min(...all) < LO || Math.max(...all) > HI) { me.shift = 0; return miss([m]); } K.show(Math.min(...all), Math.max(...all)); } }
    accept({ ...t, midi: m });
  };
  const onProg = m => {
    if (TC?.say) return quietSay();
    if (L.done) return free(m); hushAll(); if (K.marks.size) { K.marks.clear(); K.paint(); }
    const c = prog[me.i], ms = [...L.sel].sort((a, b) => a - b), ps = ms.map(pcOf); clearTimeout(me.late);
    if (same(ps, c.pcs) && (c.low === null || ps[0] === c.low)) accept(ms.map(m => ({ ...c.v.find(t => t.pc === pcOf(m)), midi: m })));
    else if (new Set(ps).size >= c.pcs.length) me.late = setTimeout(() => { if (L === me && !L.done && same([...L.sel], ms)) miss(ms); }, 220);
  };
  K.set(s.show ? chordOf(s.show) : from ? [zero(lo, from)] : [], { sel: want || run || prog || drill ? L.sel : null, bare: l.bare, onSel: want ? onAsk : run ? onRun : drill ? m => me.tap?.(m) : onProg, onHit: m => me.hit?.(m) });
  if (run && !s.free) { const all = run.map(t => t.midi); K.show(Math.min(...all), Math.max(...all)); }
  else if (prog) { const all = prog.flatMap(c => c.v.map(t => t.midi)); K.show(Math.min(...all), Math.max(...all)); }
  else if (plan) { K.show(plan.lo, plan.hi); barMarks(0); }
  else if (flow || s.comp || s.taste) K.show(60, 72);
  else if (drill) K.show(60, 71);
  else if (from) K.show(s.ask.includes('b') ? lo - 7 : lo, s.ask.includes('b') ? lo + 4 : lo + 11);
  else if (!s.show) K.show(base, base + (want?.length > 1 && !low ? 11 : 12)); else { const v = chordOf(s.show); K.show(v[0].midi, v.at(-1).midi); }
  if (s.show) strip(chordOf(s.show)); else if (run || prog) line(walk()); else if (plan) line(grid()); else if (drill) msg(intro()); else if (flow) msg(`네 박마다 코드가 하나씩, 모두 ${flow.n || flow.list.split(' ').length}개 나와요.`);
  else if (s.taste || s.comp) msg(s.comp ? '오른쪽 위 단추로 처음부터 들어 볼 수 있어요.' : '눌러서 들어 보세요. 정답은 없어요.');
  else msg(want ? `눌러야 할 음은 <b>${want.length}개</b>예요.${want.length > 1 ? ' 다시 누르면 빠져요.' : ''}` : me.demo ? '오른쪽 위 단추로 몇 번이든 들을 수 있어요.' : '건반을 눌러 확인해 보고 골라도 좋아요.');
  const picks = s.pick ? s.pick.map((t, i) => `<button type="button" data-pick="${i}">${t}</button>`).join('') : '';
  document.body.classList.toggle('chordsonly', !!s.comp && !s.comp.mel); document.body.classList.toggle('writing', !!s.comp);
  $('#pane').innerHTML = `${sound || s.taste || drill ? '<div id="dopts"></div>' : ''}<p class="say">${s.say}</p>${picks ? `<div class="ans mt n${s.pick.length}">${picks}</div>` : ''}${s.comp ? '<div id="wr"></div>' : ''}<p class="fb mt" id="fb"></p>${s.fig ? `<div id="fig">${figure(s.fig[0])}</div>` : ''}
    <div class="row lrow${picks || s.comp || s.taste ? ' still' : ''}"><button type="button" class="btn" id="back">목록</button>${TC ? '<button type="button" class="btn" id="tpause">잠깐 멈춤</button>' : ''}${want || run || prog ? '<button type="button" class="btn" id="tell">답 보기</button>' : ''}<button type="button" class="btn main" id="fwd" ${(P.les[l.id] || 0) > U.step ? '' : 'disabled'}>${U.step + 1 < l.s.length ? '다음' : '마치기'}</button></div>
    ${TC && (Voice.mode !== 'record' || quiet(l)) ? `<p class="note mt" id="vline"></p>` : ''}`;
  cap(`<span>${s.say}</span>${picks ? `<div class="opts">${picks}</div>` : ''}`);
  me.cap0 = $('#cap').innerHTML;
  const fb = (t, c) => { $('#fb').textContent = t; $('#fb').className = 'fb mt ' + c; cap(esc(t), c); say(t); };
  const okLine = () => [CM('right' + (1 + (U.step + l.id.length) % 4)), { id: key + '-ok', text: s.ok.replace(/^(맞아요|좋아요)\. /, '') }];
  // 틀렸을 때: 처음에는 길잡이, 다음에는 어느 쪽으로 옮길지, 세 번째에는 보여 주기
  const miss = async ms => {
    const wp = want ? want.map(T.pc) : prog ? prog[me.i].pcs : [pcOf(run[me.i].midi)], have = new Set(ms.map(pcOf)), lack = wp.filter(p => !have.has(p)), extra = [...have].filter(p => !wp.includes(p));
    let line = !lack.length && !extra.length && !run && new Set(wp).size === wp.length ? CM('order') : { id: key + '-no', text: s.no };
    if (!TC) return fb(line.text, 'bad'); TC.tries++;
    if (TC.tries > 1 && wp.length > 1 && lack.length === 1 && extra.length === 1) { const d = T.mod(lack[0] - extra[0] + 6, 12) - 6; if (Math.abs(d) <= 2) line = CM((d > 0 ? 'up' : 'down') + Math.abs(d)); }
    if (TC.tries >= 3) {
      TC.tries = 0; if (!await tell([CM('showme')], 'bad') || L !== me || L.done) return;
      const v = answer(), was = new Map(K.marks); L.sel.clear(); K.show(v[0].midi, v.at(-1).midi); K.marks = new Map([...(run ? was : []), ...v.map(t => [t.midi, t])]); K.paint(); ring(v);
      setTimeout(() => { if (L === me && !L.done && !L.sel.size) { K.marks = run ? was : new Map(); K.paint(); } }, 2800); return;
    }
    tell([line], 'bad');
  };
  const answer = () => {
    if (prog) return prog[me.i].v; if (run) return [{ ...run[me.i], midi: run[me.i].midi + (s.free ? 0 : me.shift || 0) }];
    if (from) return [{ ...zero(lo + T.mod(T.pc(want[0]) - lo % 12 + 6, 12) - 6, want[0]), label: '' }];
    let last = (want.length === 1 || low ? lo : T.rootMidi(T.pc(want[0]))) - 1;
    return dress(want.map(n => { let m = last + 1; while (m % 12 !== T.pc(n)) m++; return last = m; }));
  };
  const dress = ms => { if (want.length > 2) { const d = T.detect(ms)[0], ts = T.tones(d.root, d.q); return ms.map(m => ({ ...ts.find(t => t.pc === pcOf(m)), midi: m })); } return ms.map(m => ({ midi: m, n: want.find(n => T.pc(n) === pcOf(m)), role: want.length > 1 && pcOf(m) !== T.pc(want[0]) ? 'r5' : 'r1', label: want.length > 1 ? pcOf(m) === T.pc(want[0]) ? '1' : '5' : '' })); };
  const win = async (ms, shown) => {
    L.done = true; const v = dress(ms); if (TC) clearTimeout(TC.idle);
    K.set(v, { onHit: null }); if (v.length > 2) { strip(v); ring(v); } else { msg(`<b>${v.map(t => nm(t.n)).join(', ')}</b>`, 'good'); if (v.length > 1) ring(v); }
    if (from) winFrom(ms[0]);
    if (s.fig) $('#fig').innerHTML = figure(s.fig[1]);
    pass(); fb(s.ok, 'good'); after(v.length > 1 ? 1500 : 700, shown);
  };
  const winFrom = m => { const d = T.mod(m - lo + 6, 12) - 6, a = m - d; const v = trail(a, m); K.set(v); K.show(Math.min(a, m), Math.max(a, m)); msg(`<b>${nm(zero(a).n)}에서 ${['', '한', '두', '세', '네'][Math.abs(d)]} 칸</b>`, 'good'); };
  // 시간을 재는 문제: 바꾸는 데 걸린 평균 시간이 기준 안에 들어야 통과한다
  const seqWin = () => {
    if (s.sec) {
      const sec = me.times.reduce((a, b) => a + b, 0) / me.times.length / 1000, ok = !me.peek && sec <= s.sec, was = P.best[key]; if (!me.peek) P.best[key] = Math.min(was || Infinity, Math.round(sec * 1000)); save(true);
      $('#sub').textContent = me.peek ? '답을 보고 쳤어요' : `바꾸는 데 평균 ${sec.toFixed(1)}초`;
      if (!ok) {
        me.fails++; me.i = 0; me.peek = false; const x = me.fails >= 3 ? CM('skip') : { id: key + '-no', text: s.no }; if (me.fails >= 3) pass(); line(walk()); TC ? tell([x], 'bad') : fb(x.text, 'bad');
        setTimeout(() => { if (L === me && !me.i && !L.sel.size) { K.marks.clear(); K.paint(); } }, 900); return;
      }
    }
    L.done = true; if (TC) clearTimeout(TC.idle); line(walk()); pass(); fb(s.ok, 'good'); after(run ? 900 : 1500);
  };
  // 맞힌 뒤: 화음을 다 듣고 말한 다음, 멈춰 두지 않았으면 다음 단계로 간다
  const after = async (ms, stay) => {
    if (!TC) return; const run = TC; await nap(ms); if (L !== me || TC !== run || run.paused) return;
    if (!await Voice.say(okLine()) || L !== me || run.paused || stay) return; run.next = setTimeout(() => { if (L === me && !run.paused && U.tab === 'learn') goNext(); }, 900);
  };
  const pass = () => { if ((P.les[l.id] || 0) <= U.step) { P.les[l.id] = U.step + 1; save(true); } $('#fwd').disabled = false; $('#fwd2').hidden = false; };

  /* 박자에 맞춰 치기: 한 마디를 세고 나서 채점한다 */
  if (plan) {
    const btn = on => { me.on = on; const b = $('#start'); if (b && L === me) { b.textContent = on ? '멈춤' : me.fails || me.done ? '다시' : '시작'; } };
    me.stop = () => { if (me.on) { quietSeq(); } };
    const go = () => {
      quietSeq(); Voice.hush(); A.hush(); const ctx = A.start(); if (!ctx) return; if (TC) { TC.paused = false; teachUI(); clearTimeout(TC.next); }
      const p = plan, lat = Math.min(.3, ctx.outputLatency || 0), t0 = ctx.currentTime + .35, T0 = t0 + p.sig * p.spb, end = T0 + p.total * p.spb + .15, hits = []; let k = 0, cell = null;
      const q = SQ = { notes: [], timers: [], end: () => { me.hit = null; btn(false); if (L === me) { barMarks(0); line(grid()); if (!me.done) cap(esc(s.say)); } } };
      $('#fb').textContent = ''; btn(true); barMarks(0); K.show(p.lo, p.hi);
      me.hit = m => hits.push({ m, t: ctx.currentTime - lat - T0 });
      q.iv = setInterval(() => {
        if (L !== me) return quietSeq(); const t = ctx.currentTime;
        while (k < p.sig + p.total && t0 + k * p.spb < t + .2) { A.click(t0 + k * p.spb, k % p.sig === 0); k++; }
        const c = Math.floor((t - lat - T0) / (p.spb / p.div));
        if (c !== cell) { cell = c; if (c < 0) both(`<p class="cnt">${'<b></b>'.repeat(p.sig)}</p>`), document.querySelectorAll('.cnt').forEach(e => [...e.children].forEach((b, i) => { b.textContent = i + 1; b.className = i <= Math.floor((t - lat - t0) / p.spb) ? 'on' : ''; }));
          else { both(grid(c)); const b = Math.min(p.bars.length - 1, Math.floor((c + p.div * .5) / (p.sig * p.div))); if (b !== q.bar) { q.bar = b; barMarks(b); } } }
        if (t - lat > end) { SQ = null; clearInterval(q.iv); me.hit = null; done(judge(p.ev, hits, s.beat.pass)); }
      }, 20);
    };
    const done = async r => {
      const n = plan.ev.length; $('#sub').textContent = `${n}번 가운데 ${r.n}번 맞았어요`; line(grid(-1, r.good)); barMarks(0);
      if (r.pass) { me.done = true; btn(false); pass(); fb(s.ok, 'good'); return after(500); }
      me.fails++; btn(false); const x = me.fails >= 3 ? CM('skip') : r.why === 'no' ? { id: key + '-no', text: s.no } : CM(r.why); if (me.fails >= 3) pass();
      TC ? tell([x], 'bad') : fb(x.text, 'bad');
    };
    $('#start').onclick = () => me.on ? quietSeq() : (me.done = false, go());
  }
  /* 고르는 단추: 글 자리와, 눕혔을 때의 건반 아래 줄에 함께 그린다 */
  const choose = (labels, on, text = '') => {
    const h = labels.map((t, i) => `<button type="button" data-o="${i}">${esc(t)}</button>`).join(''); document.body.classList.toggle('quiz', !!labels.length && !s.taste); $('#dopts').innerHTML = labels.length ? `<div class="ans mt n${labels.length}">${h}</div>` : ''; cap(`${text ? `<span>${esc(text)}</span>` : ''}<div class="opts">${h}</div>`);
    document.querySelectorAll('[data-o]').forEach(b => b.onclick = () => on(+b.dataset.o));
  };
  const tint = (i, c) => document.querySelectorAll(`[data-o="${i}"]`).forEach(b => b.className = c);
  const tryAgain = no => { me.fails++; const x = me.fails >= 3 ? CM('skip') : no || { id: key + '-no', text: s.no }; if (me.fails >= 3) pass(); TC ? tell([x], 'bad') : fb(x.text, 'bad'); };

  /* 빨리 찾기: 보거나 듣고 답한다. 틀린 것은 뒤에서 다시 나오고, 다음 날 복습에서도 먼저 나온다 */
  if (drill) {
    const btn = () => { const b = $('#start'); if (b && L === me) b.textContent = me.on ? '그만하기' : me.fails || me.done ? '다시' : '시작'; };
    const dots = q => `<div class="sq">${q.log.map(x => `<i class="${x}"></i>`).join('')}${Array.from({ length: Math.max(0, drill.n - q.log.length) }, (_, i) => `<i class="${i ? '' : 'now'}"></i>`).join('')}</div>`, row = q => both(dots(q));
    const replay = on => { const b = $('#replay'); if (b) b.hidden = !on; }, clear = () => { if (K.marks.size) { K.marks.clear(); K.paint(); } };
    const halt = me.stop = () => { if (!me.on) return; me.on = false; me.tap = null; clearTimeout(me.late); quietSeq(); replay(); choose([]); btn(); head(l.t, `${l.s.length}단계 중 ${U.step + 1}단계`, 1); K.set([], { sel: L.sel, onSel: m => me.tap?.(m) }); msg(intro()); cap(esc(s.say)); };
    const go = () => {
      Voice.hush(); quietSeq(); A.start(); if (TC) { TC.paused = false; teachUI(); clearTimeout(TC.next); } me.on = true; me.done = false; btn(); $('#fb').textContent = ''; $('#fb').className = 'fb mt';
      const q = { list: drillItems(drill), i: 0, log: [], good: 0, times: [] }; me.q = q; ask(q);
    };
    const right = (q, it, wait, show, words = '맞아요') => {
      me.tap = me.choose = null; clearTimeout(me.late); const first = !q.bad; if (!it.again) { q.log.push(first ? 'on' : 'miss'); if (first) { q.good++; q.times.push(performance.now() - q.t); } }
      if (first) { if (P.weak[it.key] && --P.weak[it.key] <= 0) delete P.weak[it.key]; grape(); }
      L.sel.clear(); show(); K.paint(); it.opts ? line(dots(q)) : row(q); $('#fb').textContent = first || it.done ? words + (it.done ? `. ${it.done}` : '') : ''; $('#fb').className = 'fb mt good';
      setTimeout(() => { if (L !== me || !me.on) return; q.i++; q.i < q.list.length ? ask(q) : end(q); }, wait);
    };
    const wrong = (q, it, t) => {
      q.bad++; if (q.bad === 1) { P.weak[it.key] = 2; if (!it.again && q.list.length < drill.n + 3) q.list.push({ ...it, again: true }); }
      $('#fb').textContent = t; $('#fb').className = 'fb mt bad'; if (!it.opts) cap(`<b>${esc(it.big)}</b> ${esc(t)}`, 'bad'); else { const o = $('#cap .opts'); o.previousElementSibling?.remove(); o.insertAdjacentHTML('beforebegin', `<span class="bad">${esc(t)}</span>`); }
    };
    const ask = q => {
      const it = q.list[q.i]; q.t = performance.now(); q.bad = 0; clearTimeout(me.late); quietSeq(); L.sel.clear(); K.marks = new Map(); $('#fb').textContent = ''; head(it.big, `${Math.min(q.i + 1, q.list.length)}번째, 모두 ${q.list.length}문제`, it.big.length > 9); row(q); choose([]); if (!it.opts) row(q);
      const play = it.play && (() => { quietSeq(); return playList(it.play.list, { light: false }); }); replay(play); if (play) { $('#replay').onclick = play; play().then(ok => { if (ok && L === me && q.list[q.i] === it && !q.bad) q.t = performance.now(); }); }
      if (it.opts) { // 고르기
        K.show(60, 71); me.tap = () => { L.sel.clear(); K.paint(); };
        choose(it.opts, i => {
          if (!me.tap) return; quietSeq();
          if (it.ans.includes(i)) {
            tint(i, 'ok'); if (it.tune) { const c = it.opts[i], d = { ch: [c], mel: [it.tune] }; it.done = it.ans.length > 1 ? `${it.opts[it.ans[0]]}도, ${it.opts[it.ans[1]]}도 어울려요` : ''; return right(q, it, 3300, () => { K.marks = new Map(); K.show(57, 71); playList(W.sound(d, { bpm: 100 }).list); }); }
            right(q, it, it.play ? 1100 : 900, () => { K.show(it.v[0].midi, it.v.at(-1).midi); K.marks = new Map(it.v.map(t => [t.midi, t])); ring(it.v); });
          } else {
            tint(i, 'no'); const ps = it.tune && T.parse(it.opts[i]), lost = ps && [...new Set([it.tune[0], it.tune[2]].filter(m => !T.pcs(ps.root, ps.q).includes(pcOf(m))).map(m => T.name(T.spellings(pcOf(m))[0], 'do')))];
            wrong(q, it, it.tune ? `${it.opts[i]}에는 ${lost.join(', ')}${lost.at(-1) === '솔' ? '이' : '가'} 없어요. 첫 음과 셋째 음이 함께 든 코드를 찾아보세요.` : it.hint);
          }
        }); return line(dots(q));
      }
      if (it.run) { // 듣고 따라 치기: 첫 음 자리에는 1을 붙여 둔다
        let i = 0, sh = 0; const put = (m, n, r) => { K.marks.set(m, { ...zero(m), role: r, label: String(n) }); K.paint(); }; K.show(55, 67); put(60, 1, 'r1');
        me.tap = m => {
          L.sel.clear(); K.paint(); quietSeq(); A.chord([m], { dur: 1 }); const w = it.run[i]; if (i ? m !== w + sh : pcOf(m) !== pcOf(w)) { wrong(q, it, i ? `${['첫', '둘', '셋', '넷'][i]}째 음은 거기보다 ${m < w + sh ? '오른쪽' : '왼쪽'}이에요. 위의 단추로 다시 들어 볼 수 있어요.` : '첫 음은 1이 붙은 도예요.'); if (q.bad > 2) put(w + sh, i + 1, 'r3'); return; }
          if (!i) sh = m - w; put(m, i + 1, i ? 'rx' : 'r1'); i++; if (i === it.run.length) right(q, it, 900, () => {});
        }; return;
      }
      if (it.pcs) { // 코드 만들기
        K.roam(it.v[0].midi, it.v.at(-1).midi); K.paint();
        me.tap = () => {
          clear(); clearTimeout(me.late); const ms = [...L.sel].sort((a, b) => a - b), ps = ms.map(pcOf), full = same(ps, it.pcs);
          if (full && (it.low === null || ps[0] === it.low)) return right(q, it, 850, () => { K.marks = new Map(ms.map(m => [m, { ...it.v.find(t => t.pc === pcOf(m)), midi: m }])); ring([...K.marks.values()]); });
          if (new Set(ps).size >= it.pcs.length) me.late = setTimeout(() => {
            if (L !== me || !me.on || q.list[q.i] !== it || !same([...L.sel], ms)) return; wrong(q, it, full ? CM('order').text : it.hint);
            if (q.bad > 1) { L.sel.clear(); K.marks = new Map(it.v.map(t => [t.midi, t])); K.show(it.v[0].midi, it.v.at(-1).midi); K.paint(); }
          }, 260);
        }; return;
      }
      if (it.from !== undefined) K.marks.set(it.from, zero(it.from, it.n)); K.paint(); it.from !== undefined ? K.show(it.from, it.from + 11) : K.show(60, 71);
      me.tap = m => {
        L.sel.clear(); if (m === it.from) return K.paint();
        if (pcOf(m) === it.pc) return right(q, it, it.from !== undefined ? 750 : 480, () => { K.marks = new Map(it.from !== undefined ? trail(m - it.by, m).map(t => [t.midi, t]) : [[m, { ...zero(m, it.n), label: '' }]]); });
        const ns = T.spellings(pcOf(m)); wrong(q, it, `누른 건반은 ${ns.map(n => T.name(n, 'do')).join(', ')}${ns.length > 1 || ns[0].l === 4 ? '이에요' : '예요'}. ${it.hint}`);
        if (q.bad > 1) { const a = it.from !== undefined ? it.from + it.by : 60 + it.pc; K.marks.set(a, { ...zero(a, it.n2 || it.n), role: 'r3', label: '' }); }
        K.paint();
      };
    };
    const end = q => {
      me.on = false; me.tap = null; replay(); choose([]); const sec = q.times.length ? q.times.reduce((a, b) => a + b, 0) / q.times.length / 1000 : 99, was = P.best[key], enough = q.good >= Math.ceil(drill.n * .8), ok = enough && (!drill.sec || sec <= drill.sec);
      if (enough) P.best[key] = Math.min(was || Infinity, Math.round(sec * 1000)); save(true);
      head(l.t, `${drill.n}문제 가운데 ${q.good}개를 한 번에`, 1); K.marks.clear(); K.paint(); line(`<p><b>한 문제에 ${sec > 90 ? '-' : sec.toFixed(1)}초</b>${was && sec * 1000 < was ? '<br>전보다 빨라졌어요' : ''}</p>`);
      if (ok) { me.done = true; btn(); pass(); fb(s.ok, 'good'); return after(500); }
      tryAgain(); btn();
    };
    $('#start').onclick = () => me.on ? halt() : go();
  }

  /* 이름 보며 치기: 코드 이름이 네 박마다 바뀐다. 마지막에 누른 음들이 그 코드이면 맞은 것이다 */
  if (flow) {
    const btn = () => { const b = $('#start'); if (b && L === me) b.textContent = me.on ? '멈춤' : me.fails || me.done ? '다시' : '시작'; };
    const pool = () => {
      const all = q => Array.from({ length: 12 }, (_, p) => ({ root: T.bestRoot(p, q), q }));
      if (flow.list) return flow.list.split(' ').map(T.parse);
      const src = flow.pool === 'maj' ? all('maj') : flow.pool === 'all' ? [...all('maj'), ...all('m')] : flow.pool.split(' ').map(T.parse), out = [];
      while (out.length < flow.n) { let b = shuffle(src); if (out.length && b[0] === out.at(-1)) b.push(b.shift()); out.push(...b); } return out.slice(0, flow.n);
    };
    me.stop = () => { if (me.on) quietSeq(); };
    const go = () => {
      quietSeq(); Voice.hush(); A.hush(); const ctx = A.start(); if (!ctx) return; if (TC) { TC.paused = false; teachUI(); clearTimeout(TC.next); }
      const list = pool().map(c => ({ ...c, name: T.symbol(c.root, c.q), pcs: T.pcs(c.root, c.q), ok: null })), spb = 60 / (flow.bpm * (U.teach && U.rate < 1 ? .85 : 1)), lat = Math.min(.3, ctx.outputLatency || 0), t0 = ctx.currentTime + .35, T0 = t0 + 4 * spb, len = 4 * spb;
      let k = 0, now = null, beat = null, taps = []; me.now = -1; me.flow = list; me.on = true; me.done = false; btn(); $('#fb').textContent = ''; $('#fb').className = 'fb mt'; K.set([], { onHit: m => me.hit?.(m) }); K.show(60, 72);
      const draw = () => both(`<div class="fl"><div class="pulse">${[0, 1, 2, 3].map(i => `<i class="${i === beat ? 'on' : ''}"></i>`).join('')}</div><div class="sq">${list.map((c, i) => `<i class="${c.ok ? 'on' : c.ok === false ? 'miss' : i === now ? 'now' : ''}"></i>`).join('')}</div></div>`);
      const q = SQ = { notes: [], timers: [], end: () => { me.hit = null; me.on = false; btn(); K.light([...K.hits], false); if (L === me && !me.done) { head(l.t, `${l.s.length}단계 중 ${U.step + 1}단계`, 1); msg('멈췄어요. 처음부터 다시 해 볼까요?'); cap(esc(s.say)); } } };
      const look = () => { const c = list[now]; if (!c || c.ok) return; const tail = [], from = list[now - 1]?.ok ? list[now - 1].at + .001 : now * len - .35; for (let i = taps.length - 1; i >= 0 && taps[i].t >= from; i--) { const p = pcOf(taps[i].m); if (!tail.includes(p)) tail.push(p); if (tail.length === c.pcs.length) break; } if (same(tail, c.pcs)) { c.ok = true; c.at = taps.at(-1).t; draw(); $('#big').classList.add('yes'); } };
      me.hit = m => { const t = ctx.currentTime - lat - T0; taps.push({ m, t }); K.light([m], true); const old = taps.slice(0, -3).map(x => x.m).filter(x => !taps.slice(-3).some(y => y.m === x)); K.light(old, false); look(); };
      head(list[0].name, '네 박을 센 다음 시작해요', 0);
      q.iv = setInterval(() => {
        if (L !== me) return quietSeq(); const t = ctx.currentTime; while (k < 4 + 4 * list.length && t0 + k * spb < t + .2) { A.click(t0 + k * spb, k % 4 === 0); k++; }
        const at = t - lat - T0, i = Math.floor(at / len), b = Math.floor(at / spb), bb = T.mod(b, 4);
        if (i !== now && i >= 0) {
          if (list[now] && !list[now].ok) { list[now].ok = false; P.weak[`c:${T.pc(list[now].root)}:${list[now].q}`] = 2; }
          if (i >= list.length) { SQ = null; clearInterval(q.iv); me.hit = null; me.on = false; return done(list); }
          now = me.now = i; $('#big').classList.remove('yes'); head(list[i].name, list[i + 1] ? `다음은 ${list[i + 1].name}` : '마지막 코드예요', 0); K.light([...K.hits], false); const from = list[i - 1]?.ok ? list[i - 1].at + .001 : i * len - .35; taps = taps.filter(x => x.t >= from); K.light(taps.slice(-3).map(x => x.m), true); look();
        }
        if (bb !== beat && at > -len) { beat = bb; if (i < 0) both(`<p class="cnt">${[1, 2, 3, 4].map(x => `<b class="${x <= bb + 1 ? 'on' : ''}">${x}</b>`).join('')}</p>`); else draw(); }
      }, 20);
    };
    const done = list => {
      const n = list.filter(c => c.ok).length, bad = [...new Set(list.filter(c => !c.ok).map(c => c.name))]; $('#big').classList.remove('yes'); K.light([...K.hits], false); save(true);
      head(l.t, `${list.length}개 가운데 ${n}개를 제때 쳤어요`, 1); line(bad.length ? `<p>놓친 코드: <b>${bad.join(', ')}</b></p>` : '<p class="good"><b>하나도 놓치지 않았어요</b></p>');
      if (n >= flow.need) { for (let i = 0; i < Math.min(5, Math.ceil(n / 4)); i++) grape(); me.done = true; btn(); pass(); fb(s.ok, 'good'); return after(500); }
      tryAgain(); btn();
    };
    $('#start').onclick = () => me.on ? quietSeq() : go();
  }

  /* 정답 없이 들어 보고 고르기. 둘은 들어 봐야 고를 수 있다 */
  if (s.taste) {
    $('.say').after($('#dopts'));
    const x = s.taste, was = new Set(); let cur = null;
    const names = i => x.tune ? null : [...x.pre.split(' '), ...x.opts[i].split(' '), ...(x.post ? x.post.split(' ') : [])];
    const hear = i => {
      Voice.hush(); cur = i; was.add(i); x.opts.forEach((_, j) => tint(j, j === i ? 'ok' : was.has(j) ? 'was' : '')); $('#take').disabled = false; $('#replay').hidden = false; $('#replay').onclick = () => hear(cur);
      if (x.tune) return playList(`${x.tune} ${x.ends[i]}`.split(' ').map((n, j, a) => ({ at: j * .5, ms: [midiOf(n)], dur: j === a.length - 1 ? 1.4 : .48 })));
      const ns = names(i), sq = k => line(`<div class="sq">${ns.map((n, j) => `<b class="${j === k ? 'now' : j < k ? 'on' : ''}">${T.symbol(T.parse(n).root, T.parse(n).q)}</b>`).join('')}</div>`);
      return playList(earChords(ns.join(' ')).map((ms, k) => ({ at: k * 1.1, ms, dur: 1.05, on: () => L === me && sq(k) })));
    };
    choose(x.opts.map(o => x.tune ? o : o.split(' ').map(n => T.symbol(T.parse(n).root, T.parse(n).q)).join(' → ')), hear, s.say);
    $('#dopts').insertAdjacentHTML('beforeend', '<button type="button" class="btn main take" id="take" disabled>이걸로 할래요</button>');
    if (x.pre) line(`<div class="sq">${x.pre.split(' ').map(n => `<b>${n}</b>`).join('')}<b class="now">?</b>${x.post ? x.post.split(' ').map(n => `<b>${n}</b>`).join('') : ''}</div>`);
    const take = () => { if (cur === null) return; if (was.size < 2) { $('#fb').textContent = s.no; const o = $('#cap .opts'); if (o.previousElementSibling) o.previousElementSibling.textContent = s.no; if (TC) Voice.say([{ id: key + '-no', text: s.no }]); return; } quietSeq(); L.done = true; pass(); fb(s.ok, 'good'); after(300); };
    $('#take').onclick = take; me.take = take; $('#cap .opts').insertAdjacentHTML('beforeend', '<button type="button" id="take2">이걸로</button>'); $('#take2').onclick = take;
  }
  if (s.comp) writeBoard({ s, me, key, pass, fb, after, wide });
  $('#fwd2').hidden = $('#fwd').disabled;
  $('#back').onclick = () => { quietSeq(); U.les = null; save(); learnList(); };
  $('#fwd').onclick = $('#fwd2').onclick = goNext;
  if (want) $('#tell').onclick = () => { Voice.hush(); quietSeq(); const v = answer(), ms = v.map(t => t.midi); L.sel = new Set(ms); K.show(ms[0], ms.at(-1)); win(ms); };
  // 차례로 누르는 문제에서는 지금 차례 하나만 보여 준다
  if (run || prog) $('#tell').onclick = () => { if (L.done) return; hushAll(); me.peek = true; const v = answer(); if (run && !me.i) me.shift = 0; K.show(v[0].midi, v.at(-1).midi); accept(run ? v[0] : v); if (run) A.chord([v[0].midi], { dur: 1 }); };
  if (s.pick) document.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
    if (L.done) return; quietSeq(); const good = +b.dataset.pick === s.ans; document.querySelectorAll('[data-pick]').forEach(x => x.className = x.dataset.pick === b.dataset.pick ? (good ? 'ok' : 'no') : '');
    if (good) {
      L.done = true; if (TC) clearTimeout(TC.idle); let wait = 700;
      if (s.hear) { const v = chordOf(s.hear); K.set(v); K.show(v[0].midi, v.at(-1).midi); strip(v); ring(v); wait = 1500; } else if (s.hears) msg(`<b>${s.hears.split(' ').join(' → ')}</b>`, 'good');
      if (s.fig) $('#fig').innerHTML = figure(s.fig[1]); pass(); fb(s.ok, 'good'); Voice.hush(); after(wait);
    } else if (TC) tell([{ id: key + '-no', text: s.no }], 'bad').then(ok => { if (ok && L === me && !L.done && me.demo) me.demo(); }); else fb(s.no, 'bad');
  });
  if (TC) { $('#tpause').onclick = () => pauseTeach(!TC.paused); teach(); }
  voiceUI();
}

/* ---------- 곡 쓰기판 ---------- */
// 초안은 이 기기에 두고(U.comp), 저장하면 반주 화면의 내 곡이 된다. own이 같은 단계끼리는 한 초안을 이어 쓴다
const W = window.W, CMAJ = { n: { l: 0, a: 0 }, mode: 'M' }, CHO = [['C', '집'], ['Am', '집'], ['F', '나들이'], ['Dm', '나들이'], ['G', '돌아가고 싶어요']];
const freeTitle = () => { const have = new Set(Songs.list().map(x => x.title)); let i = 1; while (have.has(`내 곡 ${i}`)) i++; return `내 곡 ${i}`; };
const fromSong = m => { const ch = m.text.split(/[\s|,]+/).filter(x => T.parse(x)); return { ch, mel: W.dec(m.mel, ch.length), sid: m.id, ts: m.ts, title: m.title }; };
function draftFor(c) {
  const n = c.bars, good = d => d && Array.isArray(d.ch) && d.ch.length === n && typeof d.mel === 'string'; let d = U.comp[c.own]; const m = d?.sid && Songs.get(d.sid);
  if (good(d)) { if (m && !m.del && m.ts > d.ts) { const f = fromSong(m); if (f.ch.length === n) return f; } return { ...d, mel: W.dec(d.mel, n), sid: m && !m.del ? d.sid : null }; }
  const old = c.own === 'song' && Songs.list().find(x => x.mel && fromSong(x).ch.length === n); if (old) return fromSong(old); // 다른 기기에서 이어 할 때
  const b = W.blank(n); if (c.set) b.ch = c.set.split(' '); return b;
}
function writeBoard({ s, me, key, pass, fb, after, wide }) {
  const c = s.comp, d = draftFor(c), [a, b] = c.view || [0, c.bars], need = new Map([['chords', '코드 고르기'], ['mel', '가락 채우기'], ['first', '첫 칸은 색칠된 음'], ['heard', '끝까지 듣기'], ['save', '저장하기']].filter(([k]) => c.need.includes(k)));
  const got = { heard: false, save: false }; let cur = null, saved = d.sid, warn = '';
  const keep = () => { d.ts = Date.now(); U.comp[c.own] = { ch: d.ch, mel: W.enc(d.mel), sid: d.sid, ts: d.ts, title: d.title }; save(); };
  const check = () => ({ ...W.check(d, a, b), ...got }), full = () => { const k = check(); return [...need.keys()].every(x => x === 'heard' || x === 'save' || k[x]); };
  const empty = (i, j) => d.mel[i][j] === null, find = () => { if (c.chords) for (let i = a; i < b; i++) if (!d.ch[i]) return { bar: i }; if (c.mel) for (let i = a; i < b; i++) for (let j = 0; j < 4; j++) if (empty(i, j)) return { bar: i, cell: j }; return null; };
  const go = p => { cur = p; draw(); };
  const label = m => nm(T.spellings(pcOf(m))[0]) + (m >= 72 ? '′' : m < 60 ? ',' : '');
  const marks = () => {
    const sym = d.ch[cur ? cur.bar : a], p = c.mel && cur && cur.cell !== undefined && sym ? T.parse(sym) : null, out = [];
    if (p) for (const t of T.tones(p.root, p.q)) for (let m = 48 + t.pc; m <= 84; m += 12) out.push({ ...t, midi: m, label: '' });
    K.marks = new Map(out.map(t => [t.midi, t])); K.paint();
  };
  const cellHTML = (i, j) => { const v = d.mel[i][j], on = cur?.bar === i && cur.cell === j, h = v > 0 ? Math.round(Math.max(0, Math.min(1, (v - 57) / 19)) * 30) : 14; return `<button type="button" class="${on ? 'cur' : ''}${v === -1 ? ' tie' : ''}" data-cell="${i}:${j}" aria-label="${i + 1}마디 ${j + 1}칸, ${v === null ? '빈칸' : v === 0 ? '쉼표' : v === -1 ? '늘이기' : label(v)}"><i class="${v > 0 ? 'n' : v === 0 ? 'z' : v === -1 ? 't' : ''}" style="bottom:${h}px">${v > 0 ? label(v) : v === 0 ? '쉼' : v === -1 ? '―' : ''}</i></button>`; };
  const draw = () => {
    const w = $('#wr'); if (!w || L !== me) return; const k = check(), isCh = cur && cur.cell === undefined;
    if (!w.firstChild) {
      w.innerHTML = `<div class="wtool" id="wtool"></div>${c.copy ? '<button type="button" class="btn main copy" data-wt="copy">앞의 네 마디 가져오기</button>' : ''}<div class="wbars" id="wbars"></div><ul class="wneed" id="wneed"></ul>${c.look ? '<ul class="look"><li>되풀이되는 가락이 있나요?</li><li>어디쯤에서 분위기가 달라지나요?</li><li>끝에서 집에 돌아온 느낌이 드나요?</li><li>다시 듣고 싶은 곳은 어디인가요?</li></ul>' : ''}${need.has('save') ? `<form id="wsave" class="wsave"><label for="wtitle">곡 이름</label><div class="row"><input type="text" id="wtitle" maxlength="60" autocomplete="off" value="${esc(d.title || '')}" placeholder="${freeTitle()}"><button class="btn main">저장하기</button></div></form>` : ''}`;
      if (need.has('save')) { $('#wtitle').oninput = e => { d.title = e.target.value; keep(); }; $('#wsave').onsubmit = store; }
      w.onclick = click;
    }
    const hint = cur && cur.cell !== undefined ? `${cur.bar + 1}마디 ${cur.cell + 1}칸에 넣을 건반을 누르세요.` : '다 채웠어요. 칸을 누르면 고칠 수 있어요.'; if (c.mel && !SQ) $('#sub').textContent = isCh ? `${cur.bar + 1}마디 코드를 고르세요` : hint;
    $('#wtool').innerHTML = isCh ? `<p>${cur.bar + 1}마디에 놓을 코드를 골라 보세요.</p><div class="cho">${CHO.map(([x, t]) => `<button type="button" data-cho="${x}" class="${d.ch[cur.bar] === x ? 'on' : ''}"><b>${x}</b><small>${t}</small></button>`).join('')}</div>`
      : c.mel ? `<p class="wh">${hint}</p><div class="row"><button type="button" class="btn" data-wt="tie">늘이기</button><button type="button" class="btn" data-wt="rest">쉼표</button><button type="button" class="btn" data-wt="del">지우기</button>${c.own === 'free' ? '<button type="button" class="btn" data-wt="new">새 곡 시작</button>' : ''}</div>`
      : '<p>코드를 누르면 바꿀 수 있어요.</p>';
    $('#wtool').classList.toggle('stay', !!cur); $('#wbars').className = `wbars${c.mel ? '' : ' only'}${b - a === 1 ? ' one' : ''}`;
    $('#wbars').innerHTML = Array.from({ length: b - a }, (_, x) => { const i = a + x; return `<div class="wb" data-b="${i}"><button type="button" class="wc${isCh && cur.bar === i ? ' cur' : ''}" data-wc="${i}" ${c.chords ? '' : 'disabled'} aria-label="${i + 1}마디 코드 ${d.ch[i] || '비어 있음'}"><small>${i + 1}</small>${d.ch[i] ? T.symbol(T.parse(d.ch[i]).root, T.parse(d.ch[i]).q) : '?'}</button>${c.mel ? `<div class="wcells">${[0, 1, 2, 3].map(j => cellHTML(i, j)).join('')}</div>` : ''}</div>`; }).join('');
    $('#wneed').innerHTML = [...need].map(([n, t]) => `<li class="${k[n] ? 'on' : ''}">${t}</li>`).join('');
    marks(); if (cur) { const e = $(`.wb[data-b="${cur.bar}"]`), p = $('#pane'), top = e.offsetTop - p.offsetTop - $('#wtool').offsetHeight - 24, bot = e.offsetTop - p.offsetTop + e.offsetHeight + 70; if (top < p.scrollTop) p.scrollTop = Math.max(0, top); else if (bot > p.scrollTop + p.clientHeight) p.scrollTop = Math.min(top, bot - p.clientHeight); }
  };
  const put = v => { // 칸을 채우고 다음 칸으로
    if (!cur || cur.cell === undefined) return; if (SQ) quietSeq(); const { bar, cell } = cur; if (v === -1 && bar === a && cell === 0) return; d.mel[bar][cell] = v; keep();
    go(cell < 3 ? { bar, cell: cell + 1 } : bar + 1 < b ? c.chords && !d.ch[bar + 1] ? { bar: bar + 1 } : { bar: bar + 1, cell: 0 } : find());
  };
  const click = e => {
    const x = e.target.closest('button'); if (!x) return; const t = x.dataset; Voice.hush();
    if (t.cell) { const [i, j] = t.cell.split(':').map(Number); if (d.mel[i][j] > 0) A.chord([d.mel[i][j]], { dur: .8 }); go({ bar: i, cell: j }); }
    else if (t.wc) go({ bar: +t.wc });
    else if (t.cho) { const i = cur.bar; if (SQ) quietSeq(); d.ch[i] = t.cho; keep(); const p = T.parse(t.cho); A.chord([T.bassMidi(T.pc(p.root)), ...W.under(p).map(q => q.midi)], { dur: 1.4 }); let n = null; for (let k = i + 1; k < b && !n; k++) if (!d.ch[k]) n = { bar: k }; go(n || find() || (c.mel ? { bar: i, cell: 0 } : { bar: i })); }
    else if (t.wt === 'rest') put(0); else if (t.wt === 'tie') put(-1);
    else if (t.wt === 'del') { let p = cur && cur.cell !== undefined ? { ...cur } : { bar: b - 1, cell: 3 }; if (empty(p.bar, p.cell)) { if (p.cell) p.cell--; else if (p.bar > a) p = { bar: p.bar - 1, cell: 3 }; } d.mel[p.bar][p.cell] = null; keep(); go(p); }
    else if (t.wt === 'copy') { const n = b - a; for (let i = 0; i < n; i++) { d.ch[a + i] = d.ch[a - n + i]; d.mel[a + i] = [...d.mel[a - n + i]]; } keep(); go(find()); }
    else if (t.wt === 'new') { const f = W.blank(c.bars); Object.assign(d, f, { title: '' }); saved = null; got.heard = got.save = false; keep(); $('#wr').innerHTML = ''; go(find()); }
  };
  const icon = on => { const e = $('#wplay'); if (e) { e.innerHTML = on ? ICO.stop : ICO.play; e.setAttribute('aria-label', on ? '멈추기' : '처음부터 듣기'); } };
  const play = async () => {
    Voice.hush(); const p = W.sound(d, { a, b }); if (!p.list.length) return fb(s.no, 'bad'); const was = cur; cur = null; draw(); icon(true);
    const all = full(), hold = { at: p.total - .05, ms: [], dur: .05, dim: 1 }, beats = Array.from({ length: (b - a) * 4 }, (_, i) => ({ at: i * p.beat, ms: [], dur: .1, dim: 1, on: () => { const bar = a + (i >> 2); document.querySelectorAll('.wb .now').forEach(e => e.classList.remove('now')); $(`[data-cell="${bar}:${i % 4}"]`)?.classList.add('now'); if (i % 4 === 0) { document.querySelectorAll('.wb').forEach(e => e.classList.toggle('play', +e.dataset.b === bar)); const e = $(`.wb[data-b="${bar}"]`), q = $('#pane'); if (e) q.scrollTop = Math.max(0, e.offsetTop - q.offsetTop - 90); head(d.ch[bar] ? T.symbol(T.parse(d.ch[bar]).root, T.parse(d.ch[bar]).q) : '', `${bar + 1}마디`, 0); } } }));
    const done = await playList([...p.list, ...beats, hold]); if (L !== me) return; icon(false); head(lessonOf(U.les).t, need.has('save') && !got.save ? '마음에 들면 저장하세요' : '고치고 다시 들어도 좋아요', 1); cur = done ? null : was; draw();
    if (!done) return; if (!all) { cur = find(); draw(); return TC ? tell([{ id: key + '-no', text: s.no }], 'bad') : fb(s.no, 'bad'); }
    got.heard = true; draw(); if (!need.has('save')) finish(); else if (got.save) finish();
  };
  const finish = () => { const first = !L.done; L.done = true; pass(); fb(s.ok, 'good'); $('.lrow').scrollIntoView({ block: 'end' }); if (first) after(300, true); };
  function store(e) {
    e.preventDefault(); document.activeElement?.blur?.(); if (!full() || !got.heard) return TC ? tell([{ id: key + '-no', text: s.no }], 'bad') : fb(s.no, 'bad');
    const old = d.sid && Songs.get(d.sid), title = $('#wtitle').value.trim() || old?.title || freeTitle();
    const r = Songs.put({ ...(old && !old.del ? old : { pat: 'two', bpm: 92, key: CMAJ }), id: old && !old.del ? d.sid : Songs.newId(), title, text: d.ch.join(' '), srcKey: old && !old.del ? old.srcKey : CMAJ, mel: c.mel ? W.enc(d.mel) : '' });
    if (!r) return fb('저장하지 못했어요. 다시 눌러 주세요.', 'bad'); d.sid = r.id; d.title = title; $('#wtitle').value = title; keep(); d.ts = U.comp[c.own].ts = Math.max(d.ts, r.ts); save(); got.save = true; draw(); finish();
  }
  $('#wplay').onclick = () => SQ ? quietSeq() : play();
  if (wide) { menu(true); K.need = 0; K.layout(); }
  K.set([], { onHit: m => { if (SQ) quietSeq(); if (c.mel && cur?.cell !== undefined) { if (m < W.LOW || m > W.HIGH) return; put(m); } } }); K.show(60, 72);
  me.stop = () => quietSeq(); me.d = d; go(find()); $('#pane').scrollTop = 0;
}

/* ---------- 3. 연습 ---------- */
const LV = { build: { 1: ['maj', 'm'], 2: ['maj', 'm', 'dim', 'aug', 'sus4', 'sus2'], 3: ['7', 'maj7', 'm7', 'm7b5', 'dim7', '6', 'add9'] }, ear: { 1: ['maj', 'm'], 2: ['maj', 'm', 'dim', 'aug', 'sus4'], 3: ['7', 'maj7', 'm7', 'dim7'] } };
LV.name = LV.build;
const LVN = { build: ['', '흰건반 근음, 메이저와 마이너', '열두 근음, 세 음 코드', '열두 근음, 네 음 코드'], ear: ['', '밝은 소리와 어두운 소리', '세 음 코드 다섯 가지', '7 코드 네 가지'] }; LVN.name = LVN.build;
let Z = null, popped = false;
const itemRoot = (p, q) => T.bestRoot(p, q);
function newQ() {
  const { qt, ql } = U, qs = LV[qt][ql], rp = ql === 1 && qt !== 'ear' ? [0, 2, 4, 5, 7, 9, 11] : [...Array(12).keys()];
  const weak = Object.keys(P.weak).filter(k => { const [t, p, q] = k.split(':'); return t === qt && qs.includes(q) && (qt === 'ear' || rp.includes(+p)) && k !== Z?.id; });
  let p, q, id, n = 0;
  if (weak.length && Math.random() < .4) { [, p, q] = pick(weak).split(':'); p = qt === 'ear' ? pick(rp) : +p; }
  else do { p = pick(rp); q = pick(qs); } while (n++ < 9 && Z && (qt === 'ear' ? Z.last2 === q && Z.q === q : Z.id === `${qt}:${p}:${q}`));
  id = qt === 'ear' ? `ear:x:${q}` : `${qt}:${p}:${q}`;
  Z = { id, p, q, root: itemRoot(p, q), last2: Z?.q, clean: true, done: false, sel: new Set() };
  if (qt === 'ear') Z.opts = qs.map(x => ({ q: x, t: T.Q[x].ko }));
  if (qt === 'name') {
    const all = []; for (const rr of rp) for (const x of qs) all.push({ p: rr, q: x });
    const near = shuffle(all.filter(o => o.p === p || o.q === q)), rest = shuffle(all), out = [{ p, q }];
    for (const o of [...near, ...rest]) { if (out.length === 4) break; const s = T.pcs(itemRoot(o.p, o.q), o.q); if (out.every(x => !same(T.pcs(itemRoot(x.p, x.q), x.q), s))) out.push(o); }
    Z.opts = shuffle(out).map(o => ({ ...o, t: T.symbol(itemRoot(o.p, o.q), o.q) }));
  }
}
const vz = () => T.voice(Z.root, Z.q);
function miss() { Z.clean = false; P.weak[Z.id] = 2; save(true); }
function solved() {
  Z.done = true; popped = false;
  if (Z.clean) { if (P.weak[Z.id]) { P.weak[Z.id]--; if (P.weak[Z.id] <= 0) delete P.weak[Z.id]; } grape(); popped = true; }
}
// 무엇이 다른지 짚어 준다
function diff(ms) {
  const ts = T.tones(Z.root, Z.q), have = new Set(ms.map(pcOf)), miss = ts.filter(t => !have.has(t.pc)), extra = [...have].filter(p => !ts.some(t => t.pc === p));
  if (miss.length === 1 && extra.length === 1) { const d = T.mod(miss[0].pc - extra[0] + 6, 12) - 6, deg = `${miss[0].deg}도 음`; if (Math.abs(d) <= 2) return `거의 다 왔어요. ${deg}을 ${Math.abs(d)}칸 ${d > 0 ? '올려' : '내려'} 보세요.`; }
  if (!extra.length) return `지금까지 누른 음은 모두 맞아요. ${miss.length}개가 더 있어요.`;
  if (!miss.length) return `필요한 음은 다 있어요. 남는 음 ${extra.length}개를 빼세요.`;
  return `맞는 음은 ${ts.length - miss.length}개예요. 근음 ${nm(Z.root)}에서 ${ts.slice(1).map((t, i) => t.semi - ts[i].semi + '칸').join(', ')}을 세어 보세요.`;
}
function practice(fresh) {
  if (!Z || fresh) newQ();
  const { qt } = U, sy = T.symbol(Z.root, Z.q), n = P.grapes % 10, full = popped && n === 0 && P.grapes;
  const ear = qt === 'ear';
  head(Z.done ? sy : qt === 'build' ? `${sy} 코드를 만들어 보세요` : ear ? '어떤 코드로 들리나요?' : '이 코드의 이름은?', Z.done ? T.Q[Z.q].ko : qt === 'build' ? `${T.Q[Z.q].ko} · 누른 건반을 다시 누르면 빠져요` : ear ? '소리를 몇 번이든 다시 들어도 돼요' : '가장 왼쪽 음이 근음이에요', !Z.done);
  acts(Z.done ? '<button class="round go" id="nx" type="button">다음</button>' : qt === 'build' ? '<button class="round wideonly" id="chk2" type="button">확인</button>' : `<button class="round go" id="hear" type="button" aria-label="다시 듣기">${ICO.play}</button>`);
  const v = vz();
  if (Z.done) { const ms = qt === 'build' && Z.sel.size && same([...Z.sel].map(pcOf), v.map(t => t.pc)) ? [...Z.sel].sort((a, b) => a - b).map(m => ({ ...v.find(t => t.pc === pcOf(m)), midi: m })) : v; K.set(ms); K.show(ms[0].midi, ms.at(-1).midi); strip(ms); }
  else if (qt === 'build') { K.set([], { sel: Z.sel, onSel: () => { const ms = [...Z.sel]; if (same(ms.map(pcOf), v.map(t => t.pc))) { solved(); const s = ms.sort((a, b) => a - b); A.chord(s); practice(); say('맞았어요, ' + sy); } } }); if (!Z.sel.size) K.show(Math.min(v[0].midi, 65), Math.min(v[0].midi, 65) + 14); msg('음을 다 누르면 바로 채점돼요.'); }
  else if (ear) { K.set([]); msg('답을 고르면 건반에 보여 드려요.'); }
  else { K.set(v.map(t => ({ ...t, role: 'rx', label: '' })), {}); K.show(v[0].midi, v.at(-1).midi); msg('근음에서 몇 칸씩 떨어져 있는지 세어 보세요.'); }
  const weak = Object.keys(P.weak).filter(k => !/^(ear|n|g):/.test(k)).slice(0, 8).map(k => k.split(':'));
  $('#pane').innerHTML = `<div class="prac">${bunch(full ? 10 : n, popped)}<div>${Z.done
      ? `<p class="say">${Z.clean ? (full ? '한 송이를 다 채웠어요!' : '맞았어요. 포도 한 알을 채웠어요.') : '이 코드는 잠시 뒤에 다시 나와요.'}</p>`
      : `<p class="fb" id="fb">${n ? `이번 송이에 ${n}알 모았어요. ${10 - n}알 남았어요.` : '한 번에 맞히면 포도 한 알이 채워져요.'}</p>`}
      ${qt === 'build' && !Z.done ? '<div class="row mt"><button type="button" class="btn main" id="chk">확인</button><button type="button" class="btn" id="clr">지우기</button><button type="button" class="btn" id="tell">답 보기</button></div>' : ''}</div></div>
    ${Z.opts && (qt !== 'build') ? `<div class="ans mt">${Z.opts.map((o, i) => { const right = o.q === Z.q && (ear || o.p === Z.p); return `<button type="button" data-o="${i}" ${Z.done ? 'disabled' : ''} class="${Z.done && right ? 'ok' : Z.bad?.has(i) ? 'no' : ''}">${o.t}</button>`; }).join('')}</div>` : ''}
    <div class="split mt"><div><h3>연습 종류</h3>${seg('qt', [['build', '눌러서 만들기'], ['name', '보고 이름 맞히기'], ['ear', '듣고 맞히기']], qt, '연습 종류')}</div>
    <div><h3>단계</h3>${seg('ql', [[1, '1'], [2, '2'], [3, '3']], U.ql, '단계')}<p class="note mt">${LVN[qt][U.ql]}</p></div></div>
    ${weak.length ? `<h3>다시 볼 코드</h3><p class="note">틀린 코드예요. 두 번 이어서 맞히면 여기서 빠져요. 누르면 건반에서 볼 수 있어요.</p><div class="chips mt">${weak.filter((k, i) => weak.findIndex(x => x[1] === k[1] && x[2] === k[2]) === i).map(([, p, q]) => `<button type="button" data-see="${p}:${q}">${T.symbol(itemRoot(+p, q), q)}</button>`).join('')}</div>` : ''}
    ${P.days[today()] ? `<p class="note mt">오늘 모은 포도알은 ${P.days[today()]}개예요.</p>` : ''}`;
  popped = false;
  cap(Z.opts && !Z.done && qt !== 'build' ? `<div class="opts">${Z.opts.map((o, i) => `<button type="button" data-o="${i}" ${Z.bad?.has(i) ? 'disabled' : ''}>${o.t}</button>`).join('')}</div>` : '');
  if ($('#nx')) $('#nx').onclick = () => { practice(true); if (ear2()) hearQ(); };
  if ($('#hear')) $('#hear').onclick = hearQ;
  const fb = t => { $('#fb').textContent = t; $('#fb').className = 'fb bad'; if (qt === 'build') cap(esc(t), 'bad'); say(t); };
  if ($('#chk')) {
    $('#chk').onclick = () => { if (!Z.sel.size) return fb('먼저 건반을 눌러 주세요.'); miss(); fb(diff([...Z.sel])); };
    $('#chk2').onclick = () => $('#chk').click();
    $('#clr').onclick = () => { Z.sel.clear(); K.paint(); }; $('#tell').onclick = () => { miss(); Z.sel.clear(); Z.done = true; ring(v); practice(); };
  }
  document.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
    const o = Z.opts[+b.dataset.o]; if (Z.done) return;
    if (o.q === Z.q && (ear || o.p === Z.p)) { solved(); practice(); ring(vz()); say('맞았어요, ' + sy); }
    else { miss(); (Z.bad ||= new Set()).add(+b.dataset.o); b.className = 'no'; b.disabled = true; if (ear) { A.chord(T.voice(Z.root, o.q).map(t => t.midi)); setTimeout(hearQ, 1500); fb(`방금 들린 것이 ${o.t}예요. 이어서 문제 소리를 다시 들려 드려요.`); } else fb('근음부터 칸 수를 다시 세어 보세요.'); }
  });
}
const ear2 = () => U.qt === 'ear';
function hearQ() { if (U.tab === 'practice' && Z && !Z.done) A.chord(vz().map(t => t.midi)); }

/* ---------- 4. 반주 ---------- */
const c = (d, s, q = 'maj') => ({ d: d - 1, s, q });
const PRE = {
  hymn: { m: 'M', t: '찬송가 기본', c: [c(1, 0), c(4, 5), c(1, 0), c(5, 7), c(1, 0), c(4, 5), c(5, 7, '7'), c(1, 0)] },
  four: { m: 'M', t: '네 코드로 도는 노래', c: [c(1, 0), c(5, 7), c(6, 9, 'm'), c(4, 5)] },
  ballad: { m: 'M', t: '잔잔한 순환', c: [c(1, 0), c(6, 9, 'm'), c(4, 5), c(5, 7)] },
  desc: { m: 'M', t: '계단처럼 내려가기', c: [c(1, 0), c(5, 7), c(6, 9, 'm'), c(3, 4, 'm'), c(4, 5), c(1, 0), c(4, 5), c(5, 7)] },
  jazz: { m: 'M', t: '2-5-1로 돌아오기', c: [c(2, 2, 'm7'), c(5, 7, '7'), c(1, 0, 'maj7'), c(1, 0, 'maj7')] },
  amen: { m: 'M', t: '아멘 마침', c: [c(1, 0), c(5, 7), c(4, 5), c(1, 0)] },
  blues: { m: 'M', t: '블루스 열두 마디', c: [1, 1, 1, 1, 4, 4, 1, 1, 5, 4, 1, 5].map(d => c(d, { 1: 0, 4: 5, 5: 7 }[d], '7')) },
  minor: { m: 'm', t: '마이너 기본', c: [c(1, 0, 'm'), c(4, 5, 'm'), c(5, 7, '7'), c(1, 0, 'm')] },
  fall: { m: 'm', t: '한 칸씩 내려가는 마이너', c: [c(1, 0, 'm'), c(7, 10), c(6, 8), c(5, 7)] },
  wide: { m: 'm', t: '넓은 마이너', c: [c(1, 0, 'm'), c(6, 8), c(3, 3), c(7, 10)] },
};
// 한 마디의 설계도. 그림과 소리가 모두 이 표에서 나오므로 서로 어긋날 수 없다. [시작 칸, 손, 무엇, 길이]
const PAT = {
  one: { t: '한 번에 길게', m: '4/4', n: 8, b: 2, e: [[0, 'L', 'bass', 8], [0, 'R', 'all', 8]] },
  four: { t: '또박또박', m: '4/4', n: 8, b: 2, e: [[0, 'L', 'bass', 4], [4, 'L', 'bass', 4], [0, 'R', 'all', 2], [2, 'R', 'all', 2], [4, 'R', 'all', 2], [6, 'R', 'all', 2]] },
  two: { t: '쿵짝 쿵짝', m: '4/4', n: 8, b: 2, e: [[0, 'L', 'bass', 2], [4, 'L', 'five', 2], [2, 'R', 'all', 2], [6, 'R', 'all', 2]] },
  roll: { t: '펼쳐서 잔잔히', m: '4/4', n: 8, b: 2, e: [[0, 'L', 'bass', 8], ...[0, 2, 1, 2, 0, 2, 1, 2].map((k, i) => [i, 'R', k, 1.6])] },
  waltz: { t: '왈츠 쿵짝짝', m: '3/4', n: 6, b: 2, e: [[0, 'L', 'bass', 2], [2, 'R', 'all', 2], [4, 'R', 'all', 2]] },
  flow: { t: '흐르는 물결', m: '6/8', n: 6, b: 3, e: [[0, 'L', 'bass', 6], [1, 'R', 0, 1.6], [2, 'R', 1, 1.6], [3, 'R', 2, 1.6], [4, 'R', 1, 1.6], [5, 'R', 0, 1.6]] },
};
let song = [], S = null; // S = 재생 중 상태
const keyName = k => T.name(k.n) + (k.mode === 'm' ? 'm' : '') + '조';
function readSong(txt) { const w = txt.split(/[\s|,]+/).filter(Boolean), out = [], bad = []; for (const x of w) { const p = T.parse(x); p ? out.push(p) : bad.push(x); } return { out, bad }; }
function build() {
  let rel = PRE[U.prog]?.c;
  const mine = U.prog === 'mine' ? Songs.get(U.sid) : null;
  if (U.prog === 'mine') { const r = mine ? readSong(mine.text).out : []; rel = r.length ? r.map(x => T.rel(mine.srcKey, x)) : null; }
  if (!rel) { U.prog = U.key.mode === 'm' ? 'minor' : 'hymn'; rel = PRE[U.prog].c; }
  if (U.prog !== 'mine' && PRE[U.prog].m !== U.key.mode) { U.prog = U.key.mode === 'm' ? 'minor' : 'hymn'; rel = PRE[U.prog].c; }
  const mel = mine?.mel ? W.dec(mine.mel, rel.length) : null, sh = mel ? W.shift(mine.srcKey.n, U.key.n) : 0; if (mel && PAT[U.pat].m !== '4/4') U.pat = 'two';
  let prev = null;
  song = rel.map((r, i) => { const a = T.abs(U.key, r); // 겹임시표가 나오면 읽기 쉬운 이름으로
    if (Math.abs(a.root.a) > 1) a.root = T.bestRoot(T.pc(a.root), a.q); if (a.bass && Math.abs(a.bass.a) > 1) a.bass = T.spellings(T.pc(a.bass))[0];
    const R = mel ? W.under(a) : T.lead(a, prev); prev = R; const ts = T.tones(a.root, a.q), bn = a.bass || a.root, bm = T.bassMidi(T.pc(bn)), bt = ts.find(t => t.pc === T.pc(bn)), f = ts.find(t => t.deg === 5);
    let fm = T.bassMidi(f.pc); const mk = (t, m, n) => ({ ...(t || { role: 'rx', label: '' }), n, midi: m });
    return { a, r, sym: T.symbol(a.root, a.q, a.bass), deg: T.degLabel(r.d + 1, r.s) + '도', R, bass: mk(bt, bm, bn), five: mk(f, fm, f.n) }; });
  if (mel) for (const n of W.notes(mel)) (song[n.bar].mel ||= []).push({ cell: n.cell, midi: n.midi + sh, len: n.len });
  song.mel = !!mel;
}
const evs = (ch, e) => e[2] === 'bass' ? [ch.bass] : e[2] === 'five' ? [ch.five] : e[2] === 'all' ? ch.R : [ch.R[Math.min(e[2], ch.R.length - 1)]];
function playStage(i = 0) {
  const ch = song[i], nx = song[(i + 1) % song.length];
  head(ch.sym, `${keyName(U.key)} ${ch.deg} · 다음은 ${nx.sym}`);
  K.set([ch.bass, ...ch.R], { dense: !!S }); if (S) K.go(0); else K.show(ch.R[0].midi, ch.R.at(-1).midi); msg(`왼손 <b>${nm(ch.bass.n)}</b> &nbsp; 오른손 <b>${ch.R.map(t => nm(t.n)).join(', ')}</b>`);
  document.querySelectorAll('[data-bar]').forEach(b => { const on = +b.dataset.bar === i; b.classList.toggle('on', on); on ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); });
}
function playActs() { acts(`<button class="round go" id="go" type="button" aria-label="${S ? '멈추기' : '반주 듣기'}">${S ? ICO.stop : ICO.play}</button>`); $('#go').onclick = () => S ? stop() : start(); }
function gridHTML() {
  const p = PAT[U.pat], ch = song[S?.bar || 0], row = h => { let o = '', i = 0; const es = p.e.filter(e => e[1] === h).sort((a, b) => a[0] - b[0]); while (i < p.n) { const e = es.find(x => x[0] === i), nxt = es.find(x => x[0] > i)?.[0] ?? p.n, w = e ? Math.max(1, Math.min(nxt - i, Math.round(e[3]))) : 1; o += e ? `<i class="${h}" data-s="${i}" style="grid-column:span ${w}">${e[2] === 'all' ? '코드' : evs(ch, e).map(t => nm(t.n)).join('')}</i>` : '<i></i>'; i += w; } return o; };
  return `<div class="grid" style="grid-template-columns:48px repeat(${p.n},minmax(0,1fr))" role="img" aria-label="${p.t}, ${p.m} 한 마디 그림"><span></span>${Array.from({ length: p.n / p.b }, (_, i) => `<em style="grid-column:span ${p.b}">${i + 1}박</em>`).join('')}<span>오른손</span>${row('R')}<span>왼손</span>${row('L')}</div>`;
}
function start() {
  if (!A.start()) return; A.hush();
  S = { bar: 0, step: 0, t: A.ctx.currentTime + .12, notes: [], q: [] }; S.iv = setInterval(tick, 25); playStage(0); tick(); playActs(); requestAnimationFrame(frame);
}
function stop(redraw = true) { if (!S) return; clearInterval(S.iv); S.notes.forEach(n => n?.kill()); S = null; if (redraw) { playActs(); playStage(0); document.querySelectorAll('.grid .now').forEach(x => x.classList.remove('now')); } }
function tick() {
  if (!S) return; const ctx = A.ctx;
  if (ctx.state !== 'running') return;
  if (S.t < ctx.currentTime - .3) S.t = ctx.currentTime + .05; // 화면이 가려졌다 돌아왔을 때
  while (S.t < ctx.currentTime + .14) {
    const p = PAT[U.pat], len = 60 / U.bpm / p.b; if (S.step >= p.n) { S.step = 0; S.bar++; } if (S.bar >= song.length) S.bar = 0;
    const ch = song[S.bar], ms = [];
    for (const e of p.e) if (e[0] === S.step) for (const t of evs(ch, e)) { S.notes.push(A.note(t.midi, { at: S.t, dur: e[3] * len * .96, vel: e[1] === 'L' ? .72 : typeof e[2] === 'number' ? .5 : .4 })); ms.push([t.midi, e[3] * len]); }
    if (U.mel && ch.mel && S.step % 2 === 0) for (const n of ch.mel) if (n.cell === S.step / 2) { const w = n.len * 2 * len; S.notes.push(A.note(n.midi, { at: S.t, dur: w * .96, vel: .95 })); ms.push([n.midi, w]); }
    if (U.click && S.step % p.b === 0) A.click(S.t, S.step === 0);
    S.q.push({ t: S.t, bar: S.bar, step: S.step, ms }); S.step++; S.t += len; if (S.notes.length > 60) S.notes.splice(0, 30);
  }
}
let shown = -1;
function frame() {
  if (!S) { shown = -1; return; }
  const now = A.ctx.currentTime - (A.ctx.outputLatency || 0);
  while (S.q.length && S.q[0].t <= now) {
    const e = S.q.shift(); if (e.bar !== shown) { shown = e.bar; playStage(e.bar); $('#gridbox').innerHTML = gridHTML(); }
    e.ms.forEach(([m, d]) => { K.light([m], true); setTimeout(() => K.light([m], false), Math.min(d * 900, 500)); });
    document.querySelectorAll('.grid i').forEach(x => x.classList.toggle('now', +x.dataset.s === e.step));
  }
  requestAnimationFrame(frame);
}
function setKey(k) {
  const m = U.prog === 'mine' && Songs.get(U.sid); if (m && m.srcKey.mode !== k.mode) k = { mode: m.srcKey.mode, n: (m.srcKey.mode === 'm' ? T.MINORS : T.KEYS)[T.keyIndex(k)] }; // 곡의 장단조는 그대로 두고 조만 옮긴다
  U.key = k; save(); build(); const was = S; if (was) { was.q = []; shown = -1; if (was.bar >= song.length) was.bar = 0; } playPane(); playStage(was?.bar || 0); }
function wheel() {
  const C = 160, at = (r, a) => [C + r * Math.sin(a), C - r * Math.cos(a)].map(x => x.toFixed(1)), st = Math.PI / 6, cur = T.keyIndex(U.key);
  const seg = (i, r1, r2) => { const a = (i - .5) * st, b = (i + .5) * st; return `M${at(r2, a)}A${r2} ${r2} 0 0 1 ${at(r2, b)}L${at(r1, b)}A${r1} ${r1} 0 0 0 ${at(r1, a)}Z`; };
  let h = ''; for (const mode of ['M', 'm']) for (let i = 0; i < 12; i++) { const n = (mode === 'm' ? T.MINORS : T.KEYS)[i], on = U.key.mode === mode && i === cur, d = T.mod(i - cur, 12), nb = U.key.mode === mode && (d === 1 || d === 11), [x, y] = at(mode === 'm' ? 78 : 130, i * st), s = T.name(n) + (mode === 'm' ? 'm' : '');
    h += `<g role="button" tabindex="${on ? 0 : -1}" data-key="${mode}${i}" aria-pressed="${on}" aria-label="${s}조" class="${on ? 'on' : nb ? 'nb' : ''}"><path d="${mode === 'm' ? seg(i, 50, 104) : seg(i, 104, 158)}"/><text class="c" x="${x}" y="${nb ? y - 7 : y}">${s}</text>${nb ? `<text class="cs" x="${x}" y="${+y + 10}">${d === 1 ? '5도' : '4도'}</text>` : ''}</g>`; }
  const ac = T.accidentals(U.key); return `<svg id="wheel" viewBox="0 0 320 320" role="group" aria-label="5도권에서 조 고르기">${h}<text class="c" x="160" y="152">${keyName(U.key)}</text><text class="cs" x="160" y="172">${ac ? (ac > 0 ? '♯ ' : '♭ ') + Math.abs(ac) + '개' : '임시표 없음'}</text></svg>`;
}
const sameKey = (a, b) => a.mode === b.mode && T.pc(a.n) === T.pc(b.n);
const SAVED = { sync: '계정에 저장돼 있어서 다른 기기에서 열어도 보여요.', wait: '이 기기에 저장했고, 계정에도 올리는 중이에요.', local: '지금은 이 기기에만 저장돼요.', error: '이 기기에는 저장했지만 계정에는 아직 올리지 못했어요.', fail: '저장하지 못했어요. 창을 닫으면 사라질 수 있어요.' };
let undo = null, smsg = '';
function songBar() {
  const e = $('#songbar'); if (!e) return; const m = U.prog === 'mine' ? Songs.get(U.sid) : null; e.hidden = !m; if (!m) return;
  const k = !sameKey(m.key, U.key); if ($('#keep2')) $('#keep2').hidden = m.del || !k; const o = m.pat !== U.pat || m.bpm !== U.bpm;
  e.innerHTML = `<h3>${esc(m.title)}</h3><p class="note">${m.del ? '지운 곡이에요.' : k ? `저장한 조는 ${keyName(m.key)}, 지금은 ${keyName(U.key)}예요.` : o ? '반주 모양이나 빠르기가 저장한 것과 달라요.' : `${keyName(m.key)}로 저장한 곡이에요.`}</p>` +
    (m.del ? `<div class="chips mt"><button type="button" data-und="${m.id}">되살리기</button></div>` : k || o ? `<div class="chips mt"><button type="button" id="revert">저장한 대로</button><button type="button" id="keep" data-keep="1">지금대로 저장</button></div>` : '');
}
const songRow = m => `<li data-t="${esc(m.title.toLowerCase())}"><button type="button" class="open" data-open="${m.id}" ${U.prog === 'mine' && U.sid === m.id ? 'aria-current="true"' : ''}><b>${esc(m.title)}</b><small>${keyName(m.key)}${sameKey(m.key, m.srcKey) ? '' : `, 적을 때는 ${keyName(m.srcKey)}`} · ${readSong(m.text).out.length}마디${m.mel ? ', 멜로디 있음' : ''}</small></button>${m.mel && readSong(m.text).out.length === 8 ? `<button type="button" class="btn" data-tune="${m.id}" aria-label="${esc(m.title)} 가락 고치기">가락</button>` : ''}<button type="button" class="btn" data-ed="${m.id}" aria-label="${esc(m.title)} 고치기">고치기</button><button type="button" class="btn" data-del="${m.id}" aria-label="${esc(m.title)} 지우기">지우기</button></li>`;
function songList() {
  const e = $('#slist'); if (!e) return; const l = Songs.list(), t = Songs.trash(), u = undo && Songs.get(undo), q = $('#sfind')?.value || '', open = e.querySelector('details')?.open;
  e.innerHTML = (smsg ? `<p class="fb good" role="status">${esc(smsg)}</p>` : '') + (u?.del ? `<div class="undo" role="status"><span>지웠어요: ${esc(u.title)}</span><button type="button" class="btn main" data-und="${u.id}">되돌리기</button></div>` : '') +
    (l.length > 7 ? `<label for="sfind">곡 찾기</label><input type="text" id="sfind" autocomplete="off" value="${esc(q)}">` : '') +
    (l.length ? `<ul class="songs">${l.map(songRow).join('')}</ul><p class="note mt">${SAVED[Songs.status()]}</p>` : '<p class="note">아직 저장한 곡이 없어요. 아는 곡의 코드를 적어 두면 언제든 조를 바꿔 칠 수 있어요.</p>') +
    (t.length ? `<details ${open ? 'open' : ''}><summary>지운 곡 ${t.length}개</summary><ul class="songs">${t.map(m => `<li><span class="open"><b>${esc(m.title)}</b><small>${keyName(m.key)}</small></span><button type="button" class="btn" data-und="${m.id}">되살리기</button></li>`).join('')}</ul></details>` : '');
  const f = $('#sfind'), run = () => e.querySelectorAll('.songs li[data-t]').forEach(x => { x.hidden = !x.dataset.t.includes(f.value.trim().toLowerCase()); }); if (f) { f.oninput = run; if (q) run(); }
}
const keyVal = k => k.mode + T.keyIndex(k);
function draftOf(id) { if (U.drafts[id]) return U.drafts[id]; const m = Songs.get(id); return m ? { title: m.title, text: m.text, ok: keyVal(m.srcKey) } : { title: '', text: '', ok: '' }; }
function editor() {
  const e = $('#sedit'); if (!e) return; const id = U.edit || (Songs.list().length ? null : 'new');
  if (!id) { e.innerHTML = '<div class="row mt"><button type="button" class="btn main" data-ed="new">새 곡 적기</button></div>'; return; }
  const d = draftOf(id), old = Songs.get(id);
  e.innerHTML = `<h3>${old ? '곡 고치기' : '새 곡 적기'}</h3><p class="note">마디마다 코드 하나씩, 띄어서 적으세요. 조를 바꿔 쳐도 여기 적은 코드는 그대로 남아요.</p>
    <form id="sf" class="mt"><label for="stitle">곡 이름</label><input type="text" id="stitle" maxlength="60" value="${esc(d.title)}" placeholder="비워 두면 내 곡 번호를 붙여요" autocomplete="off">
    <label class="mt" for="song">코드</label><textarea id="song" rows="3" maxlength="1500" placeholder="G D/F# Em C G D7 G" autocomplete="off" autocapitalize="off" spellcheck="false">${esc(d.text)}</textarea>
    <label class="mt" for="ok">적은 코드의 조</label><select id="ok"><option value="">자동으로 알아내기</option>${['M', 'm'].map(m => (m === 'm' ? T.MINORS : T.KEYS).map((n, i) => `<option value="${m}${i}" ${d.ok === m + i ? 'selected' : ''}>${T.name(n)}${m === 'm' ? 'm' : ''}조</option>`).join('')).join('')}</select>
    <p class="fb mt" id="serr" role="status"></p><div class="row"><button class="btn main">저장하고 치기</button>${Songs.list().length ? '<button type="button" class="btn" id="cancel">닫기</button>' : ''}</div></form>`;
  $('#sf').oninput = () => { U.drafts[id] = { title: $('#stitle').value, text: $('#song').value, ok: $('#ok').value }; save(); };
  $('#sf').onsubmit = ev => {
    ev.preventDefault(); const text = $('#song').value.trim(), { out, bad } = readSong(text), er = $('#serr'), no = t => { er.className = 'fb mt bad'; er.textContent = t; };
    if (bad.length) return no(`읽지 못한 코드가 있어요: ${bad.slice(0, 4).join(', ')}`);
    if (!out.length) return no('코드를 한 개 이상 적어 주세요.');
    if (out.length > 64) return no('64마디까지 넣을 수 있어요.');
    const v = $('#ok').value, src = v ? keyOf(v) : T.guessKey(out), m = Songs.get(id); let title = $('#stitle').value.trim();
    if (!title) { const have = new Set(Songs.list().map(x => x.title)); let i = 1; while (have.has(`내 곡 ${i}`)) i++; title = `내 곡 ${i}`; }
    // 적은 조가 그대로면 저장해 둔 치는 조도 지키고, 적은 조가 바뀌면 그 조로 시작한다
    const keepKey = m && sameKey(m.srcKey, src), r = Songs.put({ id: m ? id : Songs.newId(), title, text, srcKey: src, key: keepKey ? m.key : src, pat: m ? m.pat : U.pat, bpm: m ? m.bpm : U.bpm, mel: m?.mel });
    if (!r) return no('저장하지 못했어요. 다시 눌러 주세요.');
    delete U.drafts[id]; U.edit = null; undo = null; smsg = v || m ? '저장했어요.' : `저장했어요. ${keyName(src)}로 읽었는데, 다르면 고치기에서 조를 골라 주세요.`; openSong(r.id); say(smsg);
  };
}
function openSong(id, play) {
  const m = Songs.get(id); if (!m) return; stop(false);
  Object.assign(U, { sid: id, prog: 'mine', src: 'mine', key: structuredClone(m.key), pat: PAT[m.pat] ? m.pat : 'two', bpm: m.bpm }); save(); build(); playPane(); playActs(); playStage(0); $('#pane').scrollTop = 0; if (play) start();
}
function playPane() {
  const ps = Object.entries(PRE).filter(([, p]) => p.m === U.key.mode).map(([k, p]) => [k, p.t]);
  $('#pane').innerHTML = `<div class="bars">${song.map((s, i) => `<button type="button" data-bar="${i}" aria-label="${i + 1}마디 ${s.sym} 듣기"><b>${s.sym}</b><small>${s.deg}</small></button>`).join('')}</div>
    <div id="songbar" class="mt" hidden></div>
    <div class="mt">${seg('src', [['pre', '연습용 순서'], ['mine', '내 곡']], U.src, '칠 것 고르기')}</div>
    ${U.src === 'mine' ? '<div id="slist" class="mt"></div><div id="sedit"></div>' : `<div class="mt">${chips('prog', ps, U.prog)}</div>`}
    <div class="split mt"><div><h3>반주 모양</h3>${chips('pat', Object.entries(PAT).filter(([, p]) => !song.mel || p.m === '4/4').map(([k, p]) => [k, p.t]), U.pat)}<div id="gridbox" class="mt">${gridHTML()}</div>
      <label class="mt" for="bpm">빠르기 <span id="bpmv">${U.bpm}</span></label><input type="range" id="bpm" min="40" max="160" step="2" value="${U.bpm}">
      <div class="chips"><button type="button" id="click" aria-pressed="${U.click}">박자 소리</button>${song.mel ? `<button type="button" id="mel" aria-pressed="${U.mel}">멜로디 소리</button>` : ''}</div></div>
    <div class="keysel"><h3 style="justify-self:start;margin:0">조 바꾸기</h3>${wheel()}<div class="row"><button type="button" class="btn" data-tr="-1">반음 내리기</button><button type="button" class="btn" data-tr="1">반음 올리기</button><button type="button" class="btn main" id="keep2" data-keep="1" hidden>이 조로 저장</button></div></div></div>`;
  songBar(); songList(); editor();
  const i = S ? S.bar : 0; document.querySelector(`[data-bar="${i}"]`)?.classList.add('on');
  $('#bpm').oninput = e => { U.bpm = +e.target.value; $('#bpmv').textContent = U.bpm; save(); songBar(); };
}
// 다른 기기에서 온 변경: 적고 있는 칸은 건드리지 않고 목록만 새로 그린다
Songs.onchange = what => {
  if (U.tab !== 'play' || !$('#songbar')) return; songList(); if (what !== 'data') return;
  if ($('#sedit') && !$('#sf') === !Songs.list().length) editor();
  if (U.prog === 'mine' && !S) { build(); const b = $('.bars'); b.innerHTML = song.map((s, i) => `<button type="button" data-bar="${i}" aria-label="${i + 1}마디 ${s.sym} 듣기"><b>${s.sym}</b><small>${s.deg}</small></button>`).join(''); playStage(0); }
  songBar();
};
const keyOf = v => ({ mode: v[0], n: (v[0] === 'm' ? T.MINORS : T.KEYS)[+v.slice(1)] });
function playTab() { build(); playPane(); playActs(); playStage(0); }

/* ---------- 5. 백업: 진도·설정·내 곡을 한 파일로 ---------- */
const BK_APP = 'podoal-piano', BK_VER = 1;
const BK_SET = ['root', 'q', 'inv', 'names', 'qt', 'ql', 'key', 'pat', 'bpm', 'click', 'mel', 'size', 'teach', 'rate', 'wide'];
const bkInts = (o, max = 1e6) => { const r = {}; if (!o || typeof o !== 'object' || Array.isArray(o)) return r; for (const k of Object.keys(o).slice(0, 500)) { const v = Math.floor(+o[k]); if (Number.isFinite(v) && v > 0) r[String(k).slice(0, 80)] = Math.min(max, v); } return r; };
const bkCleanP = p => { p = p && typeof p === 'object' && !Array.isArray(p) ? p : {}; return { les: bkInts(p.les, 1000), grapes: Math.max(0, Math.floor(+p.grapes) || 0), days: bkInts(p.days), weak: bkInts(p.weak, 99), best: bkInts(p.best, 3600000), ts: Number.isFinite(+p.ts) ? Math.max(0, +p.ts) : 0 }; };
const bkCleanSet = s => {
  const o = {}; if (!s || typeof s !== 'object' || Array.isArray(s)) return o;
  if (okNote(s.root)) o.root = { l: s.root.l, a: s.root.a };
  if (T.Q[s.q]) o.q = s.q;
  if (Number.isInteger(s.inv) && s.inv >= 0) o.inv = s.inv;
  if (['abc', 'do'].includes(s.names)) o.names = s.names;
  if (['build', 'name', 'ear'].includes(s.qt)) o.qt = s.qt;
  if ([1, 2, 3].includes(+s.ql)) o.ql = +s.ql;
  if (okNote(s.key?.n) && (s.key.mode === 'M' || s.key.mode === 'm')) o.key = { n: { l: s.key.n.l, a: s.key.n.a }, mode: s.key.mode };
  if (PAT0.includes(s.pat)) o.pat = s.pat;
  if (+s.bpm >= 40 && +s.bpm <= 160) o.bpm = Math.round(+s.bpm);
  for (const k of ['click', 'mel', 'teach', 'wide']) if (typeof s[k] === 'boolean') o[k] = s[k];
  if (['m', 'l'].includes(s.size)) o.size = s.size;
  if ([1, .85].includes(+s.rate)) o.rate = +s.rate;
  return o;
};
const bkData = () => ({ app: BK_APP, kind: 'backup', version: BK_VER, exportedAt: new Date().toISOString(), progress: bkCleanP(P), settings: Object.fromEntries(BK_SET.map(k => [k, U[k]])), songs: Songs.dump() });
const bkNow = () => ({ grapes: P.grapes, les: Object.keys(P.les).filter(k => P.les[k] > 0).length, songs: Songs.list().length });
let bkPending = null;
function bkMsg(t, c = '') { const e = $('#bkMsg'); if (e) { e.textContent = t; e.className = 'fb mt ' + c; } }
function bkSum() { const e = $('#bkSum'), n = bkNow(); if (e) e.textContent = `지금 이 기기에: 포도알 ${n.grapes}알 · 배운 강의 ${n.les}개 · 저장한 곡 ${n.songs}개`; }
function bkOpen() { const d = $('#bk'); bkPending = null; $('#bkFile').value = ''; bkMsg(''); $('#bkConf').hidden = true; $('#bkBtns').hidden = true; bkSum(); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); }
function bkClose() { const d = $('#bk'); if (d.close) d.close(); else d.removeAttribute('open'); bkPending = null; }
function bkExport() {
  const d = bkData(), blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }), url = URL.createObjectURL(blob), a = document.createElement('a'), name = `podoal-piano-backup-${today()}.json`;
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  const n = bkNow(); bkMsg(`내보냈어요. 파일: ${name} (포도알 ${n.grapes}알 · 배운 강의 ${n.les}개 · 저장한 곡 ${n.songs}개)`, 'good'); say('백업 파일을 내보냈어요.');
}
// 읽은 파일을 검사한다. 잘못된 곳이 있으면 까닭을, 맞으면 가져올 내용을 돌려준다
function bkRead(text) {
  let d; try { d = JSON.parse(text); } catch { return { err: '파일을 읽지 못했어요. 포도알 피아노가 내보낸 JSON 파일인지 확인해 주세요.' }; }
  if (!d || typeof d !== 'object' || Array.isArray(d) || d.app !== BK_APP || d.kind !== 'backup') return { err: '포도알 피아노 백업 파일이 아니에요.' };
  if (!(Number.isInteger(d.version) && d.version >= 1 && d.version <= BK_VER)) return { err: '이 앱이 모르는 백업 파일 버전이에요.' };
  if (!d.progress || typeof d.progress !== 'object' || Array.isArray(d.progress)) return { err: '백업 파일에 진도(progress)가 없어요.' };
  if (!Array.isArray(d.songs) || d.songs.length > 5000) return { err: '백업 파일에 내 곡 목록(songs)이 없어요.' };
  const songs = [], seen = new Set();
  for (const r of d.songs) { const c = r && Songs.check(r.id, r); if (!c || seen.has(c.id)) return { err: '저장한 곡 하나가 형식에 맞지 않아 가져오지 않았어요. 파일을 다시 확인해 주세요.' }; seen.add(c.id); songs.push(c); }
  return { data: { progress: bkCleanP(d.progress), settings: bkCleanSet(d.settings), songs, exportedAt: typeof d.exportedAt === 'string' ? d.exportedAt.slice(0, 32) : '' } };
}
// 파일의 진도·설정·곡으로 이 기기를 덮어쓰고 화면을 바로 새로 그린다
function bkApply(b) {
  stop(false); quietSeq(); Voice.hush(); TC = null; Z = null; undo = null; smsg = '';
  const keepTab = U.tab, keepFind = U.find;
  P = bkCleanP(b.progress);
  const fresh = structuredClone(UI0); Object.assign(fresh, b.settings); fresh.tab = keepTab; fresh.find = keepFind; fresh.moved = true; fresh.les = null; fresh.step = 0;
  U = fresh; U.inv = Math.min(U.inv | 0, T.invMax(U.q) - 1); if (Math.abs(U.root.a) > 1) U.root = T.bestRoot(T.pc(U.root), U.q);
  Voice.rate = U.rate; save(true); if (cloud) cloud.set(structuredClone(P)).catch(() => {});
  Songs.replaceAll(b.songs);
  fitScreen(); drawTop(); route();
  return bkNow();
}
$('#backup').onclick = bkOpen;
$('#bkClose').onclick = bkClose;
$('#bkOut').onclick = bkExport;
$('#bkIn').onclick = () => $('#bkFile').click();
$('#bk').addEventListener('close', () => { bkPending = null; });
$('#bk').addEventListener('click', e => { if (e.target === $('#bk')) bkClose(); });
$('#bkFile').onchange = async e => {
  const f = e.target.files?.[0]; bkPending = null; $('#bkConf').hidden = true; $('#bkBtns').hidden = true; if (!f) return;
  if (f.size > 2 * 1024 * 1024) { bkMsg('파일이 너무 커요(2MB까지 가져올 수 있어요).', 'bad'); return; }
  let text = ''; try { text = await f.text(); } catch { bkMsg('파일을 읽지 못했어요.', 'bad'); return; }
  const r = bkRead(text); if (r.err) { bkMsg(r.err, 'bad'); say(r.err); return; }
  bkPending = r.data; const n = bkNow(), p = r.data, lesN = Object.keys(p.progress.les).filter(k => p.progress.les[k] > 0).length, when = p.exportedAt ? ` (${p.exportedAt.slice(0, 10)}에 내보냄)` : '';
  $('#bkConf').hidden = false; $('#bkBtns').hidden = false;
  $('#bkConf').textContent = `이 파일에는 포도알 ${p.progress.grapes}알 · 배운 강의 ${lesN}개 · 저장한 곡 ${p.songs.length}개가 들어 있어요${when}. 가져오면 이 기기의 지금 것(포도알 ${n.grapes}알 · 배운 강의 ${n.les}개 · 저장한 곡 ${n.songs}개)을 덮어써요.`;
  bkMsg('파일을 확인했어요. 덮어쓰기 전에 한 번 더 확인해 주세요.');
};
$('#bkOk').onclick = () => { const b = bkPending; if (!b) return; bkPending = null; $('#bkConf').hidden = true; $('#bkBtns').hidden = true; $('#bkFile').value = ''; const n = bkApply(b); bkSum(); bkMsg(`가져왔어요. 포도알 ${n.grapes}알 · 배운 강의 ${n.les}개 · 저장한 곡 ${n.songs}개로 바뀌었어요.`, 'good'); say('백업을 가져왔어요.'); };
$('#bkNo').onclick = () => { bkPending = null; $('#bkConf').hidden = true; $('#bkBtns').hidden = true; $('#bkFile').value = ''; bkMsg('가져오기를 그만두었어요. 아무것도 바뀌지 않았어요.'); };

/* ---------- 눕혀서 보기 ---------- */
// 휴대폰을 눕히면 저절로, 화면이 돌지 않는 앱에서는 단추로 화면을 돌려 그린다
const typing = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) && document.activeElement.type !== 'range';
function menu(on) { document.body.classList.toggle('menu', on); $('#menu')?.setAttribute('aria-expanded', on); }
function fitScreen() {
  const w = innerWidth, h = innerHeight, b = document.body, was = b.classList.contains('wide'); if (typing() && was === b.classList.contains('wide') && fitScreen.done) return;
  const land = w > h && h <= 500, rot = U.wide && !land && w < h && w <= 600, wide = land || rot;
  b.classList.toggle('wide', wide); b.classList.toggle('rot', rot); b.style.setProperty('--W', (rot ? h : w) + 'px'); b.style.setProperty('--H', (rot ? w : h) + 'px');
  $('#turn').hidden = land || w > 600; $('#turn').setAttribute('aria-pressed', rot); fitScreen.done = true; if (!wide) menu(false);
  K.layout(); if (wide !== was) K.keep();
}

/* ---------- 묶기 ---------- */
function render() { const f = { chord: chordTab, learn: () => U.les ? lessonStep() : learnList(), practice: () => practice(), play: playTab }[U.tab]; f(); }
function route() {
  const h = location.hash.slice(1); if (['chord', 'learn', 'practice', 'play'].includes(h)) { if (h === 'learn' && U.tab === 'learn' && U.les !== 'free') U.les = null; U.tab = h; }
  stop(false); quietSeq(); A.hush(); Voice.hush(); TC = null; NAMES = null; cap(); document.body.dataset.tab = U.tab; view(''); document.querySelectorAll('nav a').forEach(a => a.getAttribute('href') === '#' + U.tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('#pane').scrollTop = 0; save(); render();
}
$('#nav').addEventListener('click', e => { const a = e.target.closest('a'); if (a && a.getAttribute('href') === location.hash && U.tab === 'learn') { U.les = null; route(); } });
$('#turn').onclick = $('#unturn').onclick = () => { U.wide = !U.wide; save(); fitScreen(); };
$('#menu').onclick = () => menu(!document.body.classList.contains('menu'));
addEventListener('resize', fitScreen); document.addEventListener('focusout', () => setTimeout(fitScreen, 250));
$('#bunches').onclick = () => { location.hash = '#practice'; };
$('#pane').addEventListener('click', e => {
  const b = e.target.closest('button,[data-key]'); if (!b) return; const d = b.dataset, keep = $('#pane').scrollTop;
  if (d.pick === undefined && d.o === undefined && (d.les || d.see || b.id === 'next')) menu(false);
  const back = sel => { $('#pane').scrollTop = keep; document.querySelector(sel)?.focus({ preventScroll: true }); };
  if (d.find !== undefined) { U.find = d.find === '1'; save(); chordTab(); back(`[data-find="${d.find}"]`); }
  else if (d.root) { const [l, a] = d.root.split(',').map(Number); U.root = { l, a }; save(); chordTab(1); back('.roots [aria-pressed=true]'); }
  else if (b.id === 'alt') { U.root = T.spellings(T.pc(U.root)).find(n => n.l !== U.root.l); save(); chordTab(); back('#alt'); }
  else if (d.inv) { U.inv = +d.inv; save(); chordTab(1); back(`[data-inv="${d.inv}"]`); }
  else if (d.q) { U.q = d.q; U.inv = Math.min(U.inv, T.invMax(U.q) - 1); U.root = T.bestRoot(T.pc(U.root), U.q); save(); chordTab(1); back(`[data-q="${d.q}"]`); }
  else if (d.size) { U.size = d.size; save(); K.need = 0; K.layout(); chordTab(); back(`[data-size="${d.size}"]`); }
  else if (d.names) { U.names = d.names; save(); chordTab(); back(`[data-names="${d.names}"]`); }
  else if (d.les) openLesson(d.les);
  else if (b.id === 'teach') { U.teach = !U.teach; save(); Voice.hush(); learnList(); $('#teach').focus({ preventScroll: true }); if (U.teach) Voice.slot($('#tts')); }
  else if (b.id === 'vtest') Voice.say([CM('test')]);
  else if (d.rate) { U.rate = +d.rate; Voice.rate = U.rate; save(); learnList(); back(`[data-rate="${d.rate}"]`); }
  else if (d.qt || d.ql) { if (d.qt) U.qt = d.qt; else U.ql = +d.ql; save(); Z = null; practice(true); if (ear2()) hearQ(); back(d.qt ? `[data-qt="${d.qt}"]` : `[data-ql="${d.ql}"]`); }
  else if (d.see) { const [p, q] = d.see.split(':'); U.q = q; U.root = T.bestRoot(+p, q); U.inv = 0; U.find = false; location.hash = '#chord'; }
  else if (d.bar) { if (S) { S.notes.forEach(n => n?.kill()); S.bar = +d.bar; S.step = 0; S.q = []; S.t = A.ctx.currentTime + .06; } else { const ch = song[+d.bar]; playStage(+d.bar); $('#gridbox').innerHTML = gridHTML(); ring([ch.bass, ...ch.R]); } }
  else if (d.prog) { U.prog = d.prog; save(); const on = !!S; stop(false); build(); playPane(); playActs(); playStage(0); back(`[data-prog="${d.prog}"]`); if (on) start(); }
  else if (d.src) { U.src = d.src; smsg = ''; undo = null; save(); playPane(); back(`[data-src="${d.src}"]`); }
  else if (d.open) { smsg = ''; undo = null; openSong(d.open); }
  else if (d.ed) { U.edit = d.ed; smsg = ''; undo = null; save(); songList(); editor(); $('#sedit').scrollIntoView({ block: 'start' }); $(d.ed === 'new' ? '#stitle' : '#sf').focus?.({ preventScroll: true }); }
  else if (b.id === 'cancel') { U.edit = null; save(); editor(); back('[data-ed="new"]'); }
  else if (d.del) { const m = Songs.remove(d.del); undo = d.del; smsg = ''; if (U.edit === d.del) U.edit = null; save(); songList(); songBar(); editor(); $('#pane').scrollTop = Math.min(keep, $('#slist').offsetTop - $('#pane').offsetTop); say('지웠어요: ' + m.title); }
  else if (d.und) { const m = Songs.restore(d.und); undo = null; smsg = '되살렸어요: ' + m.title; songList(); songBar(); editor(); say(smsg); }
  else if (b.id === 'revert') { const m = Songs.get(U.sid), on = !!S; openSong(m.id, on); }
  else if (d.keep) { const m = Songs.get(U.sid); Songs.put({ ...m, key: U.key, pat: U.pat, bpm: U.bpm }); smsg = '지금대로 저장했어요.'; songBar(); songList(); say(smsg); }
  else if (d.pat) { U.pat = d.pat; save(); if (S) { S.step = 0; S.q = []; S.notes.forEach(n => n?.kill()); S.t = A.ctx.currentTime + .06; } playPane(); back(`[data-pat="${d.pat}"]`); }
  else if (b.id === 'mel') { U.mel = !U.mel; b.setAttribute('aria-pressed', U.mel); save(); }
  else if (d.tune) { const m = Songs.get(d.tune), f = fromSong(m); U.comp.free = { ...f, mel: W.enc(f.mel) }; U.les = 'free'; U.step = 0; U.tab = 'learn'; save(); history.replaceState(null, '', '#learn'); route(); }
  else if (b.id === 'click') { U.click = !U.click; b.setAttribute('aria-pressed', U.click); save(); }
  else if (d.key) { setKey(keyOf(d.key)); back(`[data-key="${d.key}"]`); }
  else if (d.tr) { const p = T.mod(T.pc(U.key.n) + +d.tr, 12); setKey({ mode: U.key.mode, n: (U.key.mode === 'm' ? T.MINORS : T.KEYS).find(n => T.pc(n) === p) }); back(`[data-tr="${d.tr}"]`); }
});
$('#pane').addEventListener('keydown', e => {
  const g = e.target.closest?.('[data-key]'); if (!g) return; const m = g.dataset.key[0], i = +g.dataset.key.slice(1);
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setKey(keyOf(g.dataset.key)); document.querySelector(`[data-key="${m}${i}"]`).focus({ preventScroll: true }); }
  const t = { ArrowRight: m + (i + 1) % 12, ArrowLeft: m + (i + 11) % 12, ArrowDown: 'm' + i, ArrowUp: 'M' + i }[e.key]; if (t) { e.preventDefault(); document.querySelector(`[data-key="${t}"]`).focus({ preventScroll: true }); }
});
// 컴퓨터 자판으로도 친다: A S D F가 흰건반, W E T Y가 검은건반
const PC = 'awsedftgyhujkolp', kd = new Map();
addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; const i = PC.indexOf(e.key.toLowerCase()); if (i < 0 || kd.has(e.code)) return; kd.set(e.code, 60 + i); K.press(60 + i); });
addEventListener('keyup', e => { if (kd.has(e.code)) { K.lift(kd.get(e.code)); kd.delete(e.code); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { stop(U.tab === 'play'); pauseTeach(true); A.hush(); } });
addEventListener('hashchange', route);
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ ui: U, p: P }));
const boot = d => { if (d?.ui) adopt(d); Voice.rate = U.rate; K.build(); fitScreen(); drawTop(); route(); if (U.teach) Voice.slot($('#tts')); A.load(); };
hot?.ready ? hot.ready(boot) : boot(hot?.data);
// 오프라인 서비스 워커(홈 화면 설치·오프라인 재생). https나 localhost에서만 등록된다
if ('serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
window.__app = { K, get U() { return U; }, get P() { return P; }, get Z() { return Z; }, get S() { return S; }, get song() { return song; }, PAT, PRE, judge, drillItems, drillPool, learned, seqChords, earChords, beatPlan, draftFor, get L() { return L; }, get TC() { return TC; } };
}
