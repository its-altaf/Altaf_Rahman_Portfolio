/* ==========================================
   THREE.JS 3D SCENE — Laptop Opens
   ==========================================
   Builds the entire Three.js scene:
   - Renderer, camera, lighting
   - Laptop model (base, keys, trackpad, hinged screen lid)
   - Developer-themed floating props
   - Sparkle particles
   - Scroll-driven animation (lid opens → camera flies in → fade)
   - Animation loop
   ========================================== */

// ---- Palette (hex for Three.js) ----
const ACCENT = 0x00ff87;
const ACCENT2 = 0x10b981;
const ACCENT3 = 0x6ee7b7;

// ---- Device detection ----
const isMobile = window.innerWidth < 768;
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Shared state ----
let mouseX = 0, mouseY = 0;

// ---- Cursor glow follow ----
const cursorGlow = document.getElementById('cursor-glow');
document.addEventListener('mousemove', e => {
  mouseX = e.clientX;
  mouseY = e.clientY;
  cursorGlow.style.left = e.clientX + 'px';
  cursorGlow.style.top = e.clientY + 'px';
});

// ==================== RENDERER & CAMERA ====================
const canvas = document.getElementById('bg-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor(0x021a0a, 1);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x021a0a, 0.008);
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 3, 10);

// ==================== LIGHTING ====================
scene.add(new THREE.AmbientLight(0x0a2214, 0.5));

const dirLight = new THREE.DirectionalLight(0xffffff, 0.7);
dirLight.position.set(5, 10, 7);
scene.add(dirLight);

const pLight1 = new THREE.PointLight(ACCENT, 1.8, 30);
pLight1.position.set(3, 3, 5);
scene.add(pLight1);

const pLight2 = new THREE.PointLight(ACCENT2, 1.2, 25);
pLight2.position.set(-3, -2, 4);
scene.add(pLight2);

const screenLight = new THREE.PointLight(ACCENT, 0, 15);
screenLight.position.set(0, 2, 1);
scene.add(screenLight);

// ==================== LAPTOP MODEL ====================
const laptopGroup = new THREE.Group();
const metalMat = new THREE.MeshStandardMaterial({ color: 0x0d1f14, metalness: 0.85, roughness: 0.25 });

// Base (bottom half — the keyboard deck)
const base = new THREE.Mesh(new THREE.BoxGeometry(4, 0.18, 2.8), metalMat);
base.position.y = 0;
laptopGroup.add(base);

// Keyboard recessed area
const kbArea = new THREE.Mesh(
  new THREE.BoxGeometry(3.4, 0.02, 1.8),
  new THREE.MeshStandardMaterial({ color: 0x06120a, metalness: 0.7, roughness: 0.4 })
);
kbArea.position.set(0, 0.1, 0.15);
laptopGroup.add(kbArea);

// Individual keys (4 rows × 12 columns)
const keyMat = new THREE.MeshStandardMaterial({
  color: 0x0a1f10, metalness: 0.6, roughness: 0.5,
  emissive: ACCENT, emissiveIntensity: 0.02
});
for (let r = 0; r < 4; r++) {
  for (let c = 0; c < 12; c++) {
    const key = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.22), keyMat.clone());
    key.position.set(-1.45 + c * 0.265, 0.12, -0.45 + r * 0.35);
    laptopGroup.add(key);
  }
}

// Trackpad
const trackpad = new THREE.Mesh(
  new THREE.BoxGeometry(1.2, 0.01, 0.7),
  new THREE.MeshStandardMaterial({ color: 0x081a0e, metalness: 0.8, roughness: 0.3 })
);
trackpad.position.set(0, 0.1, 1.1);
laptopGroup.add(trackpad);

// Screen lid group (pivots from back edge of base)
const lidGroup = new THREE.Group();
lidGroup.position.set(0, 0.09, -1.4); // hinge point

// Lid back panel
const lidBack = new THREE.Mesh(new THREE.BoxGeometry(4, 2.8, 0.12), metalMat);
lidBack.position.set(0, 1.4, 0);
lidGroup.add(lidBack);

// Screen display surface
const screenMat = new THREE.MeshStandardMaterial({
  color: 0x010d06, emissive: ACCENT, emissiveIntensity: 0.08,
  metalness: 0.1, roughness: 0.3
});
const screenFace = new THREE.Mesh(new THREE.BoxGeometry(3.5, 2.3, 0.02), screenMat);
screenFace.position.set(0, 1.45, 0.07);
lidGroup.add(screenFace);

// Code lines on screen
const codeMat = new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.4 });
for (let i = 0; i < 8; i++) {
  const lineW = 1 + Math.random() * 2;
  const codeLine = new THREE.Mesh(new THREE.BoxGeometry(lineW, 0.06, 0.005), codeMat.clone());
  codeLine.position.set(-0.5 + Math.random() * 0.3, 0.6 + i * 0.22, 0.085);
  lidGroup.add(codeLine);
}

// Terminal prompt indicator
const promptMat = new THREE.MeshBasicMaterial({ color: 0x00ff87, transparent: true, opacity: 0.5 });
const prompt = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.005), promptMat);
prompt.position.set(-1.4, 2.2, 0.085);
lidGroup.add(prompt);

// Webcam dot
const camDot = new THREE.Mesh(
  new THREE.SphereGeometry(0.03, 8, 8),
  new THREE.MeshBasicMaterial({ color: 0x00ff87 })
);
camDot.position.set(0, 2.72, 0.07);
lidGroup.add(camDot);

// Start closed (rotation.x = PI/2 means lid is flat on base)
lidGroup.rotation.x = Math.PI / 2;
laptopGroup.add(lidGroup);

// Slight tilt for better viewing angle
laptopGroup.rotation.x = -0.15;
laptopGroup.position.y = -0.5;
scene.add(laptopGroup);

// ==================== FLOATING PROPS ====================
const propsGroup = new THREE.Group();
const propCount = isMobile ? 4 : 8;
const propData = [];

// Helper: create emissive material
const glowMat = (c, int = 0.4) => new THREE.MeshStandardMaterial({
  color: c, emissive: c, emissiveIntensity: int,
  transparent: true, opacity: 0.85
});

function createProp(type) {
  const g = new THREE.Group();
  switch (type) {
    case 'browser': {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.04), glowMat(0x0d2818, 0.15));
      g.add(frame);
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.08, 0.01), glowMat(ACCENT2, 0.2));
      topBar.position.set(0, 0.26, 0.025); g.add(topBar);
      for (let i = 0; i < 3; i++) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), glowMat([0xff5f57, 0xffbd2e, 0x28c840][i], 0.6));
        dot.position.set(-0.35 + i * 0.06, 0.26, 0.03); g.add(dot);
      }
      const content = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.42, 0.01), glowMat(ACCENT, 0.08));
      content.position.set(0, 0.01, 0.025); g.add(content);
      break;
    }
    case 'brackets': {
      const bMat = glowMat(ACCENT3, 0.5);
      const left = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.6, 0.06), bMat);
      const lt = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.06, 0.06), bMat); lt.position.set(0.1, 0.27, 0);
      const lb = lt.clone(); lb.position.y = -0.27;
      g.add(left, lt, lb);
      const right = left.clone(); right.position.x = 0.6;
      const rt = lt.clone(); rt.position.set(0.5, 0.27, 0);
      const rb = lt.clone(); rb.position.set(0.5, -0.27, 0);
      g.add(right, rt, rb);
      break;
    }
    case 'cursor': {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0); shape.lineTo(0, -0.7); shape.lineTo(0.15, -0.55);
      shape.lineTo(0.35, -0.85); shape.lineTo(0.45, -0.8);
      shape.lineTo(0.25, -0.5); shape.lineTo(0.45, -0.5); shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false });
      const mesh = new THREE.Mesh(geo, glowMat(0xffffff, 0.3));
      mesh.rotation.z = 0.1; g.add(mesh);
      break;
    }
    case 'phone': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.65, 0.04), glowMat(0x0d2818, 0.15));
      g.add(body);
      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.55, 0.01), glowMat(ACCENT2, 0.1));
      screen.position.z = 0.025; g.add(screen);
      const notch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.005), glowMat(0x06120a, 0.05));
      notch.position.set(0, 0.28, 0.03); g.add(notch);
      break;
    }
    case 'globe': {
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 16), glowMat(ACCENT2, 0.15));
      g.add(sphere);
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.01, 8, 32), glowMat(ACCENT, 0.3));
        ring.rotation.x = Math.PI / 2; ring.position.y = -0.15 + i * 0.15;
        const s = Math.cos(Math.asin((-0.15 + i * 0.15) / 0.3)); ring.scale.set(s, s, s);
        g.add(ring);
      }
      const lRing = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.01, 8, 32), glowMat(ACCENT, 0.3));
      g.add(lRing);
      const lRing2 = lRing.clone(); lRing2.rotation.y = Math.PI / 2; g.add(lRing2);
      break;
    }
    case 'terminal': {
      const bg = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.55, 0.03), glowMat(0x06120a, 0.1));
      g.add(bg);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.07, 0.01), glowMat(0x153322, 0.15));
      bar.position.set(0, 0.24, 0.02); g.add(bar);
      for (let i = 0; i < 4; i++) {
        const lw = 0.3 + Math.random() * 0.4;
        const line = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.04, 0.005), glowMat(0x00ff87, 0.4));
        line.position.set(-0.15 + Math.random() * 0.1, 0.1 - i * 0.1, 0.02); g.add(line);
      }
      break;
    }
    case 'database': {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.5, 16), glowMat(ACCENT2, 0.25));
      g.add(cyl);
      for (let i = 0; i < 2; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.025, 8, 24), glowMat(ACCENT, 0.4));
        ring.rotation.x = Math.PI / 2; ring.position.y = -0.12 + i * 0.24; g.add(ring);
      }
      break;
    }
    case 'gear': {
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 16), glowMat(ACCENT2, 0.35));
      hub.rotation.x = Math.PI / 2; g.add(hub);
      for (let i = 0; i < 8; i++) {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.06), glowMat(ACCENT2, 0.35));
        const a = (i / 8) * Math.PI * 2;
        tooth.position.set(Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0); g.add(tooth);
      }
      break;
    }
  }
  return g;
}

// Place props in orbit around laptop
const propTypes = ['browser', 'brackets', 'cursor', 'phone', 'globe', 'terminal', 'database', 'gear'];
for (let i = 0; i < propCount; i++) {
  const prop = createProp(propTypes[i % propTypes.length]);
  const angle = (i / propCount) * Math.PI * 2;
  const radius = 4.5 + Math.random() * 1.5;
  const yOff = (Math.random() - 0.5) * 3;
  prop.position.set(Math.cos(angle) * radius, yOff, Math.sin(angle) * radius - 2);
  prop.userData = {
    origPos: prop.position.clone(),
    rotSpeed: 0.2 + Math.random() * 0.5,
    floatSpeed: 0.3 + Math.random() * 0.4,
    floatAmp: 0.15 + Math.random() * 0.2,
    phase: Math.random() * Math.PI * 2
  };
  propsGroup.add(prop);
  propData.push(prop);
}
scene.add(propsGroup);

// ==================== SPARKLE PARTICLES ====================
const sparkCount = isMobile ? 60 : 150;
const sparkGeo = new THREE.BufferGeometry();
const sparkPos = new Float32Array(sparkCount * 3);
const sparkVel = [];
for (let i = 0; i < sparkCount; i++) {
  const a = Math.random() * Math.PI * 2, r = 3 + Math.random() * 5;
  sparkPos[i * 3] = Math.cos(a) * r;
  sparkPos[i * 3 + 1] = (Math.random() - 0.5) * 5;
  sparkPos[i * 3 + 2] = Math.sin(a) * r - 2;
  sparkVel.push({ x: (Math.random() - 0.5) * 0.01, y: (Math.random() - 0.5) * 0.01, z: (Math.random() - 0.5) * 0.01 });
}
sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
const sparkles = new THREE.Points(sparkGeo, new THREE.PointsMaterial({
  color: ACCENT, size: isMobile ? 0.04 : 0.03,
  transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending
}));
scene.add(sparkles);

// ==================== SCROLL-DRIVEN ANIMATION ====================
const heroOverlay = document.getElementById('hero-overlay');
const mainContent = document.getElementById('main-content');
const scrollSpacer = document.getElementById('scroll-spacer');
const progressBar = document.getElementById('scroll-progress');

function onScroll() {
  const scrollY = window.pageYOffset;
  const maxScroll = scrollSpacer.offsetHeight - window.innerHeight;
  const progress = Math.min(scrollY / maxScroll, 1);

  // Scroll progress bar (full page)
  const totalH = document.documentElement.scrollHeight - window.innerHeight;
  progressBar.style.width = (scrollY / totalH * 100) + '%';

  // Hero overlay fade (first 20% of scroll)
  const overlayFade = 1 - Math.min(progress * 5, 1);
  heroOverlay.style.opacity = overlayFade;
  if (overlayFade <= 0) heroOverlay.style.pointerEvents = 'none';

  if (progress < 1) {
    // STAGE 1 (0–50%): Laptop lid opens
    const openProgress = Math.min(progress / 0.5, 1);
    const easedOpen = openProgress * openProgress * (3 - 2 * openProgress); // smoothstep
    lidGroup.rotation.x = Math.PI / 2 - easedOpen * (Math.PI / 2 + 0.15);
    screenMat.emissiveIntensity = 0.08 + easedOpen * 0.25;
    screenLight.intensity = easedOpen * 2;

    // STAGE 2 (50–85%): Camera flies into screen
    const stage2 = Math.max((progress - 0.5) / 0.35, 0);
    const easedS2 = stage2 * stage2 * (3 - 2 * stage2);
    camera.position.z = 10 - easedS2 * 9.5;
    camera.position.y = 3 - easedS2 * 1.5;
    camera.lookAt(0, 1.5 - easedS2 * 0.5, 0);

    // Props drift outward and fade
    for (const prop of propData) {
      const d = prop.userData;
      const drift = easedS2 * 4;
      const dir = d.origPos.clone().normalize();
      prop.position.copy(d.origPos).addScaledVector(dir, drift);
      prop.traverse(c => { if (c.material) c.material.opacity = Math.max(0, 0.85 - easedS2) });
    }

    // STAGE 3 (85–100%): Fade out 3D scene
    const fade = Math.max((progress - 0.85) / 0.15, 0);
    renderer.domElement.style.opacity = 1 - fade;

    // Portfolio not visible yet
    mainContent.classList.remove('visible');

    // Notify particles.js to hide
    window.dispatchEvent(new CustomEvent('scene-state', { detail: { visible: false } }));
  } else {
    // 3D scene fully faded, show portfolio
    renderer.domElement.style.opacity = 0;
    mainContent.classList.add('visible');

    // Notify particles.js to show
    window.dispatchEvent(new CustomEvent('scene-state', { detail: { visible: true, scrollY } }));
  }
}

window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// ==================== ANIMATION LOOP ====================
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();

  if (!prefersReducedMotion) {
    // Screen pulse
    if (screenMat) screenMat.emissiveIntensity = Math.max(screenMat.emissiveIntensity, 0.08) + Math.sin(t * 1.5) * 0.03;

    // Props float & rotate
    propData.forEach(prop => {
      const d = prop.userData;
      prop.position.y = d.origPos.y + Math.sin(t * d.floatSpeed + d.phase) * d.floatAmp;
      prop.rotation.y += d.rotSpeed * 0.005;
    });

    // Sparkles drift
    const spA = sparkGeo.attributes.position.array;
    for (let i = 0; i < sparkCount; i++) {
      spA[i * 3] += sparkVel[i].x + Math.sin(t + i) * 0.002;
      spA[i * 3 + 1] += sparkVel[i].y + Math.cos(t * 0.7 + i) * 0.002;
      spA[i * 3 + 2] += sparkVel[i].z;
    }
    sparkGeo.attributes.position.needsUpdate = true;

    // Subtle camera mouse follow
    camera.position.x += (((mouseX / window.innerWidth - 0.5) * 0.3) - camera.position.x) * 0.02;

    // Lights drift
    pLight1.position.x = 3 + Math.sin(t * 0.5) * 2;
    pLight1.position.y = 3 + Math.cos(t * 0.3) * 1;
  }

  renderer.render(scene, camera);
}

// ==================== RESIZE ====================
function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
window.addEventListener('resize', onResize);

// ==================== REDUCED MOTION FALLBACK ====================
if (prefersReducedMotion) {
  document.getElementById('scroll-spacer').style.height = '10vh';
  mainContent.classList.add('visible');
  heroOverlay.style.display = 'none';
  renderer.domElement.style.opacity = 0;
}

// Start the loop
animate();
