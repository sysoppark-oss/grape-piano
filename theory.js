/* 포도알 피아노 · 이론 엔진
   음이름과 코드 구성음을 표로 적어 두지 않고 모두 여기서 계산한다. DOM을 쓰지 않으므로 node로 시험할 수 있다. */
(function (g) {
  const LET = 'CDEFGAB', STEP = [0, 2, 4, 5, 7, 9, 11], DO = ['도', '레', '미', '파', '솔', '라', '시'];
  const mod = (n, m) => ((n % m) + m) % m;
  const ACC = { '-2': '♭♭', '-1': '♭', 0: '', 1: '♯', 2: '𝄪' };

  // 음 하나 = 글자(l 0~6)와 임시표(a). 예: E♭ = {l:2,a:-1}
  const note = (l, a = 0) => ({ l: mod(l, 7), a });
  const pc = n => mod(STEP[n.l] + n.a, 12);
  const name = (n, mode) => (mode === 'do' ? DO[n.l] : LET[n.l]) + (ACC[n.a] ?? '?');
  // 글자를 dl칸, 반음을 ds칸 옮긴 음. 글자가 맞아야 이름이 맞는다.
  function move(n, dl, ds) {
    const l = mod(n.l + dl, 7);
    let a = mod(pc(n) + ds - STEP[l], 12);
    if (a > 6) a -= 12;
    return { l, a };
  }

  // iv: [도수, 근음에서 센 반음 칸 수]
  const Q = {
    maj:  { sym: '',      ko: '메이저',        g: 0, mood: '밝고 안정된 소리', iv: [[1, 0], [3, 4], [5, 7]] },
    m:    { sym: 'm',     ko: '마이너',        g: 0, mood: '어둡고 차분한 소리', iv: [[1, 0], [3, 3], [5, 7]] },
    sus4: { sym: 'sus4',  ko: '서스 포',       g: 0, mood: '풀리기를 기다리는 소리', iv: [[1, 0], [4, 5], [5, 7]] },
    sus2: { sym: 'sus2',  ko: '서스 투',       g: 0, mood: '맑고 비어 있는 소리', iv: [[1, 0], [2, 2], [5, 7]] },
    dim:  { sym: 'dim',   ko: '디미니시드',    g: 0, mood: '좁고 불안한 소리', iv: [[1, 0], [3, 3], [5, 6]] },
    aug:  { sym: 'aug',   ko: '오그멘티드',    g: 0, mood: '넓게 벌어진 묘한 소리', iv: [[1, 0], [3, 4], [5, 8]] },
    7:    { sym: '7',     ko: '세븐',          g: 1, mood: '다음 코드로 끌고 가는 소리', iv: [[1, 0], [3, 4], [5, 7], [7, 10]] },
    maj7: { sym: 'maj7',  ko: '메이저 세븐',   g: 1, mood: '부드럽고 넉넉한 소리', iv: [[1, 0], [3, 4], [5, 7], [7, 11]] },
    m7:   { sym: 'm7',    ko: '마이너 세븐',   g: 1, mood: '어둡지만 포근한 소리', iv: [[1, 0], [3, 3], [5, 7], [7, 10]] },
    m7b5: { sym: 'm7♭5',  ko: '하프 디미니시드', g: 1, mood: '쓸쓸하게 걸려 있는 소리', iv: [[1, 0], [3, 3], [5, 6], [7, 10]] },
    dim7: { sym: 'dim7',  ko: '디미니시드 세븐', g: 1, mood: '가장 긴장된 소리', iv: [[1, 0], [3, 3], [5, 6], [7, 9]] },
    mM7:  { sym: 'mM7',   ko: '마이너 메이저 세븐', g: 1, mood: '비밀스러운 소리', iv: [[1, 0], [3, 3], [5, 7], [7, 11]] },
    '7sus4': { sym: '7sus4', ko: '세븐 서스 포', g: 1, mood: '떠서 기다리는 소리', iv: [[1, 0], [4, 5], [5, 7], [7, 10]] },
    6:    { sym: '6',     ko: '식스',          g: 2, mood: '환하고 옛스러운 소리', iv: [[1, 0], [3, 4], [5, 7], [6, 9]] },
    m6:   { sym: 'm6',    ko: '마이너 식스',   g: 2, mood: '어두운데 날이 선 소리', iv: [[1, 0], [3, 3], [5, 7], [6, 9]] },
    add9: { sym: 'add9',  ko: '애드 나인',     g: 2, mood: '밝고 반짝이는 소리', iv: [[1, 0], [3, 4], [5, 7], [9, 14]] },
    madd9:{ sym: 'm(add9)', ko: '마이너 애드 나인', g: 2, mood: '맑고 슬픈 소리', iv: [[1, 0], [3, 3], [5, 7], [9, 14]] },
    9:    { sym: '9',     ko: '나인',          g: 2, mood: '색이 짙은 세븐 소리', iv: [[1, 0], [3, 4], [5, 7], [7, 10], [9, 14]] },
    maj9: { sym: 'maj9',  ko: '메이저 나인',   g: 2, mood: '넓게 퍼지는 소리', iv: [[1, 0], [3, 4], [5, 7], [7, 11], [9, 14]] },
    m9:   { sym: 'm9',    ko: '마이너 나인',   g: 2, mood: '깊고 포근한 소리', iv: [[1, 0], [3, 3], [5, 7], [7, 10], [9, 14]] },
  };
  const QID = ['maj', 'm', 'sus4', 'sus2', 'dim', 'aug', '7', 'maj7', 'm7', 'm7b5', 'dim7', 'mM7', '7sus4', '6', 'm6', 'add9', 'madd9', '9', 'maj9', 'm9'];

  // 도수 표시: 메이저 스케일의 그 음보다 몇 칸 내리고 올렸는지
  function degLabel(deg, semi) {
    const d = mod(semi - STEP[mod(deg - 1, 7)] + 6, 12) - 6;
    return (d < 0 ? '♭'.repeat(-d) : '♯'.repeat(d)) + deg;
  }
  const role = deg => ({ 1: 'r1', 2: 'r3', 3: 'r3', 4: 'r3', 5: 'r5', 7: 'r7' })[deg] || 'rx';

  // 코드의 음들. semi는 근음에서 센 칸 수(9음은 14)
  const tones = (root, q) => Q[q].iv.map(([deg, semi]) => {
    const n = move(root, deg - 1, semi);
    return { n, pc: pc(n), deg, semi, label: degLabel(deg, semi), role: role(deg) };
  });
  const pcs = (root, q) => tones(root, q).map(t => t.pc);
  const symbol = (root, q, bass) => name(root) + Q[q].sym + (bass ? '/' + name(bass) : '');

  // 같은 건반의 두 이름 가운데 임시표가 적은 쪽
  const SHARP = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [5, 1], [6, 0]];
  const FLAT = [[0, 0], [1, -1], [1, 0], [2, -1], [2, 0], [3, 0], [4, -1], [4, 0], [5, -1], [5, 0], [6, -1], [6, 0]];
  const spellings = p => {
    const s = note(...SHARP[p]), f = note(...FLAT[p]);
    return s.l === f.l ? [s] : [f, s];
  };
  const cost = (root, q) => tones(root, q).reduce((c, t) => c + Math.abs(t.n.a) + (Math.abs(t.n.a) > 1 ? 3 : 0), 0);
  const bestRoot = (p, q) => spellings(p).sort((a, b) => cost(a, q) - cost(b, q))[0];

  // 근음 자리 = F3~E4, 자리바꿈은 아래 음부터 한 옥타브씩 올린다
  const rootMidi = p => (p >= 5 ? 48 : 60) + p;
  function voice(root, q, inv = 0) {
    const base = rootMidi(pc(root));
    return tones(root, q).map((t, i) => ({ ...t, midi: base + t.semi + (i < inv ? 12 : 0) })).sort((a, b) => a.midi - b.midi);
  }
  const invMax = q => Q[q].iv.filter(i => i[0] < 8).length;

  // 누른 건반에서 코드 이름 찾기
  const INTERVAL = ['같은 음', '단2도', '장2도', '단3도', '장3도', '완전4도', '증4도(감5도)', '완전5도', '단6도', '장6도', '단7도', '장7도'];
  function detect(midis) {
    if (!midis.length) return [];
    const bass = mod(Math.min(...midis), 12), set = new Set(midis.map(m => mod(m, 12)));
    if (set.size < 3) return [];
    const out = [];
    for (let r = 0; r < 12; r++) QID.forEach((q, qi) => {
      const root = bestRoot(r, q), ts = tones(root, q);
      const full = ts.length === set.size && ts.every(t => set.has(t.pc));
      const no5 = !full && ts.length > 3 && ts.length - 1 === set.size && ts.every(t => t.deg === 5 ? !set.has(t.pc) : set.has(t.pc)) && Q[q].iv[2][1] === 7;
      if (!full && !no5) return;
      const bt = ts.find(t => t.pc === bass);
      out.push({ root, q, no5, bass: bt.deg === 1 ? null : bt.n, rank: (bt.deg === 1 ? 0 : 100) + (no5 ? 50 : 0) + qi });
    });
    return out.sort((a, b) => a.rank - b.rank);
  }

  // 조와 도수. 도수 코드는 조에 매이지 않게 {d:글자 칸, s:반음 칸, q, b?}로 적는다
  const KEYS = [[0, 0], [4, 0], [1, 0], [5, 0], [2, 0], [6, 0], [3, 1], [1, -1], [5, -1], [2, -1], [6, -1], [3, 0]].map(k => note(...k));
  const MINORS = [[5, 0], [2, 0], [6, 0], [3, 1], [0, 1], [4, 1], [1, 1], [6, -1], [3, 0], [0, 0], [4, 0], [1, 0]].map(k => note(...k));
  const MAJ = STEP, MIN = [0, 2, 3, 5, 7, 8, 10];
  const keyIndex = key => (key.mode === 'm' ? MINORS : KEYS).findIndex(n => pc(n) === pc(key.n));
  const diatonic = mode => (mode === 'm' ? ['m', 'dim', 'maj', 'm', 'm', 'maj', 'maj'] : ['maj', 'm', 'm', 'maj', 'maj', 'm', 'dim'])
    .map((q, d) => ({ d, s: (mode === 'm' ? MIN : MAJ)[d], q }));
  function abs(key, c) {
    return { root: move(key.n, c.d, c.s), q: c.q, bass: c.b ? move(key.n, c.b.d, c.b.s) : null };
  }
  function rel(key, c) {
    const f = n => ({ d: mod(n.l - key.n.l, 7), s: mod(pc(n) - pc(key.n), 12) });
    return { ...f(c.root), q: c.q, ...(c.bass ? { b: f(c.bass) } : {}) };
  }
  const degText = c => degLabel(c.d + 1, c.s) + (Q[c.q].sym);
  const accidentals = key => { const i = keyIndex(key); return i <= 6 ? i : i - 12; };

  // 사람이 쓴 코드 글자 읽기
  const ALIAS = { '': 'maj', M: 'maj', maj: 'maj', major: 'maj', m: 'm', min: 'm', '-': 'm', dim: 'dim', '°': 'dim', o: 'dim', aug: 'aug', '+': 'aug', sus: 'sus4', sus4: 'sus4', sus2: 'sus2', 2: 'add9', 7: '7', dom7: '7', maj7: 'maj7', M7: 'maj7', '△7': 'maj7', '△': 'maj7', m7: 'm7', min7: 'm7', '-7': 'm7', m7b5: 'm7b5', 'm7(b5)': 'm7b5', 'ø': 'm7b5', 'ø7': 'm7b5', dim7: 'dim7', '°7': 'dim7', o7: 'dim7', mM7: 'mM7', mmaj7: 'mM7', 'm(maj7)': 'mM7', 'm(M7)': 'mM7', '7sus4': '7sus4', '7sus': '7sus4', 6: '6', m6: 'm6', min6: 'm6', add9: 'add9', add2: 'add9', '(add9)': 'add9', madd9: 'madd9', 'm(add9)': 'madd9', 9: '9', maj9: 'maj9', M9: 'maj9', m9: 'm9', min9: 'm9' };
  function parse(txt) {
    const t = txt.trim().replace(/♭/g, 'b').replace(/♯/g, '#');
    const m = /^([A-Ga-g])([#b]?)(.*?)(?:\/([A-Ga-g])([#b]?))?$/.exec(t);
    if (!m) return null;
    const q = Object.hasOwn(ALIAS, m[3]) ? ALIAS[m[3]] : null;
    if (!q) return null;
    const mk = (L, a) => note(LET.indexOf(L.toUpperCase()), a === '#' ? 1 : a === 'b' ? -1 : 0);
    const root = mk(m[1], m[2]), b = m[4] ? mk(m[4], m[5]) : null;
    return { root, q, bass: b && pc(b) !== pc(root) ? b : null };
  }
  // 코드 줄이 어느 조인지 어림잡기: 그 조에 드는 코드 수 + 마지막·첫 코드
  function guessKey(chords) {
    let best = null;
    for (const mode of ['M', 'm']) for (const n of mode === 'm' ? MINORS : KEYS) {
      const key = { n, mode }, scale = new Set((mode === 'm' ? MIN : MAJ).map(s => mod(pc(n) + s, 12)));
      let sc = 0;
      chords.forEach((c, i) => {
        const inside = pcs(c.root, c.q).every(p => scale.has(p)), tonic = pc(c.root) === pc(n) && (Q[c.q].iv[1][1] === 3) === (mode === 'm');
        sc += (inside ? 2 : 0) + (tonic ? 0.5 + (i === chords.length - 1 ? 2 : 0) + (i === 0 ? 1 : 0) : 0);
        if (c.q === '7' && mod(pc(c.root) - pc(n), 12) === 7) sc += 1.5;
      });
      if (!best || sc > best.sc) best = { key, sc };
    }
    return best.key;
  }

  // 오른손 자리: 앞 코드에서 손이 가장 적게 움직이는 자리바꿈을 고른다
  function lead(chord, prev) {
    let ts = tones(chord.root, chord.q);
    if (ts.length > 4) ts = ts.filter(t => t.deg !== 1);
    const cand = [];
    for (let k = 0; k < ts.length; k++) for (const oct of [48, 60]) {
      const order = [...ts.slice(k), ...ts.slice(0, k)].sort((a, b) => mod(a.pc - ts[k].pc, 12) - mod(b.pc - ts[k].pc, 12));
      const v = order.map(t => ({ ...t, midi: oct + ts[k].pc + mod(t.pc - ts[k].pc, 12) }));
      if (v[0].midi >= 53 && v.at(-1).midi <= 77) cand.push(v);
    }
    const mid = v => v.reduce((s, x) => s + x.midi, 0) / v.length;
    const near = v => prev ? v.reduce((s, x) => s + Math.min(...prev.map(p => Math.abs(p.midi - x.midi))), 0) + Math.abs(mid(v) - 64) * .15 : Math.abs(mid(v) - 64);
    return cand.sort((a, b) => near(a) - near(b))[0];
  }
  const bassMidi = p => (p >= 4 ? 36 : 48) + p;

  g.T = { LET, STEP, DO, Q, QID, mod, note, pc, name, move, tones, pcs, symbol, spellings, bestRoot, voice, invMax, detect, INTERVAL, KEYS, MINORS, keyIndex, diatonic, abs, rel, degText, degLabel, accidentals, parse, guessKey, lead, bassMidi, rootMidi };
})(typeof window === 'undefined' ? globalThis : window);
