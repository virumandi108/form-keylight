// Stage background. Add <script src="background.js"></script> before </body>.
// stage.setFeet(x, y)  stage.ripple()  stage.fail()  stage.success()
(() => {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none';
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let w, h, feet, tint = null, tintUntil = 0, rippleAt = -1e9;
  let px = 0, py = 0, mx = 0, my = 0, confetti = [];
  const dots = Array.from({ length: 35 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random() * 2 + 0.5 }));

  function resize() {
    const r = Math.min(devicePixelRatio, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = w * r; canvas.height = h * r;
    ctx.setTransform(r, 0, 0, r, 0, 0);
    feet = { x: w * 0.3, y: h - 40 };
    if (still) requestAnimationFrame(draw);
  }

  // Soft light, optionally squashed into a floor pool
  function glow(x, y, radius, rgb, alpha, flat = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, flat);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    g.addColorStop(0, `rgba(${rgb},${alpha})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.restore();
  }

  function draw(now) {
    mx += (px - mx) * 0.05;
    my += (py - my) * 0.05;
    const horizon = feet.y - h * 0.2;
    const light = now < tintUntil ? tint : '170,190,255';

    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#1b2470');
    sky.addColorStop(Math.max(0, Math.min(1, horizon / h)), '#4f5fe0');
    sky.addColorStop(1, '#222c85');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    glow(w * 0.68 + mx, h * 0.48 + my, Math.min(w, h) * 0.65, light, 0.35);

    // Spotlight beam and the pool under the feet
    const beam = ctx.createLinearGradient(0, 0, 0, feet.y);
    beam.addColorStop(0, `rgba(${light},0.2)`);
    beam.addColorStop(1, `rgba(${light},0)`);
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(feet.x - 30, 0);
    ctx.lineTo(feet.x + 30, 0);
    ctx.lineTo(feet.x + 170, feet.y);
    ctx.lineTo(feet.x - 170, feet.y);
    ctx.fill();

    // Perspective grid
    ctx.strokeStyle = 'rgba(190,205,255,0.13)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = -14; i <= 14; i++) {
      ctx.moveTo(w / 2 + i * 14 + mx, horizon);
      ctx.lineTo(w / 2 + i * w * 0.16 + mx, h);
    }
    for (let i = 1; i <= 9; i++) {
      const y = horizon + (h - horizon) * (i / 9) ** 2;
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    glow(feet.x, feet.y, 190, light, 0.45, 0.2);
    glow(feet.x, feet.y, 75, '5,8,35', 0.65, 0.18); // contact shadow

    const t = (now - rippleAt) / 900;
    if (t >= 0 && t < 1) {
      ctx.strokeStyle = `rgba(220,230,255,${1 - t})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(feet.x, feet.y, t * w * 0.5, t * w * 0.09, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (const d of dots) {
      const y = ((d.y - (still ? 0 : now * 0.000006 * d.s)) % 1 + 1) % 1;
      ctx.fillRect(d.x * w + mx * d.s, y * h + my * d.s, d.s, d.s);
    }

    confetti = confetti.filter(c => c.y < h);
    for (const c of confetti) {
      c.x += c.vx; c.y += c.vy; c.vy += 0.25;
      ctx.fillStyle = c.color;
      ctx.fillRect(c.x, c.y, 6, 9);
    }

    if (!still) requestAnimationFrame(draw);
  }

  function flash(rgb) {
    tint = rgb;
    tintUntil = performance.now() + 1000;
    if (still) {
      requestAnimationFrame(draw);
      setTimeout(() => requestAnimationFrame(draw), 1050);
    }
  }

  window.stage = {
    setFeet(x, y) { feet = { x, y }; if (still) requestAnimationFrame(draw); },
    ripple() { if (!still) rippleAt = performance.now(); },
    fail() { flash('255,80,100'); },
    success() {
      flash('70,230,150');
      if (still) return;
      const colors = ['#ffffff', '#5ee6a0', '#ffd45e', '#9fb4ff'];
      confetti = Array.from({ length: 90 }, (_, i) => ({
        x: w / 2, y: h * 0.45, color: colors[i % 4],
        vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 11 - 2,
      }));
    },
  };

  addEventListener('resize', resize);
  addEventListener('pointermove', e => {
    if (still) return;
    px = (e.clientX / w - 0.5) * 20;
    py = (e.clientY / h - 0.5) * 20;
  });
  resize();
  if (!still) requestAnimationFrame(draw);
})();
