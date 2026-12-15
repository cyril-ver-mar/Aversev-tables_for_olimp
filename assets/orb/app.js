/* Просмотрщик орбиталей: сцена three.js, вкладки, вращение и масштаб (без редактирования). Разделы — assets/orb/sections.js */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const $ = id => document.getElementById(id);
const view = $('view');

function status(t) { const e = $('status'); e.textContent = t; e.style.display = t ? '' : 'none'; }

async function main() {
  const ref = await SITE.json('data/reference.json');
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0xffffff, 1);
  renderer.localClippingEnabled = true;
  // Порядок прозрачных объектов фиксирован (renderOrder по порядку создания), а не по расстоянию до камеры: иначе при вращении слои «перескакивают»
  let roN = 0;
  renderer.domElement.className = 'gl';
  view.insertBefore(renderer.domElement, view.firstChild);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 1000);
  camera.position.set(0.55, 0.45, 1).normalize().multiplyScalar(10);
  scene.add(new THREE.AmbientLight(0xffffff, 0.75));
  const l1 = new THREE.DirectionalLight(0xffffff, 0.85); l1.position.set(3, 5, 4); scene.add(l1);
  const l2 = new THREE.DirectionalLight(0xffffff, 0.35); l2.position.set(-4, -2, -3); scene.add(l2);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false; controls.enableDamping = false; controls.rotateSpeed = 0.9;
  // химическая ось z — вверх: корневая группа повёрнута, все координаты внутри — «химические»
  const root = new THREE.Group(); root.rotation.x = -Math.PI / 2; scene.add(root);

  let needs = true;
  const render = () => { needs = true; };
  controls.addEventListener('change', render);
  (function loop() { requestAnimationFrame(loop); if (needs) { needs = false; renderer.render(scene, camera); } })();

  const ctx = {
    THREE, scene, root, camera, controls, renderer, ref, M: window.OrbMath, status, render,
    val(id) { const v = ref.values[id]; if (!v) throw new Error('нет в справочнике: ' + id); return v.value; },
    frame(R) { // камера так, чтобы шар радиуса R поместился в окно
      const fv = camera.fov * Math.PI / 180, fh = 2 * Math.atan(Math.tan(fv / 2) * camera.aspect), f = Math.min(fv, fh);
      const dist = R / Math.sin(f / 2) * 1.08, dir = camera.position.clone().sub(controls.target).normalize();
      controls.target.set(0, 0, 0); camera.position.copy(dir.multiplyScalar(dist));
      camera.near = dist / 400; camera.far = dist * 6; camera.updateProjectionMatrix();
      controls.minDistance = dist * 0.15; controls.maxDistance = dist * 3; controls.update(); frameR = R; render();
    },
    mesh(data, color, o) {
      o = o || {}; const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(data.positions, 3)); g.setIndex(new THREE.BufferAttribute(data.indices, 1)); g.computeVertexNormals();
      const m = new THREE.MeshPhongMaterial({ color, side: THREE.DoubleSide, transparent: (o.opacity != null && o.opacity < 1), opacity: o.opacity == null ? 1 : o.opacity, shininess: 55, depthWrite: !(o.opacity < 1), clippingPlanes: clip ? [clip] : [] });
      const me = new THREE.Mesh(g, m); me.userData.orbMat = true; me.renderOrder = ++roN; return me;
    },
    // полярная поверхность r = |f| с цветом по знаку
    polar(fn, scale, o) {
      o = o || {}; const d = window.OrbMath.polarSurface(fn, o.nth || 48, o.nph || 80, scale), g = new THREE.BufferGeometry(), col = new Float32Array(d.sign.length * 3);
      const pc = new THREE.Color(0xe0453a), nc = new THREE.Color(0x2f6fde);
      for (let i = 0; i < d.sign.length; i++) { const c = d.sign[i] ? pc : nc; col[3 * i] = c.r; col[3 * i + 1] = c.g; col[3 * i + 2] = c.b; }
      g.setAttribute('position', new THREE.BufferAttribute(d.positions, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(d.indices, 1)); g.computeVertexNormals();
      const m = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: o.opacity == null ? 0.85 : o.opacity, shininess: 50, depthWrite: false });
      const me = new THREE.Mesh(g, m); me.userData.orbMat = true; me.renderOrder = ++roN; return me;
    },
    sphere(r, color, p) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), new THREE.MeshPhongMaterial({ color })); if (p) m.position.set(p[0], p[1], p[2]); return m; },
    line(pts, color, dashed) {
      const g = new THREE.BufferGeometry().setFromPoints(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
      const l = new THREE.Line(g, dashed ? new THREE.LineDashedMaterial({ color, dashSize: 0.15, gapSize: 0.1 }) : new THREE.LineBasicMaterial({ color })); if (dashed) l.computeLineDistances(); return l;
    },
    cyl(a, b, r, color) {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), new THREE.MeshPhongMaterial({ color }));
      m.position.copy(A.clone().add(B).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m;
    },
    sprite(text, h, color, p) {
      const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d');
      x.font = 'bold 56px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 8; x.strokeStyle = 'rgba(255,255,255,.95)'; x.strokeText(text, 128, 50); x.fillStyle = color || '#222'; x.fillText(text, 128, 50);
      const t = new THREE.CanvasTexture(c), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(h * 256 / 96, h, 1); s.renderOrder = 1e9; if (p) s.position.set(p[0], p[1], p[2]); return s;
    },
    clear(g) { for (let i = g.children.length - 1; i >= 0; i--) { const o = g.children[i]; g.remove(o); o.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) { if (n.material.map) n.material.map.dispose(); n.material.dispose(); } }); } },
    setClip(on) { clip = on ? new THREE.Plane(new THREE.Vector3(0, 0, -1), 0) : null; root.traverse(n => { if (n.userData.orbMat) { n.material.clippingPlanes = clip ? [clip] : []; n.material.needsUpdate = true; } }); render(); },
    get clip() { return clip; }
  };
  let clip = null, frameR = 10;

  const secs = window.OrbSections, tabs = $('secTabs'), panel = $('panel'), made = {};
  let current = null;
  secs.forEach(s => { const b = document.createElement('button'); b.type = 'button'; b.textContent = s.title; b.dataset.id = s.id; tabs.appendChild(b); });
  function open(id) {
    const s = secs.filter(x => x.id === id)[0] || secs[0];
    if (current) { current.group && root.remove(current.group); }
    [].forEach.call(panel.children, el => el.classList.remove('on')); [].forEach.call(tabs.children, b => b.classList.toggle('on', b.dataset.id === s.id));
    if (!made[s.id]) {
      const el = document.createElement('section'); el.className = 'sec'; panel.appendChild(el);
      const group = new THREE.Group(); const inst = s.create(ctx, el, group); inst.group = group; inst.el = el; made[s.id] = inst;
    }
    current = made[s.id]; status(''); current.el.classList.add('on'); root.add(current.group); if (current.enter) current.enter();
    history.replaceState(null, '', location.pathname + '#' + s.id); render();
  }
  tabs.onclick = e => { const b = e.target.closest('button'); if (b) { try { open(b.dataset.id); } catch (err) { status('Ошибка: ' + err.message); console.error(err); } } };
  $('btnFit').onclick = () => { if (current && current.enter) current.enter(true); else ctx.frame(frameR); };
  $('btnPanel').onclick = function () { const c = $('lay').classList.toggle('collapsed'); this.setAttribute('aria-expanded', String(!c)); this.textContent = c ? '⚙ Панель' : '✕ Скрыть'; setTimeout(onResize, 40); };
  let lw = 0, lh = 0;
  function onResize(big) {
    const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px';
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const bigChange = Math.abs(w - lw) > 60 || Math.abs(h - lh) > 120; lw = w; lh = h;
    if (bigChange || big === true) ctx.frame(frameR); else render();
  }
  new ResizeObserver(() => onResize()).observe(view);
  window.orbViewer = ctx; // отладочный доступ для проверок
  onResize(true);
  try { open((location.hash || '').slice(1) || secs[0].id); } catch (err) { status('Ошибка: ' + err.message); console.error(err); }
}
main().catch(e => { status('Ошибка: ' + e.message); console.error(e); });
