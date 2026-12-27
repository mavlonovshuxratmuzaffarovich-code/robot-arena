import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { toWorld } from '../math.js';
import { buildArena } from './arena.js';
import { buildRobot } from './robot.js';
import { createBallView } from './balls.js';
import { createCamera } from './camera.js';

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.86;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  pmrem.dispose();

  scene.add(new THREE.HemisphereLight(0xffffff, 0x334455, 0.7));
  const sun = new THREE.DirectionalLight(0xffffff, 1.7);
  sun.position.set(130, 1500, 900);
  sun.target.position.set(500, 0, 500);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -4e-4;
  sun.shadow.normalBias = 2;
  Object.assign(sun.shadow.camera, { left: -850, right: 850, top: 850, bottom: -850, near: 200, far: 3500 });
  scene.add(sun, sun.target);

  buildArena(scene);

  // следы от колёс
  const trail = document.createElement('canvas');
  trail.width = trail.height = 1000;
  const trailCtx = trail.getContext('2d');
  const trailTexture = new THREE.CanvasTexture(trail);
  trailTexture.colorSpace = THREE.SRGBColorSpace;
  const trailPlane = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1000), new THREE.MeshBasicMaterial({ map: trailTexture, transparent: true, depthWrite: false }));
  trailPlane.rotation.x = -Math.PI / 2;
  trailPlane.position.set(500, 0.4, 500);
  scene.add(trailPlane);
  let trailDirty = true;
  let lastTrail = [null, null];

  const robots = [buildRobot(scene, 0), buildRobot(scene, 1)];
  const balls = createBallView(scene);
  const view = createCamera();
  let width = 800;
  let height = 600;
  let clock = 0;

  function drawTrails(state) {
    state.robots.forEach((robot, i) => {
      const slip = Math.abs(-robot.vx * Math.sin(robot.a) + robot.vy * Math.cos(robot.a));
      if (!(state.status === 'playing' && (slip > 60 || robot.boosting))) { lastTrail[i] = null; return; }
      const points = [toWorld(robot, -42, -58), toWorld(robot, -42, 58)];
      if (lastTrail[i]) {
        trailCtx.strokeStyle = 'rgba(0,30,0,0.16)';
        trailCtx.lineWidth = 9;
        trailCtx.lineCap = 'round';
        trailCtx.beginPath();
        for (let w = 0; w < 2; w++) { trailCtx.moveTo(...lastTrail[i][w]); trailCtx.lineTo(...points[w]); }
        trailCtx.stroke();
        trailDirty = true;
      }
      lastTrail[i] = points;
    });
    if (Math.random() < 0.08) {
      trailCtx.globalCompositeOperation = 'destination-out';
      trailCtx.fillStyle = 'rgba(0,0,0,0.05)';
      trailCtx.fillRect(0, 0, 1000, 1000);
      trailCtx.globalCompositeOperation = 'source-over';
      trailDirty = true;
    }
  }

  return {
    balls,
    nextView: () => view.next(),
    azimuth: () => view.azimuth(),
    clearTrails() { trailCtx.clearRect(0, 0, 1000, 1000); trailDirty = true; lastTrail = [null, null]; },
    resize(w, h, ratio) {
      width = w;
      height = h;
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      view.camera.aspect = w / h;
      view.camera.updateProjectionMatrix();
    },
    project: (x, y, z) => view.project(x, y, z, width, height),
    draw(state, dt, shake) {
      clock += dt;
      view.update(dt, shake);
      state.robots.forEach((robot, i) => {
        const model = robots[i];
        model.root.position.set(robot.x, 0, robot.y);
        model.root.rotation.y = -robot.a;
        const forward = robot.vx * Math.cos(robot.a) + robot.vy * Math.sin(robot.a);
        model.wheels.forEach((wheel, k) => { wheel.userData.spin.rotation.z -= ((forward + (k ? -1 : 1) * robot.w * 58) * dt) / 38; });
        model.flames.visible = robot.boosting;
        model.flames.children.forEach((f) => f.scale.set(1, 0.7 + Math.random() * 0.6, 1));
      });
      balls.update(state, dt, clock);
      drawTrails(state);
      if (trailDirty) { trailTexture.needsUpdate = true; trailDirty = false; }
      renderer.render(scene, view.camera);
    },
    dispose() {
      scene.traverse((o) => {
        o.geometry?.dispose();
        for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.dispose(); }
      });
      scene.environment?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
