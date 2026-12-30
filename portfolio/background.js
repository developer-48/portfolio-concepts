(function startBackground() {
  const canvas = document.getElementById('flow-background');
  // WebKit can execute deferred scripts before the theme has been applied.
  // Do not feed an empty RGB triplet to CanvasGradient or measure unstyled layers.
  const accent = getComputedStyle(canvas).getPropertyValue('--accent-rgb').trim();
  if (!accent) {
    if (document.readyState !== 'complete') window.addEventListener('load', startBackground, { once: true });
    return;
  }
  const context = canvas.getContext('2d', { alpha: true });
  if (!context) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const control = document.getElementById('motion-toggle');
  const landscape = document.querySelector('.landscape');
  const moveLandscape = createLandscape(landscape);
  let width = 0, height = 0, raf = 0, stamp = 0, painted = 0, scrollFlow = 0;
  let enabled = !motion.matches, onScreen = true;
  const pointer = { x: innerWidth * .64, y: innerHeight * .35 };
  const follower = { ...pointer };
  const position = { x: .64, y: .35, scroll: scrollY };
  const target = { ...position };
  const speed = { x: 0, y: 0, scroll: 0 };

  function updateMotion() {
    landscape.classList.toggle('is-moving', enabled && onScreen && !document.hidden);
  }
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    updateMotion();
    if (onScreen) wake();
  }).observe(landscape);

  function render(time) {
    context.clearRect(0, 0, width, height);
    const t = time * .00013;
    const glow = context.createRadialGradient(follower.x, follower.y, 0, follower.x, follower.y, 350);
    glow.addColorStop(0, `rgba(${accent},.045)`);
    glow.addColorStop(1, `rgba(${accent},0)`);
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);
    for (let line = 0; line < 19; line++) {
      context.beginPath();
      for (let step = 0; step <= 54; step++) {
        const x = step / 54 * (width + 120) - 60;
        const baseline = line / 18 * height;
        const dx = x - follower.x, dy = baseline - follower.y;
        const influence = Math.exp(-(dx * dx + dy * dy) / 115000);
        const y = baseline + Math.sin(x / 230 + line * .19 + t) * 24
          + Math.cos(x / 430 - line * .26 + t * .7) * 37
          + influence * Math.sin((baseline - follower.y) / 150) * 125
          + scrollFlow * Math.sin(x / width * Math.PI) * 25;
        if (!step) context.moveTo(x, y); else context.lineTo(x, y);
      }
      context.strokeStyle = line % 3 === 0 ? `rgba(${accent},.13)` : 'rgba(167,179,192,.085)';
      context.lineWidth = line % 3 === 0 ? .8 : .65;
      context.stroke();
    }
  }

  // Exact critically damped step in seconds. Moving over navigation must
  // preserve the divider's velocity just like moving over the landscape.
  function follow(key, rate, dt) {
    const delta = position[key] - target[key];
    const velocity = speed[key];
    const k = velocity + rate * delta;
    const decay = Math.exp(-rate * dt);
    position[key] = target[key] + (delta + k * dt) * decay;
    speed[key] = (velocity - rate * k * dt) * decay;
    return Math.abs(position[key] - target[key]) + Math.abs(speed[key]) / rate;
  }

  function tick(now) {
    raf = 0;
    if (document.hidden || !enabled) return;
    const dt = stamp ? Math.min(.034, Math.max(0, (now - stamp) / 1000)) : 1 / 90;
    stamp = now;
    const drift = follow('x', 12.5, dt) + follow('y', 12.5, dt) + follow('scroll', 23, dt) / 1000;
    const blend = 1 - Math.exp(-dt * 5);
    follower.x += (pointer.x - follower.x) * blend;
    follower.y += (pointer.y - follower.y) * blend;
    const flow = Math.sin(position.scroll * .0014);
    scrollFlow += (flow - scrollFlow) * blend;
    if (onScreen) moveLandscape(position.x, position.y, position.scroll);
    // Keep the expensive background paint separate from the smooth divider.
    if (now - painted > 32) {
      render(now);
      painted = now;
    }
    const distance = Math.abs(follower.x - pointer.x) + Math.abs(follower.y - pointer.y);
    if (drift > .000025 || distance > .35 || Math.abs(scrollFlow - flow) > .001) {
      raf = requestAnimationFrame(tick);
    } else {
      stamp = 0;
      canvas.dataset.motion = 'idle';
    }
  }

  function wake() {
    if (!raf && enabled && !document.hidden) {
      raf = requestAnimationFrame(tick);
      canvas.dataset.motion = 'running';
    }
  }

  function stop() {
    cancelAnimationFrame(raf);
    raf = stamp = 0;
    canvas.dataset.motion = 'paused';
  }

  function point(event) {
    if (!enabled || !event.isPrimary) return;
    const touch = event.pointerType === 'touch';
    if (touch && (event.target.closest('button,a,nav,dialog') || !event.target.closest('.hero'))) return;
    const bounds = landscape.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    if (touch && (y < 0 || y > 1)) return;
    const compact = innerWidth <= 740;
    target.x = .64 + .34 * Math.tanh((x - (compact ? .52 : .69)) / (compact ? .42 : .43));
    target.y = .35 + .33 * Math.tanh((y - .48) / .54);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    wake();
  }

  function resize() {
    width = innerWidth;
    height = innerHeight;
    const ratio = Math.min(devicePixelRatio, 1.25);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    target.scroll = scrollY;
    render(performance.now());
    wake();
  }

  function setEnabled(value) {
    enabled = value;
    updateMotion();
    control.setAttribute('aria-pressed', String(enabled));
    control.setAttribute('aria-label', enabled ? 'Остановить фоновую анимацию' : 'Включить фоновую анимацию');
    if (enabled) {
      target.scroll = scrollY;
      wake();
    } else stop();
  }

  window.addEventListener('pointermove', point, { passive: true });
  window.addEventListener('pointerdown', point, { passive: true });
  window.addEventListener('scroll', () => { target.scroll = scrollY; wake(); }, { passive: true });
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', () => {
    updateMotion();
    if (document.hidden) stop();
    else wake();
  });
  motion.addEventListener('change', () => setEnabled(!motion.matches));
  control.addEventListener('click', () => setEnabled(!enabled));
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', wake);
  resize();
  setEnabled(enabled);
})();
