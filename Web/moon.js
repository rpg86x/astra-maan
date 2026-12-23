/*
 * Astra Maan · Canvas 2D edition of the native AstraLight renderer.
 * The 3072 px texture contains the original 1280 px disc and translucent glow.
 * No continuous render loop. The host can move the finished canvas with CSS.
 */
(() => {
  'use strict';
  const base = document.currentScript?.src || new URL('Web/moon.js', document.baseURI).href;
  const { abs, ceil, cos, floor, max, min, PI, round, sqrt } = Math;
  const sat = x => min(1, max(0, x));
  const ease = x => (x = sat(x), x * x * (3 - 2 * x));

  function load(path) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.decoding = 'async';
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Astra Maan · ' + path));
      image.src = new URL(path, base).href;
    });
  }

  // The lunar atlas already includes a full-moon opposition response.
  // Compute relative Lommel-Seeliger reflectance and soften highlights.
  function reflect(incidence, z, response) {
    if (incidence <= 0) return 0;
    const value = response * sqrt(2 * incidence / max(.0001, incidence + z));
    return value <= 1 ? value : 1 + .17 * (value - 1) / (value - .83);
  }

  // A thin crescent's tips can be narrower than a single pixel. Intersect
  // the radial pixel footprint with sunlight and integrate at two points.
  function rim(r, sun, sz, unit, response) {
    let lo = max(0, r - .5 * unit), hi = min(1, r + .5 * unit);
    const width = hi - lo;
    if (width <= 0 || (sun <= 0 && sz <= 0)) return 0;
    if (sun * sz < 0) {
      const edge = abs(sz) / sqrt(sun * sun + sz * sz);
      if (sun > 0) lo = max(lo, edge);
      else hi = min(hi, edge);
      if (hi <= lo) return 0;
    }
    const a = lo + .21132487 * (hi - lo), b = hi - .21132487 * (hi - lo);
    const za = sqrt(1 - a * a), zb = sqrt(1 - b * b);
    return .5 * (hi - lo) / width * (
      reflect(sun * a + sz * za, za, response) + reflect(sun * b + sz * zb, zb, response)
    );
  }

  function lighting(turn, light) {
    const fraction = Number.isFinite(light) ? sat(light) : .5 - .5 * cos(turn * 2 * PI);
    const sz = 2 * fraction - 1;
    const sx = (turn < .5 ? 1 : -1) * sqrt(max(0, 1 - sz * sz));
    const bloom = sqrt(sqrt(fraction));
    const glow = cosine => .022 + .978 * (.10 * fraction + .90 * bloom
      * ease(.5 + 1.6 * (sx * cosine + .32 * sz)));
    return { fraction, sx, sz, glow };
  }

  // Only process a square enclosing the disc. The much larger transparent
  // halo outside this box is attenuated by an angular mask on the canvas.
  function shade(source, frame, side, sun, discOnly = false) {
    const src = source.data, dst = frame.data, n = source.width;
    const { sx, sz, fraction, glow } = sun;
    const response = .84 + .16 * fraction;
    const earth = .09 + .061 * (1 - fraction);
    const radius = side / 4.8, unit = 1 / radius, mid = (n - 1) / 2;
    const step = 2 + floor(side / 640), offset = 4 * step;
    const safe = max(0, 1 - (step + 1) * unit) ** 2;
    const core = max(0, 1 - unit) ** 2, edge = (1 + unit) ** 2;
    for (let j = 0, k = 0; j < n; ++j) {
      const y = (j - mid) * unit;
      for (let i = 0; i < n; ++i, k += 4) {
        const x = (i - mid) * unit, q = x * x + y * y;
        const alpha = src[k + 3];
        let body = 1, halo = 0;
        if (discOnly && q > core) {
          body = sat(.5 + (1 - sqrt(q)) * radius);
          if (!body) {
            dst[k + 3] = 0;
            continue;
          }
        } else if (q > core || alpha < 255) {
          const r = sqrt(q), gain = glow(x / max(.001, r));
          if (q >= edge || alpha <= 160) {
            // Canvas ImageData uses unassociated RGB, unlike Core Graphics.
            dst[k] = src[k];
            dst[k + 1] = src[k + 1];
            dst[k + 2] = src[k + 2];
            dst[k + 3] = alpha * gain;
            continue;
          }
          body = min(alpha / 255, sat(.5 + (1 - r) * radius));
          halo = (alpha / 255 - body) * gain;
        }
        // Orthographic surface normal dotted with the solar direction.
        const z = sqrt(max(0, 1 - q));
        let incidence = sx * x + sz * z;
        if (abs(incidence) < .32 && q < safe) {
          const fine = src[k - 3] - src[k + 5];
          const broad = src[k + 1 - offset] - src[k + 1 + offset];
          const slope = .00105 * fine + .00060 * broad;
          const grazing = 1 - ease(abs(incidence) * 3.125);
          incidence += sx * z * grazing * .066 * slope / (.075 + abs(slope));
        }
        const r = q > .96 ? sqrt(q) : 0;
        const direct = r ? rim(r, sx * x / r, sz, unit, response) : reflect(incidence, z, response);
        const opacity = body + halo;
        const sunlight = (body * direct + halo) / opacity;
        const bounce = body * max(0, 1 - direct) * earth / opacity;
        dst[k] = src[k] * (sunlight + .81 * bounce);
        dst[k + 1] = src[k + 1] * (sunlight + 1.09 * bounce);
        dst[k + 2] = src[k + 2] * (sunlight + 1.52 * bounce);
        dst[k + 3] = opacity * 255;
      }
    }
  }

  function makeHalo() {
    const tile = document.createElement('canvas');
    const size = tile.width = tile.height = 192;
    const context = tile.getContext('2d');
    const mask = context.createImageData(size, size);
    return function halo(ctx, side, sun) {
      for (let j = 0, k = 3; j < size; ++j) {
        const y = j + .5 - size / 2;
        for (let i = 0; i < size; ++i, k += 4) {
          const x = i + .5 - size / 2;
          mask.data[k] = 255 * sun.glow(x / sqrt(x * x + y * y));
        }
      }
      context.putImageData(mask, 0, 0);
      ctx.save();
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(tile, 0, 0, side, side);
      ctx.restore();
    };
  }

  // A local file or a strict canvas privacy setting may prevent pixel reads.
  // Keep the correct elliptical phase and dim the far side using clipping.
  function clipped(ctx, image, side, sun) {
    const mid = side / 2, r = side / 4.8;
    ctx.save();
    ctx.beginPath();
    ctx.arc(mid, mid, r, 0, 2 * PI);
    ctx.clip();
    ctx.fillStyle = '#01081a';
    ctx.fillRect(0, 0, side, side);
    ctx.globalAlpha = .13;
    ctx.drawImage(image, 0, 0, side, side);
    ctx.globalAlpha = 1;
    const dir = sun.sx >= 0 ? 1 : -1;
    ctx.beginPath();
    for (let i = 0; i <= 240; ++i) {
      const angle = PI * i / 120;
      const x = Math.sin(angle) * r * dir * (i > 120 ? sun.sz : 1);
      ctx.lineTo(mid + x, mid - cos(angle) * r);
    }
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(image, 0, 0, side, side);
    ctx.restore();
  }

  window.astraMoon = function astraMoon(canvas) {
    const ctx = canvas.getContext('2d');
    const halo = makeHalo();
    let image, source, frame, left, side = 0, scheduled = 0;
    let sun = lighting(.5, 1);

    function paint() {
      scheduled = 0;
      if (!image) return;
      const size = canvas.clientWidth || canvas.clientHeight;
      if (!size) return;
      const pixels = min(3072, max(32, round(size * (window.devicePixelRatio || 1))));
      if (pixels !== side) {
        side = canvas.width = canvas.height = pixels;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(image, 0, 0, side, side);
        left = floor(side / 2 - side / 4.8) - 2;
        const n = side - 2 * left;
        try {
          source = ctx.getImageData(left, left, n, n);
          frame = ctx.createImageData(n, n);
        } catch {
          source = frame = null;
        }
      } else {
        ctx.clearRect(0, 0, side, side);
        ctx.drawImage(image, 0, 0, side, side);
      }
      if (sun.fraction >= 1 - 1e-10) return;
      halo(ctx, side, sun);
      if (!source) return clipped(ctx, image, side, sun);
      shade(source, frame, side, sun);
      ctx.putImageData(frame, left, left);
    }

    function request() {
      if (image && !scheduled) scheduled = requestAnimationFrame(paint);
    }

    // At calendar scale one downsampled atlas serves every date. Cache
    // only the last size, and never attach observers to thumbnail canvases.
    let small;
    function thumbnail(target, { turn, light }) {
      const n = target.width;
      if (!image || !Number.isFinite(turn) || !n) return;
      const context = target.getContext('2d');
      const phase = lighting(turn - floor(turn), light);
      if (small?.size !== n) {
        const tile = document.createElement('canvas');
        tile.width = tile.height = n;
        const g = tile.getContext('2d', { willReadFrequently: true });
        g.imageSmoothingQuality = 'high';
        g.drawImage(image, 896, 896, 1280, 1280, 0, 0, n, n);
        small = { size: n };
        try {
          small.source = g.getImageData(0, 0, n, n);
          small.frame = g.createImageData(n, n);
        } catch {
          small.source = null;
        }
      }
      if (small.source) {
        shade(small.source, small.frame, n * 2.4, phase, true);
        context.putImageData(small.frame, 0, 0);
      } else {
        context.clearRect(0, 0, n, n);
        context.save();
        context.translate(-.7 * n, -.7 * n);
        clipped(context, image, 2.4 * n, phase);
        context.restore();
      }
    }

    function monitorDpr() {
      if (!window.matchMedia) return;
      const query = window.matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)');
      query.addEventListener?.('change', () => { monitorDpr(); request(); }, { once: true });
    }
    if (window.ResizeObserver) new ResizeObserver(request).observe(canvas);
    else window.addEventListener('resize', request);
    monitorDpr();
    const ready = load('moon.webp').catch(() => load('../Assets/moon.png')).then(texture => {
      image = texture;
      paint();
    });
    return {
      ready,
      thumbnail,
      update({ turn, light }) {
        if (!Number.isFinite(turn)) return;
        const next = lighting(turn - floor(turn), light);
        if (next.sx === sun.sx && next.sz === sun.sz) return;
        sun = next;
        request();
      }
    };
  };
})();
