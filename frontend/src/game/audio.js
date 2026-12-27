export function createAudio() {
  let ctx = null;
  let noise = null;
  let engines = [];
  let lastClack = 0;
  let muted = false;

  // браузер даёт включить звук только после действия пользователя
  function unlock() {
    if (!ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      try {
        ctx = new AudioContext();
        noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        engines = [0, 1].map((i) => {
          const o = ctx.createOscillator();
          const f = ctx.createBiquadFilter();
          const g = ctx.createGain();
          o.type = 'sawtooth';
          o.frequency.value = 52 + i * 8;
          f.type = 'lowpass';
          f.frequency.value = 240;
          g.gain.value = 0;
          o.connect(f);
          f.connect(g);
          g.connect(ctx.destination);
          o.start();
          return { o, f, g };
        });
      } catch {
        ctx = null;
        return;
      }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function envelope(node, volume, duration, delay = 0) {
    const at = ctx.currentTime + delay;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.max(volume, 0.0002), at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    node.connect(gain);
    gain.connect(ctx.destination);
    return at;
  }
  function tone(freq, duration, type = 'sine', volume = 0.1, delay = 0) {
    if (!ctx || muted) return;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const at = envelope(o, volume, duration, delay);
    o.start(at);
    o.stop(at + duration);
  }
  function burst(freq, q, duration, volume, delay = 0, type = 'bandpass') {
    if (!ctx || muted) return;
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    source.buffer = noise;
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    source.connect(filter);
    const at = envelope(filter, volume, duration, delay);
    source.start(at);
    source.stop(at + duration);
  }
  const level = (v, min, max) => Math.min(max, Math.max(min, v));

  const sounds = {
    clack({ speed }) {
      if (!ctx || ctx.currentTime - lastClack < 0.035) return;
      lastClack = ctx.currentTime;
      const v = level(speed / 900, 0.04, 0.35);
      burst(3200, 4, 0.035, v);
      tone(2100, 0.03, 'sine', v * 0.35);
    },
    cushion: ({ speed }) => burst(400, 1, 0.09, level(speed / 1300, 0.03, 0.25), 0, 'lowpass'),
    crash({ speed }) { burst(850, 0.9, 0.15, level(speed / 1600, 0.06, 0.35)); tone(95, 0.18, 'square', 0.06); },
    pocket() { burst(280, 1, 0.16, 0.32, 0, 'lowpass'); burst(2200, 5, 0.05, 0.14, 0.08); },
    boost: () => burst(1300, 0.7, 0.35, 0.08),
    tick: () => tone(700, 0.08, 'triangle', 0.09),
    go: () => tone(1050, 0.32, 'triangle', 0.14),
    over: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.45, 'triangle', 0.1, i * 0.11)),
  };

  return {
    unlock,
    play(event) { sounds[event.type]?.(event); },
    toggle() { muted = !muted; return muted; },
    motors(state, active) {
      if (!ctx) return;
      engines.forEach((engine, i) => {
        const r = state.robots[i];
        const load = state.status === 'countdown' ? Math.abs(r.in.t) * 240 : Math.hypot(r.vx, r.vy) + Math.abs(r.w) * 25;
        const on = active && !muted && (state.status === 'playing' || state.status === 'countdown');
        engine.o.frequency.setTargetAtTime(48 + i * 8 + load * 0.14, ctx.currentTime, 0.05);
        engine.f.frequency.setTargetAtTime(220 + load * 0.85, ctx.currentTime, 0.05);
        engine.g.gain.setTargetAtTime(on ? 0.009 + (Math.min(load, 800) / 800) * 0.024 : 0, ctx.currentTime, 0.08);
      });
    },
    dispose() { ctx?.close().catch(() => {}); ctx = null; },
  };
}
