import { BALLS_PER_TEAM, BOT_LEVELS, MAIN_TIME } from '../config.js';
import { createState, emit, note } from './state.js';
import { resetRobots, spawnBalls } from './spawn.js';
import { canTarget, pocketBalls, startCountdown, technicalLoss, timeUp } from './rules.js';
import { createBot, thinkBot } from './bot.js';
import { driveRobot } from './physics/drive.js';
import { collideRobots, keepRobotInField } from './physics/robots.js';
import { collideBallRobot, collideBalls, collideBallWalls, moveBall, updateCarry } from './physics/balls.js';

function simulate(state, dt) {
  const { robots, balls } = state;
  robots.forEach((r) => { if (r.bot) thinkBot(state, r, dt); });
  robots.forEach((r) => driveRobot(state, r, dt));
  collideRobots(state);
  robots.forEach((r) => keepRobotInField(state, r));
  for (const ball of balls) if (ball.alive) moveBall(ball, dt);
  for (const r of robots) updateCarry(state, r, canTarget);
  for (const r of robots) for (const ball of balls) if (ball.alive) collideBallRobot(state, ball, r, false);
  collideBalls(state);
  collideBallWalls(state);
  for (const r of robots) for (const ball of balls) if (ball.alive && ball.wall) collideBallRobot(state, ball, r, true);
  robots.forEach((r) => keepRobotInField(state, r));
  pocketBalls(state);
}

export function createGame(random = Math.random) {
  const state = createState(random);
  spawnBalls(state, BALLS_PER_TEAM);

  return {
    state,
    // botTeam: за кого играет бот, -1 если бота нет
    start({ botTeam = -1, level = 'easy' } = {}) {
      Object.assign(state, {
        phase: 'main', time: MAIN_TIME, round: 0, score: [0, 0], special: [0, 0],
        result: null, events: [], log: [], elapsed: 0, lastTick: 99,
      });
      state.robots.forEach((r) => { r.bot = r.id === botTeam ? createBot(BOT_LEVELS[level]) : null; });
      resetRobots(state);
      spawnBalls(state, BALLS_PER_TEAM);
      note(state, 'log.start');
      startCountdown(state);
    },
    reset() {
      Object.assign(state, {
        status: 'idle', phase: 'main', time: MAIN_TIME, round: 0, score: [0, 0], special: [0, 0], result: null, events: [],
      });
      resetRobots(state);
      spawnBalls(state, BALLS_PER_TEAM);
    },
    update(dt) {
      if (state.status === 'countdown') {
        state.countdown -= dt;
        const n = Math.ceil(state.countdown);
        if (n !== state.cdShown && n > 0) { state.cdShown = n; emit(state, 'tick'); }
        if (state.countdown <= 0) {
          state.status = 'playing';
          emit(state, 'go');
          emit(state, 'toast', { key: 'toast.go', seconds: 0.9 });
        }
        return;
      }
      if (state.status !== 'playing') return;
      state.elapsed += dt;
      simulate(state, dt);
      if (state.status !== 'playing') return;
      state.time -= dt;
      const second = Math.ceil(state.time);
      if (second <= 5 && second > 0 && second !== state.lastTick) { state.lastTick = second; emit(state, 'tick'); }
      if (state.time <= 0) timeUp(state);
    },
    technicalLoss: (team) => technicalLoss(state, team),
    drainEvents: () => state.events.splice(0),
  };
}
