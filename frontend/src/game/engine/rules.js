// номера в комментариях - пункты docs/REGLAMENT.md
import {
  CAPTURE_RADIUS, COUNTDOWN, HOLES, ROUND_TIME, SPECIAL, SPECIAL_BALLS_PER_TEAM,
} from '../config.js';
import { distance } from '../math.js';
import { emit, note, remaining } from './state.js';
import { resetRobots, spawnBalls } from './spawn.js';

// чёрный шар можно бить только после всех своих
export const canTarget = (state, team, ball) =>
  ball.alive && (ball.team === team || (ball.team === SPECIAL && remaining(state, team) === 0));

export function startCountdown(state) {
  state.status = 'countdown';
  state.countdown = COUNTDOWN;
  state.cdShown = COUNTDOWN + 1;
}

export function finish(state, winner, reason) {
  if (state.status === 'over') return;
  state.status = 'over';
  state.result = { winner, reason, phase: state.phase };
  state.robots.forEach((r) => Object.assign(r.in, { t: 0, s: 0, b: false }));
  note(state, `end.${reason}`, { team: winner });
  emit(state, 'over');
}

// 8.2
export function technicalLoss(state, team) {
  if (state.status === 'idle' || state.status === 'over') return;
  finish(state, 1 - team, 'technical');
}

// 5.1, 5.2
function startSpecial(state) {
  Object.assign(state, { phase: 'special', time: ROUND_TIME, round: 1, special: [0, 0], lastTick: 99 });
  note(state, 'log.special');
  resetRobots(state);
  spawnBalls(state, SPECIAL_BALLS_PER_TEAM, true);
  startCountdown(state);
  emit(state, 'phase');
  emit(state, 'toast', { key: 'toast.special', seconds: 3 });
}

function specialBallFell(state, ball) {
  const team = ball.last;
  if (team < 0) { // упал сам, роботы не трогали
    Object.assign(ball, { alive: true, x: 500, y: 500, vx: 0, vy: 0 });
    note(state, 'log.centre');
    emit(state, 'toast', { key: 'toast.centre' });
    return;
  }
  if (ball.ok) finish(state, team, 'special');
  else finish(state, 1 - team, 'foul');
}

function ballFell(state, ball, [px, py]) {
  ball.alive = false;
  emit(state, 'pocket', { ball, from: [ball.x, ball.y], to: [px, py], team: ball.team });
  if (ball.team === SPECIAL) return specialBallFell(state, ball);

  if (state.phase === 'special') state.special[ball.team]++;
  else state.score[ball.team]++; // очко по цвету шара, кто бы его ни забил
  note(state, 'log.ball', { team: ball.team });
  emit(state, 'score', { team: ball.team, x: px, y: py });

  if (state.phase === 'special') {
    if (remaining(state, ball.team) === 0) emit(state, 'toast', { key: 'toast.hunt', team: ball.team, seconds: 2.8 });
  } else if (remaining(state, 0) + remaining(state, 1) === 0) {
    startSpecial(state);
  }
}

export function pocketBalls(state) {
  for (const ball of state.balls) {
    if (!ball.alive) continue;
    const hole = HOLES.find(([x, y]) => distance(ball.x, ball.y, x, y) < CAPTURE_RADIUS);
    if (!hole) continue;
    ballFell(state, ball, hole);
    if (state.status !== 'playing') break;
  }
}

export function timeUp(state) {
  state.time = 0;
  state.lastTick = 99;
  if (state.phase === 'special') { // 5.3
    state.round++;
    state.time = ROUND_TIME;
    note(state, 'log.specialRound', { n: state.round });
    emit(state, 'toast', { key: 'toast.specialRound', n: state.round });
    emit(state, 'go');
    return;
  }
  const [red, yellow] = state.score;
  if (red !== yellow) return finish(state, red > yellow ? 0 : 1, 'time');
  state.phase = 'overtime'; // 4.1
  state.round++;
  state.time = ROUND_TIME;
  note(state, 'log.overtime', { n: state.round });
  emit(state, 'toast', { key: 'toast.overtime', n: state.round });
  emit(state, 'go');
}
