/* ==========================================
   PARTICLE MORPH SYSTEM + SHAPE JOURNEY
   ==========================================
   Creates a 2D canvas particle system that:
   - Samples points from shapes drawn on an offscreen canvas
   - Morphs between 5 shapes as user scrolls through sections
   - Pixel-scatter hover: particles flee cursor, snap back
   - Shows a "shape journey" label for each active shape

   Shapes (mapped to portfolio sections):
   1. Laptop     → "AI Engine"       (hero section)
   2. Brackets   → "Built to Ship"   (about section)
   3. Database   → "Data Layer"      (work section)
   4. Neural Net → "Deep Learning"   (proof section)
   5. Rocket     → "What's Next"     (contact section)
   ========================================== */

(function () {
  const particleCanvas = document.getElementById('particle-canvas');
  const pCtx = particleCanvas.getContext('2d');
  particleCanvas.width = window.innerWidth;
  particleCanvas.height = window.innerHeight;

  const PARTICLE_COUNT = window.innerWidth < 768 ? 1200 : 2200;
  const particles = [];
  const shapePoints = [];
  const shapeLabels = ['AI Engine', 'Built to Ship', 'Data Layer', 'Deep Learning', 'What’s Next'];

  // ---- Shape label element ----
  const shapeLabelEl = document.getElementById('shape-label');
  let currentLabelIdx = -1;

  function showShapeLabel(idx) {
    if (idx === currentLabelIdx) return;
    currentLabelIdx = idx;
    shapeLabelEl.classList.remove('visible');
    shapeLabelEl.classList.add('hidden');
    setTimeout(() => {
      shapeLabelEl.textContent = shapeLabels[idx] || '';
      shapeLabelEl.classList.remove('hidden');
      shapeLabelEl.classList.add('visible');
    }, 300);
  }

  function hideShapeLabel() {
    if (currentLabelIdx === -1) return;
    currentLabelIdx = -1;
    shapeLabelEl.classList.remove('visible');
    shapeLabelEl.classList.add('hidden');
  }

  // ---- Generate point clouds from shapes ----
  function generateShapePoints(shapeType) {
    const off = document.createElement('canvas');
    const w = 300, h = 200;
    off.width = w; off.height = h;
    const ctx = off.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    switch (shapeType) {
      case 'laptop':
        // Open laptop silhouette
        ctx.fillRect(w * 0.2, h * 0.55, w * 0.6, h * 0.08); // base
        ctx.save();
        ctx.translate(w * 0.2, h * 0.55);
        ctx.rotate(-0.3);
        ctx.fillRect(0, -h * 0.45, w * 0.6, h * 0.45); // screen
        ctx.restore();
        break;

      case 'brackets':
        ctx.font = 'bold 120px JetBrains Mono,monospace';
        ctx.fillText('{ }', w / 2, h / 2);
        break;

      case 'database':
        ctx.beginPath(); ctx.ellipse(w / 2, h * 0.3, 60, 25, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(w / 2 - 60, h * 0.3, 120, h * 0.4);
        ctx.beginPath(); ctx.ellipse(w / 2, h * 0.7, 60, 25, 0, 0, Math.PI * 2); ctx.fill();
        break;

      case 'neural':
        // Neural network: nodes + edges
        const nodes = [[0.3, 0.2], [0.7, 0.2], [0.2, 0.5], [0.5, 0.5], [0.8, 0.5], [0.3, 0.8], [0.7, 0.8]];
        nodes.forEach(([nx, ny]) => { ctx.beginPath(); ctx.arc(w * nx, h * ny, 14, 0, Math.PI * 2); ctx.fill() });
        ctx.lineWidth = 3; ctx.strokeStyle = '#fff';
        [[0, 2], [0, 3], [1, 3], [1, 4], [2, 5], [3, 5], [3, 6], [4, 6]].forEach(([a, b]) => {
          ctx.beginPath(); ctx.moveTo(w * nodes[a][0], h * nodes[a][1]);
          ctx.lineTo(w * nodes[b][0], h * nodes[b][1]); ctx.stroke();
        });
        break;

      case 'rocket':
        // Rocket body
        ctx.beginPath(); ctx.moveTo(w / 2, h * 0.1);
        ctx.lineTo(w * 0.35, h * 0.75); ctx.lineTo(w * 0.65, h * 0.75);
        ctx.closePath(); ctx.fill();
        // Exhaust
        ctx.fillRect(w * 0.42, h * 0.75, w * 0.16, h * 0.12);
        // Fins
        ctx.beginPath(); ctx.moveTo(w * 0.35, h * 0.6);
        ctx.lineTo(w * 0.25, h * 0.78); ctx.lineTo(w * 0.35, h * 0.75); ctx.fill();
        ctx.beginPath(); ctx.moveTo(w * 0.65, h * 0.6);
        ctx.lineTo(w * 0.75, h * 0.78); ctx.lineTo(w * 0.65, h * 0.75); ctx.fill();
        break;
    }

    // Sample white pixels → point cloud
    const imgData = ctx.getImageData(0, 0, w, h).data;
    const pts = [];
    const step = 2;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        if (imgData[(y * w + x) * 4 + 3] > 128) {
          pts.push({ x: (x / w - 0.5) * 2, y: -(y / h - 0.5) * 2 });
        }
      }
    }
    return pts;
  }

  // Build all 5 shape point-clouds
  ['laptop', 'brackets', 'database', 'neural', 'rocket'].forEach(s => shapePoints.push(generateShapePoints(s)));

  // ---- Initialize particles at first shape ----
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const sp = shapePoints[0];
    const pt = sp[i % sp.length];
    const scale = Math.min(window.innerWidth, window.innerHeight) * 0.3;
    particles.push({
      x: window.innerWidth / 2 + (pt ? pt.x * scale : (Math.random() - 0.5) * 400),
      y: window.innerHeight / 2 + (pt ? pt.y * scale : (Math.random() - 0.5) * 400),
      tx: 0, ty: 0,
      size: 1 + Math.random() * 1.5,
      alpha: 0.4 + Math.random() * 0.5,
      vx: 0, vy: 0
    });
  }

  let currentShape = 0;
  let particlesVisible = false;

  // ---- Set target positions for a shape ----
  function setParticleTargets(idx) {
    const sp = shapePoints[idx];
    if (!sp || !sp.length) return;
    const scale = Math.min(window.innerWidth, window.innerHeight) * 0.28;
    const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
    for (let i = 0; i < particles.length; i++) {
      const pt = sp[i % sp.length];
      particles[i].tx = cx + pt.x * scale + (Math.random() - 0.5) * 3;
      particles[i].ty = cy + pt.y * scale + (Math.random() - 0.5) * 3;
    }
  }

  // ---- Render loop (called from scene.js via animation frame) ----
  function updateParticles() {
    pCtx.clearRect(0, 0, particleCanvas.width, particleCanvas.height);
    if (!particlesVisible) return;

    // Get mouse from scene.js shared state
    const mx = window._mouseX || 0;
    const my = window._mouseY || 0;

    for (const p of particles) {
      // Spring toward target
      const dx = p.tx - p.x, dy = p.ty - p.y;
      p.vx += dx * 0.04; p.vy += dy * 0.04;
      p.vx *= 0.88; p.vy *= 0.88;

      // Pixel-scatter: flee cursor within 120px
      const distX = mx - p.x, distY = my - p.y;
      const dist = Math.sqrt(distX * distX + distY * distY);
      if (dist < 120 && dist > 0) {
        const force = (120 - dist) / 120 * 3;
        p.vx -= (distX / dist) * force;
        p.vy -= (distY / dist) * force;
      }

      p.x += p.vx;
      p.y += p.vy;

      pCtx.beginPath();
      pCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      pCtx.fillStyle = `rgba(0,255,135,${p.alpha * 0.7})`;
      pCtx.fill();
    }
  }

  // ---- Listen for scene state from scene.js ----
  window.addEventListener('scene-state', e => {
    const { visible, scrollY: sy } = e.detail;
    if (visible) {
      particlesVisible = true;
      particleCanvas.style.opacity = 0.8;

      // Determine which section is active
      const scrollSpacer = document.getElementById('scroll-spacer');
      const maxScroll = scrollSpacer.offsetHeight - window.innerHeight;
      const sections = ['hero-section', 'about', 'work', 'proof', 'contact'];
      const contentScroll = sy - maxScroll;
      let newShape = 0;
      for (let i = 0; i < sections.length; i++) {
        const el = document.getElementById(sections[i]);
        if (el && contentScroll > el.offsetTop - window.innerHeight * 0.5) newShape = i;
      }
      if (newShape !== currentShape) {
        currentShape = newShape;
        setParticleTargets(newShape);
      }
      showShapeLabel(newShape);
    } else {
      particlesVisible = false;
      particleCanvas.style.opacity = 0;
      hideShapeLabel();
    }
  });

  // ---- Expose mouse position for particle scatter ----
  document.addEventListener('mousemove', e => {
    window._mouseX = e.clientX;
    window._mouseY = e.clientY;
  });

  // ---- Resize ----
  window.addEventListener('resize', () => {
    particleCanvas.width = window.innerWidth;
    particleCanvas.height = window.innerHeight;
    setParticleTargets(currentShape);
  });

  // ---- Init ----
  setParticleTargets(0);

  // ---- Render tick (synced to scene.js's rAF) ----
  function tick() {
    requestAnimationFrame(tick);
    updateParticles();
  }
  tick();
})();
