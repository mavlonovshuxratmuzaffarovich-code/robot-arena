import { HOLES, SPECIAL } from '../config.js';
import { clamp, distance, wrapAngle } from '../math.js';
import { canTarget } from './rules.js';

const rand = (state, min, max) => min + state.random() * (max - min);

export const createBot = (level) => ({ ...level, wait: 0, target: null, err: 0, stuck: 0, rev: 0, revS: 1 });

function chooseTarget(state, robot) {
  let best = null;
  let bestCost = Infinity;
  const special = state.balls.find((b) => b.team === SPECIAL && b.alive);
  for (const ball of state.balls) {
    if (!canTarget(state, robot.id, ball)) continue;
    for (const pocket of HOLES) {
      const len = distance(ball.x, ball.y, pocket[0], pocket[1]);
      if (len < 1) continue;
      const dx = (pocket[0] - ball.x) / len;
      const dy = (pocket[1] - ball.y) / len;
      const bx = ball.x - dx * 140;
      const by = ball.y - dy * 140;
      const off = Math.max(0, 70 - bx, bx - 930) + Math.max(0, 70 - by, by - 930);
      let cost = distance(robot.x, robot.y, bx, by) + len * 0.8 + off * 4;
      cost += Math.abs(wrapAngle(Math.atan2(dy, dx) - Math.atan2(ball.y - robot.y, ball.x - robot.x))) * 170;
      if (special && ball !== special) {
        const vx = pocket[0] - bx;
        const vy = pocket[1] - by;
        const k = clamp(((special.x - bx) * vx + (special.y - by) * vy) / (vx * vx + vy * vy), 0, 1);
        if (distance(special.x, special.y, bx + vx * k, by + vy * k) < 120) cost += 2500;
      }
      if (robot.bot.target?.ball === ball && robot.bot.target.pocket === pocket) cost -= 120;
      if (cost < bestCost) { bestCost = cost; best = { ball, pocket }; }
    }
  }
  return best;
}

export function thinkBot(state, robot, dt) {
  const bot = robot.bot;
  const input = robot.in;
  bot.wait -= dt;
  if (bot.wait <= 0 || !bot.target || !bot.target.ball.alive) {
    bot.wait = bot.every;
    bot.target = chooseTarget(state, robot);
    bot.err = rand(state, -1, 1) * bot.noise;
  }
  input.b = false;
  if (bot.rev > 0) { bot.rev -= dt; input.t = -0.8; input.s = bot.revS; return; }
  if (!bot.target) { input.t = 0; input.s = 0.3; return; }

  const { ball, pocket } = bot.target;
  const dir = Math.atan2(pocket[1] - ball.y, pocket[0] - ball.x);
  let want;
  let power = bot.power;

  if (robot.carry === ball) {
    want = Math.atan2(pocket[1] - robot.y, pocket[0] - robot.x);
    if (Math.abs(wrapAngle(want - robot.a)) > 0.5) power *= 0.45;
  } else {
    const c = Math.cos(dir);
    const s = Math.sin(dir);
    const along = (ball.x - robot.x) * c + (ball.y - robot.y) * s;
    const lateral = -(ball.x - robot.x) * s + (ball.y - robot.y) * c;
    let tx;
    let ty;
    if (along > 60 && Math.abs(lateral) < along * 0.35) {
      tx = ball.x;
      ty = ball.y;
    } else {
      tx = ball.x - c * 140;
      ty = ball.y - s * 140;
      if (along < 40) { // объезжаем шар
        const side = lateral > 0 ? -1 : 1;
        tx += -s * side * 130;
        ty += c * side * 130;
      }
    }
    tx = clamp(tx, 75, 925);
    ty = clamp(ty, 75, 925);
    want = Math.atan2(ty - robot.y, tx - robot.x);
    if (bot.boost && distance(robot.x, robot.y, tx, ty) > 320 && Math.abs(wrapAngle(want - robot.a)) < 0.2) input.b = true;
  }

  const special = state.balls.find((b) => b.team === SPECIAL && b.alive);
  if (special && !canTarget(state, robot.id, special)) { // чёрный пока трогать нельзя
    const d = distance(robot.x, robot.y, special.x, special.y);
    const angle = Math.atan2(special.y - robot.y, special.x - robot.x);
    const off = wrapAngle(angle - want);
    const limit = Math.asin(Math.min(1, 125 / Math.max(d, 126)));
    if (d < 330 && Math.abs(off) < limit) want = angle - (off >= 0 ? 1 : -1) * limit;
    if (d < 450 && Math.abs(wrapAngle(angle - robot.a)) < 0.7) {
      input.b = false;
      if (d < 230) power *= 0.6;
    }
  }

  const error = wrapAngle(want + bot.err - robot.a);
  input.s = clamp(error * 3, -1, 1);
  input.t = Math.abs(error) > 1.4 ? 0.05 : Math.abs(error) > 0.6 ? power * 0.5 : power;
  bot.stuck = input.t > 0.3 && Math.hypot(robot.vx, robot.vy) < 45 ? bot.stuck + dt : 0;
  if (bot.stuck > 0.6) {
    bot.stuck = 0;
    bot.rev = 0.45;
    bot.revS = state.random() < 0.5 ? -1 : 1;
    bot.target = null;
  }
}
