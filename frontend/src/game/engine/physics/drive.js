import { DRIVE } from '../../config.js';
import { clamp, toward } from '../../math.js';
import { emit } from '../state.js';

export function driveRobot(state, robot, dt) {
  const c = Math.cos(robot.a);
  const s = Math.sin(robot.a);
  let forward = robot.vx * c + robot.vy * s;
  let side = -robot.vx * s + robot.vy * c;
  const throttle = robot.in.t;
  const wasBoosting = robot.boosting;

  robot.boosting = robot.in.b && throttle > 0 && robot.energy > (wasBoosting ? 0 : 0.3);
  if (robot.boosting && !wasBoosting) emit(state, 'boost');
  robot.energy = clamp(robot.energy + (robot.boosting ? -dt / 0.8 : dt / 4.5), 0, 1);

  const goal = throttle > 0 ? throttle * (robot.boosting ? DRIVE.vboost : DRIVE.vmax) : throttle * DRIVE.vback;
  let acceleration = throttle === 0 ? DRIVE.brake : DRIVE.acc;
  if (throttle * forward < 0) acceleration = DRIVE.brake * 1.4;
  if (robot.boosting) acceleration = 2700;

  forward = toward(forward, goal, acceleration * dt);
  side *= Math.exp(-(robot.boosting ? 7.5 : 14) * dt);

  const turn = robot.carry ? DRIVE.turnCarry : DRIVE.turn;
  robot.w = toward(robot.w, robot.in.s * turn, (robot.in.s === 0 ? 32 : 18) * dt);
  robot.kick *= Math.exp(-7 * dt);
  robot.a += (robot.w + robot.kick) * dt;
  robot.vx = forward * c - side * s;
  robot.vy = forward * s + side * c;
  robot.x += robot.vx * dt;
  robot.y += robot.vy * dt;
}
