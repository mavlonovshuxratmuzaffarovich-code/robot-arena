import * as THREE from 'three';
import { HOLES, HOLE_RADIUS, START, START_ZONE, TEAMS } from '../config.js';
import { canvasTexture, circlePath, extrude, material, mesh, polygon, roundedBox, slab } from './materials.js';

function grassTexture() {
  const texture = canvasTexture(512, 512, (c) => {
    c.fillStyle = '#56ad08';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 26000; i++) {
      c.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.055)' : 'rgba(0,40,0,.07)';
      c.fillRect(Math.random() * 512, Math.random() * 512, 1.5, 1.5);
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1 / 400, 1 / 400);
  return texture;
}

// одна сторона борта
function addSide(group, { red, blue, orange }) {
  slab(group, polygon([[-60, -60], [1060, -60], [1000, 0], [0, 0]]), 40, -8, red);

  const cushion = new THREE.Shape();
  cushion.moveTo(132, 0);
  cushion.lineTo(868, 0);
  cushion.quadraticCurveTo(902, 24, 906, 70);
  cushion.lineTo(894, 76);
  cushion.lineTo(106, 76);
  cushion.lineTo(94, 70);
  cushion.quadraticCurveTo(98, 24, 132, 0);
  mesh(group, extrude(cushion, 40, 3), blue, 0, 3, -43);

  mesh(group, roundedBox(764, 5, 7), material(0x1470d6, 0.25), 500, 66, 2);
  mesh(group, roundedBox(1120, 26, 62), orange, 500, -21, -29);
  mesh(group, roundedBox(130, 200, 62, 4), orange, -5, -134, -29);
  mesh(group, roundedBox(930, 40, 56), orange, 530, -214, -30);
  mesh(group, roundedBox(930, 14, 14), red, 530, -186, -16);
}

export function buildArena(scene) {
  const felt = material(0xffffff, 0.92, 0, { map: grassTexture(), clearcoat: 0 });
  const colors = { red: material(0xd40000, 0.5), blue: material(0x0353a8, 0.48), orange: material(0xd96c00, 0.45) };
  const arena = new THREE.Group();
  scene.add(arena);

  // поверхность с лунками
  const surface = polygon([[-20, -20], [1020, -20], [1020, 1020], [-20, 1020]]);
  for (const [x, y] of HOLES) surface.holes.push(circlePath(x, y, HOLE_RADIUS));
  const floor = mesh(arena, new THREE.ExtrudeGeometry(surface, { depth: 24, bevelEnabled: false, curveSegments: 40 }), felt);
  floor.rotation.x = Math.PI / 2;
  floor.castShadow = false;

  for (const [x, y] of HOLES) {
    const wall = material(0x3b8a00, 0.6, 0, { side: THREE.BackSide });
    mesh(arena, new THREE.CylinderGeometry(HOLE_RADIUS, HOLE_RADIUS, 70, 40, 1, true), wall, x, -35, y).castShadow = false;
    mesh(arena, new THREE.TorusGeometry(HOLE_RADIUS, 3, 10, 48), material(0x7fdf3c, 0.35), x, 0.5, y).rotation.x = Math.PI / 2;
    mesh(arena, new THREE.CircleGeometry(HOLE_RADIUS, 40), new THREE.MeshBasicMaterial({ color: 0x07140a }), x, -68, y).rotation.x = -Math.PI / 2;
  }

  // круг в центре
  const line = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 });
  const ring = new THREE.Mesh(new THREE.RingGeometry(83, 86, 72), line);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(500, 0.6, 500);
  arena.add(ring);

  // стартовые зоны
  START.forEach((start, i) => {
    const tape = new THREE.MeshBasicMaterial({ color: TEAMS[i].color, transparent: true, opacity: 0.75 });
    const half = START_ZONE / 2;
    for (const [dx, dz, w, d] of [[0, -half, START_ZONE + 8, 8], [0, half, START_ZONE + 8, 8], [-half, 0, 8, START_ZONE - 8], [half, 0, 8, START_ZONE - 8]]) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(w, d), tape);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(start.x + dx, 0.7, start.y + dz);
      arena.add(strip);
    }
  });

  for (let i = 0; i < 4; i++) {
    const pivot = new THREE.Group();
    pivot.position.set(500, 0, 500);
    pivot.rotation.y = (i * Math.PI) / 2;
    const side = new THREE.Group();
    side.position.set(-500, 0, -500);
    pivot.add(side);
    arena.add(pivot);
    addSide(side, colors);
  }
  mesh(arena, roundedBox(1040, 14, 1040), felt, 500, -200, 500);
}
