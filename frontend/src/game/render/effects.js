import { clamp } from '../math.js';

const FONT = 'Bahnschrift, "Segoe UI", sans-serif';
const rand = (a, b) => a + Math.random() * (b - a);

export function createEffects(canvas) {
  const ctx = canvas.getContext('2d');
  let width = 800;
  let height = 600;
  let sparks = [];
  let pops = [];
  let toast = null;

  // в старых Safari и Firefox нет roundRect
  function roundedPath(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function banner(text, y) {
    const size = Math.max(14, 34 * (Math.min(width, height) / 1000));
    ctx.font = `700 ${size}px ${FONT}`;
    const w = Math.min(width - 12, ctx.measureText(text).width + size * 1.6);
    ctx.fillStyle = 'rgba(14,18,24,0.92)';
    roundedPath(width / 2 - w / 2, y - size, w, size * 2, 12);
    ctx.fill();
    ctx.strokeStyle = '#58a6ff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.fillText(text, width / 2, y + 1, w - 16);
  }

  return {
    resize(w, h, ratio) {
      width = w;
      height = h;
      canvas.width = w * ratio;
      canvas.height = h * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    },
    spark(x, y, color, count, speed) {
      for (let i = 0; i < count; i++) {
        const angle = rand(0, 6.28);
        const v = rand(0.3, 1) * speed;
        sparks.push({ x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, color, t: 0, life: rand(0.25, 0.6) });
      }
    },
    popup(x, y, text, color) { pops.push({ x, y, text, color, t: 0 }); },
    toast(text, seconds = 2.2) { toast = { text, t: 0, seconds }; },
    clear() { sparks = []; pops = []; toast = null; },
    update(dt) {
      for (const s of sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.9; s.vy *= 0.9; }
      sparks = sparks.filter((s) => s.t < s.life);
      for (const p of pops) p.t += dt;
      pops = pops.filter((p) => p.t < 1.1);
      if (toast && (toast.t += dt) > toast.seconds) toast = null;
    },
    draw(state, project, hint) {
      ctx.clearRect(0, 0, width, height);
      const unit = Math.min(width, height) / 1000;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineCap = 'round';
      for (const s of sparks) {
        const [x1, y1] = project(s.x, s.y, 30);
        const [x2, y2] = project(s.x - s.vx * 0.03, s.y - s.vy * 0.03, 30);
        ctx.globalAlpha = 1 - s.t / s.life;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 4 * unit;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      for (const p of pops) {
        const [x, y] = project(clamp(p.x, 100, 900), clamp(p.y, 100, 900), 80 + p.t * 90);
        ctx.globalAlpha = 1 - (p.t / 1.1) ** 3;
        ctx.font = `700 ${64 * unit}px ${FONT}`;
        ctx.lineWidth = 8 * unit;
        ctx.strokeStyle = 'rgba(0,0,0,0.7)';
        ctx.strokeText(p.text, x, y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, x, y);
      }
      ctx.globalAlpha = 1;
      if (state.status === 'countdown') {
        const n = Math.max(1, Math.ceil(state.countdown));
        const frac = state.countdown - Math.floor(state.countdown);
        ctx.font = `700 ${190 * unit * (1 + frac * frac * 0.35)}px ${FONT}`;
        ctx.lineWidth = 16 * unit;
        ctx.strokeStyle = 'rgba(0,0,0,0.6)';
        ctx.strokeText(n, width / 2, height * 0.38);
        ctx.fillStyle = '#fff';
        ctx.fillText(n, width / 2, height * 0.38);
        if (state.phase === 'special') banner(hint, height * 0.68);
      }
      if (toast) {
        const k = toast.t / toast.seconds;
        ctx.globalAlpha = clamp(Math.min(k / 0.1, (1 - k) / 0.2), 0, 1);
        banner(toast.text, height * 0.24);
        ctx.globalAlpha = 1;
      }
    },
  };
}
