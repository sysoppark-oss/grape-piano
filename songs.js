/* 포도알 피아노 · 저장한 곡
   곡 하나 = { id, title, text(적은 그대로의 코드), srcKey(적을 때의 조), key(저장한 조), pat, bpm, ts, del, mel(있을 때만: 적은 조의 멜로디, write.js의 글 꼴) }
   text와 srcKey는 고치기에서만 바뀌고, 조를 바꿔 치는 일은 여기를 건드리지 않는다.
   먼저 이 기기에 적고, 이어서 본인만 보는 계정 저장소에 곡마다 따로 올린다. 같은 곡은 늦게 고친 쪽이 남는다. */
(function () {
  const KEY = 'podoal-piano-songs-1', map = new Map(), dirty = new Set();
  let col = null, ready = false, busy = false, localOK = true, state = 'wait', retry = 0;
  const S = window.Songs = { onchange: null };
  const note = n => n && Number.isInteger(n.l) && n.l >= 0 && n.l < 7 && Number.isInteger(n.a) && Math.abs(n.a) <= 1;
  const key = k => k && note(k.n) && (k.mode === 'M' || k.mode === 'm') ? { n: { l: k.n.l, a: k.n.a }, mode: k.mode } : null;
  const clean = (id, r) => {
    if (!r || typeof r.title !== 'string' || typeof r.text !== 'string' || !key(r.srcKey) || !Number.isFinite(r.ts)) return null;
    return { id, title: r.title.slice(0, 60), text: r.text.slice(0, 1500), srcKey: key(r.srcKey), key: key(r.key) || key(r.srcKey), pat: String(r.pat || 'two'), bpm: Math.min(160, Math.max(40, +r.bpm || 76)), ts: r.ts, del: Number.isFinite(r.del) ? r.del : 0, ...(r.mel && window.W.okText(r.mel) ? { mel: r.mel } : {}) };
  };
  const read = () => { try { const o = JSON.parse(localStorage.getItem(KEY)) || {}; for (const id in o) { const r = clean(id, o[id]), m = map.get(id); if (r && (!m || r.ts > m.ts)) map.set(id, r); } } catch {} };
  const write = () => { try { read(); localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(map))); localOK = true; } catch { localOK = false; } };
  const set = s => { if (state !== s) { state = s; S.onchange?.('state'); } };

  S.get = id => map.get(id) || null;
  S.list = () => [...map.values()].filter(r => !r.del).sort((a, b) => b.ts - a.ts);
  S.trash = () => [...map.values()].filter(r => r.del).sort((a, b) => b.del - a.del);
  S.status = () => state === 'sync' && !dirty.size ? 'sync' : state === 'sync' ? 'wait' : !localOK ? 'fail' : state;
  S.newId = () => 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  S.put = r => {
    const old = map.get(r.id), c = clean(r.id, { ...r, ts: Math.max(Date.now(), (old?.ts || 0) + 1) }); if (!c) return null;
    map.set(c.id, c); write(); dirty.add(c.id); flush(); return c;
  };
  S.remove = id => { const r = map.get(id); return r && S.put({ ...r, del: Date.now() }); };
  S.restore = id => { const r = map.get(id); return r && S.put({ ...r, del: 0 }); };
  // 백업: 저장한 곡 모두(지운 곡 표시 포함)를 꺼내고, 검증한 곡으로 통째로 바꿔 넣는다
  S.dump = () => [...map.values()].map(r => ({ ...r }));
  S.check = (id, r) => (typeof id === 'string' && /^[\w-]{1,48}$/.test(id)) ? clean(id, r) : null;
  S.replaceAll = list => {
    map.clear(); dirty.clear(); let n = 0;
    for (const item of list) { const c = clean(item?.id, item); if (!c) continue; map.set(c.id, c); dirty.add(c.id); n++; }
    try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(map))); localOK = true; } catch { localOK = false; }
    flush(); S.onchange?.('data'); return n;
  };

  async function flush() {
    if (!ready || busy) return; busy = true;
    try {
      while (dirty.size) {
        const id = dirty.values().next().value, r = map.get(id), { id: _, ...body } = r;
        await col.doc(id).set(body);
        if (map.get(id).ts === r.ts) dirty.delete(id);
      }
      retry = 0; set('sync'); S.onchange?.('state');
    } catch (e) {
      set('error');
      if (e?.code === 'unavailable' && retry++ < 5) setTimeout(flush, 2000 * 2 ** retry + Math.random() * 1000);
    }
    busy = false;
  }
  // doc: 본인만 보는 진도 문서. 그 아래 songs 묶음에 곡을 한 개씩 둔다
  S.connect = doc => {
    if (!doc) return set('local');
    const slow = setTimeout(() => { if (!ready) set('local'); }, 10000);
    col = doc.collection('songs');
    col.onSnapshot(s => {
      const seen = new Map(); let changed = false;
      for (const d of s.docs) { const r = clean(d.id, d.data()); if (!r) continue; seen.set(d.id, r); const m = map.get(d.id); if (!m || r.ts > m.ts) { map.set(d.id, r); dirty.delete(d.id); changed = true; } }
      if (changed) write();
      if (!s.metadata?.fromCache) {
        clearTimeout(slow);
        if (!ready) { ready = true; for (const [id, m] of map) if (!seen.has(id) || m.ts > seen.get(id).ts) dirty.add(id); set('sync'); if (dirty.size) flush(); }
      }
      if (changed) S.onchange?.('data');
    }, () => { clearTimeout(slow); ready = false; set('error'); });
  };
  addEventListener('storage', e => { if (e.key === KEY) { read(); S.onchange?.('data'); } });
  read();
})();
