import * as THREE from 'three';

/* ---------- Three.js background scene ---------- */
const canvas = document.getElementById('bg');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x05060f, 0.035);
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 200);
camera.position.set(0, 0, 18);

scene.add(new THREE.AmbientLight(0xffffff, 0.3));
const l1 = new THREE.PointLight(0x6c63ff, 200, 60); l1.position.set(10, 10, 10); scene.add(l1);
const l2 = new THREE.PointLight(0x00e5ff, 200, 60); l2.position.set(-10, -6, 8); scene.add(l2);
const l3 = new THREE.PointLight(0xff4fd8, 120, 60); l3.position.set(0, 8, -6); scene.add(l3);

// Central morphing blob
const blobGeo = new THREE.IcosahedronGeometry(3.2, 48);
const basePos = blobGeo.attributes.position.array.slice();
const blob = new THREE.Mesh(blobGeo, new THREE.MeshPhysicalMaterial({
  color: 0x1a1446, metalness: 0.6, roughness: 0.15, clearcoat: 1, iridescence: 1,
  iridescenceIOR: 1.6, emissive: 0x120a3a, emissiveIntensity: 0.4,
}));
blob.position.set(7, 0, -4);
scene.add(blob);

// Wireframe shell
const shell = new THREE.Mesh(
  new THREE.IcosahedronGeometry(4.6, 1),
  new THREE.MeshBasicMaterial({ color: 0x00e5ff, wireframe: true, transparent: true, opacity: 0.18 })
);
blob.add(shell);

// Floating shapes
const shapes = [];
const geos = [
  new THREE.TorusKnotGeometry(0.8, 0.25, 120, 16),
  new THREE.OctahedronGeometry(1),
  new THREE.TorusGeometry(0.9, 0.3, 24, 64),
  new THREE.DodecahedronGeometry(0.9),
  new THREE.ConeGeometry(0.8, 1.6, 4),
];
const colors = [0x6c63ff, 0x00e5ff, 0xff4fd8];
for (let i = 0; i < 18; i++) {
  const m = new THREE.Mesh(
    geos[i % geos.length],
    new THREE.MeshStandardMaterial({ color: colors[i % 3], metalness: 0.7, roughness: 0.25, flatShading: true })
  );
  m.position.set((Math.random() - 0.5) * 40, -Math.random() * 90 + 10, -Math.random() * 20 - 4);
  m.userData = { rx: Math.random() * 0.01 + 0.003, ry: Math.random() * 0.01 + 0.003, f: Math.random() * Math.PI * 2 };
  const s = Math.random() * 0.8 + 0.5; m.scale.setScalar(s);
  scene.add(m); shapes.push(m);
}

// Star particles
const starCount = 2500;
const starPos = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  starPos[i * 3] = (Math.random() - 0.5) * 120;
  starPos[i * 3 + 1] = (Math.random() - 0.5) * 200 - 30;
  starPos[i * 3 + 2] = (Math.random() - 0.5) * 80 - 10;
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
  size: 0.12, color: 0xbfd4ff, transparent: true, opacity: 0.8, depthWrite: false,
}));
scene.add(stars);

// Glowing ring
const ring = new THREE.Mesh(
  new THREE.TorusGeometry(6, 0.03, 8, 200),
  new THREE.MeshBasicMaterial({ color: 0xff4fd8, transparent: true, opacity: 0.6 })
);
ring.rotation.x = Math.PI / 2.4;
blob.add(ring);

// Interaction state
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
let scrollY = 0;
addEventListener('mousemove', (e) => {
  mouse.tx = e.clientX / innerWidth - 0.5;
  mouse.ty = e.clientY / innerHeight - 0.5;
  glow.style.left = e.clientX + 'px'; glow.style.top = e.clientY + 'px';
});
addEventListener('scroll', () => { scrollY = window.scrollY; }, { passive: true });
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  blob.position.x = innerWidth < 860 ? 0 : 7;
});
if (innerWidth < 860) blob.position.x = 0;

// Cheap 3D noise for blob morph
const noise = (x, y, z, t) =>
  Math.sin(x * 1.3 + t) * Math.cos(y * 1.1 + t * 0.8) * Math.sin(z * 1.7 + t * 1.2);

const clock = new THREE.Clock();
const v = new THREE.Vector3();
function animate() {
  const t = clock.getElapsedTime();
  mouse.x += (mouse.tx - mouse.x) * 0.05;
  mouse.y += (mouse.ty - mouse.y) * 0.05;

  // morph blob
  const pos = blobGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    v.set(basePos[i * 3], basePos[i * 3 + 1], basePos[i * 3 + 2]).normalize();
    const d = 3.2 + noise(v.x * 2, v.y * 2, v.z * 2, t * 0.9) * 0.35;
    pos.setXYZ(i, v.x * d, v.y * d, v.z * d);
  }
  pos.needsUpdate = true;
  blobGeo.computeVertexNormals();

  blob.rotation.y = t * 0.15 + mouse.x * 0.8;
  blob.rotation.x = mouse.y * 0.5;
  shell.rotation.y = -t * 0.2;
  ring.rotation.z = t * 0.4;

  shapes.forEach((m) => {
    m.rotation.x += m.userData.rx; m.rotation.y += m.userData.ry;
    m.position.y += Math.sin(t + m.userData.f) * 0.004;
  });
  stars.rotation.y = t * 0.01;

  // scroll-driven camera fly-through
  const sy = scrollY * 0.012;
  camera.position.y += (-sy - camera.position.y) * 0.08;
  camera.position.x += (mouse.x * 3 - camera.position.x) * 0.05;
  camera.rotation.z = mouse.x * -0.05;
  camera.lookAt(camera.position.x * 0.3, camera.position.y, 0);

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();

/* ---------- UI effects ---------- */
const glow = document.getElementById('cursor-glow');
document.getElementById('year').textContent = new Date().getFullYear();
addEventListener('load', () => document.getElementById('loader').classList.add('done'));
setTimeout(() => document.getElementById('loader').classList.add('done'), 3000);

// Typing effect
const roles = ['Professional.', 'Problem Solver.', 'Creative Thinker.', 'Team Player.'];
const typed = document.getElementById('typed');
let ri = 0, ci = 0, del = false;
(function type() {
  const word = roles[ri];
  typed.textContent = word.slice(0, ci);
  if (!del && ci < word.length) ci++;
  else if (del && ci > 0) ci--;
  else if (!del) { del = true; return setTimeout(type, 1600); }
  else { del = false; ri = (ri + 1) % roles.length; }
  setTimeout(type, del ? 45 : 90);
})();

// Reveal on scroll + counters
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('visible');
    e.target.querySelectorAll('[data-count]').forEach((el) => {
      const end = +el.dataset.count; let n = 0;
      const step = () => { n++; el.textContent = n; if (n < end) setTimeout(step, 1200 / end); };
      step();
    });
    io.unobserve(e.target);
  });
}, { threshold: 0.15 });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

// 3D tilt on cards / portrait
document.querySelectorAll('.tilt').forEach((el) => {
  el.addEventListener('mousemove', (e) => {
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.transform = `perspective(900px) rotateY(${(x - 0.5) * 18}deg) rotateX(${(0.5 - y) * 18}deg) scale(1.03)`;
    el.style.setProperty('--mx', x * 100 + '%'); el.style.setProperty('--my', y * 100 + '%');
  });
  el.addEventListener('mouseleave', () => { el.style.transform = ''; });
});

// 3D rotating tag sphere
const tags = ['HTML', 'CSS', 'JavaScript', 'React', 'Node.js', 'Three.js', 'Git', 'GitHub', 'Figma',
  'Python', 'SQL', 'UI/UX', 'Agile', 'Leadership', 'Tailwind', 'TypeScript', 'APIs', 'Teamwork'];
const sphere = document.getElementById('tag-sphere');
const R = () => sphere.clientWidth / 2.3;
const items = tags.map((txt, i) => {
  const s = document.createElement('span'); s.textContent = txt; sphere.appendChild(s);
  const phi = Math.acos(-1 + (2 * i + 1) / tags.length);
  const theta = Math.sqrt(tags.length * Math.PI) * phi;
  return { el: s, x: Math.cos(theta) * Math.sin(phi), y: Math.sin(theta) * Math.sin(phi), z: Math.cos(phi) };
});
let ax = 0.004, ay = 0.006;
sphere.addEventListener('mousemove', (e) => {
  const r = sphere.getBoundingClientRect();
  ay = ((e.clientX - r.left) / r.width - 0.5) * 0.03;
  ax = -((e.clientY - r.top) / r.height - 0.5) * 0.03;
});
(function spin() {
  const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay);
  const rad = R();
  items.forEach((it) => {
    let y = it.y * cx - it.z * sx, z = it.y * sx + it.z * cx;
    let x = it.x * cy + z * sy; z = -it.x * sy + z * cy;
    it.x = x; it.y = y; it.z = z;
    const scale = (z + 2) / 3;
    it.el.style.transform = `translate(-50%,-50%) translate3d(${x * rad}px, ${y * rad}px, 0) scale(${scale})`;
    it.el.style.opacity = 0.25 + (z + 1) / 2 * 0.75;
    it.el.style.zIndex = Math.round(z * 100);
    it.el.style.fontSize = 15 + scale * 6 + 'px';
  });
  requestAnimationFrame(spin);
})();
