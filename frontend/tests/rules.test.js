import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/game/engine/index.js';
import { STEP } from '../src/game/config.js';
import { steer } from '../src/game/input.js';

const run = (game, seconds) => { for (let i = 0; i < seconds / STEP; i++) game.update(STEP); };
const play = () => { const g = createGame(); g.start(); run(g, 3.05); return g; };
const drop = (ball) => Object.assign(ball, { x: 44, y: 44, vx: 0, vy: 0 });
const counts = (g) => [0, 1, 2].map((t) => g.state.balls.filter((b) => b.alive && b.team === t).length);
const seeded = (seed) => () => {
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
};
const toSpecial = () => { const g = play(); g.state.balls.forEach(drop); run(g, STEP); run(g, 3.05); return g; };

test('3.3: в основном этапе 10+10 шаров и 60 секунд, чёрного нет', () => {
  const g = play();
  assert.deepEqual(counts(g), [10, 10, 0]);
  assert.ok(g.state.time > 59.8);
});

test('4: очко идёт по цвету шара, шар на краю лунки не считается', () => {
  const g = play();
  drop(g.state.balls.find((b) => b.team === 1));
  const edge = g.state.balls.find((b) => b.team === 0);
  Object.assign(edge, { x: 95, y: 44 });
  run(g, 1);
  assert.deepEqual(g.state.score, [0, 1]);
  assert.ok(edge.alive && Math.abs(edge.x - 95) < 0.01);
});

test('3.3: по времени побеждает команда с большим счётом', () => {
  const g = play();
  drop(g.state.balls.find((b) => b.team === 0));
  run(g, 61);
  assert.deepEqual([g.state.status, g.state.result.winner], ['over', 0]);
});

test('4.1: при ничьей раунды по 30 секунд, позиции сохраняются', () => {
  const g = play();
  const before = g.state.balls.map((b) => [b.x, b.y]);
  run(g, 60.05);
  assert.equal(g.state.phase, 'overtime');
  assert.ok(Math.abs(g.state.time - 30) < 0.1);
  assert.deepEqual(g.state.balls.map((b) => [b.x, b.y]), before);
  run(g, 30.05);
  assert.equal(g.state.round, 2);
});

test('5.1, 5.2: после 20 шаров сразу спецэтап 5+5+1, роботы на старте', () => {
  const g = toSpecial();
  assert.equal(g.state.phase, 'special');
  assert.deepEqual(counts(g), [5, 5, 1]);
  assert.deepEqual(g.state.robots.map((r) => r.x), [130, 870]);
});

for (const [name, ok, winner, reason] of [
  ['чёрный после своих пяти - победа', true, 0, 'special'],
  ['чёрный раньше времени - поражение', false, 1, 'foul'],
]) {
  test(`5.3: ${name}`, () => {
    const g = toSpecial();
    const ball = g.state.balls.at(-1);
    Object.assign(drop(ball), { last: 0, ok });
    run(g, STEP);
    assert.deepEqual([g.state.result.winner, g.state.result.reason], [winner, reason]);
  });
}

test('5.3: право на чёрный шар проверяется в момент касания', () => {
  const g = toSpecial();
  const ball = g.state.balls.at(-1);
  g.state.balls.forEach((b) => { b.alive = b === ball; }); // чтобы ничего не стояло на пути
  Object.assign(g.state.robots[0], { x: 350, y: 500, a: 0 });
  g.state.robots[0].in.t = 1;
  run(g, 0.4);
  assert.deepEqual([ball.last, ball.ok], [0, true]);
});

test('5.3: раунд 30 секунд, в следующем всё сохраняется', () => {
  const g = toSpecial();
  drop(g.state.balls[0]);
  run(g, 30.1);
  assert.equal(g.state.round, 2);
  assert.equal(g.state.special[0] + g.state.special[1], 1);
});

test('8.2: поломка - техническое поражение при любом счёте', () => {
  const g = play();
  g.technicalLoss(0);
  assert.equal(g.state.result.winner, 1);
});

test('матчи с ботом проходят без ошибок', () => {
  for (const level of ['easy', 'medium', 'hard']) {
    let scored = 0;
    for (const seed of [11, 22, 33]) {
      const g = createGame(seeded(seed));
      g.start({ botTeam: 1, level });
      run(g, 90);
      assert.ok(g.state.balls.every((b) => Number.isFinite(b.x) && Number.isFinite(b.y)));
      scored += g.state.score[1];
    }
    // в отдельном матче лёгкий бот может и не забить
    assert.ok(scored > 0, `бот ${level} ничего не забил`);
  }
});

test('джойстик: робот едет туда, куда отклонён стик, при любом начальном угле', () => {
  for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, -0.7]]) {
    for (const azimuth of [0, Math.PI / 4]) {
      for (let a = -3; a <= 3; a += 0.5) {
        const g = play();
        g.state.balls.forEach((b) => { b.alive = false; });
        // старт у противоположного борта, чтобы хватило места
        const dx = x * Math.cos(azimuth) - y * Math.sin(azimuth);
        const dy = -x * Math.sin(azimuth) - y * Math.cos(azimuth);
        const robot = Object.assign(g.state.robots[0], { x: 500 - dx * 250, y: 500 - dy * 250, a });
        Object.assign(g.state.robots[1], { x: 500 + dy * 380, y: 500 - dx * 380 });
        for (let i = 0; i < 1.3 / STEP; i++) {
          Object.assign(robot.in, steer(robot, x, y, azimuth));
          g.update(STEP);
        }
        // перевод скорости обратно в координаты экрана
        const right = robot.vx * Math.cos(azimuth) - robot.vy * Math.sin(azimuth);
        const up = -robot.vx * Math.sin(azimuth) - robot.vy * Math.cos(azimuth);
        const speed = Math.hypot(right, up);
        assert.ok(speed > 100 && (right * x + up * y) / (speed * Math.hypot(x, y)) > 0.95, `стик ${x},${y}, угол ${a}`);
      }
    }
  }
});
