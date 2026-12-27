import { createGame } from './engine/index.js';
import { SPECIAL, STEP, TEAMS } from './config.js';
import { remaining } from './engine/state.js';
import { createScene } from './render/Scene3D.js';
import { createEffects } from './render/effects.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';

export function createSession({ canvas, overlay, stage, translate, onHud, onOver }) {
  const game = createGame();
  const { state } = game;
  const scene = createScene(canvas);
  const effects = createEffects(overlay);
  const audio = createAudio();
  let paused = false;
  let shake = 0;
  let accumulator = 0;
  let previous = performance.now();
  let frameId = 0;
  let overTimer = 0;
  let lastHud = '';
  const input = createInput({ isLive: () => !paused && state.status !== 'idle' && state.status !== 'over' });

  function resize() {
    const box = stage.getBoundingClientRect();
    const w = Math.max(260, box.width);
    const h = Math.max(260, box.height);
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [canvas, overlay]) { c.style.width = `${w}px`; c.style.height = `${h}px`; }
    scene.resize(w, h, ratio);
    effects.resize(w, h, ratio);
  }
  const observer = window.ResizeObserver ? new ResizeObserver(resize) : null;
  observer?.observe(stage);
  window.addEventListener('resize', resize);
  window.addEventListener('pointerdown', audio.unlock);
  window.addEventListener('keydown', audio.unlock);

  function handle(event) {
    audio.play(event);
    if (event.type === 'toast') {
      const team = event.team === undefined ? '' : translate(`team.${TEAMS[event.team].id}`);
      effects.toast(translate(event.key, { n: event.n, team }), event.seconds);
    } else if (event.type === 'pocket') {
      scene.balls.fall(event.ball, event.from, event.to);
      if (event.team !== SPECIAL) effects.spark(event.to[0], event.to[1], TEAMS[event.team].light, 16, 320);
    } else if (event.type === 'score') {
      effects.popup(event.x, event.y, '+1', TEAMS[event.team].light);
    } else if (event.type === 'crash') {
      shake = Math.min(12, event.speed / 70);
      effects.spark(event.x, event.y, '#ffd98a', 9, 260);
    } else if (event.type === 'phase') {
      scene.clearTrails();
    } else if (event.type === 'over') {
      overTimer = window.setTimeout(() => onOver(snapshot()), 900);
    }
  }

  function snapshot() {
    return {
      status: state.status, phase: state.phase, round: state.round, paused,
      time: Math.max(0, Math.ceil(state.time)),
      low: state.status === 'playing' && state.time <= 10,
      score: [...state.score],
      left: [remaining(state, 0), remaining(state, 1)],
      energy: state.robots.map((r) => Math.round(r.energy * 20) / 20),
      result: state.result,
      log: state.log,
    };
  }

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - previous) / 1000));
    previous = now;
    if (!paused) {
      for (accumulator += dt; accumulator >= STEP; accumulator -= STEP) {
        if (state.status === 'playing' || state.status === 'countdown') input.apply(state, scene.azimuth());
        game.update(STEP);
      }
      effects.update(dt);
      shake *= Math.exp(-9 * dt);
    }
    game.drainEvents().forEach(handle);
    audio.motors(state, !paused);
    scene.draw(state, paused ? 0 : dt, paused ? 0 : shake);
    effects.draw(state, scene.project, translate('hint.special'));
    const hud = snapshot();
    const key = JSON.stringify([hud.status, hud.phase, hud.round, hud.paused, hud.time, hud.low, hud.score, hud.left, hud.energy]);
    if (key !== lastHud) { lastHud = key; onHud(hud); }
    frameId = requestAnimationFrame(frame);
  }
  resize();
  frameId = requestAnimationFrame(frame);

  return {
    game,
    input,
    start(options) {
      window.clearTimeout(overTimer);
      paused = false;
      scene.balls.clearFalls();
      scene.clearTrails();
      effects.clear();
      input.clear();
      audio.unlock();
      game.start(options);
    },
    reset() { window.clearTimeout(overTimer); paused = false; effects.clear(); scene.balls.clearFalls(); scene.clearTrails(); game.reset(); },
    setPaused(value) { paused = value; input.clear(); },
    nextView() { effects.toast(translate(scene.nextView().key), 1.2); },
    toggleSound() { const muted = audio.toggle(); effects.toast(translate(muted ? 'toast.soundOff' : 'toast.soundOn'), 1.2); return muted; },
    destroy() {
      cancelAnimationFrame(frameId);
      window.clearTimeout(overTimer);
      observer?.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', audio.unlock);
      window.removeEventListener('keydown', audio.unlock);
      input.dispose();
      audio.dispose();
      scene.dispose();
    },
  };
}
