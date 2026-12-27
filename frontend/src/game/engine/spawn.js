import { HOLES, SPECIAL, START } from '../config.js';
import { distance } from '../math.js';

const rand = (state, min, max) => min + state.random() * (max - min);

export const createBall = (x, y, team, num) => ({ x, y, vx: 0, vy: 0, team, num, alive: true, last: -1, ok: false, wall: false });

function isFree(x, y, placed, centreRadius) {
  if (x < 85 || x > 915 || y < 85 || y > 915) return false;
  if (HOLES.some(([hx, hy]) => distance(x, y, hx, hy) < 135)) return false;
  if ((x < 290 || x > 710) && Math.abs(y - 500) < 135) return false; // стартовые зоны
  if (distance(x, y, 500, 500) < centreRadius) return false;
  return !placed.some(([px, py]) => distance(x, y, px, py) < 62);
}

// точки парами, симметрично центру, чтобы у команд были равные шансы
function positions(state, pairs, centreRadius) {
  const list = [];
  for (let tries = 0; list.length < pairs * 2 && tries < 30000; tries++) {
    const x = rand(state, 85, 915);
    const y = rand(state, 85, 915);
    const mx = 1000 - x;
    const my = 1000 - y;
    if (distance(x, y, mx, my) < 64 || !isFree(x, y, list, centreRadius) || !isFree(mx, my, list, centreRadius)) continue;
    list.push([x, y], [mx, my]);
  }
  return list;
}

export function spawnBalls(state, perTeam, withSpecial = false) {
  const points = positions(state, perTeam, 85);
  const numbers = [1, 1];
  state.balls = [];
  for (let i = 0; i < points.length; i += 2) {
    const team = state.random() < 0.5 ? 0 : 1;
    state.balls.push(createBall(...points[i], team, numbers[team]++));
    state.balls.push(createBall(...points[i + 1], 1 - team, numbers[1 - team]++));
  }
  if (withSpecial) state.balls.push(createBall(500, 500, SPECIAL, '8'));
}

export function resetRobots(state) {
  state.robots.forEach((robot, i) => {
    Object.assign(robot, START[i], { vx: 0, vy: 0, w: 0, kick: 0, energy: 1, boosting: false, carry: null });
    Object.assign(robot.in, { t: 0, s: 0, b: false });
    if (robot.bot) Object.assign(robot.bot, { wait: 0, target: null, stuck: 0, rev: 0 });
  });
}
