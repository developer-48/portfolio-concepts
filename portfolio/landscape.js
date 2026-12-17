// A height field etched in contour lines. Draw each plane once, then move the
// cached layers at different depths with the page's background loop.
function createLandscape(root) {
  const layers = [...root.querySelectorAll('.sky, .mountains')];
  const planes = layers.map(layer => layer.querySelector('canvas') || layer);
  const panel = root.querySelector('.code-view');
  const divider = root.querySelector('.scan');
  const clamp = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n));
  const orbit = root.querySelector('.orbit');
  const style = getComputedStyle(root);
  const paper = style.getPropertyValue('--paper').trim();
  const accent = style.getPropertyValue('--accent-rgb').split(',').map(Number);
  const light = style.getPropertyValue('--moon-light').trim();
  const shadow = style.getPropertyValue('--moon-shadow').trim();
  let width, height, scale, unit, cx, cy, compact;
  let lastX = .64, lastY = .35, lastScroll = scrollY;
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

  // Decorative source follows the luminance of the cached landscape.
  // Read pixels just once on resize, never while the divider is moving.
  const source = [
    'import { useRef, useEffect } from "react";',
    'import "./landscape.css";',
    '',
    'export function Landscape({ depth, radius }) {',
    '  const ref = useRef(null);',
    '  const [x, y] = usePointer();',
    '',
    '  useEffect(() => {',
    '    const view = ref.current;',
    '    view.style.setProperty("--x", x);',
    '    view.style.setProperty("--y", y);',
    '  }, [x, y]);',
    '',
    '  return (',
    '    <section className="scene" ref={ref}>',
    '      <Sky light="moonlight" />',
    '      <Orbit radius={radius} />',
    '      <Mountain depth={depth} />',
    '      <Mountain depth={depth + 1} />',
    '    </section>',
    '  );',
    '}',
    '',
    '.scene {',
    '  display: grid;',
    '  position: relative;',
    '  isolation: isolate;',
    '  grid-template-columns: repeat(12, 1fr);',
    '  background: var(--night);',
    '}',
    '',
    '@media (max-width: 740px) {',
    '  .scene {',
    '    grid-column: 1 / -1;',
    '    height: clamp(280px, 76vw, 410px);',
    '  }',
    '}'
  ];

  function drawCode() {
    const start = cx - unit * (compact ? 2.17 : 1.886);
    const end = cx + unit * 1.65;
    const top = cy - unit * 1.47;
    const bottom = Math.min(height, cy + unit * 2.39);
    const size = compact ? clamp(unit * .097, 7, 10) : clamp(unit * .075, 9.5, 15);
    const step = size * 1.36;
    const mono = 'Menlo,Consolas,monospace';
    const base = document.createElement('canvas');
    base.width = width;
    base.height = height;
    const image = base.getContext('2d');
    image.fillStyle = paper;
    image.fillRect(0, 0, width, height);
    for (const plane of planes) image.drawImage(plane, 0, 0, width, height);

    const left = Math.max(0, Math.floor(start - size * 3));
    const map = image.getImageData(left, 0, width - left, height);
    function brightness(x, y) {
      const index = Math.floor(y) * map.width + Math.floor(x) - left;
      return (map.data[index * 4 + 2] || 0) / 255;
    }

    const canvas = panel.querySelector('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = .31;
    ctx.drawImage(base, 0, 0, width, height);
    ctx.globalAlpha = 1;
    ctx.font = '500 ' + size + 'px ' + mono;
    ctx.textBaseline = 'middle';
    const pitch = ctx.measureText('M').width;
    const limit = Math.ceil((end - start) / pitch);
    for (let i = 0; i < source.length; i++) {
      const line = source[i];
      const y = top + step / 2 + i * step;
      if (y > bottom) break;
      ctx.font = '400 ' + size * .76 + 'px ' + mono;
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(151,187,218,.44)';
      ctx.fillText(String(i + 1).padStart(2, '0'), start - pitch * 1.7, y);
      ctx.font = '500 ' + size + 'px ' + mono;
      ctx.textAlign = 'left';
      let quoted = false;
      for (let j = 0; j < Math.min(line.length, limit); j++) {
        const token = line[j];
        if (token === ' ') continue;
        const x = start + pitch * j;
        const exposure = Math.max(brightness(x, y), brightness(x, y - step * .22), brightness(x, y + step * .22));
        const punctuation = '<>=/{}()[].;:-'.includes(token);
        const tone = punctuation ? '#93d2fe' : quoted ? '#91c3de' : '#dcecf8';
        ctx.fillStyle = exposure > .46 ? '#d3edff' : tone;
        ctx.globalAlpha = clamp(.25 + exposure * .89 + (j < 8 ? .045 : 0));
        ctx.fillText(token, x, y);
        if (token === '"') quoted = !quoted;
      }
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-in';
    const vertical = ctx.createLinearGradient(0, top, 0, bottom);
    vertical.addColorStop(0, '#0000');
    vertical.addColorStop(.14, '#000');
    vertical.addColorStop(.60, '#000');
    vertical.addColorStop(compact ? .79 : .97, '#0000');
    ctx.fillStyle = vertical;
    ctx.fillRect(0, 0, width, height);
    const fade = ctx.createLinearGradient(start - 5 * pitch, 0, start + 3 * pitch, 0);
    fade.addColorStop(0, '#0000');
    fade.addColorStop(1, '#000');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, width, height);
    divider.style.top = top + 'px';
    divider.style.height = bottom - top + 'px';
  }

  function resize() {
    const w = root.clientWidth, h = root.clientHeight;
    if (!w || !h || (w === width && h === height)) return;
    width = w; height = h;
    scale = Math.min(2, devicePixelRatio, 2400 / width);
    compact = matchMedia('(max-width: 740px)').matches;
    unit = compact ? Math.min(width * .218, height * .255) : Math.min(width * .112, height * .235);
    cx = width * (compact ? .536 : .742);
    cy = height * (compact ? .40 : .452);
    orbit.style.left = cx + 'px';
    orbit.style.top = cy + 'px';
    orbit.style.setProperty('--radius', unit + 'px');
    planes.forEach((canvas, i) => {
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      const ctx = canvas.getContext('2d');
      ctx.scale(scale, scale);
      if (i === 0) drawSky(ctx);
      else drawRange(ctx, i - 1);
    });
    drawCode();
    move(lastX, lastY, lastScroll);
  }

  function move(x, y, scroll) {
    lastX = x;
    lastY = y;
    lastScroll = scroll;
    const progress = clamp(scroll / (compact ? Math.max(innerHeight * .76, height) : height));
    const dx = (x - .5) * unit, dy = (y - .5) * unit;
    layers.forEach((layer, i) => {
      const depth = [.045, .12, .23][i];
      const offset = progress * height * [.24, .12, .04][i];
      layer.style.transform = 'translate3d(' + (-dx * depth) + 'px,' + (offset - dy * depth) + 'px,0)';
    });
    const shift = (x - .64) * (compact ? 2.55 : 2.28);
    const cut = cx + unit * (shift - .09 + .46 * progress);
    const offsetY = height * progress * .095;
    panel.style.clipPath = 'inset(0 ' + (width - cut) + 'px 0 0)';
    panel.style.transform = 'translate3d(0,' + offsetY + 'px,0)';
    divider.style.transform = 'translate3d(' + cut + 'px,' + offsetY + 'px,0)';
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
