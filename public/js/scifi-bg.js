/**
 * Interstellar Star-Map & Quantum Nebula ambient background renderer.
 * Zero-dependency HTML5 Canvas with DPR cap, visibility pause,
 * pointer parallax, and prefers-reduced-motion single-frame fallback.
 */
export function initSciFiBackground(canvas) {
  if (!canvas || typeof canvas.getContext !== 'function') return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const prefersReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = 0;
  let running = true;
  let startTime = performance.now();

  const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };

  let stars = [];
  let nodes = [];
  let meteors = [];
  let nextMeteorAt = performance.now() + 1800;

  const STAR_COLORS = ['#f8fafc', '#bae6fd', '#7dd3fc', '#e9d5ff', '#fde68a'];

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    seedScene();
    if (prefersReduced) {
      renderFrame(performance.now());
    }
  }

  function seedScene() {
    const isMobile = width < 768;
    const starCount = isMobile ? 120 : Math.min(240, Math.max(180, Math.round((width * height) / 5200)));
    stars = Array.from({ length: starCount }, () => {
      const layer = Math.random() < 0.55 ? 0 : Math.random() < 0.78 ? 1 : 2;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        layer,
        r: layer === 0 ? rand(0.55, 1.05) : layer === 1 ? rand(0.95, 1.65) : rand(1.4, 2.2),
        baseAlpha: layer === 0 ? rand(0.28, 0.58) : layer === 1 ? rand(0.45, 0.8) : rand(0.65, 0.96),
        twinkleSpeed: rand(0.6, 2.1),
        twinklePhase: rand(0, Math.PI * 2),
        driftX: (layer + 1) * rand(0.015, 0.045),
        driftY: (layer + 1) * rand(0.005, 0.02),
        color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)]
      };
    });

    const nodeCount = isMobile ? 16 : 28;
    nodes = Array.from({ length: nodeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height * 0.86,
      vx: rand(-0.14, 0.14),
      vy: rand(-0.09, 0.09),
      r: rand(1.6, 3.0),
      hue: Math.random() < 0.65 ? 'cyan' : Math.random() < 0.75 ? 'violet' : 'amber',
      pulsePhase: rand(0, Math.PI * 2)
    }));

    meteors = [];
  }

  function spawnMeteor(now) {
    const startX = rand(width * 0.12, width * 0.96);
    const startY = rand(-40, height * 0.32);
    const angle = rand(Math.PI * 0.72, Math.PI * 0.84);
    const speed = rand(6.5, 10.5);
    meteors.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      len: rand(95, 170),
      life: 1,
      decay: rand(0.014, 0.022),
      color: Math.random() < 0.7 ? 'rgba(125, 211, 252,' : 'rgba(233, 213, 255,'
    });
    nextMeteorAt = now + rand(2800, 6200);
  }

  function drawPlasmaClouds(t) {
    const clouds = [
      {
        x: width * 0.16 + Math.sin(t * 0.18) * 38,
        y: height * 0.22 + Math.cos(t * 0.14) * 26,
        r: Math.max(width, height) * 0.44,
        stops: [
          [0, 'rgba(14, 165, 233, 0.34)'],
          [0.42, 'rgba(30, 64, 175, 0.18)'],
          [1, 'rgba(2, 4, 13, 0)']
        ]
      },
      {
        x: width * 0.8 + Math.cos(t * 0.15) * 34,
        y: height * 0.28 + Math.sin(t * 0.16) * 28,
        r: Math.max(width, height) * 0.48,
        stops: [
          [0, 'rgba(168, 85, 247, 0.36)'],
          [0.45, 'rgba(88, 28, 135, 0.2)'],
          [1, 'rgba(2, 4, 13, 0)']
        ]
      },
      {
        x: width * 0.54 + Math.sin(t * 0.11) * 44,
        y: height * 0.86,
        r: Math.max(width, height) * 0.38,
        stops: [
          [0, 'rgba(245, 158, 11, 0.2)'],
          [0.48, 'rgba(56, 189, 248, 0.16)'],
          [1, 'rgba(2, 4, 13, 0)']
        ]
      }
    ];

    for (const c of clouds) {
      const grad = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.r);
      for (const [stop, color] of c.stops) {
        grad.addColorStop(stop, color);
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }
  }

  function drawAstrolabe(t) {
    const isMobile = width < 768;
    const cx = (isMobile ? width * 0.78 : width * 0.81) + mouse.x * -16;
    const cy = (isMobile ? height * 0.24 : height * 0.32) + mouse.y * -14;
    const baseR = isMobile ? Math.min(width, height) * 0.44 : Math.min(width, height) * 0.42;

    ctx.save();
    ctx.translate(cx, cy);

    // Accretion core luminous glow
    const core = ctx.createRadialGradient(0, 0, 2, 0, 0, baseR * 0.72);
    core.addColorStop(0, 'rgba(240, 249, 255, 0.52)');
    core.addColorStop(0.16, 'rgba(56, 189, 248, 0.36)');
    core.addColorStop(0.45, 'rgba(168, 85, 247, 0.2)');
    core.addColorStop(1, 'rgba(2, 4, 13, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.72, 0, Math.PI * 2);
    ctx.fill();

    // Tilted accretion disk ellipse
    ctx.save();
    ctx.rotate(-0.28 + Math.sin(t * 0.1) * 0.03);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.52)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, baseR * 0.82, baseR * 0.21, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.38)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, baseR * 0.65, baseR * 0.15, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Outer dashed ring (slow clockwise)
    ctx.save();
    ctx.rotate(t * 0.045);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.44)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([6, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, baseR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Degree tick marks around outer ring
    const ticks = 48;
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.38)';
    for (let i = 0; i < ticks; i++) {
      const a = (i / ticks) * Math.PI * 2;
      const major = i % 6 === 0;
      const r1 = baseR - (major ? 12 : 6);
      const r2 = baseR + (major ? 5 : 0);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.stroke();
    }
    ctx.restore();

    // Middle counter-rotating partial arcs
    ctx.save();
    ctx.rotate(-t * 0.08);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.56)';
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.72, 0.2, 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.72, 3.3, 5.0);
    ctx.stroke();

    // Orbiting telemetry node on middle ring
    const nodeAngle = 0.2;
    const nx = Math.cos(nodeAngle) * baseR * 0.72;
    const ny = Math.sin(nodeAngle) * baseR * 0.72;
    ctx.fillStyle = 'rgba(243, 232, 255, 0.98)';
    ctx.beginPath();
    ctx.arc(nx, ny, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Inner radar sweep sector
    ctx.save();
    ctx.rotate(t * 0.32);
    const sweepGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, baseR * 0.58);
    sweepGrad.addColorStop(0, 'rgba(56, 189, 248, 0.32)');
    sweepGrad.addColorStop(1, 'rgba(56, 189, 248, 0.0)');
    ctx.fillStyle = sweepGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, baseR * 0.58, 0, 0.68);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Inner crisp ring
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.44, 0, Math.PI * 2);
    ctx.stroke();

    // Central star dot
    ctx.fillStyle = 'rgba(240, 249, 255, 0.96)';
    ctx.beginPath();
    ctx.arc(0, 0, 4.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawStars(t) {
    for (const s of stars) {
      if (!prefersReduced) {
        s.x += s.driftX;
        s.y += s.driftY;
        if (s.x > width + 4) s.x = -4;
        if (s.y > height + 4) s.y = -4;
      }

      const parallax = (s.layer + 1) * 9;
      const px = s.x + mouse.x * -parallax;
      const py = s.y + mouse.y * -parallax;
      const twinkle = 0.68 + 0.32 * Math.sin(t * s.twinkleSpeed + s.twinklePhase);
      ctx.globalAlpha = Math.max(0.08, Math.min(1, s.baseAlpha * twinkle));
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(px, py, s.r, 0, Math.PI * 2);
      ctx.fill();

      // Tiny cross diffraction flare on brightest foreground stars
      if (s.layer === 2 && s.r > 1.8 && twinkle > 0.86) {
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 0.6;
        ctx.globalAlpha *= 0.55;
        ctx.beginPath();
        ctx.moveTo(px - 6, py);
        ctx.lineTo(px + 6, py);
        ctx.moveTo(px, py - 6);
        ctx.lineTo(px, py + 6);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawConstellations(t) {
    const maxDist = width < 768 ? 130 : 195;
    const parallax = 14;

    for (const n of nodes) {
      if (!prefersReduced) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < -20) n.x = width + 20;
        if (n.x > width + 20) n.x = -20;
        if (n.y < -20) n.y = height * 0.88;
        if (n.y > height * 0.88 + 20) n.y = -20;
      }
    }

    // Filaments
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      const ax = a.x + mouse.x * -parallax;
      const ay = a.y + mouse.y * -parallax;

      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const bx = b.x + mouse.x * -parallax;
        const by = b.y + mouse.y * -parallax;
        const dx = ax - bx;
        const dy = ay - by;
        const dist = Math.hypot(dx, dy);
        if (dist > maxDist) continue;

        const alpha = (1 - dist / maxDist) * 0.42;
        ctx.strokeStyle =
          a.hue === 'violet' || b.hue === 'violet'
            ? `rgba(192, 132, 252, ${alpha.toFixed(3)})`
            : `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }
    }

    // Waypoint halos
    for (const n of nodes) {
      const px = n.x + mouse.x * -parallax;
      const py = n.y + mouse.y * -parallax;
      const pulse = 0.65 + 0.35 * Math.sin(t * 1.4 + n.pulsePhase);
      const color =
        n.hue === 'violet'
          ? '192, 132, 252'
          : n.hue === 'amber'
          ? '251, 191, 36'
          : '125, 211, 252';

      ctx.strokeStyle = `rgba(${color}, ${(0.28 * pulse).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(px, py, n.r + 3.5 * pulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = `rgba(${color}, ${(0.78 * pulse).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, n.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMeteors(now) {
    if (!prefersReduced && now >= nextMeteorAt && meteors.length < 2) {
      spawnMeteor(now);
    }

    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.x += m.vx;
      m.y += m.vy;
      m.life -= m.decay;
      if (m.life <= 0) {
        meteors.splice(i, 1);
        continue;
      }

      const norm = Math.hypot(m.vx, m.vy) || 1;
      const tailX = m.x - (m.vx / norm) * m.len;
      const tailY = m.y - (m.vy / norm) * m.len;

      const grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
      grad.addColorStop(0, `${m.color} ${(0.95 * m.life).toFixed(3)})`);
      grad.addColorStop(0.25, `${m.color} ${(0.45 * m.life).toFixed(3)})`);
      grad.addColorStop(1, `${m.color} 0)`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 255, 255, ${(0.9 * m.life).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function renderFrame(now) {
    const t = (now - startTime) * 0.001;
    mouse.x += (mouse.targetX - mouse.x) * 0.05;
    mouse.y += (mouse.targetY - mouse.y) * 0.05;

    ctx.clearRect(0, 0, width, height);

    drawPlasmaClouds(t);
    drawAstrolabe(t);
    drawStars(t);
    drawConstellations(t);
    drawMeteors(now);

    if (running && !prefersReduced) {
      rafId = window.requestAnimationFrame(renderFrame);
    }
  }

  function onPointerMove(e) {
    if (e.pointerType === 'touch') return;
    mouse.targetX = (e.clientX / Math.max(1, width) - 0.5) * 1.4;
    mouse.targetY = (e.clientY / Math.max(1, height) - 0.5) * 1.4;
  }

  function onVisibilityChange() {
    if (document.hidden) {
      running = false;
      if (rafId) window.cancelAnimationFrame(rafId);
    } else if (!prefersReduced) {
      running = true;
      rafId = window.requestAnimationFrame(renderFrame);
    }
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);

  resize();
  if (!prefersReduced) {
    rafId = window.requestAnimationFrame(renderFrame);
  }
}
