import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const material = (color, roughness = 0.45, metalness = 0, extra = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness, metalness, clearcoat: 0.08, clearcoatRoughness: 0.6, ...extra });

export function mesh(parent, geometry, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

export const roundedBox = (w, h, d, r = 2) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
export const cylinder = (r, h, segments = 32) => new THREE.CylinderGeometry(r, r, h, segments);
export const extrude = (shape, depth, bevel = 1.2) =>
  new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 24 });

export function slab(parent, shape, thickness, y, mat) {
  const m = mesh(parent, extrude(shape, thickness), mat, 0, y, 0);
  m.rotation.x = Math.PI / 2;
  m.position.y = y + thickness;
  return m;
}

export function circlePath(x, y, r) {
  const path = new THREE.Path();
  path.absarc(x, y, r, 0, Math.PI * 2, true);
  return path;
}

export function polygon(points, Type = THREE.Shape) {
  const shape = new Type();
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  return shape;
}

export function canvasTexture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
