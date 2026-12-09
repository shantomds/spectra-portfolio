/* Interactive liquid colour background (homepage).
   A small WebGL shader replaces the four CSS blobs inside .liquid-bg:
   - the colour field drifts and warps like liquid
   - the pointer stirs it (swirl follows the direction you move) and drags a colour drop
   - a click / tap sends a ripple
   - scrolling makes the colours flow and churn
   It renders at a fraction of screen resolution (the field is soft, so it upscales cleanly),
   pauses when the tab is hidden, and falls back to the CSS blobs when WebGL is unavailable
   or the visitor prefers reduced motion. */
(() => {
  "use strict";
  const host = document.querySelector(".liquid-bg");
  if (!host || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const canvas = document.createElement("canvas");
  canvas.className = "liquid-gl";
  const gl = canvas.getContext("webgl", {
    alpha: true, antialias: false, depth: false, stencil: false,
    premultipliedAlpha: true, powerPreference: "low-power",
  });
  if (!gl) return;

  const VERT = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main(){ vUv = aPos * .5 + .5; gl_Position = vec4(aPos, 0., 1.); }`;

  const FRAG = `
    precision mediump float;
    varying vec2 vUv;
    uniform vec2  uRes;
    uniform float uTime;
    uniform float uFlow;   // scroll position -> extra drift
    uniform float uTurb;   // scroll speed -> extra churn
    uniform vec2  uMouse;  // smoothed pointer, 0..1, y up
    uniform vec2  uTrail;  // slower pointer for the colour drop
    uniform float uHover;  // 0..1 pointer present
    uniform float uStir;   // signed swirl strength
    uniform vec3  uPulse;  // ripple x, y, age (s)

    const vec3 PURPLE = vec3(.769,.710,.992);
    const vec3 GREEN  = vec3(.725,.910,.541);
    const vec3 ORANGE = vec3(.984,.749,.467);
    const vec3 BLUE   = vec3(.192,.659,1.);

    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p){
      vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1,0)), u.x),
                 mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), u.x), u.y);
    }
    float fbm(vec2 p){
      float v = 0., a = .5;
      for (int i = 0; i < 3; i++){ v += a * noise(p); p = p * 2.03 + 7.1; a *= .5; }
      return v;
    }
    float blob(vec2 p, vec2 c, float r){ vec2 d = p - c; return exp(-dot(d, d) / (r * r)); }

    void main(){
      float asp = uRes.x / uRes.y;
      vec2 p = vec2(vUv.x * asp, vUv.y);
      vec2 m = vec2(uMouse.x * asp, uMouse.y);
      float t = uTime * .16 + uFlow;

      // pointer: swirl around it, plus a soft push outward
      vec2 d = p - m;
      float r2 = dot(d, d);
      float ang = uStir * exp(-r2 * 9.);
      float cs = cos(ang), sn = sin(ang);
      p = m + mat2(cs, -sn, sn, cs) * d;
      p += d / (sqrt(r2) + .05) * .035 * exp(-r2 * 12.) * uHover;

      // click / tap ripple: a ring that pushes the colours outward and glows briefly
      float ring = 0.;
      if (uPulse.z < 2.4){
        vec2 pd = p - vec2(uPulse.x * asp, uPulse.y);
        float pr = length(pd);
        float fade = 1. - uPulse.z / 2.4;
        ring = exp(-pow((pr - uPulse.z * .7) * 7., 2.)) * fade * fade;
        p += pd / (pr + .001) * ring * .2;
      }

      // liquid domain warp
      vec2 q = vec2(fbm(p * 1.3 + t * .9), fbm(p * 1.3 - t * .8 + 3.7));
      p += (q - .5) * (.5 + uTurb * .6);

      // four drifting colour bodies, gently drawn towards the pointer
      float r = .22 * sqrt(asp) + .1;
      float pull = .1 * uHover;
      vec2 c1 = vec2(asp * (.80 + .12 * sin(t * 1.3)),      .84 + .10 * cos(t * 1.7));
      vec2 c2 = vec2(asp * (.12 + .14 * sin(t * 1.1 + 2.)), .62 + .16 * sin(t * .9 + 1.));
      vec2 c3 = vec2(asp * (.72 + .14 * cos(t * 1.2 + 4.)), .22 + .12 * sin(t * 1.5 + 3.));
      vec2 c4 = vec2(asp * (.25 + .13 * cos(t * .8 + 5.)),  .10 + .12 * cos(t * 1.3 + 2.));
      c1 += (m - c1) * pull; c2 += (m - c2) * pull; c3 += (m - c3) * pull; c4 += (m - c4) * pull;

      float w1 = blob(p, c1, r * 1.05);
      float w2 = blob(p, c2, r);
      float w3 = blob(p, c3, r);
      float w4 = blob(p, c4, r * .9) * .75;

      // colour drop that trails the pointer, cycling through the palette
      vec2 tr = vec2(uTrail.x * asp, uTrail.y);
      float k = fract(uTime * .05);
      vec3 dropCol = k < .25 ? mix(PURPLE, BLUE, k * 4.)
                   : k < .5  ? mix(BLUE, GREEN, (k - .25) * 4.)
                   : k < .75 ? mix(GREEN, ORANGE, (k - .5) * 4.)
                   :           mix(ORANGE, PURPLE, (k - .75) * 4.);
      float w5 = blob(p, tr, r * .55) * uHover * .9;

      float ws = w1 + w2 + w3 + w4 + w5;
      vec3 col = (PURPLE * w1 + GREEN * w2 + ORANGE * w3 + BLUE * w4 + dropCol * w5) / max(ws, 1e-3);
      float a = (1. - exp(-ws * 1.7)) * .58;
      a *= .82 + .36 * fbm(p * 2.6 - t);
      a = min(a + ring * .22, .9);
      col = mix(col, vec3(1.), ring * .25);
      gl_FragColor = vec4(col * a, a);
    }`;

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);

  // one triangle covering the screen
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const U = {};
  ["uRes", "uTime", "uFlow", "uTurb", "uMouse", "uTrail", "uHover", "uStir", "uPulse"]
    .forEach((n) => (U[n] = gl.getUniformLocation(prog, n)));

  host.appendChild(canvas);

  // ---- size: render small, let the browser scale it up ----
  const phone = matchMedia("(max-width:760px)").matches;
  const SCALE = phone ? 0.16 : 0.22;
  const resize = () => {
    const w = Math.max(64, Math.round(innerWidth * SCALE));
    const h = Math.max(64, Math.round(innerHeight * SCALE));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  };
  resize();
  let rT;
  addEventListener("resize", () => { clearTimeout(rT); rT = setTimeout(resize, 120); }, { passive: true });

  // ---- input state ----
  const S = {
    tx: 0.5, ty: 0.55, mx: 0.5, my: 0.55, trx: 0.5, try: 0.55,
    hover: 0, hoverT: 0, stir: 0, flow: 0, flowT: 0, turb: 0,
    pulse: [0.5, 0.5, 99], pulseAt: -1e9, lastX: null, lastY: null,
  };
  const readScroll = () => (S.flowT = (scrollY / Math.max(innerHeight, 1)) * 0.5);
  readScroll();
  S.flow = S.flowT;

  addEventListener("pointermove", (e) => {
    const x = e.clientX / innerWidth, y = 1 - e.clientY / innerHeight;
    if (S.lastX !== null) {
      const dx = x - S.lastX, dy = y - S.lastY;
      // swirl direction follows the movement (right/up = one way, left/down = the other)
      S.stir = Math.max(-2.2, Math.min(2.2, S.stir + (dx - dy * 0.6) * 9));
    }
    S.lastX = x; S.lastY = y;
    S.tx = x; S.ty = y;
    S.hoverT = 1;
  }, { passive: true });
  document.addEventListener("pointerleave", () => { S.hoverT = 0; S.lastX = null; });
  document.documentElement.addEventListener("mouseleave", () => { S.hoverT = 0; S.lastX = null; });
  addEventListener("blur", () => { S.hoverT = 0; S.lastX = null; });
  addEventListener("pointerdown", (e) => {
    S.pulse[0] = e.clientX / innerWidth;
    S.pulse[1] = 1 - e.clientY / innerHeight;
    S.pulseAt = performance.now();
    S.tx = S.pulse[0]; S.ty = S.pulse[1];
    if (e.pointerType !== "mouse") { S.mx = S.tx; S.my = S.ty; S.hoverT = 1; }
  }, { passive: true });
  let lastScroll = scrollY;
  addEventListener("scroll", () => {
    const dy = Math.abs(scrollY - lastScroll);
    lastScroll = scrollY;
    S.turb = Math.min(1, S.turb + dy / Math.max(innerHeight, 1) * 1.5);
    readScroll();
  }, { passive: true });

  // ---- loop ----
  const t0 = performance.now();
  let last = t0, raf = 0, frame = 0, shown = false;
  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    if (phone && ++frame % 2) return; // ~30fps on phones is plenty for a soft background
    const dt = Math.min(now - last, 80) / 1000;
    last = now;

    const k = 1 - Math.exp(-dt * 5);
    S.mx += (S.tx - S.mx) * k;
    S.my += (S.ty - S.my) * k;
    const k2 = 1 - Math.exp(-dt * 2.2);
    S.trx += (S.tx - S.trx) * k2;
    S.try += (S.ty - S.try) * k2;
    S.hover += (S.hoverT - S.hover) * (1 - Math.exp(-dt * 3));
    S.stir *= Math.exp(-dt * 1.6);
    S.turb *= Math.exp(-dt * 1.4);
    S.flow += (S.flowT - S.flow) * (1 - Math.exp(-dt * 2));
    if (phone && S.hoverT && now - S.pulseAt > 2500) S.hoverT = 0; // touch: let the drop fade after a tap

    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform1f(U.uTime, (now - t0) / 1000);
    gl.uniform1f(U.uFlow, S.flow);
    gl.uniform1f(U.uTurb, S.turb);
    gl.uniform2f(U.uMouse, S.mx, S.my);
    gl.uniform2f(U.uTrail, S.trx, S.try);
    gl.uniform1f(U.uHover, S.hover);
    gl.uniform1f(U.uStir, S.stir);
    gl.uniform3f(U.uPulse, S.pulse[0], S.pulse[1], (now - S.pulseAt) / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (!shown) {
      shown = true;
      host.classList.add("is-gl"); // canvas fades in, CSS blobs fade out
      setTimeout(() => host.classList.add("gl-only"), 1400); // then drop the blobs entirely
    }
  };
  const start = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    stop();
    host.classList.remove("is-gl", "gl-only"); // back to the CSS blobs
  });
  start();
})();
