import * as THREE from 'three';

export const VIEWS = [
  { key: 'view.game', el: 57, az: 0 },
  { key: 'view.top', el: 89.5, az: 0 },
  { key: 'view.draft', el: 36, az: 45 },
];

export function createCamera() {
  const camera = new THREE.PerspectiveCamera(28, 1, 50, 20000);
  const target = new THREE.Vector3(500, -30, 500);
  const probe = new THREE.Vector3();
  let el = 36;
  let az = 45;
  let view = 0;

  function place(d) {
    const e = (el * Math.PI) / 180;
    const a = (az * Math.PI) / 180;
    camera.position.set(500 + d * Math.cos(e) * Math.sin(a), -30 + d * Math.sin(e), 500 + d * Math.cos(e) * Math.cos(a));
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }
  // подбираем расстояние, чтобы поле целиком влезло в экран
  function fitDistance() {
    let lo = 800;
    let hi = 12000;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      place(mid);
      let fits = true;
      for (const x of [-60, 1060]) for (const z of [-60, 1060]) for (const y of [80, el > 70 ? 0 : -230]) {
        probe.set(x, y, z).project(camera);
        if (Math.abs(probe.x) > 0.98 || Math.abs(probe.y) > 0.98) fits = false;
      }
      if (fits) hi = mid; else lo = mid;
    }
    return hi;
  }

  return {
    camera,
    azimuth: () => (az * Math.PI) / 180,
    next() { view = (view + 1) % VIEWS.length; return VIEWS[view]; },
    update(dt, shake) {
      const k = 1 - Math.exp(-4 * dt);
      el += (VIEWS[view].el - el) * k;
      az += (VIEWS[view].az - az) * k;
      camera.updateProjectionMatrix();
      place(fitDistance());
      camera.position.x += (Math.random() * 2 - 1) * shake;
      camera.position.z += (Math.random() * 2 - 1) * shake;
    },
    project(x, y, height, width, h) {
      probe.set(x, height, y).project(camera);
      return [((probe.x + 1) / 2) * width, ((1 - probe.y) / 2) * h];
    },
  };
}
