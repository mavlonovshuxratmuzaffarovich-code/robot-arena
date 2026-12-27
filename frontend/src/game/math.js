export const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
export const toward = (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target));
export const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const distance = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

// точка робота -> координаты поля
export function toWorld(robot, lx, ly) {
  const c = Math.cos(robot.a);
  const s = Math.sin(robot.a);
  return [robot.x + lx * c - ly * s, robot.y + lx * s + ly * c];
}
