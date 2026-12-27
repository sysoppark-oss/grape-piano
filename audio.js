/* 포도알 피아노 · 소리. 그랜드 피아노 녹음 22음을 받아 쓰고, 받는 동안이나 실패했을 때는 합성음으로 낸다. */
(function () {
  const HAVE = [33, 36, 39, 42, 45, 48, 51, 54, 57, 60, 63, 66, 69, 72, 75, 78, 81, 84, 87, 90, 93, 96];
  const buf = new Map(); let ctx = null, out = null, loading = null; const held = new Map();
  const A = window.A = { ready: false, count: 0, total: HAVE.length, failed: 0, onload: null, get ctx() { return ctx; }, get out() { return out; } };

  A.start = () => {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
      ctx = new C({ latencyHint: 'interactive' });
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
      out = ctx.createGain(); out.gain.value = 1.1; out.connect(comp).connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    A.load();
    return ctx;
  };
  const first = d => { let i = 0; while (i < d.length && Math.abs(d[i]) < .004) i++; return i; };
  // 가운데 음부터 받아서 먼저 쓰게 한다
  A.load = () => loading ||= (async () => {
    const q = [...HAVE].sort((a, b) => Math.abs(a - 62) - Math.abs(b - 62));
    const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, dec = O ? new O(1, 1, 44100) : null;
    const one = async m => {
      try {
        const r = await fetch(`piano/${m}.mp3`); if (!r.ok) throw 0;
        const b = await dec.decodeAudioData(await r.arrayBuffer());
        buf.set(m, { b, off: Math.max(0, first(b.getChannelData(0)) / b.sampleRate - .002) });
      } catch { A.failed++; }
      A.count++; A.onload?.();
    };
    await Promise.all([0, 1, 2, 3].map(async () => { while (q.length) await one(q.shift()); }));
    A.ready = buf.size > 0; A.onload?.();
  })();

  // 한 음. dur가 없으면 손을 뗄 때(release)까지
  A.note = (midi, { at = 0, dur = null, vel = .8 } = {}) => {
    if (!A.start()) return null;
    const t = Math.max(at || ctx.currentTime, ctx.currentTime), g = ctx.createGain(); let src, stopAt;
    const near = [...buf.keys()].reduce((p, c) => (p === null || Math.abs(c - midi) < Math.abs(p - midi) ? c : p), null);
    if (near !== null && Math.abs(near - midi) <= 7) {
      const s = buf.get(near); src = [ctx.createBufferSource()]; src[0].buffer = s.b; src[0].playbackRate.value = 2 ** ((midi - near) / 12);
      g.gain.setValueAtTime(vel, t); src[0].connect(g); src[0].start(t, s.off); stopAt = t + 6;
    } else {
      const f = 440 * 2 ** ((midi - 69) / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * .3, t + .005); g.gain.exponentialRampToValueAtTime(.001, t + 2.6);
      src = [[1, 1], [2, .4], [3, .15]].map(([k, a]) => { const o = ctx.createOscillator(), h = ctx.createGain(); o.frequency.value = f * k; h.gain.value = a; o.connect(h).connect(g); o.start(t); return o; }); stopAt = t + 2.7;
    }
    g.connect(out); src.forEach(s => s.stop(stopAt));
    const n = { release(when = ctx.currentTime) { try { g.gain.setTargetAtTime(0, when, .09); src.forEach(s => s.stop(when + .7)); } catch {} }, kill() { try { g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0, ctx.currentTime, .03); src.forEach(s => s.stop(ctx.currentTime + .2)); } catch {} } };
    if (dur) n.release(t + dur);
    return n;
  };
  A.down = m => { held.get(m)?.n?.release(); held.set(m, { n: A.note(m), t: ctx?.currentTime || 0 }); };
  A.up = m => { const h = held.get(m); if (!h) return; held.delete(m); h.n?.release(Math.max(ctx.currentTime, h.t + .3)); };
  let ring = [];
  A.hush = () => { ring.forEach(n => n?.kill()); ring = []; };
  A.chord = (midis, { arp = 0, dur = 2.2, vel = .62 } = {}) => {
    if (!A.start()) return 0; A.hush();
    const t = ctx.currentTime + .03; ring = midis.map((m, i) => A.note(m, { at: t + i * arp, dur: dur, vel })); return t;
  };
  A.click = (at, strong) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = strong ? 1500 : 1000; g.gain.setValueAtTime(.12, at); g.gain.exponentialRampToValueAtTime(.001, at + .05); o.connect(g).connect(out); o.start(at); o.stop(at + .06); };
  // 휴대폰은 손을 뗄 때 비로소 소리를 허락하는 일이 있어 모든 조작에서 다시 깨운다
  for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, () => { if (ctx ? ctx.state !== 'running' : e !== 'pointerup') A.start(); }, { capture: true, passive: true });
})();
