// Lazy chunk: three.js is only fetched when someone taps "3D". Draws exactly the laid-out
// wall (bricks, recessed mortar, openings as holes) and nothing else: no floor, no sky,
// no auto-rotation. Renders only when the view changes, to spare the battery.
import {
  BoxGeometry, Color, DirectionalLight, HemisphereLight, InstancedMesh, Matrix4, MeshLambertMaterial,
  PerspectiveCamera, Scene, WebGLRenderer
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { WallLayout } from './core/wallLayout';

export function mountWall(host: HTMLElement, l: WallLayout): () => void {
  const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  host.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('data-testid', 'wall-3d');

  const scene = new Scene();
  scene.background = new Color('#f4ecdf');
  scene.add(new HemisphereLight(0xfff6e8, 0x8a7a66, 1.9));
  const sun = new DirectionalLight(0xffffff, 1.6);
  sun.position.set(-2, 3, 4);
  scene.add(sun);

  const mm = (v: number) => v / 1000;
  const cx = l.L / 2, cy = l.H / 2;
  const box = new BoxGeometry(1, 1, 1);
  const m4 = new Matrix4();

  // Bricks: one instance per brick per wythe.
  const brickMat = new MeshLambertMaterial({ color: 0xffffff });
  const count = l.bricks.length * l.wythes;
  const bricks = new InstancedMesh(box, brickMat, Math.max(1, count));
  const base = new Color('#a4482a');
  const tint = new Color();
  let k = 0;
  for (let wy = 0; wy < l.wythes; wy++) {
    const z = -l.T / 2 + l.wytheDepth / 2 + wy * (l.wytheDepth + l.joint);
    for (let i = 0; i < l.bricks.length; i++) {
      const r = l.bricks[i];
      m4.makeScale(mm(r.w), mm(r.h), mm(l.wytheDepth));
      m4.setPosition(mm(r.x + r.w / 2 - cx), mm(r.y + r.h / 2 - cy), mm(z));
      bricks.setMatrixAt(k, m4);
      const h = ((i * 2654435761 + wy * 97) >>> 0) / 4294967296; // stable per brick
      tint.copy(base).offsetHSL((h - 0.5) * 0.02, 0, (h - 0.5) * 0.1);
      bricks.setColorAt(k, tint);
      k++;
    }
  }
  bricks.count = count;
  scene.add(bricks);

  // Mortar: the wall body behind the bricks, set back 3 mm on each face so joints read as joints.
  const mortarMat = new MeshLambertMaterial({ color: '#cfc6b6' });
  const mortar = new InstancedMesh(box, mortarMat, Math.max(1, l.mortar.length));
  l.mortar.forEach((r, i) => {
    m4.makeScale(mm(r.w), mm(r.h), mm(Math.max(1, l.T - 6)));
    m4.setPosition(mm(r.x + r.w / 2 - cx), mm(r.y + r.h / 2 - cy), 0);
    mortar.setMatrixAt(i, m4);
  });
  mortar.count = l.mortar.length;
  scene.add(mortar);

  const camera = new PerspectiveCamera(40, 1, 0.05, 200);
  const span = Math.max(mm(l.L), mm(l.H), 1);
  // Distance that fits the whole wall in a viewport of this aspect ratio, with a margin.
  const fitDist = (aspect: number) => {
    const v = Math.tan((40 * Math.PI) / 360);
    return Math.max(mm(l.H) / 2 / v, mm(l.L) / 2 / (v * aspect)) * 1.12 + mm(l.T);
  };
  const dir = { x: 0.3, y: 0.12, z: 1 };
  const nrm = Math.hypot(dir.x, dir.y, dir.z);
  const place = (d: number) => camera.position.set((dir.x / nrm) * d, (dir.y / nrm) * d, (dir.z / nrm) * d);
  let dist = fitDist(1);
  place(dist);
  let framed = false;
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0, 0);
  controls.enableDamping = false;
  controls.autoRotate = false;
  controls.minDistance = span * 0.3;
  controls.maxDistance = dist * 3;
  controls.update();

  const render = () => renderer.render(scene, camera);
  controls.addEventListener('change', render);
  const resize = () => {
    const w = host.clientWidth || 360, h = host.clientHeight || 360;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (!framed) {
      framed = true;
      dist = fitDist(w / h);
      place(dist);
      controls.maxDistance = dist * 3;
      controls.update();
    }
    render();
  };
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  ro?.observe(host);
  resize();
  host.dataset.instances = String(count);

  return () => {
    ro?.disconnect();
    controls.dispose();
    box.dispose();
    brickMat.dispose();
    mortarMat.dispose();
    bricks.dispose();
    mortar.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
