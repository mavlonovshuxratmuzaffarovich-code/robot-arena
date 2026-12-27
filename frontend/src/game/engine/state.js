import { MAIN_TIME, START } from '../config.js';

export function createRobot(id) {
  return {
    id, x: START[id].x, y: START[id].y, a: START[id].a,
    vx: 0, vy: 0, w: 0, kick: 0, energy: 1, boosting: false, carry: null,
    in: { t: 0, s: 0, b: false }, // газ, руль, нитро
    bot: null,
  };
}

export function createState(random = Math.random) {
  return {
    random,
    status: 'idle', // idle | countdown | playing | over
    phase: 'main', // main | overtime | special
    time: MAIN_TIME,
    round: 0,
    countdown: 0,
    lastTick: 99,
    score: [0, 0],
    special: [0, 0], // забито на спецэтапе
    result: null, // { winner, reason, phase }
    robots: [createRobot(0), createRobot(1)],
    balls: [],
    events: [], // разбирает session.js
    log: [], // протокол судьи
    elapsed: 0,
  };
}

export const emit = (state, type, data = {}) => state.events.push({ type, ...data });
export const note = (state, key, data = {}) =>
  state.log.push({ at: Number(state.elapsed.toFixed(1)), key, phase: state.phase, ...data });

// сколько шаров команды осталось на поле
export const remaining = (state, team) =>
  state.balls.reduce((n, ball) => n + (ball.alive && ball.team === team ? 1 : 0), 0);
