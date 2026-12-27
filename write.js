/* 포도알 피아노 · 곡 쓰기의 셈
   멜로디는 한 마디에 네 칸. 칸의 값: 음높이(미디 번호), 0 쉼표, -1 앞의 음을 늘이기, null 아직 빈칸
   저장할 때는 "60 62 - . | 64 _ …" 꼴의 글 한 줄로 바꾼다. DOM을 쓰지 않으므로 node로 시험할 수 있다. */
(function (g) {
  const T = g.T, W = g.W = { CELLS: 4, LOW: 48, HIGH: 88 };
  const tok = c => c === null || c === undefined ? '_' : c === 0 ? '.' : c === -1 ? '-' : String(c);
  const cell = t => t === '.' ? 0 : t === '-' ? -1 : /^\d\d$/.test(t) && +t >= W.LOW && +t <= W.HIGH ? +t : null;
  W.enc = mel => mel.map(b => b.map(tok).join(' ')).join(' | ');
  W.dec = (s, n) => { const bs = String(s || '').split('|').map(b => b.trim().split(/\s+/)); return Array.from({ length: n ?? bs.length }, (_, i) => Array.from({ length: W.CELLS }, (_, j) => cell(bs[i]?.[j] ?? '_'))); };
  W.okText = s => typeof s === 'string' && s.length <= 1200 && /^[\d\s|._-]+$/.test(s);
  W.blank = n => ({ ch: Array(n).fill(''), mel: Array.from({ length: n }, () => Array(W.CELLS).fill(null)), sid: null, ts: 0 });
  W.shift = (from, to) => T.mod(T.pc(to) - T.pc(from) + 6, 12) - 6;

  // 멜로디 아래에 깔리는 코드: 가운데 도 아래쪽에서 가장 모인 모양
  W.under = ch => {
    let ts = T.tones(ch.root, ch.q); if (ts.length > 4) ts = ts.filter(t => t.deg !== 1);
    return ts.map(t => { const lo = 50 + T.mod(t.pc - 50, 12); return ts.map(x => ({ ...x, midi: lo + T.mod(x.pc - t.pc, 12) })).sort((a, b) => a.midi - b.midi); }).sort((a, b) => a.at(-1).midi - b.at(-1).midi)[0];
  };
  // 마디 a부터 b 앞까지의 멜로디: [{bar, cell, midi, len}] len은 칸 수
  W.notes = (mel, a = 0, b = mel.length) => { const out = []; let cur = null; for (let i = a; i < b; i++) mel[i].forEach((c, j) => { if (c === -1 && cur) cur.len++; else { cur = c > 0 ? { bar: i, cell: j, midi: c, len: 1 } : null; if (cur) out.push(cur); } }); return out; };
  // 쓴 것을 소리로: playList에 그대로 넘긴다
  W.sound = (d, { a = 0, b = d.ch.length, bpm = 92 } = {}) => {
    const s = 60 / bpm, out = [];
    for (let i = a; i < b; i++) { const c = d.ch[i] && T.parse(d.ch[i]); if (!c) continue; const at = (i - a) * 4 * s, v = W.under(c).map(t => t.midi), bass = T.bassMidi(T.pc(c.bass || c.root)); out.push({ at, ms: [bass], dur: 1.9 * s, vel: .5, dim: 1 }, { at: at + 2 * s, ms: [bass], dur: 1.9 * s, vel: .4, dim: 1 }, { at: at + s, ms: v, dur: .9 * s, vel: .27, dim: 1 }, { at: at + 3 * s, ms: v, dur: .9 * s, vel: .27, dim: 1 }); }
    for (const n of W.notes(d.mel, a, b)) out.push({ at: ((n.bar - a) * 4 + n.cell) * s, ms: [n.midi], dur: n.len * s * .97, vel: .95 });
    return { list: out.sort((x, y) => x.at - y.at), beat: s, total: (b - a) * 4 * s };
  };
  const inChord = (sym, m) => { const c = sym && T.parse(sym); return !!c && m > 0 && T.pcs(c.root, c.q).includes(m % 12); };
  // 다 되었는지: 코드, 가락, 마디 첫 음
  W.check = (d, a, b) => ({
    chords: d.ch.slice(a, b).every(Boolean),
    mel: d.mel.slice(a, b).every(x => x.every(c => c !== null)) && d.mel.slice(a, b).some(x => x.some(c => c > 0)),
    first: d.mel.slice(a, b).every((x, i) => inChord(d.ch[a + i], x[0])),
  });

  /* 7단계 문제의 가락. 도는 1이 붙은 가운데 도, 솔(낮은)에서 솔까지 */
  const M = s => s.split(' ').map(x => ({ g: 55, a: 57, b: 59, C: 60, D: 62, E: 64, F: 65, G: 67, A: 69 })[x]);
  W.ECHO = {
    2: ['C D', 'C E', 'C F', 'C G', 'C b', 'C a', 'C g'].map(M),
    3: ['C D E', 'C E G', 'C E D', 'C G E', 'C b C', 'C D b', 'C a b', 'C E C', 'C F E', 'C g C', 'C D C'].map(M),
    4: ['C D E C', 'C E G E', 'C D E F', 'C E D C', 'C G F E', 'C b a g', 'C C G G', 'C D E G', 'C b C D', 'C E F G', 'C a b C', 'C G E C'].map(M),
  };
  // 한 마디 가락. 첫 음과 셋째 음이 함께 든 코드가 어울리는 코드
  W.HARM = ['C D E G', 'E F G E', 'G F E C', 'F G A F', 'A G F C', 'C D F A', 'G A b G', 'D E G b', 'G F D b', 'D E F A', 'F E D F', 'A G F D', 'E D C a', 'A G E C', 'C D E C', 'b C D G'].map(s => s.split(' ').map(x => ({ a: 57, b: 71, C: 60, D: 62, E: 64, F: 65, G: 67, A: 69 })[x])).map(n => n.map((m, i) => m === 71 && [n[i - 1], n[i + 1]].filter(Boolean).every(x => x < 65) ? 59 : m));
  W.CHOICE = ['C', 'Dm', 'F', 'G', 'Am'];
  W.fit = n => W.CHOICE.filter(c => inChord(c, n[0]) && inChord(c, n[2]));
})(typeof window === 'undefined' ? globalThis : window);
