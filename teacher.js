/* 포도알 피아노 · 선생님
   목소리는 네 갈래다. 1) 녹음 파일(voice/에 있을 때) 2) Claude 목소리 3) 기기 목소리 4) 자막만.
   어느 갈래든 같은 글을 화면에도 보여 주므로 소리가 없어도 수업은 그대로 이어진다. */
(function () {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  // voice.js가 있으면 녹음 묶음을 쓴다. {n: 보통, s: 천천히} 아래 {묶음: {줄 번호: [시작 초, 길이 초]}}
  const PACK = window.VOICE_PACK || null, groupOf = id => { const p = id.match(/^([a-z]+)-\d/); return p ? p[1] : 'common'; };
  const speed = () => (V.rate < 1 ? 's' : 'n'), has = id => !!PACK?.[speed()]?.[groupOf(id)]?.[id];

  // 수업에서 두루 쓰는 말
  const COMMON = {
    hello: '안녕하세요. 제가 말로 알려 드릴게요. 건반을 눌러서 답하시면 돼요.',
    right1: '맞아요.', right2: '좋아요, 바로 그거예요.', right3: '잘하셨어요.', right4: '정확해요.',
    up1: '거의 다 왔어요. 한 음만 오른쪽으로 한 칸 옮겨 보세요.', up2: '거의 다 왔어요. 한 음만 오른쪽으로 두 칸 옮겨 보세요.',
    down1: '거의 다 왔어요. 한 음만 왼쪽으로 한 칸 옮겨 보세요.', down2: '거의 다 왔어요. 한 음만 왼쪽으로 두 칸 옮겨 보세요.',
    order: '음은 다 맞았어요. 가장 아래에 오는 음만 바꿔 보세요.',
    showme: '괜찮아요. 제가 먼저 보여 드릴게요. 잘 보고 따라 눌러 보세요.',
    idle: '천천히 하셔도 괜찮아요. 준비되면 건반을 눌러 보세요.',
    end: '이 강의를 마쳤어요. 수고하셨어요. 이어서 다음 강의를 하셔도 좋아요.',
    allend: '강의를 모두 마쳤어요. 이제 반주 화면에서 아는 곡을 쳐 보세요.',
    test: '안녕하세요. 피아노 선생님이에요. 목소리가 잘 들리시나요?',
    fast: '조금 빨랐어요. 딸깍 소리를 듣고 거기에 맞춰 눌러 보세요.', slow: '조금 늦었어요. 다음 딸깍 소리를 미리 떠올리면서 눌러 보세요.',
    beatkey: '박자는 좋았어요. 이번에는 색이 칠해진 건반을 보면서 음도 맞춰 보세요.',
    skip: '괜찮아요. 자꾸 하다 보면 손이 기억해요. 다음으로 넘어가셔도 되고, 한 번 더 하셔도 좋아요.',
  };

  /* 글을 읽는 말로 바꾼다: E♭ → 이 플랫, C/E → 씨 슬래시 이, 4도 → 사도 */
  const L = { C: '씨', D: '디', E: '이', F: '에프', G: '지', A: '에이', B: '비' }, N = ['영', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
  const Q = [['mM7', '마이너 메이저 세븐'], ['maj7', '메이저 세븐'], ['m7♭5', '하프 디미니시드'], ['dim7', '디미니시드 세븐'], ['dim', '디미니시드'], ['aug', '오그멘티드'], ['sus4', '서스 포'], ['sus2', '서스 투'], ['add9', '애드 나인'], ['m7', '마이너 세븐'], ['m', '마이너'], ['7', '세븐'], ['6', '식스'], ['9', '나인']];
  const root = (l, a) => L[l] + (a === '♭' ? ' 플랫' : a === '♯' ? ' 샵' : '');
  const speakable = t => t
    .replace(/\((?:[A-G][♭♯]?|[♭♯])\)/g, '')                       // 도(C) → 도
    .replace(/([A-G])([♭♯]?)(mM7|maj7|m7♭5|dim7|dim|aug|sus4|sus2|add9|m7|m|7|6|9)?(?:\/([A-G])([♭♯]?))?(조)?/g, (_, l, a, q, bl, ba, jo) =>
      root(l, a) + (q ? ' ' + Q.find(x => x[0] === q)[1] : '') + (bl ? ' 슬래시 ' + root(bl, ba) : '') + (jo ? ' 조' : ''))
    .replace(/maj7/g, '메이저 세븐').replace(/dim7/g, '디미니시드 세븐').replace(/m7/g, '마이너 세븐').replace(/sus4/g, '서스 포')
    .replace(/♭/g, ' 플랫').replace(/♯/g, ' 샵')
    .replace(/내려오면 7/g, '내려오면 세븐').replace(/(\d)(?=도|을|를|로|부터|까지|, |만|이에요|예요|이고| 순서|단계|초|이 붙|는 )/g, (_, d) => N[+d]).replace(/7/g, '세븐')
    .replace(/[“”‘’]/g, '').replace(/작은 m(?=[이은])/g, '작은 엠').replace(/ {2,}/g, ' ').trim();

  const V = window.Voice = { mode: 'wait', speaking: false, rate: 1, onchange: null, COMMON, speakable, tts: null, drawn: false, on: true, packFail: null };
  let tts = null, blocked = false, cur = 0, audio = null; const packs = new Map(); let koVoice = null, devOK = null, slot = null;
  const change = () => { V.onchange?.(); };
  const pickVoice = () => { const s = window.speechSynthesis; if (!s) return; const vs = s.getVoices().filter(v => /^ko/i.test(v.lang)); koVoice = vs.find(v => v.localService) || vs[0] || null; devOK = s.getVoices().length ? !!koVoice : null; decide(); };
  function decide() { const m = PACK ? 'record' : tts && !blocked ? 'claude' : blocked ? 'text' : window.speechSynthesis && devOK !== false ? 'device' : 'text'; if (m !== V.mode) { V.mode = m; change(); } }
  if (window.speechSynthesis) { pickVoice(); speechSynthesis.addEventListener?.('voiceschanged', pickVoice); }
  (async () => {
    try { tts = V.tts = await window.claude?.use?.('tts') || null; } catch {}
    if (tts) { tts.onSound?.(e => { const was = V.on; V.drawn = e.drawn; V.on = !e.drawn || e.on; change(); if (!was && V.on) V.onsound?.(); }); if (slot) V.slot(slot); }
    decide();
  })();
  if (!window.claude?.use) decide();

  // 휴대폰 앱에서는 소리 단추를 앱이 직접 그린다. 그 자리를 내어 준다
  V.slot = async el => { slot = el; if (!tts?.soundButton) return; try { V.drawn = await tts.soundButton(el, { tone: 'dark' }); if (!V.drawn) V.on = true; change(); } catch {} };

  const readMs = t => Math.min(9000, 900 + t.length * 95) / V.rate;
  function device(text) {
    return new Promise((res, rej) => {
      const s = window.speechSynthesis; if (!s) return rej(0); const u = new SpeechSynthesisUtterance(text); u.lang = 'ko-KR'; if (koVoice) u.voice = koVoice; u.rate = V.rate;
      let started = false; const guard = setTimeout(() => { if (!started && !s.speaking) { devOK = false; decide(); rej(0); } }, 2500), limit = setTimeout(res, readMs(text) * 2 + 4000);
      const done = f => { clearTimeout(guard); clearTimeout(limit); f(); };
      u.onstart = () => { started = true; devOK = true; }; u.onend = () => done(res);
      u.onerror = e => done(() => { if (e.error === 'interrupted' || e.error === 'canceled') return res(); devOK = started ? devOK : false; decide(); rej(0); });
      V.keep = u; s.cancel(); s.speak(u); // 참조를 붙들어 두지 않으면 중간에 끊기는 기기가 있다
    });
  }
  // 녹음은 피아노와 같은 길로 낸다. 그 길은 휴대폰 앱에서도 소리가 난다
  // 녹음 묶음을 받지 못하면 조용히 넘어가지 않고 V.packFail에 남긴다. 화면은 그것을 보고 짧은 안내와 다시 받기 힌트를 보여 준다. 다시 받아 성공하면 지운다
  const packFailNote = k => { V.packFail = { key: k, at: Date.now() }; change(); };
  const pack = (g, sp) => { const k = `${sp}-${g}`; if (!packs.has(k)) packs.set(k, (async () => { let r; try { r = await fetch(`voice/${k}.mp3`); } catch { throw 0; } if (!r.ok) throw 0; const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; const b = await new O(1, 1, 44100).decodeAudioData(await r.arrayBuffer()); if (V.packFail) { V.packFail = null; change(); } return b; })().catch(e => { packs.delete(k); packFailNote(k); throw e; })); return packs.get(k); };
  const clip = async (id, me) => {
    const sp = speed(), g = groupOf(id), b = await pack(g, sp), ctx = window.A.start(); if (me !== cur) return; const [at, len] = PACK[sp][g][id];
    if (ctx.state !== 'running') await Promise.race([ctx.resume(), wait(1500)]); if (me !== cur) return; if (ctx.state !== 'running') throw 0;
    await new Promise(res => { const s = audio = ctx.createBufferSource(), v = ctx.createGain(); v.gain.value = .95; s.buffer = b; s.connect(v).connect(ctx.destination); s.onended = res; s.start(0, at, len); });
  };
  V.warm = id => { if (PACK) for (const g of ['common', id]) if (PACK[speed()][g]) pack(g, speed()).catch(() => {}); };
  V.recorded = id => { const l = [...window.LESSONS, window.REVIEW, window.FREE].find(x => x.id === id), g = PACK?.n?.[id]; return !!g && l.s.every((_, i) => ['say', 'ok', 'no'].every(k => g[`${id}-${i + 1}-${k}`])); };

  // lines: [{id, text}]. 다 말하면 true, 도중에 끊기면 false
  V.say = async lines => {
    V.hush(); const me = ++cur; V.speaking = true; change();
    const text = lines.map(l => speakable(l.text)).join(' '); let ok = false;
    try {
      // 녹음이 아직 없는 줄은 읽을 시간만큼 기다려 자막으로 보여 준다
      if (V.mode === 'record') { for (const l of lines) { if (me !== cur) return false; let said = false; if (has(l.id)) try { await clip(l.id, me); said = true; } catch {} if (!said && me === cur) await wait(readMs(speakable(l.text))); } ok = true; }
      else if (V.mode === 'claude' && V.on) {
        try { await tts.speak(text, { language: 'ko', rate: V.rate }); ok = true; }
        catch (e) {
          if (me !== cur) return false;
          if (e?.code === 'not_granted') { blocked = true; decide(); }                    // 직접 끈 것이니 다른 목소리로 대신하지 않는다
          else if (e?.code === 'stopped' && e.reason === 'viewer_stopped') { V.onstop?.(); return false; }
          else if (e?.code === 'unavailable' || e?.code === 'upstream_error') { tts = null; decide(); }
          if (V.mode === 'device') { await device(text); ok = true; }
        }
      } else if (V.mode === 'device') { await device(text); ok = true; }
    } catch {}
    if (me !== cur) return false;
    if (!ok) await wait(readMs(text));
    if (me !== cur) return false;
    V.speaking = false; change(); return true;
  };
  V.hush = () => { cur++; V.speaking = false; if (audio) { try { audio.stop(); } catch {} audio = null; } try { if (tts?.active?.()) tts.stop().catch(() => {}); } catch {} try { if (window.speechSynthesis?.speaking || window.speechSynthesis?.pending) speechSynthesis.cancel(); } catch {} };

  // 녹음할 대본 전체
  V.script = () => [...Object.entries(COMMON).map(([id, text]) => ({ id, text })), ...[...window.LESSONS, window.REVIEW, window.FREE].flatMap(l => l.s.flatMap((s, i) => [['say', s.say], ['ok', s.ok.replace(/^(맞아요|좋아요)\. /, '')], ['no', s.no]].map(([k, text]) => ({ id: `${l.id}-${i + 1}-${k}`, text }))))].map(x => ({ ...x, read: speakable(x.text) }));
})();
