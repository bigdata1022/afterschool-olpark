/* 첫 화면 3D: 떠다니는 운동 도구들 (Three.js r128, 텍스처는 캔버스로 직접 그림)
   - 공을 누르면 통 튀어 오름
   - 화면 밖으로 나가면 멈춤, '동작 줄이기' 설정이면 한 장만 그림 */
(function () {
  'use strict';
  const host = document.getElementById('hero-art');
  if (!host) return;
  if (!window.THREE) { host.classList.add('no3d'); return; }
  const T = window.THREE;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch (e) { host.classList.add('no3d'); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.setClearColor(0x000000, 0);
  host.appendChild(renderer.domElement);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 15);

  scene.add(new T.HemisphereLight(0xffffff, 0x1d2a12, 0.95));
  const key = new T.DirectionalLight(0xffffff, 1.15); key.position.set(5, 7, 9); scene.add(key);
  const rim = new T.PointLight(0xc6f135, 1.6, 40); rim.position.set(-7, -4, 5); scene.add(rim);
  const fill = new T.PointLight(0x88b4ff, 0.5, 40); fill.position.set(8, -2, 6); scene.add(fill);

  /* ---------- 캔버스 텍스처 ---------- */
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); draw(g, w, h);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    return t;
  }
  function grain(g, w, h, a, n) {
    for (let i = 0; i < n; i++) {
      g.fillStyle = `rgba(0,0,0,${Math.random() * a})`;
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  }
  /* 농구공: 구면 위의 원(이음매)을 등장방형 좌표로 그림 */
  const basketTex = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#e46f2a'; g.fillRect(0, 0, w, h); grain(g, w, h, 0.18, 9000);
    g.strokeStyle = '#1b1410'; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    [0, w / 2, w].forEach(x => { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); });
    const r = 62 * Math.PI / 180;
    [Math.PI / 2, Math.PI * 1.5].forEach(lon0 => {
      [-1, 1].forEach(sgn => {
        g.beginPath();
        for (let i = 0; i <= 200; i++) {
          const lat = -r + (2 * r) * i / 200;
          const c = Math.cos(r) / Math.cos(lat);
          const dl = Math.acos(Math.min(1, Math.max(-1, c)));
          const lon = lon0 + sgn * dl;
          const x = lon / (2 * Math.PI) * w, y = (0.5 - lat / Math.PI) * h;
          i ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.stroke();
      });
    });
  });
  /* 테니스공: 형광 연두 + 흰 곡선 이음매 */
  const tennisTex = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#d6ef3c'; g.fillRect(0, 0, w, h); grain(g, w, h, 0.12, 14000);
    g.strokeStyle = '#fbfbf2'; g.lineWidth = 16; g.lineCap = 'round';
    g.beginPath();
    for (let x = 0; x <= w; x += 4) {
      const y = h / 2 + h * 0.27 * Math.sin(x / w * Math.PI * 4);
      x ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  });
  /* 튜브(수영): 빨강·흰 줄무늬 */
  const ringTex = canvasTex(512, 64, (g, w, h) => {
    const n = 8;
    for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#f7f7f2' : '#ff4b4b'; g.fillRect(i * w / n, 0, w / n + 1, h); }
  });
  /* 셔틀콕 깃털: 세로 깃대 + 띠 */
  const featherTex = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#f6f6f1'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(40,40,40,.28)'; g.lineWidth = 3;
    for (let i = 0; i < 16; i++) { const x = i * w / 16; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.fillStyle = 'rgba(30,30,30,.55)'; g.fillRect(0, h * 0.62, w, 10); g.fillRect(0, h * 0.72, w, 6);
  });
  /* 골프공: 딤플 높낮이 */
  const dimple = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    for (let y = 8; y < h; y += 14) for (let x = (y / 14 % 2) * 7; x < w; x += 14) {
      const gr = g.createRadialGradient(x, y, 0, x, y, 6); gr.addColorStop(0, '#777'); gr.addColorStop(1, '#fff');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill();
    }
  });

  const std = (o) => new T.MeshStandardMaterial(Object.assign({ roughness: 0.62, metalness: 0.02 }, o));
  const objs = [];
  function add(mesh, o) {
    mesh.userData = Object.assign({ base: new T.Vector3(...o.pos), spin: o.spin || [0.2, 0.4, 0], bob: o.bob || 0.25,
      ph: Math.random() * Math.PI * 2, s: o.s || 1, jump: 0, vy: 0, kick: 0 }, o.extra || {});
    mesh.scale.setScalar(o.s || 1);
    mesh.position.copy(mesh.userData.base);
    if (o.rot) mesh.rotation.set(...o.rot);
    scene.add(mesh); objs.push(mesh);
  }

  // 농구공
  add(new T.Mesh(new T.SphereGeometry(1, 48, 32), std({ map: basketTex, roughness: 0.78 })),
    { pos: [-1.0, 0.5, 0], s: 1.55, spin: [0.15, 0.35, 0.05], rot: [0.3, 0, 0.25] });
  // 테니스공
  add(new T.Mesh(new T.SphereGeometry(1, 40, 28), std({ map: tennisTex, roughness: 0.95 })),
    { pos: [2.4, 1.9, -0.8], s: 0.78, spin: [0.4, 0.3, 0.1] });
  // 탁구공
  add(new T.Mesh(new T.SphereGeometry(1, 32, 24), std({ color: 0xff8f2e, roughness: 0.35 })),
    { pos: [3.7, -0.15, 0.6], s: 0.42, spin: [0.6, 0.2, 0.3], bob: 0.35 });
  // 골프공
  add(new T.Mesh(new T.SphereGeometry(1, 40, 28), std({ color: 0xffffff, bumpMap: dimple, bumpScale: 0.03, roughness: 0.4 })),
    { pos: [-3.3, -1.65, 0.4], s: 0.48, spin: [0.3, 0.5, 0] });
  // 수영 튜브
  add(new T.Mesh(new T.TorusGeometry(1, 0.38, 28, 72), std({ map: ringTex, roughness: 0.45 })),
    { pos: [-3.5, 1.9, -1.2], s: 0.9, spin: [0.25, 0.1, 0.2], rot: [1.1, 0.3, 0] });
  // 셔틀콕
  {
    const g = new T.Group();
    const skirt = new T.Mesh(new T.CylinderGeometry(0.62, 0.2, 1.05, 24, 1, true),
      std({ map: featherTex, side: T.DoubleSide, roughness: 0.85, transparent: true, opacity: 0.97 }));
    skirt.position.y = 0.55; g.add(skirt);
    const cork = new T.Mesh(new T.SphereGeometry(0.24, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std({ color: 0xf2efe6, roughness: 0.7 }));
    g.add(cork);
    const band = new T.Mesh(new T.CylinderGeometry(0.235, 0.235, 0.09, 24), std({ color: 0xc6f135, roughness: 0.5 }));
    band.position.y = 0.03; g.add(band);
    add(g, { pos: [0.5, -2.25, 0.9], s: 1.15, spin: [0.2, 0.5, 0.1], rot: [0.5, 0, -0.7] });
  }
  // 아령 (원판은 서비스 강조색)
  {
    const g = new T.Group();
    const bar = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 1.9, 16), std({ color: 0xb9c0c8, metalness: 0.75, roughness: 0.3 }));
    bar.rotation.z = Math.PI / 2; g.add(bar);
    [-0.72, 0.72].forEach(x => {
      const p = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.26, 32), std({ color: 0xc6f135, roughness: 0.45 }));
      p.rotation.z = Math.PI / 2; p.position.x = x; g.add(p);
      const hub = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.3, 20), std({ color: 0x2b3038, metalness: 0.4, roughness: 0.4 }));
      hub.rotation.z = Math.PI / 2; hub.position.x = x; g.add(hub);
    });
    add(g, { pos: [3.0, -2.35, -1.2], s: 0.9, spin: [0.15, 0.3, 0.12], rot: [0.4, 0.6, 0.3] });
  }

  /* ---------- 크기·카메라 ---------- */
  let W = 1, H = 1, spread = 1;
  function resize() {
    const r = host.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    // 좁은 화면에서는 무리를 가로로 좁혀 잘리지 않게
    spread = Math.min(1, Math.max(0.62, camera.aspect / 1.25));
    camera.position.z = camera.aspect < 1 ? 17 : 15;
    camera.updateProjectionMatrix();
    if (reduce || !running) draw(0);
  }

  /* ---------- 움직임 ---------- */
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('pointermove', e => {
    mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
    mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  const ray = new T.Raycaster(), p2 = new T.Vector2();
  renderer.domElement.addEventListener('pointerdown', e => {
    const r = renderer.domElement.getBoundingClientRect();
    p2.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(p2, camera);
    const hit = ray.intersectObjects(objs, true)[0];
    if (!hit) return;
    let o = hit.object; while (o.parent && !objs.includes(o)) o = o.parent;
    o.userData.vy = 5.2; o.userData.kick = 1;
    if (reduce) { o.userData.vy = 0; }
    wake();
  });

  let t0 = performance.now(), last = t0;
  function draw(now) {
    const t = Math.max(0, now - t0) / 1000, dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
    mouse.x += (mouse.tx - mouse.x) * 0.04; mouse.y += (mouse.ty - mouse.y) * 0.04;
    camera.position.x = mouse.x * 0.7; camera.position.y = -mouse.y * 0.45;
    camera.lookAt(0, 0, 0);
    objs.forEach(o => {
      const u = o.userData;
      // 통 튀기: 위로 솟았다가 중력으로 내려옴
      if (u.vy || u.jump) {
        u.vy -= 14 * dt; u.jump += u.vy * dt;
        if (u.jump <= 0) { u.jump = 0; u.vy = Math.abs(u.vy) > 1.2 ? -u.vy * 0.42 : 0; }
      }
      u.kick *= 0.96;
      o.position.x = u.base.x * spread;
      o.position.y = u.base.y + (reduce ? 0 : Math.sin(t * 0.9 + u.ph) * u.bob) + u.jump;
      o.position.z = u.base.z;
      if (!reduce) {
        o.rotation.x += u.spin[0] * dt * (1 + u.kick * 8);
        o.rotation.y += u.spin[1] * dt * (1 + u.kick * 8);
        o.rotation.z += u.spin[2] * dt;
      }
    });
    renderer.render(scene, camera);
  }

  let running = false, visible = true, raf = 0;
  function loop(now) { draw(now); raf = running ? requestAnimationFrame(loop) : 0; }
  function wake() {
    if (reduce) { draw(performance.now()); return; }
    if (!running && visible && !document.hidden) { running = true; last = performance.now(); raf = requestAnimationFrame(loop); }
  }
  function sleep() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => { visible = es[0].isIntersecting; visible ? wake() : sleep(); }).observe(host);
  }
  document.addEventListener('visibilitychange', () => { document.hidden ? sleep() : wake(); });
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(host); else window.addEventListener('resize', resize);
  resize();
  wake();
  host.classList.add('ready');
})();
