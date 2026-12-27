// размеры в миллиметрах, время в секундах

export const FIELD = 1000;
export const HOLE_RADIUS = 50;
export const CAPTURE_RADIUS = 46; // шар падает, если его центр ближе
export const HOLES = [[44, 44], [956, 44], [44, 956], [956, 956]];
export const BALL_RADIUS = 20;

export const MAIN_TIME = 60;
export const ROUND_TIME = 30; // доп. раунды и спецэтап
export const COUNTDOWN = 3;
export const STEP = 1 / 240; // шаг физики

export const BALLS_PER_TEAM = 10;
export const SPECIAL_BALLS_PER_TEAM = 5;
export const SPECIAL = 2; // "команда" чёрного шара

export const START = [
  { x: 130, y: 500, a: 0 },
  { x: 870, y: 500, a: Math.PI },
];
export const START_ZONE = 200;

export const DRIVE = { vmax: 500, vboost: 820, vback: 330, acc: 1600, brake: 2200, turn: 3.5, turnCarry: 2.9 };

// форма робота для столкновений, +x смотрит вперёд
export const ROBOT = {
  body: { cx: -15, hx: 55, hy: 52, r: 12 },
  claws: [[45, -34, 114, -42], [45, 34, 114, 42]],
  clawRadius: 8,
  bumpCircles: [[-35, 0, 48], [15, 0, 48], [105, -40, 10], [105, 40, 10]],
  wallPoints: [[-65, -48, 12], [-65, 48, 12], [35, -48, 12], [35, 48, 12], [114, -42, 8], [114, 42, 8]],
};

export const TEAMS = [
  { id: 'red', color: '#ff3d3d', light: '#ff8a8a', body: 0xd41f1c },
  { id: 'yellow', color: '#ffcc00', light: '#ffe880', body: 0xf2b200 },
];

export const BOT_LEVELS = {
  easy: { power: 0.28, every: 1.2, noise: 0.45, boost: false },
  medium: { power: 0.45, every: 0.7, noise: 0.25, boost: false },
  hard: { power: 0.95, every: 0.12, noise: 0.01, boost: true },
};
