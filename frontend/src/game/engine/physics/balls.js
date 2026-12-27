import { BALL_RADIUS, FIELD, ROBOT, SPECIAL } from '../../config.js';
import { clamp, distance } from '../../math.js';
import { emit, remaining } from '../state.js';

export function moveBall(ball, dt) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 0) {
    const k = Math.max(0, speed - (55 + speed * 0.75) * dt) / speed;
    ball.vx *= k;
    ball.vy *= k;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
}

// касания в координатах робота: [nx, ny, глубина]
function contacts(lx, ly) {
  const list = [];
  const { cx, hx, hy, r } = ROBOT.body;
  const x = lx - cx;
  const ex = x - clamp(x, -(hx - r), hx - r);
  const ey = ly - clamp(ly, -(hy - r), hy - r);
  const d = Math.hypot(ex, ey);
  const reach = r + BALL_RADIUS;
  if (d > 1e-6) {
    if (d < reach) list.push([ex / d, ey / d, reach - d]);
  } else {
    const px = hx - Math.abs(x);
    const py = hy - Math.abs(ly);
    if (px < py) list.push([Math.sign(x) || 1, 0, px + BALL_RADIUS]);
    else list.push([0, Math.sign(ly) || 1, py + BALL_RADIUS]);
  }
  for (const [x1, y1, x2, y2] of ROBOT.claws) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const k = clamp(((lx - x1) * dx + (ly - y1) * dy) / (dx * dx + dy * dy), 0, 1);
    const ox = lx - x1 - dx * k;
    const oy = ly - y1 - dy * k;
    const od = Math.hypot(ox, oy);
    const min = ROBOT.clawRadius + BALL_RADIUS;
    if (od < min && od > 1e-6) list.push([ox / od, oy / od, min - od]);
  }
  return list;
}

// pinned: шар прижат к борту, поэтому отодвигаем робота, а не шар
export function collideBallRobot(state, ball, robot, pinned) {
  if (distance(ball.x, ball.y, robot.x, robot.y) > 155) return;
  const c = Math.cos(robot.a);
  const s = Math.sin(robot.a);
  const dx = ball.x - robot.x;
  const dy = ball.y - robot.y;

  for (const [ux, uy, pen] of contacts(dx * c + dy * s, -dx * s + dy * c)) {
    const nx = ux * c - uy * s;
    const ny = ux * s + uy * c;
    if (pinned) {
      robot.x -= nx * pen;
      robot.y -= ny * pen;
      robot.vx *= 0.92;
      robot.vy *= 0.92;
    } else {
      ball.x += nx * pen;
      ball.y += ny * pen;
      const sx = robot.vx - robot.w * (ball.y - robot.y);
      const sy = robot.vy + robot.w * (ball.x - robot.x);
      const vn = (ball.vx - sx) * nx + (ball.vy - sy) * ny;
      if (vn < 0) {
        const j = -(1 + (vn < -420 ? 0.45 : 0.05)) * vn;
        ball.vx += j * nx;
        ball.vy += j * ny;
        if (vn < -200) emit(state, 'clack', { speed: -vn * 0.6 });
      }
    }
    ball.last = robot.id;
    if (ball.team === SPECIAL) ball.ok = remaining(state, robot.id) === 0; // 5.3, важен момент касания
  }
}

export function collideBalls(state) {
  const { balls } = state;
  const min = BALL_RADIUS * 2;
  for (let i = 0; i < balls.length; i++) {
    const a = balls[i];
    if (!a.alive) continue;
    for (let j = i + 1; j < balls.length; j++) {
      const b = balls[j];
      if (!b.alive) continue;
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      const q = dx * dx + dy * dy;
      if (q >= min * min) continue;
      let d = Math.sqrt(q);
      if (d < 1e-6) { dx = 1; dy = 0; d = 1; }
      const nx = dx / d;
      const ny = dy / d;
      const pen = min - d;
      a.x -= (nx * pen) / 2;
      a.y -= (ny * pen) / 2;
      b.x += (nx * pen) / 2;
      b.y += (ny * pen) / 2;
      const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (vn < 0) {
        const j2 = -vn * 0.975;
        a.vx -= j2 * nx;
        a.vy -= j2 * ny;
        b.vx += j2 * nx;
        b.vy += j2 * ny;
        if (vn < -60) emit(state, 'clack', { speed: -vn });
      }
    }
  }
}

export function collideBallWalls(state) {
  const min = BALL_RADIUS;
  const max = FIELD - BALL_RADIUS;
  for (const ball of state.balls) {
    if (!ball.alive) continue;
    ball.wall = false;
    let hit = 0;
    if (ball.x < min || ball.x > max) {
      const outward = ball.x < min ? ball.vx < 0 : ball.vx > 0;
      ball.x = clamp(ball.x, min, max);
      ball.wall = true;
      if (outward) { hit = Math.abs(ball.vx); ball.vx *= -0.78; ball.vy *= 0.97; }
    }
    if (ball.y < min || ball.y > max) {
      const outward = ball.y < min ? ball.vy < 0 : ball.vy > 0;
      ball.y = clamp(ball.y, min, max);
      ball.wall = true;
      if (outward) { hit = Math.max(hit, Math.abs(ball.vy)); ball.vy *= -0.78; ball.vx *= 0.97; }
    }
    if (hit > 110) emit(state, 'cushion', { speed: hit });
  }
}

// Шар перед роботом. Не удерживается, нужен боту и для скорости поворота.
export function updateCarry(state, robot, canTarget) {
  robot.carry = null;
  const c = Math.cos(robot.a);
  const s = Math.sin(robot.a);
  if (robot.vx * c + robot.vy * s < -30) return;
  for (const ball of state.balls) {
    if (!ball.alive || (ball.team === SPECIAL && !canTarget(state, robot.id, ball))) continue;
    const dx = ball.x - robot.x;
    const dy = ball.y - robot.y;
    const ahead = dx * c + dy * s;
    const lateral = -dx * s + dy * c;
    if (ahead >= 56 && ahead <= 116 && Math.abs(lateral) <= 34) robot.carry = ball;
  }
}
