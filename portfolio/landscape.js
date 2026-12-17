// A height field etched in contour lines. Draw each plane once, then move the
// three cached layers at different depths with the page's background loop.
function createLandscape(root) {
  const layers = [...root.children];
  const orbit = root.querySelector('.orbit');
  const style = getComputedStyle(root);
  const paper = style.getPropertyValue('--paper').trim();
  const accent = style.getPropertyValue('--accent-rgb').split(',').map(Number);
  const light = style.getPropertyValue('--moon-light').trim();
  const shadow = style.getPropertyValue('--moon-shadow').trim();
  let width, height, scale, unit, cx, cy;
  let seed;
  function random() {
    seed = Math.imul(1664525, seed) + 1013904223 | 0;
    return (seed >>> 0) / 4294967296;
  }

  function drawSky(ctx) {
    const radius = unit;
    seed = 127;
    const glow = ctx.createRadialGradient(cx, cy, radius * .7, cx, cy, radius * 2.45);
    glow.addColorStop(0, `rgba(${accent},.19)`);
    glow.addColorStop(.4, `rgba(${accent},.065)`);
    glow.addColorStop(1, `rgba(${accent},0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    for (let i = 0; i < width * height / 1450; i++) {
      const x = random() * width, y = random() * height;
      const s = .35 + random() ** 3 * 1.3;
      ctx.fillStyle = `rgba(${accent},${random() * .59})`;
      ctx.fillRect(x, y, s, s);
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-.29);
    for (const [r, span, color] of [[1.23, .95, `rgba(${accent},.31)`], [1.73, .55, `rgba(${accent},.37)`]]) {
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * r, radius * span, 0, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.lineWidth = .7;
      ctx.stroke();
    }
    ctx.restore();

    const color = ctx.createLinearGradient(0, cy - radius, 0, cy + radius * .7);
    color.addColorStop(0, light);
    color.addColorStop(.34, `rgb(${accent})`);
    color.addColorStop(.94, shadow);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.clip();
    // Fine halftone and irregular grain keep the disc from looking glossy.
    ctx.fillStyle = '#0a111c3d';
    for (let y = -radius; y < radius; y += 3) {
      ctx.fillRect(cx - radius, cy + y, 2 * radius, (y / radius + 1) * 1.12);
    }
    ctx.fillStyle = '#080f1826';
    for (let i = 0; i < radius * radius * 1.25; i++) {
      ctx.fillRect(cx + (random() * 2 - 1) * radius, cy + (random() * 2 - 1) * radius, .9, .9);
    }
    ctx.restore();
  }

  seed = 56;
  const values = Float32Array.from({ length: 65536 }, () => random() - .5);
  function noise(x, z) {
    const ix = Math.floor(x), iz = Math.floor(z);
    const i = ix + iz * 256;
    let u = x - ix, v = z - iz;
    u *= u * (3 - 2 * u);
    v *= v * (3 - 2 * v);
    return (values[i & 65535] * (1 - u) + values[(i + 1) & 65535] * u) * (1 - v)
      + (values[(i + 256) & 65535] * (1 - u) + values[(i + 257) & 65535] * u) * v;
  }
  // Coordinates are relative to the disc, with z increasing towards the viewer.
  const ranges = [
    [[-4.8,1.52], [-3.35,.76], [-2.7,.98], [-1.77,.27], [-1.26,.56], [-.81,.1],
     [-.48,.19], [.25,-.43], [.71,.03], [.92,-.13], [1.5,.4], [2.4,-.01], [3.5,.4]],
    [[-4.8,1.8], [-3.2,1.5], [-2.28,.92], [-1.5,1.08], [-.79,.66], [.23,1.21],
     [.97,.82], [1.83,.24], [2.06,.39], [3.2,-.12]]
  ];
  function drawRange(ctx, front) {
    const peaks = ranges[front];
    const rows = Math.round(Math.min(1, unit / 140) * (front ? 66 : 91));
    const step = Math.max(1.25, unit / 96);
    const n = Math.ceil(width / step) + 1;
    const line = new Float32Array(n);
    const prev = new Float32Array(n);
    for (let row = 0; row < rows; row++) {
      const z = row / (rows - 1);
      const phase = z * 3 + front * 6;
      for (let j = 0; j < n; j++) {
        const x = (j * step - cx) / unit;
        const u = x + noise(x * 2, phase * .7) * .27 + z * (.5 * Math.sin(x * 4) + .12);
        let y = 5;
        for (let i = 0; i < peaks.length; i++) {
          y = Math.min(y, peaks[i][1] + Math.abs(peaks[i][0] - u) * .89);
        }
        let ripple = 0;
        for (let k = 1; k < 32; k *= 2) {
          ripple += noise((u * 4 + phase * .55) * k, phase * k * .5) * .31 / k;
        }
        line[j] = cy + unit * (y * (1 - z * .68) + ripple + z * 2.95);
      }

      // Each row occludes the previous one. Local slopes catch the backlight.
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let j = 0; j < n; j++) ctx.lineTo(j * step, line[j]);
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = paper;
      ctx.fill();
      const colors = ctx.createLinearGradient(0, 0, width, 0);
      for (let j = 0; j < n; j += 5) {
        const next = Math.min(j + 5, n - 1);
        const slope = (line[j] - line[next]) / (5 * step);
        const exposure = Math.max(0, Math.min(1, (line[j] - prev[j]) / (unit * .08)));
        const light = Math.max(.12, Math.min(1, .53 + slope * .38 + exposure * .27));
        const fade = (front ? .73 : 1) * (1 - z) ** 1.35;
        const opacity = row ? light * fade : front ? .73 : .88;
        const tint = Math.max(0, Math.min(1, 1 - (line[j] - cy) / unit * 1.2)) * (front ? .3 : 1);
        const r = 220 + (accent[0] - 220) * tint;
        const g = 226 + (accent[1] - 226) * tint;
        const b = 232 + (accent[2] - 232) * tint;
        colors.addColorStop(Math.min(1, j * step / width), `rgba(${r},${g},${b},${opacity})`);
      }
      ctx.lineWidth = row ? .85 : 1.4;
      ctx.strokeStyle = colors;
      ctx.stroke();
      prev.set(line);
    }
  }

  function resize() {
    const w = root.clientWidth, h = root.clientHeight;
    if (!w || !h || (w === width && h === height)) return;
    width = w; height = h;
    scale = Math.min(2, devicePixelRatio, 2200 / width);
    const compact = matchMedia('(max-width: 740px)').matches;
    unit = compact ? Math.min(width * .218, height * .255) : Math.min(width * .112, height * .235);
    cx = width * (compact ? .58 : .742);
    cy = height * (compact ? .40 : .452);
    orbit.style.left = cx + 'px';
    orbit.style.top = cy + 'px';
    orbit.style.setProperty('--radius', unit + 'px');
    layers.forEach((layer, i) => {
      const canvas = i === 0 ? layer.querySelector('canvas') : layer;
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      const ctx = canvas.getContext('2d');
      ctx.scale(scale, scale);
      if (i === 0) drawSky(ctx);
      else drawRange(ctx, i - 1);
    });
  }

  function move(x, y, scroll) {
    const dx = (x - .5) * unit, dy = (y - .5) * unit;
    layers.forEach((layer, i) => {
      const depth = [.045, .12, .23][i];
      const offset = Math.min(scroll, height) * [.24, .12, .04][i];
      layer.style.transform = 'translate3d(' + (-dx * depth) + 'px,' + (offset - dy * depth) + 'px,0)';
    });
  }
  resize();
  // Rebuild only after a live window resize settles.
  let timer;
  new ResizeObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(resize, 90);
  }).observe(root);
  return move;
}
