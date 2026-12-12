// ku-referee-booking/js/snow.js
(function () {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) return;

  const canvas = document.createElement('canvas');
  canvas.id = 'christmas-snow-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    width: '100vw',
    height: '100vh',
    pointerEvents: 'none',
    zIndex: '5',
  });
  document.body.prepend(canvas);

  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let flakes = [];

  function createFlake() {
    const isMobile = window.innerWidth < 640;
    return {
      x: Math.random() * width,
      y: Math.random() * height - height,
      r: isMobile ? 1.5 + Math.random() * 2.5 : 2 + Math.random() * 3.5,
      speedY: 0.6 + Math.random() * 1.2,
      driftX: -0.4 + Math.random() * 0.8,
      swing: Math.random() * Math.PI * 2,
      swingSpeed: 0.01 + Math.random() * 0.02,
      opacity: 0.35 + Math.random() * 0.5,
    };
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const targetCount = width < 640 ? 28 : 55;
    flakes = Array.from({ length: targetCount }, createFlake);
    flakes.forEach((f) => {
      f.y = Math.random() * height;
    });
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);

    for (const f of flakes) {
      f.swing += f.swingSpeed;
      f.y += f.speedY;
      f.x += f.driftX + Math.sin(f.swing) * 0.35;

      if (f.y > height + 10) {
        f.y = -10;
        f.x = Math.random() * width;
      }
      if (f.x > width + 10) f.x = -10;
      if (f.x < -10) f.x = width + 10;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${f.opacity})`;
      ctx.fill();
    }

    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', resize);
  resize();
  draw();
})();