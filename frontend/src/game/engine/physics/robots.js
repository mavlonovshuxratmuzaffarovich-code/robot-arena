import { FIELD, ROBOT } from '../../config.js';
import { clamp, distance, toWorld } from '../../math.js';
import { emit } from '../state.js';

export function collideRobots(state) {
  const [a, b] = state.robots;
  if (distance(a.x, a.y, b.x, b.y) > 260) return;

  let hit = null;
  for (const [ax, ay, ar] of ROBOT.bumpCircles) {
    const [px, py] = toWorld(a, ax, ay);
    for (const [bx, by, br] of ROBOT.bumpCircles) {
      const [qx, qy] = toWorld(b, bx, by);
      const d = distance(px, py, qx, qy);
      const pen = ar + br - d;
      if (pen > 0 && d > 1e-6 && (!hit || pen > hit.pen)) {
        const nx = (qx - px) / d;
        const ny = (qy - py) / d;
        hit = { pen, nx, ny, cx: px + nx * ar, cy: py + ny * ar };
      }
    }
  }
  if (!hit) return;

  const { nx, ny, pen, cx, cy } = hit;
  a.x -= (nx * pen) / 2;
  a.y -= (ny * pen) / 2;
  b.x += (nx * pen) / 2;
  b.y += (ny * pen) / 2;

  const speed = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (speed <= 0) return;
  const impulse = speed * 0.75;
  a.vx -= impulse * nx;
  a.vy -= impulse * ny;
  b.vx += impulse * nx;
  b.vy += impulse * ny;

  if (speed > 180) {
    a.kick += clamp((((cx - a.x) * -ny - (cy - a.y) * -nx) * impulse) / 18000, -2.5, 2.5);
    b.kick += clamp((((cx - b.x) * ny - (cy - b.y) * nx) * impulse) / 18000, -2.5, 2.5);
    emit(state, 'crash', { x: cx, y: cy, speed });
  }
}

export function keepRobotInField(state, robot) {
  let left = 0;
  let right = 0;
  let top = 0;
  let bottom = 0;
  for (const [lx, ly, r] of ROBOT.wallPoints) {
    const [x, y] = toWorld(robot, lx, ly);
    left = Math.max(left, r - x);
    right = Math.max(right, x + r - FIELD);
    top = Math.max(top, r - y);
    bottom = Math.max(bottom, y + r - FIELD);
  }
  if (left || right) {
    robot.x += left - right;
    if ((left && robot.vx < 0) || (right && robot.vx > 0)) {
      if (Math.abs(robot.vx) > 260) emit(state, 'cushion', { speed: Math.abs(robot.vx) });
      robot.vx *= -0.25;
    }
  }
  if (top || bottom) {
    robot.y += top - bottom;
    if ((top && robot.vy < 0) || (bottom && robot.vy > 0)) {
      if (Math.abs(robot.vy) > 260) emit(state, 'cushion', { speed: Math.abs(robot.vy) });
      robot.vy *= -0.25;
    }
  }
}
