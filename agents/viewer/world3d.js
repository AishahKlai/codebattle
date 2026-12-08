/**
 * 3D-вид «IITU · Университет CodeBattle» (Three.js).
 * Получает общее состояние мира из world.html (core) и рисует его в 3D:
 * кампус в разрезе, люди в офисной форме, смена дня и ночи, мысли над головами.
 *
 * Камера: «Орбита» (мышь — вращать, колесо — зум, правая кнопка — сдвиг),
 * «Свободная» (WASD / стрелки, Q/E — вниз/вверх, мышь — обзор, Shift — быстрее),
 * «Следовать» (за выбранным человеком от третьего лица).
 * Стены, перекрытия и корпус, которые закрывают обзор (или сквозь которые пролетает камера),
 * плавно становятся прозрачными.
 */
window.initWorld3D = function initWorld3D(THREE, core) {
  'use strict';
  const { COL, LANGS } = core;
  const wrap = document.getElementById('wrap');
  const canvas = document.createElement('canvas');
  canvas.id = 'cv3';
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:none;outline:none';
  canvas.tabIndex = 0;
  wrap.insertBefore(canvas, wrap.firstChild.nextSibling);
  const overlay = document.createElement('div');
  overlay.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;display:none';
  wrap.appendChild(overlay);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // тени пересчитываем раз в несколько кадров
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xbfe3ff, 220, 560);
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 1500);

  // ============================================================ планировка (метры)
  const FY = { ground: 0, python: 6, cpp: 12, java: 18 };
  const FLOOR_H = 6;
  const TOP = FY.java + FLOOR_H;
  const UNI = { x0: -64, x1: 42 };
  const STAFF = { x0: 44, x1: 68 };
  const deskX = (n) => -50 + (n - 1) * 4.4;
  const LIB_TABLES = [[-33, -3.6], [-24.5, -3.6], [-16, -3.6], [-33, 2.2], [-24.5, 2.2], [-16, 2.2]];
  const LIB_CAP = LIB_TABLES.length * 8;
  const libSeat = (k) => { const t = LIB_TABLES[k % LIB_TABLES.length]; const i = Math.floor(k / LIB_TABLES.length) % 8; return [t[0] - 2.1 + (i % 4) * 1.4, i < 4 ? t[1] - 1.45 : t[1] + 1.45, i < 4 ? 0 : Math.PI]; };
  const STAIRS = [43];                       // лестница у преподавательской
  const LIFT = { x: -60.6, z: 6.6 };          // стеклянный лифт у левого края корпуса
  const ROOMS = [[-56, -30.2], [-30.2, -8.2], [-8.2, 13.8], [13.8, 40]]; // 4 аудитории на этаже
  const ROOM_Z0 = -10.3, ROOM_Z1 = 4.4;       // аудитории; коридор — от ROOM_Z1 до фасада
  const SEAT_ROWS = [-6.2, -3.5, -0.8], SEAT_COLS = 6; // 18 мест: группа из 15 + место преподавателю
  const seatXY = (ri, k) => { const [x0, x1] = ROOMS[ri]; const w = x1 - x0; const c = k % SEAT_COLS, r = Math.floor(k / SEAT_COLS) % SEAT_ROWS.length; return [x0 + w * (c + 0.5) / SEAT_COLS, SEAT_ROWS[r]]; };
  const ARENA_C = new THREE.Vector3(108, 0, -16); // стадион отодвинут от дороги
  const DORM = { x: 158, z: -6 };
  const ROAD_Z = 26;
  const inside = (x) => x < STAFF.x1 + 1;
  const LCOL3 = { python: 0x3b82f6, cpp: 0xec4899, java: 0xf97316 };
  const LNAME = { python: 'Python', cpp: 'C++', java: 'Java' };
  const hex = (c) => `#${c.toString(16).padStart(6, '0')}`;

  // ============================================================ процедурные текстуры
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  }
  const rep = (tex, x, y) => { const t = tex.clone(); t.repeat.set(x, y); t.needsUpdate = true; return t; };
  const rnd = (() => { let a = 12345; return () => ((a = (a * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); })();
  const texGrass = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#4f9a4f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `hsl(${100 + rnd() * 30},${40 + rnd() * 25}%,${28 + rnd() * 18}%)`; g.fillRect(rnd() * w, rnd() * h, 2, 2 + rnd() * 3); }
  });
  const texAsphalt = canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#3f444c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) { const v = 50 + rnd() * 40; g.fillStyle = `rgb(${v},${v + 2},${v + 6})`; g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); }
    g.fillStyle = '#f8fafc'; for (let x = 0; x < w; x += 64) g.fillRect(x + 8, h / 2 - 1.5, 36, 3);
    g.fillStyle = '#e5e7eb'; g.fillRect(0, 2, w, 2); g.fillRect(0, h - 4, w, 2);
  });
  const texTiles = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#d6d3d1'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#a8a29e'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); }
  });
  const texWood = canvasTex(256, 256, (g, w, h) => {
    for (let y = 0; y < h; y += 16) { g.fillStyle = `hsl(28,${45 + rnd() * 10}%,${42 + rnd() * 10}%)`; g.fillRect(0, y, w, 16); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, y, w, 1); g.fillRect(rnd() * w, y, 1, 16); }
    for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(80,40,10,.10)'; g.fillRect(rnd() * w, rnd() * h, 12 + rnd() * 30, 1); }
  });
  const texCarpet = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#8b1e2b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${120 + rnd() * 60},20,30,.5)`; g.fillRect(rnd() * w, rnd() * h, 1, 1); } });

  // ============================================================ материалы и помощники
  const M = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.02, ...opts });
  const porcelain = () => new THREE.MeshStandardMaterial({ color: 0xf9fbff, roughness: 0.2, metalness: 0.05, side: THREE.DoubleSide });
  const glassDark = () => new THREE.MeshPhysicalMaterial({ color: 0x1e3a5f, roughness: 0.05, metalness: 0.6, clearcoat: 1, side: THREE.DoubleSide });
  // стекло: лёгкий оттенок, сильные отражения неба, прозрачность (без дорогого «transmission», чтобы летало и на ноутбуке)
  const prettyGlass = (color = 0xdff4ff) => new THREE.MeshStandardMaterial({ color, roughness: 0.03, metalness: 0.35, transparent: true, opacity: 0.26, side: THREE.DoubleSide, envMapIntensity: 2.4, depthWrite: false });
  const fadeables = []; // { mesh, mats, cur, inner }
  const fadeable = (mesh, inner = true) => {
    const mats = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).map((m) => { const c = m.clone(); c.userData.baseOpacity = m.opacity ?? 1; c.userData.baseTransparent = m.transparent; return c; });
    mesh.material = Array.isArray(mesh.material) ? mats : mats[0];
    fadeables.push({ mesh, mats, cur: 1, inner }); return mesh;
  };
  const box = (w, h, d, mat, x, y, z, cast = true, recv = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = recv; scene.add(m); return m;
  };
  const plane = (w, h, mat, x, y, z, rx = -Math.PI / 2) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.rotation.x = rx; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m; };
  function textCanvas(text, { fs = 64, color = '#fff', bg = null, bold = 800, pad = 22, radius = 18 } = {}) {
    const c = document.createElement('canvas'); const g = c.getContext('2d');
    g.font = `${bold} ${fs}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    const w = Math.ceil(g.measureText(text).width) + pad * 2;
    c.width = w; c.height = fs + pad + 8;
    g.font = `${bold} ${fs}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    if (bg) { g.fillStyle = bg; g.beginPath(); g.roundRect(0, 0, w, c.height, radius); g.fill(); }
    g.fillStyle = color; g.textBaseline = 'middle'; g.fillText(text, pad, c.height / 2 + 2);
    return c;
  }
  function label(text, x, y, z, { size = 1.4, color = '#ffffff', bg = 'rgba(10,16,30,.78)', bold = 800 } = {}) {
    const c = textCanvas(text, { color, bg, bold });
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, fog: false }));
    s.scale.set(size * (c.width / c.height), size, 1); s.position.set(x, y, z); s.renderOrder = 2; scene.add(s); return s;
  }
  function sign(text, x, y, z, { size = 2, color = '#ffffff', bg = null, bold = 900, ry = 0 } = {}) {
    const c = textCanvas(text, { fs: 128, color, bg, bold, pad: 30, radius: 10 });
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size * (c.width / c.height), size), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m;
  }

  // ============================================================ небо, окружение (отражения), свет
  const skyUni = { top: { value: new THREE.Color(0x3d8fe0) }, bottom: { value: new THREE.Color(0xd8efff) } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyUni,
    vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(normalize(vP).y * 1.6 + 0.08, 0.0, 1.0); gl_FragColor = vec4(mix(bottom, top, pow(h, 0.7)), 1.0); }',
  }));
  scene.add(sky);
  const starPos = [];
  for (let i = 0; i < 700; i++) { const th = rnd() * Math.PI * 2, el = 0.08 + rnd() * 1.4, r = 850; starPos.push(r * Math.cos(th) * Math.cos(el), r * Math.sin(el), r * Math.sin(th) * Math.cos(el)); }
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false }));
  scene.add(stars);
  const sunDisk = new THREE.Mesh(new THREE.SphereGeometry(18, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff1b8, fog: false }));
  scene.add(sunDisk);
  // мягкое свечение вокруг солнца и луны
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffd08a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  sunGlow.scale.set(260, 260, 1); scene.add(sunGlow);
  // луна с кратерами
  const moonTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#e8ecf5'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 40; i++) { const r = 4 + rnd() * 22; g.fillStyle = `rgba(150,160,185,${0.25 + rnd() * 0.35})`; g.beginPath(); g.arc(rnd() * 256, rnd() * 256, r, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const moon = new THREE.Mesh(new THREE.SphereGeometry(13, 24, 16), new THREE.MeshBasicMaterial({ map: moonTex, color: 0xf2f5ff, fog: false, transparent: true }));
  scene.add(moon);
  const moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x9fb5ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  moonGlow.scale.set(150, 150, 1); scene.add(moonGlow);
  // облака: днём белые, на закате розово-оранжевые, ночью тёмные и почти прозрачные
  const cloudTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); for (let i = 0; i < 14; i++) { const x = 40 + rnd() * 176, y = 50 + rnd() * 36, r = 22 + rnd() * 30; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const clouds = [];
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, fog: false }));
    const ang = (i / 16) * Math.PI * 2 + rnd() * 0.3, r = 380 + rnd() * 260;
    m.position.set(40 + Math.cos(ang) * r, 120 + rnd() * 90, Math.sin(ang) * r); m.scale.set(150 + rnd() * 120, 60 + rnd() * 40, 1);
    m.userData.v = 0.6 + rnd() * 0.8; scene.add(m); clouds.push(m);
  }
  {
    const pm = new THREE.PMREMGenerator(renderer);
    const env = new THREE.Scene();
    env.add(sky.clone());
    const panel = (c, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(200, 80), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
    panel(0xffffff, 0, 400, 200); panel(0x9fd3ff, -400, 100, 0); panel(0xffe4b5, 400, 150, -100);
    scene.environment = pm.fromScene(env, 0.03).texture;
  }
  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x41603f, 0.55); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2d6, 2.4);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -120, right: 200, top: 100, bottom: -100, near: 1, far: 600 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04; sun.shadow.radius = 3;
  scene.add(sun); scene.add(sun.target); sun.target.position.set(40, 0, 0);
  const nightLights = [];
  for (const [x, y] of [[-15, 4.6], [-15, FY.python + 4.8], [-15, FY.cpp + 4.8], [-15, FY.java + 4.8]]) {
    const p = new THREE.PointLight(0xffd59a, 0, 70, 1.2); p.position.set(x, y, 2); scene.add(p); nightLights.push(p);
  }

  // ============================================================ земля, дороги, площадь, природа
  plane(1600, 1000, new THREE.MeshStandardMaterial({ map: rep(texGrass, 90, 60), roughness: 0.95 }), 60, 0, 0);
  plane(1600, 10, new THREE.MeshStandardMaterial({ map: rep(texAsphalt, 70, 1), roughness: 0.9 }), 60, 0.03, ROAD_Z + 3);
  plane(270, 12, new THREE.MeshStandardMaterial({ map: rep(texTiles, 60, 3), roughness: 0.8 }), 50, 0.04, 16.5);
  { const z0 = ARENA_C.z + 14, z1 = ROAD_Z - 1; plane(14, z1 - z0, new THREE.MeshStandardMaterial({ map: rep(texTiles, 4, 8), roughness: 0.8 }), ARENA_C.x, 0.045, (z0 + z1) / 2); } // аллея к входу на стадион
  {
    const bush = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), M(0x2f7d3b, { roughness: 0.9, flatShading: true }), 80);
    const flower = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 6, 5), M(0xffffff), 300);
    const d = new THREE.Object3D(); let kb = 0, kf = 0;
    const pal = [0xf43f5e, 0xfacc15, 0xa855f7, 0xffffff, 0xfb923c];
    for (let i = 0; i < 30; i++) { const x = -60 + i * 4.2; if (Math.abs(x - 8) < 7) continue; d.position.set(x, 0.6, 12.3); d.scale.set(1.2, 0.8, 0.9); d.updateMatrix(); bush.setMatrixAt(kb++, d.matrix); }
    for (let i = 0; i < 260; i++) { d.position.set(-62 + rnd() * 104, 0.3, 20.5 + rnd() * 1.6); d.scale.setScalar(0.7 + rnd() * 0.6); d.updateMatrix(); flower.setMatrixAt(kf, d.matrix); flower.setColorAt(kf, new THREE.Color(pal[kf % pal.length])); kf++; }
    bush.count = kb; flower.count = kf; bush.castShadow = true; scene.add(bush, flower);
    plane(106, 2.2, M(0x5b3a1e, { roughness: 1 }), -10, 0.05, 21.3);
  }
  {
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.4, 3.2, 7), M(0x6b4226), 90);
    const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.6, 1), M(0xffffff, { roughness: 0.9, flatShading: true }), 180);
    const d = new THREE.Object3D(); let k = 0, kc = 0;
    const greens = [0x2f7d3b, 0x3f9142, 0x276b33, 0x4d9b3a, 0x5aa244];
    const put = (x, z, s = 1) => {
      d.rotation.set(0, rnd() * 6, 0); d.position.set(x, 1.6 * s, z); d.scale.set(s, s, s); d.updateMatrix(); trunk.setMatrixAt(k++, d.matrix);
      for (let j = 0; j < 2; j++) { d.position.set(x + (j ? 0.9 : -0.6) * s, (4.4 + j * 1.3) * s, z + (j ? -0.5 : 0.4) * s); d.scale.setScalar(s * (j ? 0.8 : 1)); d.updateMatrix(); crown.setMatrixAt(kc, d.matrix); crown.setColorAt(kc++, new THREE.Color(greens[(k + j) % greens.length])); }
    };
    for (let i = 0; i < 16; i++) put(-80 + i * 16, 37 + (i % 3) * 3, 0.9 + (i % 4) * 0.12);
    for (let i = 0; i < 10; i++) put(-90 - (i % 2) * 9, -40 + i * 8, 1 + (i % 3) * 0.1);
    for (let i = 0; i < 14; i++) { const x = -60 + i * 18; put(x, (x > 70 && x < 150 ? -58 : -48) - (i % 2) * 7, 1.15); }
    for (let i = 0; i < 6; i++) put(185 + (i % 2) * 10, -34 + i * 11, 1);
    for (let i = 0; i < 8; i++) put(72 + (i % 2) * 2, -40 + i * 7, 0.9); // аллея деревьев между корпусом и стадионом
    for (let i = 0; i < 6; i++) put(144 + (i % 2) * 3, -52 + i * 6.5, 0.95);
    trunk.count = k; crown.count = kc; trunk.castShadow = crown.castShadow = true; scene.add(trunk, crown);
  }
  const lampHeads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.45, 12, 8), new THREE.MeshStandardMaterial({ color: 0xfff7e0, emissive: 0xffd27a, emissiveIntensity: 0 }), 40);
  {
    const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.12, 5.5, 6), M(0x1f2937, { metalness: 0.6, roughness: 0.4 }), 40);
    const bench = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 0.15, 0.7), M(0x8b5a2b), 40);
    const d = new THREE.Object3D(); let k = 0, kb = 0;
    for (let x = -70; x <= 190; x += 14) {
      d.position.set(x, 2.75, 22.6); d.updateMatrix(); pole.setMatrixAt(k, d.matrix); d.position.set(x, 5.6, 22.6); d.updateMatrix(); lampHeads.setMatrixAt(k++, d.matrix);
      if (Math.round(x / 14) % 2 === 0 && x < 40) { d.position.set(x + 7, 0.55, 22.6); d.updateMatrix(); bench.setMatrixAt(kb++, d.matrix); }
    }
    pole.count = lampHeads.count = k; bench.count = kb; pole.castShadow = true; scene.add(pole, lampHeads, bench);
  }

  // ночная подсветка: прожекторы снизу на фасад и ореолы вокруг фонарей
  const upLights = [];
  // лучи подсветки (светящиеся конусы, без настоящих прожекторов — так быстрее)
  for (const [x, z, h] of [[-40, 19, 30], [-12, 19.5, 30], [16, 19, 30], [-26, -20, 62], [14, -20, 62]]) {
    const beam = new THREE.Mesh(new THREE.ConeGeometry(5, h, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe2b0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    beam.position.set(x, h / 2, z); beam.rotation.x = Math.PI; scene.add(beam); upLights.push(beam);
  }
  const haloTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,230,160,1)'); gr.addColorStop(0.35, 'rgba(255,210,120,.45)'); gr.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const haloPos = []; for (let x = -70; x <= 190; x += 14) haloPos.push(x, 5.6, 22.6);
  const halos = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(haloPos, 3)), new THREE.PointsMaterial({ map: haloTex, size: 7, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(halos);

  // ============================================================ IITU (по фото главного корпуса):
  // круглая ротонда из бежевого камня с поясами зелёного стекла и стеклянным куполом,
  // сзади — центральная башня с зелёной стеклянной полосой и белыми балконами,
  // по бокам — две круглые стеклянные башни со шпилями.
  const cx = (UNI.x0 + UNI.x1) / 2, SX = (UNI.x1 - UNI.x0) / 2 + 5, SZ = 17;
  const stone = () => M(0xd9c7a7, { roughness: 0.8 });
  const greenGlass = (o = {}) => new THREE.MeshStandardMaterial({ color: 0x2f6f5e, roughness: 0.08, metalness: 0.55, envMapIntensity: 1.6, side: THREE.DoubleSide, ...o });
  let tankWin = null;
  const ell = (rx, rz, y, h, mat, t0 = 0, tl = Math.PI * 2, segs = 128) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, h, segs, 1, true, t0, tl), mat);
    m.scale.set(rx, 1, rz); m.position.set(cx, y, 0); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m;
  };
  {
    // задняя половина ротонды: камень + пояса зелёного стекла на каждом этаже
    for (const [i, y0] of [0, FY.python, FY.cpp, FY.java].entries()) {
      fadeable(ell(SX, SZ, y0 + 0.9, 1.8, stone(), Math.PI / 2, Math.PI));
      fadeable(ell(SX + 0.05, SZ + 0.05, y0 + 3.9, 4.2, greenGlass(), Math.PI / 2, Math.PI));
      // передняя половина — прозрачное стекло (видно аудитории) + каменный пояс у перекрытия
      fadeable(ell(SX, SZ, y0 + 0.4, 0.8, stone(), -Math.PI / 2, Math.PI));
      fadeable(ell(SX, SZ, y0 + 3.4, 5.2, prettyGlass(0xd5f5ea), -Math.PI / 2, Math.PI));
      void i;
    }
    // белые стойки витража по фасаду
    const mull = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, TOP, 0.25), M(0xf8fafc, { roughness: 0.4 }), 64);
    const d = new THREE.Object3D(); let k = 0;
    for (let i = 0; i <= 28; i++) { const a2 = (i / 28) * Math.PI; d.position.set(cx + Math.cos(a2) * SX, TOP / 2, Math.sin(a2) * SZ); d.updateMatrix(); mull.setMatrixAt(k++, d.matrix); }
    mull.count = k; mull.castShadow = true; scene.add(mull);
    // карниз и парапет
    fadeable(ell(SX + 0.6, SZ + 0.6, TOP + 0.4, 1.0, stone()));
    // стеклянный купол с радиальными рёбрами
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 16, 0, Math.PI * 2, 0, Math.PI * 0.32), new THREE.MeshPhysicalMaterial({ color: 0xcfe9f5, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
    dome.scale.set(SX, 9, SZ); dome.position.set(cx, TOP + 0.9 - 9 * Math.cos(Math.PI * 0.32), 0); scene.add(dome); fadeable(dome);
    const ribs = [];
    for (let i = 0; i < 32; i++) {
      const a2 = (i / 32) * Math.PI * 2;
      for (let j = 0; j <= 12; j++) { const th = (j / 12) * Math.PI * 0.32; ribs.push(Math.sin(th) * Math.cos(a2), Math.cos(th), Math.sin(th) * Math.sin(a2)); if (j > 0 && j < 12) ribs.push(Math.sin(th) * Math.cos(a2), Math.cos(th), Math.sin(th) * Math.sin(a2)); }
    }
    const ribLines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(ribs, 3)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }));
    ribLines.scale.copy(dome.scale); ribLines.position.copy(dome.position); scene.add(ribLines);
    fadeables.push({ mesh: ribLines, mats: [ribLines.material], cur: 1, inner: false });
    ribLines.material.userData.baseOpacity = 0.9; ribLines.material.userData.baseTransparent = true;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.9, 128), stone());
    base.scale.set(SX, 1, SZ); base.position.set(cx, -0.3, 0); scene.add(base);

    // центральная башня
    const TX = cx, TZ = -29, TW = 46, TH = 56, TD = 14;
    fadeable(box(TW, TH, TD, stone(), TX, TH / 2, TZ));
    fadeable(box(16, TH - 2, 0.4, greenGlass(), TX, TH / 2, TZ + TD / 2 + 0.1));
    fadeable(box(TW + 2, 1.2, TD + 2, stone(), TX, TH + 0.6, TZ));
    fadeable(box(TW - 14, 5, TD - 4, stone(), TX, TH + 3.7, TZ));
    const balc = new THREE.InstancedMesh(new THREE.BoxGeometry(4.2, 0.9, 1.4), M(0xf8fafc, { roughness: 0.35 }), 80);
    const win = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.4, 2.2), new THREE.MeshPhysicalMaterial({ color: 0x1f4f45, roughness: 0.05, metalness: 0.6, emissive: 0xffd27a, emissiveIntensity: 0 }), 200);
    const d2 = new THREE.Object3D(); let kb = 0, kw = 0;
    for (let r = 0; r < 13; r++) {
      const y = 6 + r * 3.8;
      for (const sx of [-1, 1]) {
        d2.position.set(TX + sx * 10.5, y - 1.2, TZ + TD / 2 + 0.7); d2.updateMatrix(); balc.setMatrixAt(kb++, d2.matrix);
        for (const off of [14.5, 19.5]) { d2.position.set(TX + sx * off, y, TZ + TD / 2 + 0.03); d2.updateMatrix(); win.setMatrixAt(kw++, d2.matrix); }
        d2.position.set(TX + sx * 10.5, y, TZ + TD / 2 + 0.03); d2.updateMatrix(); win.setMatrixAt(kw++, d2.matrix);
      }
    }
    balc.count = kb; win.count = kw; balc.castShadow = true; scene.add(balc, win); tankWin = win;
    sign('iitu', TX - 7.5, TH - 3.2, TZ + TD / 2 + 0.35, { size: 4.2, color: '#ffffff' });
    sign('INTERNATIONAL', TX + 5.2, TH - 2.3, TZ + TD / 2 + 0.35, { size: 1.5, color: '#ffffff', bold: 800 });
    sign('UNIVERSITY', TX + 4.2, TH - 4.0, TZ + TD / 2 + 0.35, { size: 1.5, color: '#ffffff', bold: 800 });
    // две круглые стеклянные башни со шпилями
    for (const sx of [-1, 1]) {
      const x = TX + sx * 31, z = TZ + 3, R = 7.5, H2 = 62;
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H2, 48), greenGlass());
      tower.position.set(x, H2 / 2, z); tower.castShadow = true; scene.add(tower); fadeable(tower);
      const ribs2 = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, H2, 0.5), stone(), 24);
      const d3 = new THREE.Object3D(); let kr = 0;
      for (let i = 0; i < 24; i++) { const a3 = (i / 24) * Math.PI * 2; d3.position.set(x + Math.cos(a3) * (R + 0.1), H2 / 2, z + Math.sin(a3) * (R + 0.1)); d3.updateMatrix(); ribs2.setMatrixAt(kr++, d3.matrix); }
      ribs2.castShadow = true; scene.add(ribs2);
      for (let r = 1; r < 16; r++) { const band = new THREE.Mesh(new THREE.TorusGeometry(R + 0.12, 0.18, 6, 48), stone()); band.rotation.x = Math.PI / 2; band.position.set(x, r * 3.9, z); scene.add(band); }
      const capM = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.8, R + 0.8, 1.4, 48), stone()); capM.position.set(x, H2 + 0.7, z); scene.add(capM);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.35, 12, 8), M(0xe5e7eb, { metalness: 0.8, roughness: 0.25 })); spire.position.set(x, H2 + 7.4, z); scene.add(spire);
    }
  }
  // перекрытия с деревянным полом
  box(UNI.x1 - UNI.x0, 0.4, 22, M(0x9ca3af), cx, 0.2, 0);
  plane(UNI.x1 - UNI.x0, 21, new THREE.MeshStandardMaterial({ map: rep(texTiles, 24, 5), roughness: 0.6 }), cx, 0.42, 0);
  const floorMat = new THREE.MeshStandardMaterial({ map: rep(texWood, 20, 4), roughness: 0.6 });
  for (const lang of ['python', 'cpp', 'java']) {
    const y = FY[lang];
    fadeable(box(UNI.x1 - UNI.x0, 0.5, 22, M(0xe5e7eb), cx, y - 0.25, 0));
    fadeable(plane(UNI.x1 - UNI.x0, 21, floorMat, cx, y + 0.01, 0), false);
    box(UNI.x1 - UNI.x0, 0.12, 0.25, M(LCOL3[lang], { emissive: LCOL3[lang], emissiveIntensity: 0.6 }), cx, y + 0.06, 10.95, false, false);
    label(`${LNAME[lang]} · факультет`, UNI.x0 + 12, y + 4.7, 10.6, { size: 1.4, color: '#fff', bg: hex(LCOL3[lang]) });
    box(15, 3, 0.25, M(0x0b1220, { emissive: LCOL3[lang], emissiveIntensity: 0.08 }), -20, y + 3.4, -9.6, false);
    sign(lang === 'python' ? 'print("Hello, CodeBattle!")' : lang === 'cpp' ? 'cout << "Hello" << endl;' : 'System.out.println("Hi");', -20, y + 3.4, -9.45, { size: 0.9, color: '#a7f3d0', bold: 600 });
    const glass = new THREE.Mesh(new THREE.BoxGeometry(UNI.x1 - UNI.x0, 1.05, 0.06), new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1 }));
    glass.position.set(cx, y + 0.75, 10.9); scene.add(glass);
    box(UNI.x1 - UNI.x0, 0.08, 0.12, M(0xd1d5db, { metalness: 0.8, roughness: 0.3 }), cx, y + 1.3, 10.9, false, false);
  }
  fadeable(box(UNI.x1 - UNI.x0, TOP, 0.6, M(0xf5efe4), cx, TOP / 2, -10.6));
  fadeable(box(UNI.x1 - UNI.x0 + 1, 0.6, 22, M(0xe5e7eb), cx, TOP, 0));
  // лестницы с перилами
  // стеклянный лифт: шахта со стеклом и рамами, кабина ездит к тем, кто едет
  {
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(3, TOP + 2, 3), prettyGlass(0xcfe8ff)); shaft.position.set(LIFT.x, (TOP + 2) / 2, LIFT.z); scene.add(shaft);
    for (const [dx, dz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) box(0.15, TOP + 2, 0.15, M(0xe5e7eb, { metalness: 0.9, roughness: 0.2 }), LIFT.x + dx, (TOP + 2) / 2, LIFT.z + dz, false, false);
    for (let f = 0; f <= 4; f++) box(3.2, 0.12, 3.2, M(0xe5e7eb, { metalness: 0.9, roughness: 0.2 }), LIFT.x, f * FLOOR_H + 0.05, LIFT.z, false, false);
    box(3.4, 1, 3.4, M(0x334155, { metalness: 0.6 }), LIFT.x, TOP + 2.5, LIFT.z);
    label('🛗 Лифт', LIFT.x, TOP + 4.2, LIFT.z + 1.8, { size: 0.9, bg: 'rgba(15,23,42,.9)' });
  }
  const liftCab = new THREE.Group();
  {
    const floorC = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.15, 2.6), M(0x9ca3af, { metalness: 0.8, roughness: 0.25 }));
    const roofC = floorC.clone(); roofC.position.y = 2.7;
    const glassC = new THREE.Mesh(new THREE.BoxGeometry(2.55, 2.6, 2.55), new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.25, roughness: 0.05, metalness: 0.2 })); glassC.position.y = 1.35;
    const light = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 1.2), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3c4, emissiveIntensity: 2 })); light.position.y = 2.6;
    liftCab.add(floorC, roofC, glassC, light); liftCab.position.set(LIFT.x, 0.1, LIFT.z); scene.add(liftCab);
  }
  for (const sx of STAIRS) for (let f = 0; f < 3; f++) {
    for (let k = 0; k < 12; k++) box(3, 0.22, 0.75, M(0xd6d3d1), sx, f * FLOOR_H + k * 0.5 + 0.35, 7 - k * 0.5, false, true);
  }
  // ============================================================ аудитории: стены, стеклянные фасады с дверями, у каждого свой компьютер
  const NT = 20;
  const plaster = M(0xf3efe7, { roughness: 0.9 });
  const SEATS = ROOMS.length * SEAT_ROWS.length * SEAT_COLS; // мест на этаже
  const desk = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 0.08, 0.85), M(0xe7c79a, { roughness: 0.45 }), SEATS * 3);
  const deskLeg = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.74, 0.75), M(0x9ca3af, { metalness: 0.8, roughness: 0.3 }), SEATS * 6);
  const monitor = new THREE.InstancedMesh(new THREE.BoxGeometry(0.72, 0.46, 0.05), M(0x111827, { roughness: 0.3 }), SEATS * 3);
  const screen = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.66, 0.4), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), SEATS * 3);
  const stand = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.28, 0.06), M(0x374151), SEATS * 3);
  const kbd = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.03, 0.18), M(0x1f2937), SEATS * 3);
  const chairS = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.08, 0.55), M(0x1e3a8a, { roughness: 0.7 }), SEATS * 3);
  const chairB = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.65, 0.07), M(0x1e3a8a, { roughness: 0.7 }), SEATS * 3);
  const chairL = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 6), M(0x374151, { metalness: 0.7 }), SEATS * 3);
  const screenIdx = new Map(); // `${lang}|${room}|${k}` -> индекс экрана (подсветка занятых мест)
  {
    const d = new THREE.Object3D(); let k = 0, kl = 0;
    for (const lang of ['python', 'cpp', 'java']) {
      const y = FY[lang];
      for (let ri = 0; ri < ROOMS.length; ri++) for (let si = 0; si < SEAT_ROWS.length * SEAT_COLS; si++) {
        const [x, z] = seatXY(ri, si);
        d.rotation.set(0, 0, 0);
        d.position.set(x, y + 0.78, z - 0.75); d.updateMatrix(); desk.setMatrixAt(k, d.matrix);
        for (const s2 of [-0.78, 0.78]) { d.position.set(x + s2, y + 0.39, z - 0.75); d.updateMatrix(); deskLeg.setMatrixAt(kl++, d.matrix); }
        d.position.set(x, y + 0.96, z - 1.05); d.updateMatrix(); stand.setMatrixAt(k, d.matrix);
        d.position.set(x, y + 1.3, z - 1.07); d.updateMatrix(); monitor.setMatrixAt(k, d.matrix);
        d.position.set(x, y + 1.3, z - 1.04); d.updateMatrix(); screen.setMatrixAt(k, d.matrix); screen.setColorAt(k, new THREE.Color(0x0b1220));
        d.position.set(x, y + 0.83, z - 0.6); d.updateMatrix(); kbd.setMatrixAt(k, d.matrix);
        d.position.set(x, y + 0.48, z + 0.05); d.updateMatrix(); chairS.setMatrixAt(k, d.matrix);
        d.position.set(x, y + 0.85, z + 0.32); d.updateMatrix(); chairB.setMatrixAt(k, d.matrix);
        d.position.set(x, y + 0.22, z + 0.05); d.updateMatrix(); chairL.setMatrixAt(k, d.matrix);
        screenIdx.set(`${lang}|${ri}|${si}`, k);
        k++;
      }
    }
    for (const m of [desk, deskLeg, monitor, stand, kbd, chairS, chairB, chairL]) { m.castShadow = false; m.receiveShadow = true; scene.add(m); }
    scene.add(screen);
  }
  {
    const board = new THREE.InstancedMesh(new THREE.BoxGeometry(6, 2.2, 0.1), M(0xffffff, { roughness: 0.25 }), 12);
    const boardFrame = new THREE.InstancedMesh(new THREE.BoxGeometry(6.3, 2.5, 0.06), M(0x94a3b8, { metalness: 0.6 }), 12);
    const clock = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 24), M(0xffffff), 12);
    const poster = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.4, 1.9), M(0xffffff, { roughness: 0.6 }), 36);
    const pot = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35, 0.28, 0.6, 12), M(0xf8fafc), 60);
    const leaves = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.75, 1), M(0x2f7d3b, { flatShading: true }), 60);
    const door = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, 2.5, 0.08), M(0x8b5a2b, { roughness: 0.5 }), 12);
    const doorFrame = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 2.8, 0.12), M(0xf8fafc, { roughness: 0.3 }), 12);
    const handle = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 8, 6), M(0xd1d5db, { metalness: 1, roughness: 0.2 }), 12);
    const mullion = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, FLOOR_H - 0.6, 0.1), M(0xf8fafc, { metalness: 0.6, roughness: 0.3 }), 120);
    const sofa = new THREE.InstancedMesh(new THREE.BoxGeometry(3.2, 0.6, 1.1), M(0x334155, { roughness: 0.9 }), 6);
    const sofaBack = new THREE.InstancedMesh(new THREE.BoxGeometry(3.2, 0.8, 0.3), M(0x334155, { roughness: 0.9 }), 6);
    const cooler = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.3, 1.5, 12), M(0xe0f2fe, { roughness: 0.2 }), 3);
    const d = new THREE.Object3D();
    let kb = 0, kc = 0, kps = 0, kpot = 0, kd = 0, km = 0, ks = 0;
    const posterCols = [0x3b82f6, 0xec4899, 0xf97316, 0x22c55e, 0xa855f7, 0xfacc15];
    for (const lang of ['python', 'cpp', 'java']) {
      const y = FY[lang], lc = LCOL3[lang];
      // стены между аудиториями (сплошные, «рентген» при необходимости)
      for (const x of [ROOMS[0][0], ...ROOMS.map((r) => r[1])]) fadeable(box(0.25, FLOOR_H - 0.5, ROOM_Z1 - ROOM_Z0, plaster, x, y + (FLOOR_H - 0.5) / 2, (ROOM_Z0 + ROOM_Z1) / 2, true, true));
      ROOMS.forEach(([x0, x1], ri) => {
        const mid = (x0 + x1) / 2;
        // стеклянная стена в коридор и дверь
        const doorX = x1 - 1.6;
        const glassW = doorX - 0.9 - x0;
        const gw = new THREE.Mesh(new THREE.BoxGeometry(glassW, FLOOR_H - 0.6, 0.06), prettyGlass(0xe6f6ff)); gw.position.set(x0 + glassW / 2, y + (FLOOR_H - 0.6) / 2, ROOM_Z1); scene.add(gw);
        const gw2 = new THREE.Mesh(new THREE.BoxGeometry(x1 - doorX - 0.85, FLOOR_H - 0.6, 0.06), prettyGlass(0xe6f6ff)); gw2.position.set((doorX + 0.85 + x1) / 2, y + (FLOOR_H - 0.6) / 2, ROOM_Z1); scene.add(gw2);
        for (let x = x0 + 2; x < doorX - 1; x += 2.6) { d.rotation.set(0, 0, 0); d.position.set(x, y + (FLOOR_H - 0.6) / 2, ROOM_Z1); d.updateMatrix(); mullion.setMatrixAt(km++, d.matrix); }
        box(x1 - x0, 0.15, 0.2, M(0xf8fafc, { metalness: 0.5 }), mid, y + FLOOR_H - 0.6, ROOM_Z1, false, false);
        d.rotation.set(0, 0, 0); d.position.set(doorX, y + 1.4, ROOM_Z1); d.updateMatrix(); doorFrame.setMatrixAt(kd, d.matrix);
        d.position.set(doorX - 0.55, y + 1.3, ROOM_Z1 + 0.55); d.rotation.set(0, -1.15, 0); d.updateMatrix(); door.setMatrixAt(kd, d.matrix);
        d.position.set(doorX - 0.25, y + 1.3, ROOM_Z1 + 0.9); d.updateMatrix(); handle.setMatrixAt(kd++, d.matrix);
        sign(`${LANGS.indexOf(lang) + 1}0${ri + 1}`, doorX, y + 3.2, ROOM_Z1 + 0.05, { size: 0.55, color: '#ffffff', bg: hex(lc) });
        label(`Аудитория ${LANGS.indexOf(lang) + 1}0${ri + 1} · группа ${ri + 1}`, mid, y + 5.0, ROOM_Z1 + 0.3, { size: 0.7, bg: hex(lc), color: '#fff' });
        // доска, часы, постеры, растения
        d.rotation.set(0, 0, 0);
        d.position.set(mid, y + 3, ROOM_Z0 + 0.1); d.updateMatrix(); board.setMatrixAt(kb, d.matrix); d.position.z = ROOM_Z0 + 0.05; d.updateMatrix(); boardFrame.setMatrixAt(kb++, d.matrix);
        d.position.set(mid + 5, y + 4.4, ROOM_Z0 + 0.1); d.rotation.set(Math.PI / 2, 0, 0); d.updateMatrix(); clock.setMatrixAt(kc++, d.matrix); d.rotation.set(0, 0, 0);
        for (let j = 0; j < 3; j++) { d.position.set(x0 + 1.4 + j * 1.7, y + 2.8, ROOM_Z0 + 0.1); d.updateMatrix(); poster.setMatrixAt(kps, d.matrix); poster.setColorAt(kps++, new THREE.Color(posterCols[(ri * 3 + j + LANGS.indexOf(lang)) % posterCols.length])); }
        for (const px of [x0 + 0.8, x1 - 0.8]) { d.position.set(px, y + 0.3, ROOM_Z0 + 0.8); d.updateMatrix(); pot.setMatrixAt(kpot, d.matrix); d.position.y = y + 1.2; d.updateMatrix(); leaves.setMatrixAt(kpot++, d.matrix); }
      });
      // коридор: диваны, кулер, растения
      for (const sx of [-20, 24]) { d.rotation.set(0, 0, 0); d.position.set(sx, y + 0.4, 9.6); d.updateMatrix(); sofa.setMatrixAt(ks, d.matrix); d.position.set(sx, y + 1.0, 10.1); d.updateMatrix(); sofaBack.setMatrixAt(ks++, d.matrix); }
      d.position.set(-54, y + 0.75, 9.8); d.updateMatrix(); cooler.setMatrixAt(LANGS.indexOf(lang), d.matrix);
    }
    board.count = boardFrame.count = kb; clock.count = kc; poster.count = kps; pot.count = leaves.count = kpot; door.count = doorFrame.count = handle.count = kd; mullion.count = km; sofa.count = sofaBack.count = ks; cooler.count = 3;
    for (const m of [board, boardFrame, clock, poster, pot, leaves, door, doorFrame, handle, mullion, sofa, sofaBack, cooler]) { m.castShadow = false; m.receiveShadow = true; scene.add(m); }
  }
  // первый этаж: холл, библиотека, актовый зал
  label('🏛 Холл', -50, 4.8, 10.4, { size: 1.1 });
  label('📚 Библиотека', -26, 4.8, 10.4, { size: 1.1 });
  label('🎓 Актовый зал', 10, 4.8, 10.4, { size: 1.1 });
  box(6, 1.1, 1.4, M(0xffffff, { roughness: 0.3 }), -52, 0.95, -4);
  for (const [x, z] of [[-61, -8], [-40, -8], [-61, 8]]) { box(0.9, 0.9, 0.9, M(0x7c2d12), x, 0.85, z); const p = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), M(0x2f7d3b, { flatShading: true })); p.position.set(x, 2.1, z); p.castShadow = true; scene.add(p); }
  {
    const shelf = new THREE.InstancedMesh(new THREE.BoxGeometry(3.4, 4.2, 0.8), M(0x7c4a21), 8);
    const book = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.55, 0.5), M(0xffffff), 700);
    const d = new THREE.Object3D(); let ks = 0, kb = 0; const pal = [0xb91c1c, 0x1d4ed8, 0x047857, 0xa16207, 0x7c3aed, 0x0e7490, 0xbe185d, 0x374151];
    for (let i = 0; i < 6; i++) {
      const x = -36 + i * 3.7; d.position.set(x, 2.5, -9.4); d.scale.set(1, 1, 1); d.updateMatrix(); shelf.setMatrixAt(ks++, d.matrix);
      for (let r = 0; r < 4; r++) for (let b = 0; b < 24; b++) { if (rnd() < 0.12) continue; d.position.set(x - 1.5 + b * 0.13, 0.95 + r * 1.0, -9.1); d.scale.set(1, 0.8 + rnd() * 0.3, 1); d.updateMatrix(); book.setMatrixAt(kb, d.matrix); book.setColorAt(kb++, new THREE.Color(pal[(b * 7 + r * 3 + i) % pal.length])); }
    }
    shelf.count = ks; book.count = kb; shelf.castShadow = false; scene.add(shelf, book);
    const lamp = new THREE.MeshStandardMaterial({ color: 0xfff7e0, emissive: 0xffd27a, emissiveIntensity: 1.5 });
    for (const [x, z] of LIB_TABLES) {
      box(5.6, 0.12, 2.2, M(0xe7c79a, { roughness: 0.4 }), x, 1.2, z); box(0.2, 0.75, 1.8, M(0x6b4226), x - 2.4, 0.8, z); box(0.2, 0.75, 1.8, M(0x6b4226), x + 2.4, 0.8, z);
      for (const lx of [-1.5, 1.5]) { box(0.08, 0.5, 0.08, M(0x374151), x + lx, 1.5, z); box(0.5, 0.12, 0.3, lamp, x + lx, 1.8, z, false, false); }
      for (let i = 0; i < 4; i++) for (const sz of [-1, 1]) { box(0.55, 0.08, 0.55, M(0x7c4a21), x - 2.1 + i * 1.4, 0.9, z + sz * 1.55); box(0.55, 0.6, 0.07, M(0x7c4a21), x - 2.1 + i * 1.4, 1.2, z + sz * 1.85); }
    }
  }
  plane(46, 20, new THREE.MeshStandardMaterial({ map: rep(texCarpet, 10, 4), roughness: 1 }), 10, 0.44, 0);
  box(10, 1, 15, M(0x4a2511, { roughness: 0.5 }), 36.5, 0.85, 0);
  box(0.6, 5.5, 15, M(0x9f1239, { roughness: 0.9 }), 41.4, 3.6, 0);
  sign('IITU', 41.05, 4.4, 0, { size: 2.2, color: '#fde68a', ry: -Math.PI / 2 });
  const spotCones = [];
  for (const z of [-4.5, 0, 4.5]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 5.2, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    cone.position.set(35.5, 3.9, z); scene.add(cone); spotCones.push(cone);
  }
  {
    const seats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.5, 0.7), M(0x7f1d1d, { roughness: 0.8 }), 150);
    const d = new THREE.Object3D(); let k = 0;
    for (let r = 0; r < 10; r++) for (let c = 0; c < 15; c++) { d.position.set(-8 + r * 2.8, 0.7, -7.5 + c * 1.07); d.updateMatrix(); seats.setMatrixAt(k++, d.matrix); }
    seats.receiveShadow = true; scene.add(seats);
  }
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1d6, emissiveIntensity: 0.3 });
  for (const y of [0, FY.python, FY.cpp, FY.java]) for (let x = -55; x <= 36; x += 10) box(4, 0.08, 1, ceilingMat, x, y + FLOOR_H - 0.55, 0, false, false);

  // ============================================================ огромная надпись IITU на крыше и главный вход
  const giantMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x60a5fa, emissiveIntensity: 0.15, roughness: 0.3, metalness: 0.1 });
  {
    const H = 11, W = 2.4, gz = 9, gy = TOP + 1.2;
    const bar = (w, h, x, y) => { const m = box(w, h, 1.6, giantMat, x, gy + y, gz); return m; };
    let x = cx - 19;
    bar(W, H, x, H / 2); x += 6;                                   // I
    bar(W, H, x, H / 2); x += 7.5;                                 // I
    bar(9, W, x, H - W / 2); bar(W, H - W, x, (H - W) / 2); x += 10; // T
    bar(W, H, x - 3.3, H / 2); bar(W, H, x + 3.3, H / 2); bar(9, W, x, W / 2); // U
    sign('INTERNATIONAL IT UNIVERSITY', cx, TOP + 0.45, SZ + 0.75, { size: 1.6, color: '#0f172a', bold: 900 });
  }
  {
    const doorGlass = prettyGlass(0xe0f2fe);
    const ex = cx + 8, ez = SZ - 0.2;
    box(10, 0.35, 5, M(0xf8fafc, { roughness: 0.3 }), ex, 5.2, ez + 1.6);                        // козырёк
    for (const sx of [-4.8, 4.8]) box(0.3, 5.2, 0.3, M(0xf8fafc), ex + sx, 2.6, ez + 3.8);
    for (const sx of [-2.6, -0.9, 0.9, 2.6]) { const g = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.6, 0.08), doorGlass); g.position.set(ex + sx * (Math.abs(sx) > 2 ? 1 : 1.6), 1.8, ez + 0.9); scene.add(g); }
    box(7.4, 0.25, 0.25, M(0xd1d5db, { metalness: 0.9, roughness: 0.2 }), ex, 3.75, ez + 0.9, false, false);
    sign('ВХОД · IITU', ex, 4.5, ez + 0.95, { size: 0.7, color: '#ffffff', bg: 'rgba(29,78,216,.95)' });
    plane(9, 4, M(0x9f1239, { roughness: 1 }), ex, 0.06, ez + 3.5);
  }

  // ============================================================ преподавательская (стеклянный корпус)
  const scx = (STAFF.x0 + STAFF.x1) / 2;
  box(STAFF.x1 - STAFF.x0, 0.4, 22, M(0x9ca3af), scx, 0.2, 0);
  for (const lang of ['python', 'cpp', 'java']) {
    const y = FY[lang];
    fadeable(box(STAFF.x1 - STAFF.x0, 0.5, 22, M(0xe5e7eb), scx, y - 0.25, 0));
    plane(STAFF.x1 - STAFF.x0, 21, new THREE.MeshStandardMaterial({ color: 0x9aa5b1, roughness: 0.9 }), scx, y + 0.01, 0);
    box(4.6, 0.1, 2.1, M(0x7c4a21, { roughness: 0.4 }), 58, y + 0.85, -3);
    box(0.1, 0.8, 1.9, M(0x4b2e14), 56, y + 0.45, -3); box(0.1, 0.8, 1.9, M(0x4b2e14), 60, y + 0.45, -3);
    box(1.1, 0.7, 0.05, new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x22d3ee, emissiveIntensity: 0.8 }), 58, y + 1.3, -3.7);
    box(3, 3.6, 0.7, M(0x7c4a21), 64, y + 1.9, -9.2);
    box(1.7, 2.8, 0.12, M(0xf8fafc), 50, y + 1.4, 6); { const dd = box(1.3, 2.5, 0.08, M(0x8b5a2b), 49.6, y + 1.3, 6.5); dd.rotation.y = -1.1; }
    const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 1), M(0x2f7d3b, { flatShading: true })); p.position.set(50, y + 1.6, -8); scene.add(p);
    box(0.7, 0.7, 0.7, M(0x7c2d12), 50, y + 0.4, -8);
    label(`Кабинет ${LNAME[lang]}`, 56, y + 4.7, 10.6, { size: 1.05, bg: 'rgba(76,29,149,.92)' });
  }
  box(5.4, 0.12, 2.4, M(0x78350f, { roughness: 0.35 }), 58, 0.95, -3);
  label('Ректорат', 56, 4.7, 10.6, { size: 1.05, bg: 'rgba(133,77,14,.95)', color: '#fef3c7' });
  fadeable(box(STAFF.x1 - STAFF.x0, TOP, 0.4, M(0xdbe2ea), scx, TOP / 2, -10.6));
  fadeable(box(0.4, TOP, 22, new THREE.MeshPhysicalMaterial({ color: 0x9cc7e6, transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0.3 }), STAFF.x1 + 0.2, TOP / 2, 0));
  fadeable(box(STAFF.x1 - STAFF.x0 + 1, 0.8, 22, M(0x334155), scx, TOP, 0));
  for (const x of [STAFF.x0 + 0.3, STAFF.x1 - 0.3]) box(0.5, TOP, 0.5, M(0x334155), x, TOP / 2, 10.8);
  label('ПРЕПОДАВАТЕЛЬСКАЯ', scx, TOP + 1.9, 9, { size: 1.4, bg: 'rgba(51,65,85,.95)' });

  // ============================================================ Арена
  const floodHeads = [];
  {
    const field = new THREE.Mesh(new THREE.CircleGeometry(17, 64), M(0x2f7d46, { roughness: 0.9 })); field.rotation.x = -Math.PI / 2; field.position.set(ARENA_C.x, 0.06, ARENA_C.z); field.receiveShadow = true; scene.add(field);
    const line = new THREE.Mesh(new THREE.RingGeometry(6, 6.25, 64), new THREE.MeshBasicMaterial({ color: 0xffffff })); line.rotation.x = -Math.PI / 2; line.position.set(ARENA_C.x, 0.08, ARENA_C.z); scene.add(line);
    const seatsA = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.5, 0.8), M(0xffffff, { roughness: 0.6 }), 1400);
    const tier = new THREE.InstancedMesh(new THREE.BoxGeometry(1.25, 1, 1.6), M(0x94a3b8), 1400);
    const d = new THREE.Object3D(); let ks = 0, kt = 0;
    for (let r = 0; r < 7; r++) {
      const R = 19.5 + r * 1.6, n = Math.floor(R * 2 * Math.PI * 0.85 / 1.2);
      for (let i = 0; i < n; i++) {
        const a = -Math.PI * 0.85 + (i / n) * Math.PI * 1.7 + Math.PI / 2;
        const x = ARENA_C.x + Math.cos(a) * R, z = ARENA_C.z - Math.sin(a) * R;
        d.rotation.set(0, a + Math.PI / 2, 0); d.scale.set(1, 1 + r, 1); d.position.set(x, (1 + r) / 2, z); d.updateMatrix(); tier.setMatrixAt(kt++, d.matrix);
        d.scale.set(1, 1, 1); d.position.set(x, 1.25 + r, z); d.updateMatrix(); seatsA.setMatrixAt(ks, d.matrix);
        seatsA.setColorAt(ks++, new THREE.Color([0x22d3ee, 0xf5a524, 0x3b82f6, 0xec4899, 0xf97316, 0x22c55e][Math.floor((i / n) * 6)]));
      }
    }
    seatsA.count = ks; tier.count = kt; seatsA.castShadow = tier.castShadow = true; seatsA.receiveShadow = tier.receiveShadow = true; scene.add(tier, seatsA);
    for (const [dx, dz] of [[-25, -18], [25, -18], [-25, 16], [25, 16]]) {
      box(0.5, 18, 0.5, M(0x6b7280, { metalness: 0.7, roughness: 0.4 }), ARENA_C.x + dx, 9, ARENA_C.z + dz);
      floodHeads.push(box(3, 1.2, 1, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff7cc, emissiveIntensity: 0.4 }), ARENA_C.x + dx, 18, ARENA_C.z + dz, false, false));
    }
    box(14, 6, 0.6, M(0x0b1220), ARENA_C.x, 12, ARENA_C.z - 30);
    box(0.5, 9, 0.5, M(0x374151), ARENA_C.x - 5, 4.5, ARENA_C.z - 30.4); box(0.5, 9, 0.5, M(0x374151), ARENA_C.x + 5, 4.5, ARENA_C.z - 30.4);
    sign('⚔ АРЕНА IITU', ARENA_C.x, 13.6, ARENA_C.z - 29.65, { size: 1.6, color: '#67e8f9' });
  }
  const board = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(12, 3), new THREE.MeshBasicMaterial({ map: tex }));
    m.position.set(ARENA_C.x, 10.8, ARENA_C.z - 29.65); scene.add(m);
    let last = '';
    return (txt) => { if (txt === last) return; last = txt; const g = c.getContext('2d'); g.fillStyle = '#0b1220'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#fde68a'; g.font = '800 58px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 256, 66); tex.needsUpdate = true; };
  })();
  const padMat = new THREE.MeshStandardMaterial({ color: 0x0e7490, emissive: 0x22d3ee, emissiveIntensity: 0.6, transparent: true, opacity: 0.9 });
  const pads = new THREE.InstancedMesh(new THREE.CylinderGeometry(2.1, 2.1, 0.08, 32), padMat, 60);
  const padPos = (i) => [ARENA_C.x + ((i % 6) - 2.5) * 5.2, ARENA_C.z + (Math.floor(i / 6) - 2.5) * 5.2];
  scene.add(pads);

  // ============================================================ общежитие
  fadeable(box(24, 28, 14, M(0xc2410c, { roughness: 0.85 }), DORM.x, 14, DORM.z));
  box(26, 1, 16, M(0x7c2d12), DORM.x, 28.5, DORM.z);
  for (let r = 1; r < 7; r++) box(24.4, 0.3, 1.4, M(0xe5e7eb), DORM.x, r * 4, DORM.z + 7.6);
  label('🏠 ОБЩЕЖИТИЕ', DORM.x, 31, DORM.z + 7, { size: 1.9, bg: 'rgba(124,45,18,.95)', color: '#fed7aa' });
  const dormWin = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.8, 2.2), new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0xffd27a, emissiveIntensity: 1.2 }), 60);
  const dormSlots = [];
  { const d = new THREE.Object3D(); for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { d.position.set(DORM.x - 9 + c * 3.6, 2.6 + r * 4, DORM.z + 7.03); d.updateMatrix(); dormSlots.push(d.matrix.clone()); } }
  scene.add(dormWin);
  box(3, 4, 0.3, M(0x5b3a1e), DORM.x, 2, DORM.z + 7.15);

  // ============================================================ люди в офисной форме
  const CAP = 700;
  const parts = {
    torso: new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.25, 0.74, 14), M(0xffffff, { roughness: 0.7 }), CAP),
    tie: new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.44, 0.03), M(0xffffff, { roughness: 0.5 }), CAP),
    collar: new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.2, 0.09, 12), M(0xffffff), CAP),
    neck: new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.09, 0.14, 8), M(0xffffff), CAP),
    head: new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 18, 14), M(0xffffff, { roughness: 0.6 }), CAP),
    hair: new THREE.InstancedMesh(new THREE.SphereGeometry(0.215, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), M(0xffffff, { roughness: 0.8 }), CAP),
    hairLong: new THREE.InstancedMesh(new THREE.BoxGeometry(0.36, 0.36, 0.12), M(0xffffff, { roughness: 0.8 }), CAP),
    eye: new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 8, 6), M(0x0b0b0b), CAP * 2),
    leg: new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.1, 0.66, 4, 8), M(0xffffff, { roughness: 0.8 }), CAP * 2),
    shoe: new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.1, 0.34), M(0x0b0b0b, { roughness: 0.3 }), CAP * 2),
    arm: new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.075, 0.5, 4, 8), M(0xffffff, { roughness: 0.7 }), CAP * 2),
    hand: new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 8, 6), M(0xffffff), CAP * 2),
    cap: new THREE.InstancedMesh(new THREE.BoxGeometry(0.52, 0.05, 0.52), M(0x111827), CAP),
    tassel: new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.2, 0.03), M(0xfacc15, { emissive: 0xfacc15, emissiveIntensity: 0.3 }), CAP),
    diploma: new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.36, 10), M(0xffffff), CAP),
    ring: new THREE.InstancedMesh(new THREE.RingGeometry(0.42, 0.55, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }), 4),
  };
  for (const [k, p] of Object.entries(parts)) { p.castShadow = k !== 'ring'; p.frustumCulled = false; p.count = 0; scene.add(p); }
  const SKIN = [0xf2c9a0, 0xe8b58a, 0xd49a6a, 0xf5d5b8, 0xc68a5b].map((c) => new THREE.Color(c));
  const HAIR = [0x1c1410, 0x3b2416, 0x5a3a22, 0x111111, 0x6b4a2b, 0x8b5a2b].map((c) => new THREE.Color(c));
  const C3 = { arena: new THREE.Color(COL.arena), control: new THREE.Color(COL.control), teacher: new THREE.Color(0x6d28d9), director: new THREE.Color(0x1f2937) };
  const WHITE = new THREE.Color(0xf8fafc), DARK_TIE = new THREE.Color(0x1e293b), GOLD = new THREE.Color(0xfacc15), RED = new THREE.Color(0xdc2626), BLUE = new THREE.Color(0x2563eb), PINK_TIE = new THREE.Color(0xf472b6), GREY = new THREE.Color(0x9ca3af);
  const TROUSERS = { student: new THREE.Color(0x1f2937), teacher: new THREE.Color(0x2e1065), director: new THREE.Color(0x111827) };
  const hashOf = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };

  // ============================================================ 3D-позиции и маршруты
  const st = new Map();
  let epoch = -1;
  // ---- места: у каждого студента своё кресло и компьютер в аудитории, своё место в библиотеке и зале
  const seatMaps = new Map(); // ключ комнаты -> Map(id -> k)
  const seatOfId = new Map(); // id -> { key, k }
  function takeSeat(id, key, cap) {
    const cur = seatOfId.get(id);
    if (cur && cur.key === key) return cur.k;
    if (cur) { const m = seatMaps.get(cur.key); if (m) m.delete(id); seatOfId.delete(id); }
    let m = seatMaps.get(key); if (!m) { m = new Map(); seatMaps.set(key, m); }
    const used = new Set(m.values()); let k = 0; while (used.has(k) && k < cap) k++;
    if (k >= cap) k = cap + (m.size % 8); // мест нет — стоит у стены
    m.set(id, k); seatOfId.set(id, { key, k }); return k;
  }
  function freeSeat(id) { const cur = seatOfId.get(id); if (cur) { const m = seatMaps.get(cur.key); if (m) m.delete(id); seatOfId.delete(id); } }
  const roomOfTopic = (topicId) => Math.min(ROOMS.length - 1, Math.floor((core.topicN(topicId) - 1) / 5));
  const jitter = (h, a) => ((h % 1000) / 1000 - 0.5) * a;

  function target3(a) {
    const h = hashOf(a.id);
    const z = a.role === 'student' ? core.vzone(a).z : a.zone;
    if (a.role === 'director') {
      if (z.startsWith('office:')) return { p: [53, FY[z.slice(7)], 2], face: Math.PI / 2 };
      if (z === 'stage') return { p: [38, 1.35, 5.2], face: -Math.PI / 2 };
      return { p: [58, 0.4, -1.4], face: Math.PI };
    }
    if (a.role === 'teacher') {
      const y = FY[a.lang];
      if (z.startsWith('topic:')) {
        const st2 = a.helping && seatOfId.get(a.helping);
        if (st2 && st2.key.startsWith(`${a.lang}|`)) { const ri = Number(st2.key.split('|')[1]); const [sx, sz] = seatXY(ri, Math.min(st2.k, 23)); return { p: [sx + 0.95, y, sz + 0.35], face: -Math.PI / 2 - 0.3 }; }
        const ri = Math.floor(core.simT() / 50 + (h % 4)) % ROOMS.length; const [x0, x1] = ROOMS[ri]; return { p: [(x0 + x1) / 2 + jitter(h, 3), y, ROOM_Z0 + 1.6], face: 0 };
      }
      if (z === 'stage') return { p: [38, 1.35, -4.5 + LANGS.indexOf(a.lang) * 2.6], face: -Math.PI / 2 };
      if (z === 'arena') return { p: [ARENA_C.x - 6 + LANGS.indexOf(a.lang) * 6, 0, ARENA_C.z - 15], face: 0 };
      if (z === 'exit') return { p: [260, 0, ROAD_Z + 3], face: Math.PI / 2, gone: true };
      return { p: [58, y, -1.4], face: Math.PI };
    }
    // у каждой группы своя аудитория на этаже своего языка: группа 1 — 101, группа 2 — 102 …
    const ownRoom = () => {
      const ri = core.groupIdx(a.groupName) % ROOMS.length;
      const cap = SEAT_ROWS.length * SEAT_COLS;
      // места занимаем вразброс (не подряд), чтобы класс выглядел живым
      const order = (k) => (k * 7 + (hashOf(a.groupName) % 5)) % cap;
      const k = takeSeat(a.id, `${a.lang}|${ri}`, cap);
      if (k < cap) { const sk = order(k); const [sx, sz] = seatXY(ri, sk); return { p: [sx, FY[a.lang], sz], face: Math.PI, sit: true, seat: `${a.lang}|${ri}|${sk}` }; }
      const [x0] = ROOMS[ri]; return { p: [x0 + 1 + (k - cap) * 0.9, FY[a.lang], ROOM_Z1 - 1], face: Math.PI };
    };
    if (z.startsWith('topic:') || z === 'free:room') return ownRoom();
    if (z === 'lib' || z === 'free:lib') {
      const k = takeSeat(a.id, 'lib', LIB_CAP);
      if (k < LIB_CAP) { const [x, zz, f] = libSeat(k); return { p: [x, 0.42, zz], face: f, sit: true }; }
      const j = k - LIB_CAP; return { p: [-37 + (j % 18) * 1.15 + jitter(h, 0.4), 0.42, -7.7 + Math.floor(j / 18) * 0.9], face: Math.PI };
    }
    if (z === 'hall' || z === 'free:hall') {
      const k = takeSeat(a.id, 'hall', 150);
      const row = 9 - Math.floor(k / 15), c = k % 15, col = 7 + (c % 2 ? -1 : 1) * Math.ceil(c / 2);
      return { p: [-8 + row * 2.8 + 0.05, 0.45, -7.5 + col * 1.07], face: Math.PI / 2, sit: true, hall: true };
    }
    if (z === 'free:lounge') { // кучки по 3–4 человека у диванов в коридоре своего этажа
      const k = core.slotOf(`${a.lang}|lounge`, a.id), cl = Math.floor(k / 4), i = k % 4;
      const ccx = -48 + (cl % 9) * 10.5, ang = i * 1.57 + jitter(h, 0.7) + cl;
      return { p: [ccx + Math.cos(ang) * 0.75, FY[a.lang], 7.4 + Math.sin(ang) * 0.75], face: Math.atan2(-Math.cos(ang), -Math.sin(ang)) };
    }
    if (z === 'free:square') { // кучки на площади перед корпусом
      const k = core.slotOf('square', a.id), cl = Math.floor(k / 4), i = k % 4;
      const spots = [[-58, 16.4], [-52, 18.6], [-46, 16.2], [30, 16.6], [36, 18.4], [24, 18.8], [40, 15.8], [-62, 19], [46, 17.2], [52, 15.6], [58, 18.2], [64, 16]];
      const [ccx, ccz] = spots[cl % spots.length]; const ang = i * 1.57 + jitter(h, 0.7) + cl;
      return { p: [ccx + Math.cos(ang) * 0.8 + Math.floor(cl / spots.length) * 1.6, 0.05, ccz + Math.sin(ang) * 0.8], face: Math.atan2(-Math.cos(ang), -Math.sin(ang)), out: true };
    }
    freeSeat(a.id);
    if (z === 'arena') {
      const d = a.duelKey && core.S().duels.get(a.duelKey);
      if (d) { const [px, pz] = padPos(d.pad); const left = d.a === a.id; return { p: [px + (left ? -1.1 : 1.1), 0.12, pz], face: left ? Math.PI / 2 : -Math.PI / 2 }; }
      // ждущие сидят на трибунах (у каждого своё место), а не стоят кольцом
      const k = core.slotOf('arena', a.id), r = k % 7, i = Math.floor(k / 7);
      const R = 19.5 + r * 1.6, n = Math.floor(R * 2 * Math.PI * 0.85 / 1.2), ii = (i * 37) % n;
      const ang = -Math.PI * 0.85 + (ii / n) * Math.PI * 1.7 + Math.PI / 2;
      return { p: [ARENA_C.x + Math.cos(ang) * R, 1.5 + r, ARENA_C.z - Math.sin(ang) * R], face: Math.atan2(-Math.cos(ang), Math.sin(ang)), sit: true, tier: true };
    }
    if (z === 'stage') return { p: [35.6, 1.35, 0], face: -Math.PI / 2 + 0.6 };
    if (z === 'gate') { // живые кучки в холле, а не строй
      const k = core.slotOf(core.zoneKey(a), a.id);
      const cl = Math.floor(k / 4), i = k % 4;
      const ccx = -55 + (cl % 4) * 4.5, ccz = -3 + Math.floor(cl / 4) * 4.2;
      const ang = i * 1.57 + jitter(h, 0.6);
      return { p: [ccx + Math.cos(ang) * 0.8, 0.42, ccz + Math.sin(ang) * 0.8], face: Math.atan2(-Math.cos(ang), -Math.sin(ang)) };
    }
    if (z === 'exit') return { p: [260, 0, ROAD_Z + 3], face: Math.PI / 2, gone: true };
    return { p: [DORM.x, 0, DORM.z + 8], face: 0, home: true };
  }
  // маршрут: по коридору, между этажами — на лифте (слева) или по лестнице (у преподавательской);
  // снаружи — по тротуару вдоль дороги, на Арену — только через её вход (проход между трибунами)
  const LANE_Z = 28.4;
  const DOOR_IN = [cx + 8, 0.42, SZ + 1], DOOR_OUT = [cx + 8, 0.05, SZ + 4.5];
  const ARENA_IN = [ARENA_C.x, 0.06, ARENA_C.z + 15.5], ARENA_OUT = [ARENA_C.x, 0.05, LANE_Z];
  const DORM_OUT = [DORM.x, 0.05, LANE_Z];
  const areaOf = (x, y, z) => {
    if (inside(x) && z < 12.8) return 'uni';
    if (Math.hypot(x - ARENA_C.x, z - ARENA_C.z) < 33 && z < ARENA_C.z + 26) return 'arena';
    if (Math.abs(x - DORM.x) < 16 && z < 12) return 'dorm';
    return 'out';
  };
  function route(from, to) {
    const pts = [];
    const [tx, ty, tz] = to;
    const CZ = 7.2; // ось коридора
    const doorOf = (px, pz) => { // выйти из аудитории через её дверь
      if (pz < ROOM_Z1 - 0.2 && px > ROOMS[0][0] && px < ROOMS[ROOMS.length - 1][1]) { const ri = ROOMS.findIndex(([x0, x1]) => px >= x0 && px <= x1); if (ri >= 0) return ROOMS[ri][1] - 1.6; }
      return null;
    };
    const exitRoom = (px, py, pz) => { const dx = doorOf(px, pz); if (dx != null) pts.push([dx, py, pz < ROOM_Z0 + 1 ? pz : Math.max(pz, ROOM_Z0 + 1)], [dx, py, ROOM_Z1 - 0.6], [dx, py, CZ]); else pts.push([px, py, CZ]); };
    const enterRoom = (px, py, pz) => { const dx = doorOf(px, pz); if (dx != null) pts.push([dx, py, CZ], [dx, py, ROOM_Z1 - 0.6], [px, py, Math.min(pz + 1.1, ROOM_Z1 - 0.6)]); else pts.push([px, py, CZ]); };
    const useLift = (ax) => Math.abs(ax - LIFT.x) < Math.abs(ax - STAIRS[0]);
    // внутри корпуса: от точки (x,y,z) на первый этаж к коридору
    const down = (x, y, z) => {
      exitRoom(x, y, z);
      if (y <= 0.9) return x;
      if (useLift(x)) { pts.push([LIFT.x + 2.4, y, CZ], [LIFT.x, y, LIFT.z], [LIFT.x, 0.42, LIFT.z], [LIFT.x + 2.4, 0.42, CZ]); return LIFT.x + 2.4; }
      const s2 = STAIRS[0]; pts.push([s2, y, CZ], [s2, y, 1.5]);
      for (let f = y; f > 0.9; f -= FLOOR_H) pts.push([s2, Math.max(0.42, f - FLOOR_H + 0.42), 7.5], ...(f - FLOOR_H > 0.9 ? [[s2, f - FLOOR_H, 1.5]] : []));
      return s2;
    };
    const up = (x) => { // с первого этажа (из коридора) на этаж ty и в нужную комнату
      if (ty > 0.9) {
        if (useLift(tx)) pts.push([LIFT.x + 2.4, 0.42, CZ], [LIFT.x, 0.42, LIFT.z], [LIFT.x, ty, LIFT.z], [LIFT.x + 2.4, ty, CZ]);
        else { const s2 = STAIRS[0]; pts.push([s2, 0.42, CZ], [s2, 0.42, 7.5]); for (let f = FLOOR_H; f <= ty + 0.1; f += FLOOR_H) { pts.push([s2, f, 1.5]); if (f + FLOOR_H <= ty + 0.1) pts.push([s2, f, 7.5]); } pts.push([s2, ty, CZ]); }
        enterRoom(tx, ty, tz);
      } else { pts.push([tx, 0.42, CZ]); enterRoom(tx, ty, tz); }
      pts.push([tx, ty, tz]);
    };
    const A = areaOf(from.x, from.y, from.z), B = areaOf(tx, ty, tz);
    // в пределах корпуса
    if (A === 'uni' && B === 'uni') {
      if (Math.abs(from.y - ty) < 0.9) { exitRoom(from.x, from.y, from.z); enterRoom(tx, ty, tz); pts.push([tx, ty, tz]); return pts; }
      const x = down(from.x, from.y, from.z); void x; up(tx); return pts;
    }
    // в пределах Арены: прямо (на трибуны — по радиусу, как по ступенькам)
    if (A === 'arena' && B === 'arena') {
      if (from.y > 1) pts.push([ARENA_C.x + (from.x - ARENA_C.x) * 0.8, 0.06, ARENA_C.z + (from.z - ARENA_C.z) * 0.8]);
      if (ty > 1) pts.push([ARENA_C.x + (tx - ARENA_C.x) * 0.8, 0.06, ARENA_C.z + (tz - ARENA_C.z) * 0.8]);
      pts.push([tx, ty, tz]); return pts;
    }
    // выйти из своей зоны на улицу
    let cur;
    if (A === 'uni') { down(from.x, from.y, from.z); pts.push([Math.max(-50, Math.min(30, pts.length ? pts[pts.length - 1][0] : from.x)), 0.42, 11.5], DOOR_IN, DOOR_OUT); cur = DOOR_OUT; }
    else if (A === 'arena') { if (from.y > 1) pts.push([ARENA_C.x + (from.x - ARENA_C.x) * 0.8, 0.06, ARENA_C.z + (from.z - ARENA_C.z) * 0.8]); pts.push(ARENA_IN, ARENA_OUT); cur = ARENA_OUT; }
    else if (A === 'dorm') { pts.push(DORM_OUT); cur = DORM_OUT; }
    else cur = [from.x, from.y, from.z];
    // улица: если цель рядом с площадью у входа — напрямую, иначе по тротуару
    const entry = B === 'uni' ? DOOR_OUT : B === 'arena' ? ARENA_OUT : B === 'dorm' ? DORM_OUT : [tx, 0.05, tz];
    const nearFront = (p) => p[2] < 24 && p[0] < 70 && p[0] > -75;
    if (!(nearFront(cur) && nearFront(entry))) { pts.push([cur[0], 0.05, LANE_Z], [entry[0], 0.05, LANE_Z]); }
    if (B === 'uni') { pts.push(DOOR_OUT, DOOR_IN, [Math.max(-50, Math.min(30, tx)), 0.42, 11.5]); up(tx); return pts; }
    if (B === 'arena') { pts.push(ARENA_OUT, ARENA_IN); if (ty > 1) pts.push([ARENA_C.x + (tx - ARENA_C.x) * 0.8, 0.06, ARENA_C.z + (tz - ARENA_C.z) * 0.8]); pts.push([tx, ty, tz]); return pts; }
    if (B === 'dorm') pts.push(DORM_OUT);
    pts.push([tx, ty, tz]);
    return pts;
  }
  function sync(snap) {
    const S = core.S();
    for (const a of S.agents.values()) {
      let s = st.get(a.id);
      const t = target3(a);
      const key = `${t.p[0].toFixed(2)},${t.p[1].toFixed(2)},${t.p[2].toFixed(2)}`;
      if (!s) {
        const start = a.role === 'student' ? [DORM.x, 0, DORM.z + 8] : a.role === 'teacher' && a.hire > 1 ? [260, 0, ROAD_Z + 3] : t.p;
        s = { p: new THREE.Vector3(...start), path: [], key: '', face: t.face, walk: 0 };
        st.set(a.id, s);
      }
      const vz = a.role === 'student' ? core.vzone(a) : { z: a.zone, t1: core.simT() + 40 };
      s.sit = !!t.sit; s.seat = t.seat || null; s.hall = !!t.hall; s.vz = vz.z;
      if (snap) { s.p.set(...t.p); s.path = []; s.key = key; s.face = t.face; s.wantFace = null; s.home = !!t.home; s.out = !!t.gone; continue; }
      if (s.key !== key) {
        s.key = key; s.path = route(s.p, t.p); s.tFace = t.face; s.home = false; s.wantHome = !!t.home; s.wantOut = !!t.gone; s.out = false;
        // скорость под расписание: дойти примерно за первую половину времени, которое человек пробудет на месте
        let L = 0, px = s.p.x, py = s.p.y, pz = s.p.z; for (const [x1, y1, z1] of s.path) { L += Math.hypot(x1 - px, y1 - py, z1 - pz); px = x1; py = y1; pz = z1; }
        const avail = Math.max(1.5, (vz.t1 - core.simT()) * 0.45 / Math.max(1, core.speed()));
        s.v = Math.max(4.2, Math.min(30, L / avail));
      }
    }
  }

  // ============================================================ камера: орбита / свободная / следовать
  let mode = 'orbit';
  const orbit = { target: new THREE.Vector3(-4, 9, 0), r: 82, theta: 0.34, phi: 1.16 };
  const free = { pos: new THREE.Vector3(-10, 14, 46), yaw: 0, pitch: -0.18 };
  let follow = null;
  const fly = { active: false };
  const keys = new Set();
  function setMode(m) { mode = m; if (m !== 'follow') follow = null; core.onCamMode && core.onCamMode(m); }
  function preset(name) {
    const P = {
      overview: { target: [45, 8, 0], r: 175, theta: 0.18, phi: 1.0 },
      faculties: { target: [-8, 11, 0], r: 58, theta: 0.05, phi: 1.32 },
      arena: { target: [ARENA_C.x, 2, ARENA_C.z], r: 56, theta: 0.25, phi: 0.92 },
      hall: { target: [20, 2, 0], r: 34, theta: 0.55, phi: 1.22 },
      staff: { target: [56, 10, 0], r: 42, theta: -0.15, phi: 1.3 },
    }[name];
    if (!P) return;
    setMode('orbit');
    Object.assign(fly, { active: true, t: 0, from: { target: orbit.target.clone(), r: orbit.r, theta: orbit.theta, phi: orbit.phi }, to: { target: new THREE.Vector3(...P.target), r: P.r, theta: P.theta, phi: P.phi } });
  }
  function followAgent(id) { setMode('follow'); follow = id; orbit.r = Math.min(orbit.r, 10); }
  let dragging = null;
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('mousedown', (e) => { canvas.focus(); dragging = { x: e.clientX, y: e.clientY, b: e.button, shift: e.shiftKey, moved: false }; });
  window.addEventListener('mouseup', (e) => { if (dragging && !dragging.moved && e.target === canvas && dragging.b === 0) pick(e); dragging = null; });
  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragging.x, dy = e.clientY - dragging.y;
    if (Math.abs(dx) + Math.abs(dy) > 2) dragging.moved = true;
    dragging.x = e.clientX; dragging.y = e.clientY;
    if (mode === 'free') { free.yaw -= dx * 0.004; free.pitch = Math.max(-1.45, Math.min(1.45, free.pitch - dy * 0.004)); return; }
    if ((dragging.b === 2 || dragging.shift) && mode === 'orbit') {
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0);
      const fwd = new THREE.Vector3(Math.sin(orbit.theta), 0, Math.cos(orbit.theta));
      orbit.target.addScaledVector(right, -dx * orbit.r * 0.0015).addScaledVector(fwd, -dy * orbit.r * 0.0015);
    } else { orbit.theta -= dx * 0.005; orbit.phi = Math.max(0.12, Math.min(1.52, orbit.phi - dy * 0.005)); }
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (mode === 'free') { const f = new THREE.Vector3(); camera.getWorldDirection(f); free.pos.addScaledVector(f, e.deltaY < 0 ? 4 : -4); return; }
    orbit.r = Math.max(mode === 'follow' ? 3 : 6, Math.min(360, orbit.r * (e.deltaY < 0 ? 0.88 : 1.13)));
  }, { passive: false });
  const MOVE_KEYS = ['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'ц', 'ф', 'ы', 'в', 'й', 'у'];
  window.addEventListener('keydown', (e) => {
    if (canvas.style.display === 'none' || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    const k = e.key.toLowerCase();
    if (MOVE_KEYS.includes(k)) {
      if (mode !== 'free') {
        free.pos.copy(camera.position);
        const f = new THREE.Vector3(); camera.getWorldDirection(f);
        free.yaw = Math.atan2(-f.x, -f.z); free.pitch = Math.asin(Math.max(-1, Math.min(1, f.y)));
        setMode('free');
      }
      keys.add(k); e.preventDefault();
    }
    if (e.key === 'Shift') keys.add('shift');
  });
  window.addEventListener('keyup', (e) => { keys.delete(e.key.toLowerCase()); if (e.key === 'Shift') keys.delete('shift'); });
  window.addEventListener('blur', () => keys.clear());

  const focus = new THREE.Vector3();
  function updateCamera(dt) {
    if (fly.active) {
      fly.t = Math.min(1, fly.t + dt / 1.3);
      const e = fly.t < 0.5 ? 2 * fly.t * fly.t : 1 - (-2 * fly.t + 2) ** 2 / 2;
      orbit.target.lerpVectors(fly.from.target, fly.to.target, e);
      orbit.r = fly.from.r + (fly.to.r - fly.from.r) * e;
      orbit.theta = fly.from.theta + (fly.to.theta - fly.from.theta) * e;
      orbit.phi = fly.from.phi + (fly.to.phi - fly.from.phi) * e;
      if (fly.t >= 1) fly.active = false;
    }
    if (mode === 'free') {
      const sp = (keys.has('shift') ? 42 : 13) * dt;
      const fwd = new THREE.Vector3(-Math.sin(free.yaw), 0, -Math.cos(free.yaw));
      const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
      const has = (...ks) => ks.some((k) => keys.has(k));
      if (has('w', 'arrowup', 'ц')) free.pos.addScaledVector(fwd, sp);
      if (has('s', 'arrowdown', 'ы')) free.pos.addScaledVector(fwd, -sp);
      if (has('a', 'arrowleft', 'ф')) free.pos.addScaledVector(right, -sp);
      if (has('d', 'arrowright', 'в')) free.pos.addScaledVector(right, sp);
      if (has('e', 'у')) free.pos.y += sp;
      if (has('q', 'й')) free.pos.y = Math.max(0.9, free.pos.y - sp);
      camera.position.copy(free.pos);
      camera.rotation.set(free.pitch, free.yaw, 0, 'YXZ');
      const f = new THREE.Vector3(); camera.getWorldDirection(f);
      focus.copy(camera.position).addScaledVector(f, 10);
      return;
    }
    if (mode === 'follow' && follow && st.has(follow)) {
      const s = st.get(follow);
      orbit.target.lerp(new THREE.Vector3(s.p.x, s.p.y + 1.3, s.p.z), Math.min(1, dt * 6));
    }
    const { target, r, theta, phi } = orbit;
    camera.position.set(target.x + r * Math.sin(phi) * Math.sin(theta), target.y + r * Math.cos(phi), target.z + r * Math.sin(phi) * Math.cos(theta));
    camera.lookAt(target);
    focus.copy(target);
  }

  // ============================================================ «рентген»: всё, что закрывает обзор, становится прозрачным
  const fadeRay = new THREE.Raycaster();
  const fadeMeshes = fadeables.map((f) => f.mesh);
  const bb = new THREE.Box3();
  for (const f of fadeables) { f.mesh.updateMatrixWorld(true); f.box = new THREE.Box3().setFromObject(f.mesh).expandByScalar(0.6); }
  let fadeTick = 0, lastHit = new Set();
  function updateFade(dt) {
    fadeTick++;
    const dir = new THREE.Vector3().subVectors(focus, camera.position);
    const dist = dir.length(); dir.normalize();
    fadeRay.set(camera.position, dir); fadeRay.far = Math.max(0.1, dist - 0.8);
    const hit = fadeTick % 3 === 0 ? (lastHit = new Set(fadeRay.intersectObjects(fadeMeshes, false).map((h) => h.object))) : lastHit;
    for (const f of fadeables) {
      let want = hit.has(f.mesh) ? 0.12 : 1;
      if (f.inner && f.box.containsPoint(camera.position)) want = 0.08; // камера внутри стены / корпуса
      f.cur += (want - f.cur) * Math.min(1, dt * 7);
      const o = f.cur;
      for (const m of f.mats) {
        const transp = o < 0.98 || m.userData.baseTransparent;
        if (m.transparent !== transp) { m.transparent = transp; m.needsUpdate = true; }
        m.opacity = m.userData.baseOpacity * o; m.depthWrite = o > 0.6;
      }
      f.mesh.castShadow = o > 0.6;
    }
  }
  void bb;

  // ============================================================ выбор человека мышью
  const ray = new THREE.Raycaster();
  let torsoIds = [], headIds = [];
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    const m = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(m, camera);
    const hits = ray.intersectObjects([parts.torso, parts.head], false);
    if (hits.length && hits[0].instanceId != null) { const ids = hits[0].object === parts.torso ? torsoIds : headIds; if (ids[hits[0].instanceId]) { core.select(ids[hits[0].instanceId]); return; } }
    let best = null, bd = 1.6;
    for (const [id, s] of st) { if (s.home || s.out) continue; const d = ray.ray.distanceToPoint(new THREE.Vector3(s.p.x, s.p.y + 1, s.p.z)); if (d < bd) { bd = d; best = id; } }
    if (best) core.select(best);
  }

  // ============================================================ люди: движение и позы
  const mat = new THREE.Matrix4(), base = new THREE.Matrix4(), tmp = new THREE.Matrix4(), rot = new THREE.Matrix4(), body = new THREE.Matrix4(), headM = new THREE.Matrix4();
  const q = new THREE.Quaternion(), v = new THREE.Vector3(), v2 = new THREE.Vector3(), sc3 = new THREE.Vector3();
  const euler = new THREE.Euler();
  const lerpAngle = (a, b, t) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };
  function moveAll(dt, speedMul) {
    for (const [, s] of st) {
      let budget = (s.v || 6.5 * speedMul) * dt;
      while (s.path.length && budget > 0) {
        const [tx, ty, tz] = s.path[0];
        const dx = tx - s.p.x, dy = ty - s.p.y, dz = tz - s.p.z, d = Math.hypot(dx, dy, dz);
        if (Math.hypot(dx, dz) > 0.05) s.wantFace = Math.atan2(dx, dz);
        if (d <= budget) { s.p.set(tx, ty, tz); s.path.shift(); budget -= d; s.walk += d; }
        else { s.p.x += dx / d * budget; s.p.y += dy / d * budget; s.p.z += dz / d * budget; s.walk += budget; budget = 0; }
      }
      if (!s.path.length) {
        if (s.wantHome) { s.home = true; s.wantHome = false; }
        if (s.wantOut) { s.out = true; s.wantOut = false; }
        if (s.tFace != null) { s.wantFace = s.tFace; s.tFace = null; }
      }
      if (s.wantFace != null) s.face = lerpAngle(s.face || 0, s.wantFace, Math.min(1, dt * 10));
    }
  }
  function setPart(name, i, m, color) { parts[name].setMatrixAt(i, m); if (color) parts[name].setColorAt(i, color); }
  function drawPeople(now) {
    const S = core.S();
    const t = now / 1000;
    torsoIds = []; headIds = [];
    const cnt = {}; for (const k of Object.keys(parts)) cnt[k] = 0;
    const sel = core.selected();
    for (const a of S.agents.values()) {
      const s = st.get(a.id);
      if (!s || s.home || s.out || a.gone || cnt.torso >= CAP) continue;
      const role = a.role, h = hashOf(a.id);
      const H = role === 'student' ? 0.96 + (h % 9) * 0.012 : 1.08;
      const moving = s.path.length > 0;
      const ph = s.walk * 2.3;
      const sitting = !moving && s.sit;
      const vzz = s.vz || a.zone;
      const atDesk = !moving && role === 'student' && (vzz.startsWith('topic:') || vzz === 'free:room') && s.sit;
      const duel = !moving && a.duelKey;
      const onStage = !moving && a.zone === 'stage';
      const sleeping = a.sleeping && !moving && role === 'teacher' && a.zone === 'office';
      const helpUp = a.help && !moving;
      const bob = moving ? Math.abs(Math.sin(ph)) * 0.05 : 0;
      q.setFromAxisAngle(v.set(0, 1, 0), s.face || 0);
      base.compose(v.set(s.p.x, s.p.y + bob - (sitting ? 0.36 * H : 0), s.p.z), q, sc3.set(H, H, H));
      const shirt = role === 'student' ? C3[a.group] : role === 'teacher' ? C3.teacher : C3.director;
      const skin = SKIN[h % SKIN.length];
      const sw = moving ? Math.sin(ph) * 0.6 : 0;
      for (const [side, ang0] of [[-0.13, sw], [0.13, -sw]]) {
        const ang = sitting ? -1.45 : ang0;
        mat.copy(base).multiply(tmp.makeTranslation(side, 0.86, 0)).multiply(rot.makeRotationX(ang)).multiply(tmp.makeTranslation(0, -0.42, 0));
        setPart('leg', cnt.leg++, mat, TROUSERS[role]);
        mat.multiply(tmp.makeTranslation(0, -0.43, 0.07)); setPart('shoe', cnt.shoe++, mat);
      }
      const lean = sleeping ? 1.1 : atDesk ? 0.1 : sitting ? -0.05 : 0;
      body.copy(base).multiply(tmp.makeTranslation(0, 0.86, 0)).multiply(rot.makeRotationX(lean)).multiply(tmp.makeTranslation(0, -0.86, 0));
      mat.copy(body).multiply(tmp.makeTranslation(0, 1.24, 0)).multiply(rot.makeScale(1, 1, 0.62)); setPart('torso', cnt.torso, mat, shirt); torsoIds[cnt.torso++] = a.id;
      mat.copy(body).multiply(tmp.makeTranslation(0, 1.6, 0)); setPart('collar', cnt.collar++, mat, WHITE);
      mat.copy(body).multiply(tmp.makeTranslation(0, 1.66, 0)); setPart('neck', cnt.neck++, mat, skin);
      mat.copy(body).multiply(tmp.makeTranslation(0, 1.33, 0.155)).multiply(rot.makeRotationX(-0.08)); setPart('tie', cnt.tie++, mat, role === 'director' ? GOLD : role === 'teacher' ? PINK_TIE : DARK_TIE);
      const nod = sleeping ? 0.4 : atDesk ? 0.25 : 0;
      headM.copy(body).multiply(tmp.makeTranslation(0, 1.86, 0)).multiply(rot.makeRotationX(nod));
      setPart('head', cnt.head, headM, skin); headIds[cnt.head++] = a.id;
      const hair = role === 'director' ? GREY : HAIR[(h >> 3) % HAIR.length];
      mat.copy(headM).multiply(tmp.makeTranslation(0, 0.03, -0.01)); setPart('hair', cnt.hair++, mat, hair);
      if (role !== 'director' && (h >> 5) % 2 === 0) { mat.copy(headM).multiply(tmp.makeTranslation(0, -0.1, -0.12)); setPart('hairLong', cnt.hairLong++, mat, hair); }
      for (const ex of [-0.075, 0.075]) { mat.copy(headM).multiply(tmp.makeTranslation(ex, 0.02, 0.18)); setPart('eye', cnt.eye++, mat); }
      let L, R;
      if (helpUp) { L = [0.05, 0.12]; R = [-Math.PI * 0.95 + Math.sin(t * 6) * 0.08, -0.15]; }
      else if (duel) { const w = Math.sin(t * 9 + h) * 0.5; L = [-1.35 + w, 0.2]; R = [-1.6 - w, -0.2]; }
      else if (onStage) { L = [-0.2, 0.15]; R = [-2.75 + Math.sin(t * 3) * 0.1, -0.25]; }
      else if (atDesk) { const w = Math.sin(t * 13 + h) * 0.1; L = [-1.2 + w, 0.12]; R = [-1.2 - w, -0.12]; }
      else if (sleeping) { L = [-1.55, 0.35]; R = [-1.55, -0.35]; }
      else if (moving) { L = [-sw * 0.9, 0.08]; R = [sw * 0.9, -0.08]; }
      else if (sitting && (vzz === 'lib' || vzz === 'free:lib')) { L = [-1.0, 0.25]; R = [-1.0, -0.25]; }
      else if (S.ceremony && vzz === 'hall') { const c = Math.sin(t * 10 + h) * 0.25; L = [-1.2, 0.5 + c]; R = [-1.2, -0.5 - c]; }
      else { L = [0.05, 0.1]; R = [0.05, -0.1]; }
      for (const [side, [rx, rz]] of [[-0.36, L], [0.36, R]]) {
        mat.copy(body).multiply(tmp.makeTranslation(side, 1.54, 0)).multiply(rot.makeRotationFromEuler(euler.set(rx, 0, rz))).multiply(tmp.makeTranslation(0, -0.3, 0));
        setPart('arm', cnt.arm++, mat, shirt);
        mat.multiply(tmp.makeTranslation(0, -0.35, 0)); setPart('hand', cnt.hand++, mat, skin);
        if (side > 0 && a.diploma && (onStage || (S.ceremony && a.diploma === 'honors'))) {
          mat.multiply(tmp.makeTranslation(0, -0.05, 0.08)).multiply(rot.makeRotationZ(Math.PI / 2)); setPart('diploma', cnt.diploma++, mat, a.diploma === 'honors' ? RED : BLUE);
        }
      }
      if (a.finished && role === 'student') {
        mat.copy(headM).multiply(tmp.makeTranslation(0, 0.22, 0)).multiply(rot.makeRotationY(0.6)); setPart('cap', cnt.cap++, mat);
        mat.multiply(tmp.makeTranslation(0.24, -0.1, 0)); setPart('tassel', cnt.tassel++, mat);
      }
      if (a.id === sel && cnt.ring < 4) { mat.compose(v.set(s.p.x, s.p.y + 0.06, s.p.z), q.setFromAxisAngle(v2.set(1, 0, 0), -Math.PI / 2), sc3.set(1, 1, 1)); parts.ring.setMatrixAt(cnt.ring++, mat); }
    }
    for (const [k, p] of Object.entries(parts)) { p.count = cnt[k]; p.instanceMatrix.needsUpdate = true; if (p.instanceColor) p.instanceColor.needsUpdate = true; }
  }

  // ============================================================ табло «тема дня» на каждом этаже
  const planBoards = ['python', 'cpp', 'java'].map((lang) => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(16, 2), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    m.position.set(2.5, FY[lang] + 4.75, 9.56); scene.add(m);
    box(16.4, 2.3, 0.1, M(0x0b1220), 2.5, FY[lang] + 4.75, 9.48, false, false);
    for (const dx of [-6, 6]) box(0.06, 0.6, 0.06, M(0x9ca3af, { metalness: 0.8 }), 2.5 + dx, FY[lang] + 6.0, 9.5, false, false);
    return { c, tex, lang, last: '' };
  });
  function updatePlanBoards() {
    const p2 = core.plan();
    const txt = !p2.topic ? 'CodeBattle · IITU' : p2.day > p2.total ? `📅 День ${p2.day}: план выполнен — повторение` : `📅 День ${p2.day} · тема дня ${p2.topic.n}: ${p2.topic.title}`;
    for (const b of planBoards) {
      if (b.last === txt) continue; b.last = txt;
      const g = b.c.getContext('2d'); g.fillStyle = '#0b1220'; g.fillRect(0, 0, 1024, 128);
      g.fillStyle = hex(LCOL3[b.lang]); g.fillRect(0, 0, 14, 128);
      g.fillStyle = '#fde68a'; g.font = '800 50px system-ui, sans-serif'; g.textBaseline = 'middle'; g.fillText(txt, 36, 66, 970);
      b.tex.needsUpdate = true;
    }
  }

  // ============================================================ лифт и экраны компьютеров
  let liftY = 0.1;
  function updateLift(dt) {
    let want = null;
    for (const [, s2] of st) {
      if (Math.abs(s2.p.x - LIFT.x) < 0.3 && Math.abs(s2.p.z - LIFT.z) < 0.3 && s2.path.length) { want = s2.p.y - 0.32; break; }
    }
    if (want != null) liftY = want; else liftY += (0.1 - liftY) * Math.min(1, dt * 0.5);
    liftCab.position.y = liftY;
  }
  const cScreenOn = new THREE.Color(0x38bdf8), cScreenOff = new THREE.Color(0x0b1220), cScreenCode = new THREE.Color(0x34d399);
  function updateScreens() {
    const on = new Set();
    for (const [, s2] of st) if (s2.seat && !s2.path.length) on.add(s2.seat);
    for (const [key, i] of screenIdx) screen.setColorAt(i, on.has(key) ? ((i % 3) ? cScreenOn : cScreenCode) : cScreenOff);
    screen.instanceColor.needsUpdate = true;
  }

  // ============================================================ мысли (HTML поверх 3D)
  const pool = [];
  function el(i) {
    if (!pool[i]) { const d = document.createElement('div'); overlay.appendChild(d); pool[i] = d; }
    pool[i].style.display = 'block';
    return pool[i];
  }
  const BUBBLE_CSS = 'max-width:230px;padding:6px 9px;border-radius:10px;font:600 12px/1.28 system-ui,sans-serif;color:#eef4ff;border:1.5px solid;box-shadow:0 6px 18px rgba(0,0,0,.35)';
  function drawBubbles() {
    const S = core.S();
    const W = canvas.clientWidth, Hh = canvas.clientHeight;
    const visible = [];
    for (const a of S.agents.values()) {
      const s = st.get(a.id); if (!s || s.home || s.out || a.gone) continue;
      v.set(s.p.x, s.p.y + 2.45, s.p.z).project(camera);
      if (v.z > 1 || v.x < -1.1 || v.x > 1.1 || v.y < -1.1 || v.y > 1.1) continue;
      visible.push({ a, x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * Hh, dist: camera.position.distanceTo(s.p) });
    }
    const near = new Map(visible.map((o) => [o.a.id, o]));
    const chosen = core.chooseBubbles(visible.filter((o) => o.dist < 150 || o.a.role !== 'student').map((o) => o.a), (a) => { const o = near.get(a.id); return `${Math.round(o.x / 230)}|${Math.round(o.y / 130)}`; }, 10);
    let i = 0;
    const placed = [];
    for (const { a, alpha } of chosen.sort((p, q2) => (p.a.role === 'student') - (q2.a.role === 'student'))) {
      const o = near.get(a.id); if (!o) continue;
      let y = o.y;
      for (let guard = 0; guard < 6 && placed.some((p) => Math.abs(p.x - o.x) < 170 && Math.abs(p.y - y) < 40); guard++) y -= 42;
      placed.push({ x: o.x, y });
      const d = el(i++);
      const c = COL[a.bubble.kind] || COL.info;
      d.style.cssText = `position:absolute;transform:translate(-50%,-100%);pointer-events:none;${BUBBLE_CSS};border-color:${c};background:${a.role === 'student' ? 'rgba(12,22,40,.88)' : a.role === 'director' ? 'rgba(66,52,6,.92)' : 'rgba(40,24,80,.92)'};left:${o.x}px;top:${y}px;opacity:${alpha}`;
      d.textContent = a.bubble.text;
    }
    const sel = core.selected();
    for (const o of visible) {
      const a = o.a, icons = [];
      if (a.help) icons.push('✋');
      if (a.sleeping) icons.push('💤');
      if (core.simT() - a.crown < 25 && core.simT() >= a.crown) icons.push('👑');
      if (a.diploma === 'honors' && S.ceremony) icons.push('🎓');
      const isSel = a.id === sel;
      if (!icons.length && !isSel) continue;
      if (o.dist > 170 && !isSel) continue;
      const d = el(i++);
      d.style.cssText = `position:absolute;transform:translate(-50%,-100%);pointer-events:none;left:${o.x}px;top:${o.y + 6}px;font:700 15px system-ui;text-shadow:0 1px 3px rgba(0,0,0,.6);white-space:nowrap`;
      d.innerHTML = icons.join(' ') + (isSel ? ` <span style="font:700 11px system-ui;color:#fff;background:rgba(0,0,0,.6);padding:2px 7px;border-radius:7px">${a.name}</span>` : '');
    }
    for (let k = i; k < pool.length; k++) pool[k].style.display = 'none';
  }

  // ============================================================ день и ночь
  const cDayTop = new THREE.Color(0x3d8fe0), cDayBot = new THREE.Color(0xd8efff), cNightTop = new THREE.Color(0x07122e), cNightBot = new THREE.Color(0x1d2d5e);
  const cDuskTop = new THREE.Color(0x3b2f73), cDuskBot = new THREE.Color(0xff8a4c), cDawnBot = new THREE.Color(0xffb38a);
  const cMoon = new THREE.Color(0xa9bcff), cSun = new THREE.Color(0xfff2d6), cSunLow = new THREE.Color(0xff8a3d);
  const cCloudDay = new THREE.Color(0xffffff), cCloudDusk = new THREE.Color(0xffa27a), cCloudNight = new THREE.Color(0x3a4a78);
  const cHemiDay = new THREE.Color(0xdbeafe), cHemiDusk = new THREE.Color(0xffc9a1), cHemiNight = new THREE.Color(0x7d8fd6);
  const dObj = new THREE.Object3D();
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const SUNRISE = 390, SUNSET = 1170; // 06:30 и 19:30
  /** Время суток: 'утро' | 'день' | 'вечер' | 'ночь' — для подписи в шапке. */
  function phaseOf(m) { return m >= 330 && m < 480 ? 'утро' : m >= 480 && m < 1050 ? 'день' : m >= 1050 && m < 1290 ? 'вечер' : 'ночь'; }
  let lastT = 0;
  function lighting() {
    const now = core.simT();
    const m = ((now % 1440) + 1440) % 1440;
    // высота солнца: синус от восхода до заката; ночью отрицательная
    const f = (m - SUNRISE) / (SUNSET - SUNRISE);
    const elev = f >= 0 && f <= 1 ? Math.sin(Math.PI * f) : -Math.sin(Math.PI * Math.min(1, (f < 0 ? -f : f - 1) * (SUNSET - SUNRISE) / (1440 - SUNSET + SUNRISE)));
    const day = smooth(-0.04, 0.28, elev);                 // 0 ночь … 1 яркий день
    const low = Math.exp(-(((elev - 0.02) / 0.16) ** 2));    // солнце у горизонта: рассвет/закат
    const evening = m > 720 ? 1 : 0;
    const lamps = 1 - smooth(0.02, 0.18, elev);            // фонари включаются на закате
    const night = 1 - smooth(-0.22, 0.02, elev);
    skyUni.top.value.copy(cNightTop).lerp(cDuskTop, Math.min(1, low * 1.2 + day * 0.3)).lerp(cDayTop, day * (1 - low * 0.5));
    skyUni.bottom.value.copy(cNightBot).lerp(evening ? cDuskBot : cDawnBot, Math.min(1, low * 1.3)).lerp(cDayBot, day * (1 - low * 0.75));
    scene.fog.color.copy(skyUni.bottom.value);
    stars.material.opacity = night * 0.95;
    // солнце идёт по дуге с востока (слева) на запад (справа); луна — по противоположной дуге
    const az = Math.PI * Math.max(-0.15, Math.min(1.15, f));
    const sunP = new THREE.Vector3(40 - Math.cos(az) * 600, Math.max(-60, elev * 420), -260);
    sunDisk.position.copy(sunP); sunDisk.visible = elev > -0.06;
    sunDisk.material.color.copy(cSun).lerp(cSunLow, low);
    sunGlow.position.copy(sunP); sunGlow.material.opacity = sunDisk.visible ? 0.55 + low * 0.45 : 0; sunGlow.material.color.copy(cSun).lerp(cSunLow, low);
    const mf = ((m - SUNSET + 1440) % 1440) / (1440 - SUNSET + SUNRISE); // 0 закат … 1 восход
    const mElev = mf <= 1 ? Math.sin(Math.PI * mf) : -0.3;
    const maz = Math.PI * Math.min(1, mf);
    const moonP = new THREE.Vector3(40 - Math.cos(maz) * 560, 40 + mElev * 330, -300);
    moon.position.copy(moonP); moon.visible = mElev > -0.05 && night > 0.05; moon.material.opacity = Math.min(1, night * 1.4);
    moonGlow.position.copy(moonP); moonGlow.material.opacity = moon.visible ? 0.5 * night : 0;
    // один направленный свет: днём солнце, ночью луна (мягкие лунные тени)
    const useMoon = night > 0.5;
    const src = useMoon ? moonP : sunP;
    // свет падает спереди-сбоку (как будто солнце чуть за спиной зрителя), чтобы фасад не был в тени
    sun.position.set(src.x - 40, src.y, -src.z * 0.9).normalize().multiplyScalar(300).add(sun.target.position);
    if (sun.position.y < 25) sun.position.y = 25;
    sun.color.copy(useMoon ? cMoon : cSun).lerp(cSunLow, useMoon ? 0 : low);
    sun.intensity = useMoon ? 0.55 + 0.25 * night : 0.6 + 2.0 * day;
    hemi.color.copy(cHemiNight).lerp(cHemiDusk, Math.min(1, low * 1.3)).lerp(cHemiDay, day * (1 - low * 0.6));
    hemi.intensity = 0.5 + 0.2 * day + 0.15 * night;
    renderer.toneMappingExposure = 1.0 + 0.35 * lamps;
    scene.environmentIntensity = 0.5 + 0.5 * day;
    const dt2 = Math.max(0, Math.min(30, now - lastT)); lastT = now;
    for (const c of clouds) {
      c.position.x += c.userData.v * dt2 * 0.4; if (c.position.x > 700) c.position.x = -620;
      c.material.color.copy(cCloudNight).lerp(cCloudDusk, Math.min(1, low * 1.4)).lerp(cCloudDay, day * (1 - low * 0.7));
      c.material.opacity = 0.35 + 0.5 * day + 0.2 * low;
    }
    core.onPhase && core.onPhase(phaseOf(m));
    giantMat.emissiveIntensity = 0.15 + 2.2 * lamps;
    for (const u of upLights) u.material.opacity = 0.07 * lamps;
    halos.material.opacity = 0.85 * lamps;
    ceilingMat.emissiveIntensity = 0.45 + 2.4 * lamps;
    for (const p of nightLights) p.intensity = 45 * lamps;
    lampHeads.material.emissiveIntensity = 2.2 * lamps;
    if (tankWin) tankWin.material.emissiveIntensity = 0.9 * lamps;
    const S = core.S();
    const home = [...st.values()].filter((s2) => s2.home).length;
    const lit = Math.min(dormSlots.length, Math.ceil(home / 5));
    for (let i = 0; i < lit; i++) dormWin.setMatrixAt(i, dormSlots[(i * 7) % dormSlots.length]);
    dormWin.count = lit; dormWin.instanceMatrix.needsUpdate = true; dormWin.material.emissiveIntensity = 0.5 + 1.5 * lamps;
    for (const h of floodHeads) h.material.emissiveIntensity = S.duels.size || S.battles.size ? 3 : 0.3 + lamps;
    for (const c of spotCones) c.material.opacity = S.ceremony ? 0.16 : 0;
    let c = 0;
    for (const d of S.duels.values()) { const [x, z] = padPos(d.pad); dObj.position.set(x, 0.1, z); dObj.updateMatrix(); pads.setMatrixAt(c++, dObj.matrix); }
    pads.count = c; pads.instanceMatrix.needsUpdate = true;
    board(S.battles.size ? 'ИТОГОВАЯ БИТВА' : S.duels.size ? `ДУЭЛЕЙ: ${S.duels.size}` : 'АРЕНА ЖДЁТ');
  }

  // ============================================================ публичный интерфейс
  function resize() {
    const r = wrap.getBoundingClientRect();
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / Math.max(1, r.height); camera.updateProjectionMatrix();
  }
  let shadowTick = 0;
  // адаптивное качество: если кадров мало (слабая видеокарта), снижаем чёткость и убираем тени
  let fpsT0 = 0, fpsN = 0, degraded = false;
  function adapt(now) {
    if (degraded || canvas.style.display === 'none') return;
    if (!fpsT0) { fpsT0 = now; fpsN = 0; return; }
    fpsN++;
    if (now - fpsT0 > 4000) {
      const fps = fpsN / ((now - fpsT0) / 1000);
      if (fps < 24) { degraded = true; renderer.setPixelRatio(1); renderer.shadowMap.enabled = false; scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => { m.needsUpdate = true; }); }); resize(); }
      fpsT0 = now; fpsN = 0;
    }
  }
  window.addEventListener('resize', resize);
  return {
    canvas,
    show(on) { canvas.style.display = on ? 'block' : 'none'; overlay.style.display = on ? 'block' : 'none'; if (on) resize(); },
    render(now, dt, speedMul) {
      const ep = core.epoch();
      if (ep !== epoch) { epoch = ep; st.clear(); seatMaps.clear(); seatOfId.clear(); sync(true); } else sync(false);
      updateLift(dt); updateScreens(); updatePlanBoards(); adapt(now);
      moveAll(dt, speedMul);
      updateCamera(dt);
      updateFade(dt);
      lighting();
      drawPeople(now);
      if (++shadowTick % 4 === 0) renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      drawBubbles();
    },
    preset, follow: followAgent, setMode, look: (tx, ty, tz, r, theta, phi) => { setMode('orbit'); fly.active = false; orbit.target.set(tx, ty, tz); Object.assign(orbit, { r, theta, phi }); }, mode: () => mode, resize, debug: { renderer, scene, THREE },
  };
};
