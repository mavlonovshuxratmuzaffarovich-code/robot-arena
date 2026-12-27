import * as THREE from 'three';
import { SPECIAL } from '../config.js';
import { remaining } from '../engine/state.js';
import { canvasTexture, mesh } from './materials.js';

const COLORS = ['#e31414', '#ffc400', '#17181c'];
const FALL_SECONDS = 0.45;
const rand = (a, b) => a + Math.random() * (b - a);

export function createBallView(scene) {
  const geometry = new THREE.SphereGeometry(20, 40, 28);
  const materials = new Map();
  const meshes = new Map();
  const falls = new Map(); // шары, которые сейчас падают в лунку
  const axis = new THREE.Vector3();
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(27, 33, 48),
    new THREE.MeshBasicMaterial({ color: 0xffd600, transparent: true, depthWrite: false }),
  );
  halo.rotation.x = -Math.PI / 2;
  scene.add(halo);

  function materialFor(ball) {
    const key = `${ball.team}:${ball.num}`;
    if (!materials.has(key)) {
      const map = canvasTexture(256, 128, (c) => {
        c.fillStyle = COLORS[ball.team];
        c.fillRect(0, 0, 256, 128);
        for (const x of [64, 192]) {
          c.fillStyle = '#fff';
          c.beginPath();
          c.arc(x, 64, 27, 0, 7);
          c.fill();
          c.fillStyle = '#111';
          c.font = '700 34px Arial';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(ball.num, x, 66);
        }
      });
      materials.set(key, new THREE.MeshPhysicalMaterial({ map, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }));
    }
    return materials.get(key);
  }

  return {
    fall(ball, from, to) { falls.set(ball, { from, to, t: 0 }); },
    clearFalls() { falls.clear(); },
    update(state, dt, time) {
      const seen = new Set();
      halo.visible = false;
      for (const [ball, fall] of falls) {
        fall.t += dt;
        if (fall.t >= FALL_SECONDS || ball.alive) falls.delete(ball);
      }
      for (const ball of state.balls) {
        const fall = falls.get(ball);
        if (!ball.alive && !fall) continue;
        let view = meshes.get(ball);
        if (!view) {
          view = mesh(scene, geometry, materialFor(ball));
          view.rotation.set(rand(-1, 1), rand(-3, 3), rand(-1, 1));
          meshes.set(ball, view);
        }
        seen.add(ball);
        if (fall) {
          const k = Math.min(1, fall.t / 0.4);
          const e = 1 - (1 - k) * (1 - k);
          view.position.set(fall.from[0] + (fall.to[0] - fall.from[0]) * e, 20 - k * k * 85, fall.from[1] + (fall.to[1] - fall.from[1]) * e);
          continue;
        }
        view.position.set(ball.x, 20, ball.y);
        const speed = Math.hypot(ball.vx, ball.vy);
        if (speed > 1 && state.status === 'playing') view.rotateOnWorldAxis(axis.set(ball.vy / speed, 0, -ball.vx / speed), (speed * dt) / 20);
        if (ball.team === SPECIAL && (remaining(state, 0) === 0 || remaining(state, 1) === 0)) {
          halo.visible = true;
          halo.position.set(ball.x, 1.5, ball.y);
          halo.material.opacity = 0.6 + 0.35 * Math.sin(time * 7);
        }
      }
      for (const [ball, view] of meshes) if (!seen.has(ball)) { scene.remove(view); meshes.delete(ball); }
    },
  };
}
