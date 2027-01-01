/* Scènes 3D du CV (three.js, matériaux PBR) : objets du héros et vitrine des projets.
   three.js est servi par le site lui-même (assets/vendor/three/), sans CDN : la CSP n'autorise que 'self'. */

const root = document.documentElement;
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

if (!webglAvailable()) {
  root.classList.add('no-webgl');
} else {
  // La 3D démarre une fois la page affichée et le navigateur au repos : elle ne doit jamais retarder le CV.
  const idle = () => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 2000 }) : setTimeout(r, 300)));
  const loaded = document.readyState === 'complete' ? Promise.resolve() : new Promise((r) => window.addEventListener('load', r, { once: true }));
  loaded.then(idle)
    .then(() => import('../vendor/three/three.custom.min.js'))
    .then(async (THREE) => {
      await heroScene(THREE);
      await idle();
      await projectStage(THREE);
    })
    .catch((err) => {
      root.classList.add('no-webgl');
      console.warn('3D indisponible :', err);
    });
}

/* Outils communs ---------------------------------------------------------- */

function createRenderer(T, canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  // Éclairage basé sur l'image : une pièce studio préfiltrée (PMREM) sert de reflets à tous les matériaux PBR.
  // Contexte WebGL perdu (pilote graphique en difficulté) : on retire la 3D, le contenu reste.
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); canvas.style.display = 'none'; });
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new T.RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  return { renderer, scene };
}

/* Compile les shaders sans bloquer la page quand le navigateur le permet (KHR_parallel_shader_compile). */
async function precompile(renderer, scene, camera) {
  try {
    if (renderer.compileAsync && renderer.extensions.has('KHR_parallel_shader_compile')) await renderer.compileAsync(scene, camera);
  } catch (e) { /* le premier rendu compilera */ }
}

/* Boucle d'animation qui ne tourne que si l'élément est visible et l'onglet actif.
   En mouvement réduit, ou si la machine est trop lente (images > 45 ms en moyenne),
   une seule image est rendue à chaque changement (kick). */
function createLoop(el, frame) {
  let visible = false, raf = 0, last = 0, still = reduce, n = 0, sum = 0;
  const tick = (t) => {
    raf = 0;
    const raw = last ? (t - last) / 1000 : 0.016;
    const dt = Math.min(raw, 0.05);
    last = t;
    const t0 = performance.now();
    frame(dt, t / 1000);
    if (!still && n < 90) {
      n++;
      if (n > 10) sum += Math.max(raw * 1000, performance.now() - t0);
      if (n === 90 && sum / 80 > 45) still = true;
    }
    if (visible && !document.hidden && !still) raf = requestAnimationFrame(tick);
  };
  const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }, { rootMargin: '100px' }).observe(el);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && visible) kick(); });
  return kick;
}

function onResize(el, cb) {
  const ro = new ResizeObserver(() => cb(el.clientWidth, el.clientHeight));
  ro.observe(el);
}

const lerp = (a, b, k) => a + (b - a) * k;
const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));

/* Héros : sculptures flottantes en métal, verre et laque ------------------- */

async function heroScene(T) {
  const canvas = document.querySelector('.hero__canvas');
  if (!canvas) return;
  const hero = canvas.parentElement;
  const { renderer, scene } = createRenderer(T, canvas);
  const camera = new T.PerspectiveCamera(30, 1, 0.1, 100);
  let kick = () => {};
  camera.position.set(0, 0, 14);

  const key = new T.DirectionalLight(0xffffff, 1.6);
  key.position.set(5, 7, 6);
  scene.add(key);

  const M = {
    chrome: new T.MeshStandardMaterial({ color: 0xf4f4f6, metalness: 1, roughness: 0.08 }),
    gold: new T.MeshStandardMaterial({ color: 0xe0ad62, metalness: 1, roughness: 0.28 }),
    brushed: new T.MeshStandardMaterial({ color: 0xb9bec8, metalness: 1, roughness: 0.38 }),
    accent: new T.MeshPhysicalMaterial({ color: 0x3b5bfd, metalness: 0, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05 }),
    ink: new T.MeshPhysicalMaterial({ color: 0x15171c, metalness: 0.3, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.03 }),
    // Perle : laque nacrée sous vernis. Irisation, sheen et anisotropie sont écartés : leurs shaders
    // se compilent très lentement sous Windows (Direct3D) et pouvaient figer la page.
    pearl: new T.MeshPhysicalMaterial({ color: 0xeef0f6, metalness: 0, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03 }),
  };

  // Position normalisée (-1…1 sur la largeur et la hauteur visibles), profondeur, échelle, vitesses.
  const defs = [
    { g: new T.TorusGeometry(1, 0.38, 64, 160), m: M.chrome, p: [0.72, 0.36, -1], s: 1.05, spin: [0.25, 0.35, 0] },
    { g: new T.SphereGeometry(1, 64, 64), m: M.pearl, p: [-0.3, 0.36, 0.6], s: 0.5, spin: [0, 0.2, 0] },
    { g: new T.RoundedBoxGeometry(1.5, 1.5, 1.5, 6, 0.3), m: M.accent, p: [0.95, -0.1, -2.5], s: 0.8, spin: [0.3, 0.2, 0.1] },
    { g: new T.IcosahedronGeometry(0.9, 0), m: M.gold, p: [0.22, 0.56, -3], s: 0.66, spin: [0.2, 0.3, 0] },
    { g: new T.CapsuleGeometry(0.42, 1.3, 12, 32), m: M.ink, p: [-0.02, 0.66, -3.5], s: 0.7, spin: [0.1, 0, 0.35] },
    { g: new T.TorusKnotGeometry(0.62, 0.2, 200, 32), m: M.brushed, p: [-0.5, 0.04, -2], s: 0.62, spin: [0.2, 0.25, 0] },
    { g: new T.SphereGeometry(1, 48, 48), m: M.gold, p: [0.1, -0.24, 0.5], s: 0.2, spin: [0, 0, 0] },
    { g: new T.SphereGeometry(1, 48, 48), m: M.chrome, p: [-0.18, 0.8, -1], s: 0.16, spin: [0, 0, 0] },
  ];

  const group = new T.Group();
  scene.add(group);
  const items = defs.map((d, i) => {
    const mesh = new T.Mesh(d.g, d.m);
    mesh.rotation.set(i * 0.7, i * 1.3, i * 0.4);
    group.add(mesh);
    return { mesh, d, phase: i * 1.7, speed: 0.5 + (i % 3) * 0.18 };
  });

  let halfW = 1, halfH = 1, unit = 1;
  function layout() {
    const narrow = camera.aspect < 0.9;
    items.forEach(({ mesh, d }) => {
      let [nx, ny, z] = d.p;
      // Écran étroit : les objets se regroupent en haut, au-dessus du nom.
      if (narrow) { nx *= 0.92; ny = 0.66 + ny * 0.26; }
      const k = (camera.position.z - z) / camera.position.z;
      mesh.userData.base = new T.Vector3(nx * halfW * k, ny * halfH * k, z);
      mesh.scale.setScalar(d.s * unit * (narrow ? 0.62 : 1));
    });
  }

  onResize(hero, (w, h) => {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    halfH = Math.tan(T.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    halfW = halfH * camera.aspect;
    unit = Math.min(halfW, halfH * 1.4) / 4.2;
    layout();
    kick();
  });

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('pointermove', (e) => {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  await precompile(renderer, scene, camera);
  kick = createLoop(hero, (dt, t) => {
    pointer.x = damp(pointer.x, pointer.tx, 3, dt);
    pointer.y = damp(pointer.y, pointer.ty, 3, dt);
    const scroll = Math.min(window.scrollY / Math.max(hero.clientHeight, 1), 1.2);
    items.forEach(({ mesh, d, phase, speed }, i) => {
      const b = mesh.userData.base;
      if (!b) return;
      const float = reduce ? 0 : Math.sin(t * speed + phase) * 0.18 * unit;
      const depth = 1 + (b.z + 4) * 0.12; // les objets proches bougent davantage (parallaxe)
      mesh.position.set(
        b.x + pointer.x * 0.35 * depth,
        b.y + float - pointer.y * 0.25 * depth + scroll * (1.5 + i * 0.35),
        b.z
      );
      if (!reduce) {
        mesh.rotation.x += d.spin[0] * dt;
        mesh.rotation.y += d.spin[1] * dt;
        mesh.rotation.z += d.spin[2] * dt;
      }
    });
    group.rotation.y = pointer.x * 0.12;
    group.rotation.x = pointer.y * 0.06;
    renderer.render(scene, camera);
  });
  hero.classList.add('has-3d');
}

/* Vitrine des projets : écrans en métal et verre sur un plateau ------------ */

async function projectStage(T) {
  const stage = document.getElementById('stage');
  const data = window.CV && window.CV.projects;
  if (!stage || !data) return;
  const canvas = stage.querySelector('.stage__canvas');
  const { renderer, scene } = createRenderer(T, canvas);
  renderer.toneMappingExposure = 1.05;
  const camera = new T.PerspectiveCamera(28, 1, 0.1, 100);
  let kick = () => {};
  const lookY = { value: -0.18 };

  const key = new T.DirectionalLight(0xffffff, 1.2);
  key.position.set(-3, 5, 4);
  scene.add(key);
  const rim = new T.DirectionalLight(0x8da2ff, 1.4);
  rim.position.set(4, 2, -4);
  scene.add(rim);

  // Dimensions d'un écran (format 16:10, comme les captures).
  const W = 1.6, H = 1.0, D = 0.07, SW = 1.5, SH = 0.9375;
  const bodyGeo = new T.RoundedBoxGeometry(W, H, D, 5, 0.045);
  const screenGeo = new T.PlaneGeometry(SW, SH);
  const bodyMat = new T.MeshPhysicalMaterial({
    color: 0x20232a, metalness: 0.9, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06,
  });

  // Plateau : un sol sombre semi-brillant, et une ombre douce sous chaque écran.
  const floor = new T.Mesh(
    new T.PlaneGeometry(40, 40),
    new T.MeshPhysicalMaterial({ color: 0x0a0b0f, metalness: 0, roughness: 0.55, specularIntensity: 0.12, envMapIntensity: 0.4 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -H / 2 - 0.42;
  scene.add(floor);
  const shadowTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,.75)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    return new T.CanvasTexture(c);
  })();
  const shadowMat = new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
  const shadowGeo = new T.PlaneGeometry(W * 1.3, 0.7);

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const fontsReady = document.fonts ? document.fonts.load('400 120px "Instrument Serif"').catch(() => {}) : Promise.resolve();

  /* Texture d'écran dessinée dans un canvas : la capture (recadrée en 16:10, calée en haut),
     le logo centré sur fond blanc, ou une couverture typographique pour les projets sans capture. */
  function screenTexture(p) {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 640;
    const g = c.getContext('2d');
    g.fillStyle = '#1b1e24';
    g.fillRect(0, 0, c.width, c.height);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = maxAniso;

    if (p.images > 0) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (p.contain) {
          g.fillStyle = '#ffffff';
          g.fillRect(0, 0, c.width, c.height);
          const s = Math.min((c.width * 0.6) / img.width, (c.height * 0.6) / img.height);
          const w = img.width * s, h = img.height * s;
          g.drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h);
        } else {
          const s = Math.max(c.width / img.width, c.height / img.height);
          g.drawImage(img, (c.width - img.width * s) / 2, 0, img.width * s, img.height * s);
        }
        tex.needsUpdate = true;
        kick();
      };
      img.src = window.CV.img(p, p.cover || 1);
    } else {
      fontsReady.then(() => {
        const [c1, c2] = p.colors || ['#334155', '#1e293b'];
        const gr = g.createLinearGradient(0, 0, c.width, c.height);
        gr.addColorStop(0, c1);
        gr.addColorStop(1, c2);
        g.fillStyle = gr;
        g.fillRect(0, 0, c.width, c.height);
        const hi = g.createRadialGradient(c.width, 0, 0, c.width, 0, c.width * 0.9);
        hi.addColorStop(0, 'rgba(255,255,255,.22)');
        hi.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = hi;
        g.fillRect(0, 0, c.width, c.height);
        g.fillStyle = '#ffffff';
        let size = 150;
        g.font = `400 ${size}px "Instrument Serif", Georgia, serif`;
        while (g.measureText(p.title).width > c.width - 128 && size > 60) {
          size -= 6;
          g.font = `400 ${size}px "Instrument Serif", Georgia, serif`;
        }
        g.fillText(p.title, 64, c.height - 120);
        g.globalAlpha = 0.85;
        g.font = '500 30px Inter, system-ui, sans-serif';
        g.fillText((p.stack || []).slice(0, 3).join(' · '), 66, c.height - 64);
        g.globalAlpha = 1;
        tex.needsUpdate = true;
        kick();
      });
    }
    return tex;
  }

  const slabs = data.map((p, i) => {
    const group = new T.Group();
    const body = new T.Mesh(bodyGeo, bodyMat);
    const map = screenTexture(p);
    // L'écran est un matériau physique : la capture émet sa propre lumière,
    // et une couche de vernis (clearcoat) reflète le studio comme une vitre.
    const screenMat = new T.MeshPhysicalMaterial({
      map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.55,
      roughness: 0.45, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04,
    });
    const screen = new T.Mesh(screenGeo, screenMat);
    screen.position.z = D / 2 + 0.002;
    group.add(body, screen);
    group.userData.index = i;
    scene.add(group);

    const shadow = new T.Mesh(shadowGeo, shadowMat.clone());
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = floor.position.y + 0.002;
    scene.add(shadow);
    return { p, group, screen, shadow, slot: i };
  });

  /* État du carrousel : pos suit target en douceur ; "list" contient les projets du filtre actif. */
  let list = slabs.slice();
  let pos = 0, target = 0, activeIdx = -1;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  const $ = (s) => stage.querySelector(s);
  const ui = {
    index: $('.stage__index'), total: $('.stage__total'), type: $('.stage__type'),
    title: $('.stage__title'), summary: $('.stage__summary'), open: $('.stage__open'),
    progress: $('.stage__progress span'),
  };
  const pad = (n) => String(n).padStart(2, '0');

  function updateOverlay() {
    const i = Math.round(Math.min(Math.max(pos, 0), list.length - 1));
    if (i === activeIdx || !list[i]) return;
    activeIdx = i;
    const p = list[i].p;
    ui.index.textContent = pad(i + 1);
    ui.total.textContent = pad(list.length);
    ui.type.textContent = p.typeLabel + ' · ' + p.year;
    ui.title.textContent = p.title;
    ui.summary.textContent = p.summary || '';
    ui.open.dataset.open = p.id;
    ui.open.setAttribute('aria-label', 'Voir le projet ' + p.title);
    stage.querySelector('.stage__text').classList.remove('is-swap');
    void stage.offsetWidth;
    stage.querySelector('.stage__text').classList.add('is-swap');
  }

  function go(i) {
    target = Math.min(Math.max(i, 0), list.length - 1);
    if (reduce) pos = target;
    stopAuto();
    kick();
  }

  function applyFilter(f) {
    list = slabs.filter((s) => f === 'all' || s.p.type.split(' ').indexOf(f) !== -1);
    slabs.forEach((s) => { s.group.visible = s.shadow.visible = false; });
    list.forEach((s, i) => { s.slot = i; s.group.visible = s.shadow.visible = true; });
    target = 0;
    pos = reduce ? 0 : Math.min(pos, 2);
    activeIdx = -1;
    updateOverlay();
    kick();
  }

  /* Placement « coverflow » : l'écran actif fait face, les autres s'effacent en arc. */
  function place(s, t) {
    const d = s.slot - pos;
    const ad = Math.abs(d), sg = Math.sign(d), near = Math.min(ad, 1), far = Math.max(ad - 1, 0);
    const g = s.group;
    const focus = 1 - near;
    g.visible = s.shadow.visible = ad < 5.5;
    if (!g.visible) return;
    g.position.x = sg * (near * 1.62 + far * 0.62);
    g.position.z = -near * 1.1 - far * 0.55;
    g.position.y = reduce ? 0 : Math.sin(t * 0.9 + s.slot) * 0.025 * (0.4 + focus);
    g.rotation.y = -sg * near * 0.82 + pointer.x * 0.16 * focus;
    g.rotation.x = pointer.y * 0.08 * focus;
    s.screen.material.emissiveIntensity = 0.32 + focus * 0.33;
    s.shadow.position.x = g.position.x;
    s.shadow.position.z = g.position.z + 0.1;
    s.shadow.material.opacity = 0.35 + focus * 0.5;
  }

  onResize(stage, (w, h) => {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // Recule la caméra pour que l'écran actif occupe ~46 % de la largeur (78 % sur mobile) et reste au-dessus du texte.
    const tan = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    const narrow = camera.aspect < 1;
    const fracW = narrow ? 0.78 : 0.46;
    const fracH = narrow ? 0.34 : 0.42;
    const dist = Math.max(W / fracW / (2 * tan * camera.aspect), H / fracH / (2 * tan));
    lookY.value = narrow ? -0.5 * dist * tan * 0.55 : -0.5 * dist * tan * 0.42;
    camera.position.set(0, 0.35 + dist * 0.06, dist);
    // Brouillard de la couleur du plateau : le sol se fond dans le fond, les écrans lointains s'estompent.
    scene.fog = new T.Fog(0x0c0e12, dist, dist + 5.5);
    camera.lookAt(0, lookY.value, 0);
    kick();
  });

  /* Interactions : glisser, flèches, boutons, clic sur un écran ------------ */
  const raycaster = new T.Raycaster();
  const ndc = new T.Vector2();
  let drag = null;

  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, pos: target, moved: false, id: e.pointerId };
    canvas.setPointerCapture(e.pointerId);
    stopAuto();
  });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
    if (drag) {
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 6) drag.moved = true;
      target = Math.min(Math.max(drag.pos - dx / (r.width * 0.28), -0.4), list.length - 0.6);
      if (reduce) pos = target;
    }
    canvas.style.cursor = drag ? 'grabbing' : (hit(e) ? 'pointer' : 'grab');
    kick();
  });
  const endDrag = (e) => {
    if (!drag) return;
    const wasClick = !drag.moved;
    drag = null;
    if (wasClick) {
      const s = hit(e);
      if (s) {
        if (s.slot === Math.round(target)) ui.open.click();
        else go(s.slot);
      }
    } else go(Math.round(target));
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', () => { drag = null; go(Math.round(target)); });
  canvas.addEventListener('pointerleave', () => { pointer.tx = pointer.ty = 0; });

  function hit(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(list.map((s) => s.group).filter((g) => g.visible), true);
    if (!hits.length) return null;
    let o = hits[0].object;
    while (o && o.userData.index === undefined) o = o.parent;
    return o ? slabs[o.userData.index] : null;
  }

  stage.querySelectorAll('[data-dir]').forEach((b) => {
    b.addEventListener('click', () => go(Math.round(target) + Number(b.dataset.dir)));
  });
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(Math.round(target) + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(Math.round(target) - 1); }
    if (e.key === 'Home') { e.preventDefault(); go(0); }
    if (e.key === 'End') { e.preventDefault(); go(list.length - 1); }
  });
  // Défilement horizontal du pavé tactile (le défilement vertical reste celui de la page).
  canvas.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    target = Math.min(Math.max(target + e.deltaX / 220, 0), list.length - 1);
    clearTimeout(canvas._snap);
    canvas._snap = setTimeout(() => go(Math.round(target)), 140);
    stopAuto();
    kick();
  }, { passive: false });

  document.querySelectorAll('.filter').forEach((b) => {
    b.addEventListener('click', () => applyFilter(b.dataset.filter));
  });

  // Défilement automatique, jusqu'à la première interaction.
  let auto = reduce ? 0 : setInterval(() => {
    if (document.hidden || !inView) return;
    target = target >= list.length - 1 ? 0 : Math.round(target) + 1;
    kick();
  }, 4200);
  function stopAuto() { if (auto) { clearInterval(auto); auto = 0; } }
  let inView = false;
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; }, { threshold: 0.4 }).observe(stage);

  await precompile(renderer, scene, camera);
  kick = createLoop(stage, (dt, t) => {
    pos = reduce ? target : damp(pos, target, 6, dt);
    pointer.x = damp(pointer.x, pointer.tx, 4, dt);
    pointer.y = damp(pointer.y, pointer.ty, 4, dt);
    slabs.forEach((s) => { if (list.indexOf(s) !== -1) place(s, t); });
    if (ui.progress) ui.progress.style.transform = `scaleX(${(Math.min(Math.max(pos, 0), list.length - 1) + 1) / list.length})`;
    updateOverlay();
    renderer.render(scene, camera);
  });

  updateOverlay();
  stage.classList.add('is-ready');
}
