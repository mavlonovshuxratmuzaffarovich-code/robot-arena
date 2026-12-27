import * as THREE from 'three';
import { TEAMS } from '../config.js';
import { circlePath, cylinder, extrude, material, mesh, polygon, roundedBox, slab } from './materials.js';

function sharedMaterials() {
  return {
    grey: material(0x8d8c8f, 0.55),
    silver: material(0xa9a8ab, 0.5),
    black: material(0x34353a, 0.5),
    yellow: material(0xf0e600, 0.32),
    violet: material(0x6a60c4, 0.38),
    metal: material(0xd5d8de, 0.25, 0.9),
    plate: material(0x555a5c, 0.6),
  };
}

function wheel(side, m) {
  const group = new THREE.Group();
  const spin = new THREE.Group();
  group.add(spin);
  const disc = (r, h, mat, z) => { mesh(spin, cylinder(r, h, 56), mat, 0, 0, z * side).rotation.x = Math.PI / 2; };
  disc(34, 9, m.grey, 0);
  mesh(spin, new THREE.TorusGeometry(34, 4.2, 14, 64), m.silver);
  mesh(spin, new THREE.TorusGeometry(27, 1.4, 8, 64), m.silver, 0, 0, 5 * side);
  disc(11, 3, m.silver, 5.5);
  mesh(spin, roundedBox(11, 11, 3), m.black, 0, 0, 7 * side);
  disc(4, 3, m.metal, 9);
  for (const [x, y] of [[7, 0], [-7, 0], [0, 7], [0, -7]]) mesh(spin, new THREE.SphereGeometry(1.8, 10, 8), m.black, x, y, 7 * side);
  group.userData.spin = spin;
  return group;
}

function sidePlate() {
  const shape = new THREE.Shape();
  shape.moveTo(-50, 8);
  shape.lineTo(28, 8);
  shape.absarc(28, 27, 19, -Math.PI / 2, Math.PI / 2, false);
  shape.lineTo(-50, 46);
  shape.closePath();
  shape.holes.push(polygon([[-40, 21], [8, 21], [8, 34], [-40, 34]], THREE.Path));
  for (const [x, y] of [[36, 37], [40, 22], [29, 15], [18, 39], [18, 15], [-46, 40], [-46, 14]]) shape.holes.push(circlePath(x, y, 3));
  return shape;
}

function addChassis(g, body, m) {
  const plate = extrude(sidePlate(), 8, 1.4);
  for (const z of [-48, 40]) mesh(g, plate, body, 0, 0, z);
  for (const [x, y] of [[36, 37], [29, 15], [18, 39]]) for (const z of [-50, 50]) mesh(g, new THREE.TorusGeometry(4.2, 1.3, 8, 20), m.silver, x, y, z);
  mesh(g, roundedBox(96, 6, 80), body, -8, 11, 0);

  const deck = polygon([[-60, -44], [8, -44], [8, 44], [-60, 44]]);
  deck.holes.push(polygon([[-6, -12], [2, -12], [2, 4], [-10, 4], [-10, -1], [-4, -1], [-4, -7], [-6, -7]], THREE.Path));
  for (const x of [-52, -24, 0]) for (const y of [-37, 37]) deck.holes.push(circlePath(x, y, 2.4));
  for (const y of [-20, -8, 20]) deck.holes.push(circlePath(2, y, 2));
  slab(g, deck, 5, 46, body);
  mesh(g, roundedBox(1.2, 1, 86, 0.2), m.black, -28, 52.2, 0);
}

function addElectronics(g, m) {
  mesh(g, roundedBox(76, 3, 74, 0.5), m.plate, -6, 22, 0);
  mesh(g, roundedBox(64, 3, 70, 0.5), m.plate, -10, 34, 0);
  for (const [x, z] of [[22, -26], [22, 24], [-30, -28], [-30, 28]]) mesh(g, cylinder(3.5, 30, 16), m.metal, x, 28, z);
  for (const z of [-30, 30]) {
    for (let i = 0; i < 3; i++) {
      mesh(g, roundedBox(11, 11, 8, 1), m.black, -34 + i * 14, 28.5, z);
      mesh(g, cylinder(2.6, 2, 12), m.metal, -34 + i * 14, 34.5, z);
    }
  }
  for (let i = 0; i < 6; i++) {
    mesh(g, roundedBox(1.6, 14, 1.6, 0.3), m.metal, 15, 43, -28 + i * 5);
    mesh(g, roundedBox(3.5, 4, 4.5, 0.4), m.black, 15, 37, -28 + i * 5);
  }
  mesh(g, roundedBox(18, 8, 18, 1), m.black, 8, 39, 16);
  for (const z of [-8, 6, 20]) mesh(g, cylinder(4, 9, 16), m.black, 24, 28, z);
}

function addNose(g, body, m) {
  const frame = new THREE.Shape();
  frame.moveTo(16, -44);
  frame.lineTo(52, -44);
  frame.quadraticCurveTo(70, -44, 70, -26);
  frame.lineTo(70, 26);
  frame.quadraticCurveTo(70, 44, 52, 44);
  frame.lineTo(16, 44);
  frame.lineTo(16, 34);
  frame.lineTo(50, 34);
  frame.quadraticCurveTo(60, 34, 60, 22);
  frame.lineTo(60, -22);
  frame.quadraticCurveTo(60, -34, 50, -34);
  frame.lineTo(16, -34);
  frame.closePath();
  slab(g, frame, 9, 44, body);
  for (const z of [-39, 39]) {
    mesh(g, roundedBox(10, 22, 9, 3), body, 22, 38, z);
    mesh(g, cylinder(2.6, 2, 14), m.black, 24, 54, z);
  }

  // датчик и кабель
  mesh(g, roundedBox(30, 30, 24, 3), m.violet, 46, 33, 0);
  mesh(g, roundedBox(6, 5, 40, 1), m.violet, 56, 37, 0);
  mesh(g, cylinder(8, 8, 24), m.violet, 55, 17, 0);
  mesh(g, roundedBox(4, 34, 9, 1), m.violet, 63, 46, 0);
  mesh(g, roundedBox(6, 16, 11, 1), m.violet, 63, 67, 0);
  for (const z of [-3, 0, 3]) mesh(g, roundedBox(1.2, 2, 1.2, 0.2), m.black, 63, 76, z);
  const cable = new THREE.CatmullRomCurve3([[63, 30, 0], [55, 52, 14], [28, 50, 18], [10, 40, 14]].map((p) => new THREE.Vector3(...p)));
  mesh(g, new THREE.TubeGeometry(cable, 30, 2, 8), m.violet);
}

function addClaws(g, m) {
  mesh(g, roundedBox(24, 7, 30, 2), m.yellow, 34, 17, 0);
  const s = new THREE.Shape();
  s.moveTo(46, -9);
  s.lineTo(66, -9);
  s.bezierCurveTo(76, -10, 74, -40, 94, -43);
  s.lineTo(112, -45);
  s.quadraticCurveTo(121, -45, 121, -38);
  s.quadraticCurveTo(121, -31, 112, -31);
  s.lineTo(101, -30);
  s.bezierCurveTo(88, -29, 79, -18, 79, 0);
  s.bezierCurveTo(79, 18, 88, 29, 101, 30);
  s.lineTo(112, 31);
  s.quadraticCurveTo(121, 31, 121, 38);
  s.quadraticCurveTo(121, 45, 112, 45);
  s.lineTo(94, 43);
  s.bezierCurveTo(74, 40, 76, 10, 66, 9);
  s.lineTo(46, 9);
  s.closePath();
  slab(g, s, 9, 8, m.yellow);
  mesh(g, cylinder(6, 4, 24), m.black, 55, 19, 0);
  mesh(g, cylinder(2.5, 2, 12), m.yellow, 55, 22, 0);
}

function nitroFlames(root) {
  const flames = new THREE.Group();
  root.add(flames);
  for (const z of [-22, 22]) {
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(9, 60, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x4fd8ff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    flame.rotation.z = Math.PI / 2;
    flame.position.set(-90, 22, z);
    flames.add(flame);
  }
  return flames;
}

export function buildRobot(scene, team) {
  const m = sharedMaterials();
  const body = material(TEAMS[team].body, 0.38);
  const root = new THREE.Group();
  const g = new THREE.Group();
  root.add(g);
  addChassis(g, body, m);
  addElectronics(g, m);
  addNose(g, body, m);
  addClaws(g, m);
  const wheels = [-1, 1].map((side) => {
    const w = wheel(side, m);
    w.position.set(-42, 38, side * 58);
    root.add(w);
    return w;
  });
  const flames = nitroFlames(root);
  scene.add(root);
  return { root, wheels, flames };
}
