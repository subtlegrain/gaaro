// Lazy chunk: three.js is only fetched when someone taps "3D". Draws exactly the laid-out
// wall (bricks, recessed mortar, openings as holes) plus its two dimension lines, and nothing
// else: no floor, no sky, no auto-rotation. Renders only when the view changes.
import {
  BoxGeometry, BufferGeometry, CanvasTexture, Color, DirectionalLight, Float32BufferAttribute, HemisphereLight,
  InstancedMesh, LineBasicMaterial, LineSegments, Matrix4, MeshLambertMaterial, PerspectiveCamera, Raycaster,
  Scene, Sprite, SpriteMaterial, Vector2, WebGLRenderer
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { WallLayout } from './core/wallLayout';

export interface WallView {
  dispose: () => void;
  /** Highlights one course (or none); returns how many bricks show on its front face. */
  highlight: (course: number | null) => number;
}

export function mountWall(host: HTMLElement, l: WallLayout, labels: { length: string; height: string }, onTapCourse: (c: number | null) => void): WallView {
  const renderer = new WebGLRenderer({ antialias: false, preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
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

  // Bricks: stretchers once per wythe; headers once, right through the wall (English bond).
  const brickMat = new MeshLambertMaterial({ color: 0xffffff });
  const slots: { course: number; front: boolean; color: Color }[] = [];
  const mats: Matrix4[] = [];
  const base = new Color('#a4482a');
  l.bricks.forEach((r, i) => {
    const h = ((i * 2654435761) >>> 0) / 4294967296; // stable per brick
    const col = base.clone().offsetHSL((h - 0.5) * 0.02, 0, (h - 0.5) * 0.1);
    const put = (depth: number, z: number, front: boolean) => {
      const m = new Matrix4().makeScale(mm(r.w), mm(r.h), mm(depth));
      m.setPosition(mm(r.x + r.w / 2 - cx), mm(r.y + r.h / 2 - cy), mm(z));
      mats.push(m);
      slots.push({ course: r.c ?? -1, front, color: col });
    };
    if (r.header) put(l.T, 0, true);
    else for (let wy = 0; wy < l.wythes; wy++) put(l.wytheDepth, l.T / 2 - l.wytheDepth / 2 - wy * (l.wytheDepth + l.joint), wy === 0);
  });
  const bricks = new InstancedMesh(box, brickMat, Math.max(1, mats.length));
  mats.forEach((m, k) => { bricks.setMatrixAt(k, m); bricks.setColorAt(k, slots[k].color); });
  bricks.count = mats.length;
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

  // Dimension lines on the front face: length below the wall, height at the left end.
  const off = Math.max(mm(l.H), mm(l.L)) * 0.06 + 0.08, tick = off * 0.5;
  const x0 = -mm(l.L) / 2, x1 = mm(l.L) / 2, y0 = -mm(l.H) / 2, y1 = mm(l.H) / 2, zf = mm(l.T) / 2;
  const by = y0 - off, lx = x0 - off;
  const pts = [
    x0, by, zf, x1, by, zf, x0, by - tick / 2, zf, x0, by + tick / 2, zf, x1, by - tick / 2, zf, x1, by + tick / 2, zf,
    lx, y0, zf, lx, y1, zf, lx - tick / 2, y0, zf, lx + tick / 2, y0, zf, lx - tick / 2, y1, zf, lx + tick / 2, y1, zf
  ];
  const dimGeo = new BufferGeometry();
  dimGeo.setAttribute('position', new Float32BufferAttribute(pts, 3));
  const dimMat = new LineBasicMaterial({ color: '#23180f' });
  scene.add(new LineSegments(dimGeo, dimMat));
  const textH = Math.max(mm(l.H), mm(l.L)) * 0.07;
  const sprites = [label(labels.length, 0, by - textH * 0.75, zf, textH), label(labels.height, lx - textH * 0.3, 0, zf, textH, true)];
  sprites.forEach((s) => scene.add(s));

  const camera = new PerspectiveCamera(40, 1, 0.05, 200);
  const span = Math.max(mm(l.L), mm(l.H), 1);
  const fitDist = (aspect: number) => {
    const v = Math.tan((40 * Math.PI) / 360);
    return Math.max((mm(l.H) + 2.5 * off) / 2 / v, (mm(l.L) + 2.5 * off) / 2 / (v * aspect)) * 1.02 + mm(l.T);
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
  host.dataset.instances = String(mats.length);

  // Tap (not drag) on a brick picks its course.
  const gold = new Color('#f2b51b');
  let current: number | null = null;
  const highlight = (course: number | null) => {
    current = course;
    let front = 0;
    slots.forEach((s, k) => {
      const on = course !== null && s.course === course;
      bricks.setColorAt(k, on ? gold : s.color);
      if (on && s.front) front++;
    });
    if (bricks.instanceColor) bricks.instanceColor.needsUpdate = true;
    render();
    return front;
  };
  const ray = new Raycaster();
  let down: { x: number; y: number } | null = null;
  const el = renderer.domElement;
  const pd = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; };
  const pu = (e: PointerEvent) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { down = null; return; }
    down = null;
    const rc = el.getBoundingClientRect();
    ray.setFromCamera(new Vector2(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1), camera);
    const hit = ray.intersectObject(bricks, false)[0];
    const c = hit && hit.instanceId !== undefined ? slots[hit.instanceId].course : null;
    onTapCourse(c === null || c === current ? null : c);
  };
  el.addEventListener('pointerdown', pd);
  el.addEventListener('pointerup', pu);

  return {
    highlight,
    dispose: () => {
      el.removeEventListener('pointerdown', pd);
      el.removeEventListener('pointerup', pu);
      ro?.disconnect();
      controls.dispose();
      box.dispose(); brickMat.dispose(); mortarMat.dispose(); bricks.dispose(); mortar.dispose();
      dimGeo.dispose(); dimMat.dispose();
      sprites.forEach((s) => { s.material.map?.dispose(); s.material.dispose(); });
      renderer.dispose();
      el.remove();
    }
  };
}

function label(text: string, x: number, y: number, z: number, h: number, vertical = false): Sprite {
  const c = document.createElement('canvas');
  const g = c.getContext('2d')!;
  const font = "700 64px 'Noto Sans Devanagari', system-ui, sans-serif";
  g.font = font;
  const w = Math.ceil(g.measureText(text).width) + 32;
  c.width = w; c.height = 96;
  g.font = font;
  g.fillStyle = 'rgba(244,236,223,0.9)';
  g.fillRect(0, 0, w, 96);
  g.fillStyle = '#23180f';
  g.textBaseline = 'middle';
  g.fillText(text, 16, 50);
  const tex = new CanvasTexture(c);
  const mat = new SpriteMaterial({ map: tex, depthTest: false, rotation: vertical ? Math.PI / 2 : 0 });
  const s = new Sprite(mat);
  s.scale.set((h * w) / 96, h, 1);
  s.position.set(x, y, z);
  s.renderOrder = 10;
  return s;
}
