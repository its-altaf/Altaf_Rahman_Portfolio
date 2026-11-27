/* ==========================================
   UI INTERACTIONS & CONTENT POPULATION
   ==========================================
   Handles everything that runs after the portfolio
   content fades in:
   - Intersection Observer (scroll-triggered animations)
   - Skills grid population
   - Counter animations (count-up with easing)
   - Bar chart building (SVG, animated bars)
   - Ring/donut chart building (stroke-dashoffset)
   - Card tilt on hover (perspective transform)
   - Panel glow follow (cursor-tracking glow)
   ========================================== */

// ==================== INTERSECTION OBSERVERS ====================
function setupObservers() {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) e.target.classList.add('visible');
      else e.target.classList.remove('visible');
    });
  }, { threshold: 0.15 });

  document.querySelectorAll(
    '[data-anim],.panel,.section-label,.section-title,.project-card,.timeline-item'
  ).forEach(el => obs.observe(el));
}

// ==================== SKILLS GRID ====================
function populateSkills() {
  const skills = [
    'Python', 'JavaScript', 'SQL', 'HTML/CSS',
    'PyTorch', 'TensorFlow', 'Keras', 'Scikit-learn',
    'LangChain', 'LangGraph', 'RAG', 'ChromaDB', 'FAISS', 'Pinecone',
    'Flask', 'FastAPI', 'Gradio', 'Streamlit',
    'Docker', 'OpenCV', 'YOLO', 'Pandas', 'NumPy', 'Git',
    'OpenAI API', 'Gemini', 'Groq', 'Ollama',
    'PostgreSQL', 'Hugging Face'
  ];

  const grid = document.getElementById('skills-grid');
  skills.forEach((s, i) => {
    const tag = document.createElement('span');
    tag.className = 'skill-tag';
    tag.textContent = s;
    tag.style.transitionDelay = (i * 30) + 'ms';
    grid.appendChild(tag);
  });

  // Observe each tag for staggered fade-in
  const tObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) e.target.classList.add('visible');
      else e.target.classList.remove('visible');
    });
  }, { threshold: 0.1 });
  grid.querySelectorAll('.skill-tag').forEach(t => tObs.observe(t));
}

// ==================== COUNTER ANIMATION ====================
function setupCounters() {
  const counters = document.querySelectorAll('.counter-num');
  const cObs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const target = parseInt(el.dataset.count);
        const suffix = el.dataset.suffix || '';
        const start = performance.now();

        function tick(now) {
          const p = Math.min((now - start) / 1500, 1);
          const eased = 1 - Math.pow(1 - p, 3); // cubic ease-out
          el.textContent = Math.round(eased * target) + suffix;
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      } else {
        entry.target.textContent = '0';
      }
    });
  }, { threshold: 0.3 });
  counters.forEach(c => cObs.observe(c));
}

// ==================== BAR CHARTS ====================
function buildBarChart(id, data, svgH) {
  const svg = document.getElementById(id);
  if (!svg) return;

  const w = 400, chartH = svgH - 60;
  const barW = Math.min(30, (w - 60) / data.length - 8);
  const maxVal = Math.max(...data.map(d => d.value));

  let s = `<defs><linearGradient id="bg${id}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#00ff87"/>
    <stop offset="100%" stop-color="#10b981"/>
  </linearGradient></defs>`;

  data.forEach((d, i) => {
    const barH = (d.value / maxVal) * (chartH - 20);
    const x = 50 + i * ((w - 70) / data.length) + ((w - 70) / data.length - barW) / 2;
    const y = chartH - barH + 10;

    // Bar (starts at zero height, animates up)
    s += `<rect class="chart-bar" x="${x}" y="${chartH + 10}" width="${barW}" height="0" rx="3"
      fill="url(#bg${id})" data-target-y="${y}" data-target-h="${barH}"
      style="transition:all 1s cubic-bezier(0.16,1,0.3,1)">
      <title>${d.label.replace('\n', ' ')}: ${d.value}</title></rect>`;

    // Value label above bar
    s += `<text x="${x + barW / 2}" y="${y - 6}" text-anchor="middle" font-size="11"
      font-weight="600" fill="#00ff87" class="chart-val" style="opacity:0;transition:opacity 0.6s">${d.value}</text>`;

    // X-axis label (supports line breaks)
    d.label.split('\n').forEach((line, li) => {
      s += `<text x="${x + barW / 2}" y="${chartH + 25 + li * 13}" text-anchor="middle"
        font-size="9" fill="#94a3b8">${line}</text>`;
    });
  });

  svg.innerHTML = s;

  // Observe: animate bars in/out on scroll
  const cObs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const bars = entry.target.querySelectorAll('.chart-bar');
      const vals = entry.target.querySelectorAll('.chart-val');
      if (entry.isIntersecting) {
        bars.forEach((b, i) => setTimeout(() => {
          b.setAttribute('y', b.dataset.targetY);
          b.setAttribute('height', b.dataset.targetH);
        }, i * 100));
        vals.forEach((v, i) => setTimeout(() => v.style.opacity = '1', i * 100 + 600));
      } else {
        bars.forEach(b => { b.setAttribute('y', chartH + 10); b.setAttribute('height', '0') });
        vals.forEach(v => v.style.opacity = '0');
      }
    });
  }, { threshold: 0.2 });
  cObs.observe(svg);
}

// ==================== RING / DONUT CHARTS ====================
function buildRings() {
  const container = document.getElementById('ring-container');
  const ringData = [
    { label: 'Gen AI Engineering', value: 16, max: 16, color: '#00ff87' },
    { label: 'Machine Learning', value: 6, max: 6, color: '#10b981' }
  ];

  ringData.forEach(d => {
    const r = 52;
    const circ = 2 * Math.PI * r;
    const offset = circ * (1 - d.value / d.max);
    const div = document.createElement('div');
    div.style.textAlign = 'center';
    div.innerHTML = `
      <svg class="ring-svg" viewBox="0 0 140 140">
        <circle cx="70" cy="70" r="${r}" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="10"/>
        <circle class="ring-progress" cx="70" cy="70" r="${r}" fill="none" stroke="${d.color}"
          stroke-width="10" stroke-linecap="round"
          stroke-dasharray="${circ}" stroke-dashoffset="${circ}"
          transform="rotate(-90 70 70)" data-target="${offset}"
          style="transition:stroke-dashoffset 1.5s cubic-bezier(0.16,1,0.3,1)"/>
        <text x="70" y="65" text-anchor="middle" fill="#fff" font-size="20" font-weight="700"
          font-family="JetBrains Mono,monospace">${d.value}/${d.max}</text>
        <text x="70" y="82" text-anchor="middle" fill="#94a3b8" font-size="10">courses</text>
      </svg>
      <div style="font-size:0.8rem;color:#6ee7b7;margin-top:0.3rem;max-width:120px">${d.label}</div>`;
    container.appendChild(div);
  });

  // Observe: animate rings on scroll
  const rObs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const rings = entry.target.querySelectorAll('.ring-progress');
      if (entry.isIntersecting) {
        rings.forEach(ring => setTimeout(() => ring.style.strokeDashoffset = ring.dataset.target, 200));
      } else {
        const c2 = 2 * Math.PI * 52;
        rings.forEach(ring => ring.style.strokeDashoffset = c2);
      }
    });
  }, { threshold: 0.3 });
  rObs.observe(container);
}

// ==================== CARD TILT (HOVER) ====================
function setupCardTilt() {
  document.querySelectorAll('.project-card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `translateY(-4px) perspective(600px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`;
    });
    card.addEventListener('mouseleave', () => { card.style.transform = '' });
  });
}

// ==================== PANEL GLOW FOLLOW ====================
function setupPanelGlow() {
  document.querySelectorAll('.panel').forEach(panel => {
    const glow = panel.querySelector('.panel-glow');
    if (!glow) return;
    panel.addEventListener('mousemove', e => {
      const rect = panel.getBoundingClientRect();
      glow.style.left = (e.clientX - rect.left - 150) + 'px';
      glow.style.top = (e.clientY - rect.top - 150) + 'px';
    });
  });
}

// ==================== BUILD ALL CHARTS ====================
function buildCharts() {
  buildBarChart('chart-projects', [
    { label: 'Multi-Agent\nPlatform', value: 1 },
    { label: 'RAG\nChatbot', value: 1 },
    { label: 'QA Bot', value: 1 },
    { label: 'Research\nTool', value: 1 }
  ], 220);

  buildBarChart('chart-tools', [
    { label: 'Flask', value: 4 },
    { label: 'ChromaDB', value: 3 },
    { label: 'Docker', value: 3 },
    { label: 'Gemini', value: 3 },
    { label: 'Groq', value: 3 },
    { label: 'LangChain', value: 2 },
    { label: 'FAISS', value: 1 },
    { label: 'Gradio', value: 1 }
  ], 280);

  buildRings();
}

// ==================== INITIALIZE ====================
function initUI() {
  populateSkills();
  setupCounters();
  buildCharts();
  setupObservers();
  setupCardTilt();
  setupPanelGlow();
}

// Wait for fonts, then init
if (document.fonts) {
  document.fonts.ready.then(initUI);
} else {
  window.addEventListener('load', initUI);
}
