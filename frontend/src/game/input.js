import { clamp, wrapAngle } from './math.js';

const KEYS = [
  { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], boost: ['Space'] },
  { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], boost: ['Enter', 'NumpadEnter', 'Numpad0'] },
];
const GAME_KEYS = new Set(KEYS.flatMap((m) => Object.values(m).flat()));
const idle = () => ({ t: 0, s: 0, b: false });

// Джойстик задаёт направление на экране: x вправо, y вверх.
// azimuth - поворот камеры вокруг поля в радианах.
export function steer(robot, x, y, azimuth = 0) {
  const power = Math.min(1, Math.hypot(x, y));
  if (power === 0) return { t: 0, s: 0 };
  const c = Math.cos(azimuth);
  const s = Math.sin(azimuth);
  const error = wrapAngle(Math.atan2(-x * s - y * c, x * c - y * s) - robot.a);
  return { t: power * Math.max(0, Math.cos(error)), s: clamp(error * 3, -1, 1) };
}

export function createInput({ isLive }) {
  const down = new Set();
  const sticks = [idle(), idle()]; // экранный джойстик
  const remote = [idle(), idle()]; // телефон

  const onDown = (e) => {
    if (!GAME_KEYS.has(e.code) || !isLive()) return;
    e.preventDefault();
    down.add(e.code);
  };
  const onUp = (e) => down.delete(e.code);
  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);

  const any = (codes) => codes.some((c) => down.has(c));
  const axis = (plus, minus) => (any(plus) ? 1 : 0) - (any(minus) ? 1 : 0);

  return {
    setStick(team, value) { sticks[team] = { ...idle(), ...value }; },
    setRemote(team, value) { remote[team] = { ...idle(), ...value }; },
    clear() { down.clear(); sticks[0] = idle(); sticks[1] = idle(); },
    apply(state, azimuth) {
      const solo = state.robots.some((r) => r.bot);
      state.robots.forEach((robot, i) => {
        if (robot.bot) return;
        const maps = solo ? KEYS : [KEYS[i]]; // против бота работают обе раскладки
        const join = (k) => maps.flatMap((m) => m[k]);
        const stick = steer(robot, sticks[i].s + remote[i].s, sticks[i].t + remote[i].t, azimuth);
        robot.in.t = clamp(axis(join('up'), join('down')) + stick.t, -1, 1);
        robot.in.s = clamp(axis(join('right'), join('left')) + stick.s, -1, 1);
        robot.in.b = any(join('boost')) || sticks[i].b || remote[i].b;
      });
    },
    dispose() {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    },
  };
}
