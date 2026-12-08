/* Selected Work — curved WebGL gallery (adapted from 21st.dev "Circular Gallery 2"
   by Ravi Katiyar, MIT-style free use; rebuilt as a vanilla ES module for this site).
   Drag to explore · click (tap) a poster to open its lightbox.

   Performance notes
   - Imports only the OGL modules it needs (not the whole library index).
   - Starts only when the section is near the viewport; pauses when off screen
     or when the tab is hidden.
   - Each image / title texture is created once and shared by the duplicated
     loop copies; posters fade in when their image has loaded (no black flash). */
import { Camera } from "../assets/vendor/ogl/src/core/Camera.js";
import { Mesh } from "../assets/vendor/ogl/src/core/Mesh.js";
import { Program } from "../assets/vendor/ogl/src/core/Program.js";
import { Renderer } from "../assets/vendor/ogl/src/core/Renderer.js";
import { Texture } from "../assets/vendor/ogl/src/core/Texture.js";
import { Transform } from "../assets/vendor/ogl/src/core/Transform.js";
import { Plane } from "../assets/vendor/ogl/src/extras/Plane.js";

/* ---------- all works — full lightbox data lives here (swap/add freely) ---------- */
const WORKS = [
  { image: "assets/work/P1.webp", title: "Daredevil — Born Again", client: "Fanmade", year: "2023—26", series: "Ep. 01",
    desc: "Cinematic fanmade poster. Shattered mask, crimson grade, premium movie-title treatment." },
  { image: "assets/work/P2.webp", title: "Loki — God of Mischief", client: "Fanmade", year: "2023—26", series: "Ep. 02",
    desc: "Illustrated character art with electric green energy, glowing hands and a studio credit lockup." },
  { image: "assets/work/P3.webp", title: "Moon Knight", client: "Fanmade", year: "2023—26", series: "Ep. 03",
    desc: "Desert-moon cinematic key art. Hooded silhouette, glowing eyes, golden grade." },
  { image: "assets/work/P4.webp", title: "Astronaut Drift", client: "Personal", year: "2023—26", series: "Ep. 04",
    desc: "Surreal composite — an astronaut floating above a mountain lake, split at the waterline." },
  { image: "assets/work/P5.webp", title: "Aurora Lift", client: "Personal", year: "2023—26", series: "Ep. 05",
    desc: "Space fantasy — an astronaut lifted by glowing balloons under aurora and shooting stars." },
  { image: "assets/work/P6.webp", title: "Dune — Fanmade", client: "Fanmade", year: "2023—26", series: "Ep. 06",
    desc: "Epic sandstorm portrait poster with a blue-eyes motif and film-title lockup." },
  { image: "assets/work/spider-noir.webp", title: "Spider Noir", client: "Fanmade", year: "2023—26", series: "Ep. 07",
    desc: "Monochrome noir tribute — a trench-coated figure swinging through a rain-soaked city." },
  { image: "assets/work/find-your-will.webp", title: "Find Your Will", client: "Personal", year: "2023—26", series: "Ep. 08",
    desc: "Surreal key art — a lone figure walking toward a glowing triangular portal with a floating stone head." },
  { image: "assets/work/portal-spot.webp", title: "Portal Spot", client: "Personal", year: "2023—26", series: "Ep. 09",
    desc: "Cinematic fantasy — a cloaked figure before a glowing cracked crystal, warm orange against deep teal." },
  { image: "assets/work/F1.webp", title: "Mocha Drape", client: "Editorial", year: "2023—26", series: "Ep. 10",
    desc: "Quiet luxury editorial — elegant off-shoulder silhouette, warm mocha grade, minimal brand type." },
  { image: "assets/work/F2.webp", title: "Quiet Precision", client: "Editorial", year: "2023—26", series: "Ep. 11",
    desc: "Modern tailoring editorial — soft neutrals, structured cape coat, quiet minimalism." },
  { image: "assets/work/F3.webp", title: "Essence — Soft Structure", client: "Editorial", year: "2023—26", series: "Ep. 12",
    desc: "Elevated everyday tailoring — layered shirt detail, muted neutrals, minimal expression." },
  { image: "assets/work/F4.webp", title: "Pure Form", client: "Editorial", year: "2023—26", series: "Ep. 13",
    desc: "Contemporary wrap blouse editorial — precision, fluidity, quiet modern statement." },
  { image: "assets/work/1.webp", title: "Let’s Build Your System", client: "Spectra Studio", year: "2023—26", series: "Ep. 14",
    desc: "Founder strategy visual — chrome chess queen, growth charts, tech grade." },
  { image: "assets/work/2.webp", title: "Nexora AI — Automate Workflow", client: "Nexora AI", year: "2023—26", series: "Ep. 15",
    desc: "SaaS product ad — stop doing work a machine can do. Cute bot character, grid glow." },
  { image: "assets/work/3.webp", title: "If It Repeats, Automate It", client: "Nexora AI", year: "2023—26", series: "Ep. 16",
    desc: "Infinity-loop 3D visual — save time, reduce errors, scale operations." },
  { image: "assets/work/4.webp", title: "Your Business Runs on Systems", client: "Spectra Studio", year: "2023—26", series: "Ep. 17",
    desc: "Wireframe hand and a diamond product moment — systems for scaling businesses." },
  { image: "assets/work/5.webp", title: "Automation Is the New Productivity", client: "Spectra Studio", year: "2023—26", series: "Ep. 18",
    desc: "Future-of-work campaign — manual work doesn’t scale; automation does." },
  { image: "assets/work/T1.webp", title: "Boxing Face-Off", client: "YouTube", year: "2023—26", series: "Ep. 19",
    desc: "YouTube thumbnail — sketch to cinematic boxers, a before/after process piece." },
  { image: "assets/work/T2.webp", title: "Giant in the Village", client: "YouTube", year: "2023—26", series: "Ep. 20",
    desc: "YouTube thumbnail — sketch-to-final giant tied down by villagers, scale-comedy concept." },
  { image: "assets/editorial/amtvt-80815.webp", title: "Tile Editorial — AMTVT 80815", client: "X Ceramics Group", year: "2026", series: "Ep. 21",
    desc: "Fashion editorial built around a polished silver-blue tile — Italian studio mood, November drop." },
  { image: "assets/editorial/ars-66653.webp", title: "Tile Editorial — ARS 66653", client: "X Ceramics Group", year: "2026", series: "Ep. 22",
    desc: "Wood-look tile editorial — rustic bench, bare branches, muted earth tones." },
  { image: "assets/editorial/ast-411.webp", title: "Tile Editorial — AST 411", client: "X Ceramics Group", year: "2026", series: "Ep. 23",
    desc: "Golden desert gown editorial — warm dunes and a glossy tile hero." },
  { image: "assets/editorial/mnp-1209.webp", title: "Tile Editorial — MNP 1209", client: "X Ceramics Group", year: "2026", series: "Ep. 24",
    desc: "Fashion editorial where styling, scene and light are matched to the tile’s finish." },
  { image: "assets/editorial/xnp-6012019.webp", title: "Tile Editorial — XNP 6012019", client: "X Ceramics Group", year: "2026", series: "Ep. 25",
    desc: "Fashion editorial where styling, scene and light are matched to the tile’s finish." },
  { image: "assets/editorial/xodn-356.webp", title: "Tile Editorial — XODN 356", client: "X Ceramics Group", year: "2026", series: "Ep. 26",
    desc: "Serene riverboat fashion portrait built around the tile’s finish." },
  { image: "assets/editorial/mnp-1222.webp", title: "Tile Editorial — MNP 1222", client: "X Ceramics Group", year: "2026", series: "Ep. 27",
    desc: "Glossy white slab in golden dunes — desert-elegance editorial, December drop." },
  { image: "assets/editorial/modn-358.webp", title: "Tile Editorial — MODN 358", client: "X Ceramics Group", year: "2026", series: "Ep. 28",
    desc: "Matte tile on a city curb — street-cast editorial mood." },
  { image: "assets/editorial/mtg-4086.webp", title: "Tile Editorial — MTG 4086", client: "X Ceramics Group", year: "2026", series: "Ep. 29",
    desc: "Elegant ivory suit paired with a glossy tile — studio editorial." },
  { image: "assets/editorial/xw-23100.webp", title: "Tile Editorial — XW 23100", client: "X Ceramics Group", year: "2026", series: "Ep. 30",
    desc: "Fashion editorial where styling, scene and light are matched to the tile’s finish." },
];

const CONFIG = {
  bend: 3,
  borderRadius: 0.05,
  scrollSpeed: 2,
  scrollEase: 0.06,
  zoom: 1.35, // posters always render oversized — cropped, never shown in full
};

const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- shared texture caches ---------- */
function createImageTextures(gl) {
  const cache = new Map();
  return (src) => {
    if (cache.has(src)) return cache.get(src);
    const texture = new Texture(gl, { generateMipmaps: true });
    const entry = { texture, size: [1, 1], loaded: false, listeners: [] };
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      texture.image = img;
      entry.size = [img.naturalWidth, img.naturalHeight];
      entry.loaded = true;
      entry.listeners.forEach((fn) => fn(entry));
      entry.listeners.length = 0;
    };
    img.src = src;
    cache.set(src, entry);
    return entry;
  };
}

function createTextTextures(gl, font, color) {
  const cache = new Map();
  return (text) => {
    if (cache.has(text)) return cache.get(text);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    ctx.font = font;
    const w = Math.ceil(ctx.measureText(text).width);
    const h = Math.ceil(parseInt(font.match(/(\d+)px/)?.[1] || "28", 10) * 1.2);
    canvas.width = w + 20;
    canvas.height = h + 20;
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
    const texture = new Texture(gl, { generateMipmaps: false });
    texture.image = canvas;
    const entry = { texture, aspect: canvas.width / canvas.height };
    cache.set(text, entry);
    return entry;
  };
}

/* ---------- shaders ---------- */
const TITLE_VERT = `
  attribute vec3 position;
  attribute vec2 uv;
  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const TITLE_FRAG = `
  precision highp float;
  uniform sampler2D tMap;
  uniform float uAlpha;
  varying vec2 vUv;
  void main() {
    vec4 color = texture2D(tMap, vUv);
    if (color.a < 0.1) discard;
    gl_FragColor = vec4(color.rgb, color.a * uAlpha);
  }
`;
const MEDIA_VERT = `
  precision highp float;
  attribute vec3 position;
  attribute vec2 uv;
  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;
  uniform float uTime;
  uniform float uSpeed;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    p.z = (sin(p.x * 4.0 + uTime) * 1.5 + cos(p.y * 2.0 + uTime) * 1.5) * (0.1 + uSpeed * 0.5);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const MEDIA_FRAG = `
  precision highp float;
  uniform vec2 uImageSizes;
  uniform vec2 uPlaneSizes;
  uniform sampler2D tMap;
  uniform float uBorderRadius;
  uniform float uAlpha;
  varying vec2 vUv;

  float roundedBoxSDF(vec2 p, vec2 b, float r) {
    vec2 d = abs(p) - b;
    return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - r;
  }

  void main() {
    vec2 ratio = vec2(
      min((uPlaneSizes.x / uPlaneSizes.y) / (uImageSizes.x / uImageSizes.y), 1.0),
      min((uPlaneSizes.y / uPlaneSizes.x) / (uImageSizes.y / uImageSizes.x), 1.0)
    );
    vec2 uv = vec2(vUv.x * ratio.x + (1.0 - ratio.x) * 0.5, vUv.y * ratio.y + (1.0 - ratio.y) * 0.5);
    vec4 color = texture2D(tMap, uv);
    float d = roundedBoxSDF(vUv - 0.5, vec2(0.5 - uBorderRadius), uBorderRadius);
    float alpha = 1.0 - smoothstep(-0.002, 0.002, d);
    gl_FragColor = vec4(color.rgb, alpha * uAlpha);
  }
`;

/* ---------- one poster (curved plane + title) ---------- */
class Media {
  constructor({ gl, geometry, scene, imageEntry, titleEntry, index, length, bend, borderRadius }) {
    this.index = index;
    this.length = length;
    this.bend = bend;
    this.extra = 0;
    this.alpha = 0;
    this.targetAlpha = imageEntry.loaded ? 1 : 0;

    this.program = new Program(gl, {
      depthTest: false,
      depthWrite: false,
      transparent: true,
      vertex: MEDIA_VERT,
      fragment: MEDIA_FRAG,
      uniforms: {
        tMap: { value: imageEntry.texture },
        uPlaneSizes: { value: [0, 0] },
        uImageSizes: { value: imageEntry.size },
        uSpeed: { value: 0 },
        uTime: { value: 100 * Math.random() },
        uBorderRadius: { value: borderRadius },
        uAlpha: { value: 0 },
      },
    });
    if (!imageEntry.loaded) {
      imageEntry.listeners.push((e) => {
        this.program.uniforms.uImageSizes.value = e.size;
        this.targetAlpha = 1;
      });
    }
    this.plane = new Mesh(gl, { geometry, program: this.program });
    this.plane.setParent(scene);

    this.titleProgram = new Program(gl, {
      transparent: true,
      vertex: TITLE_VERT,
      fragment: TITLE_FRAG,
      uniforms: { tMap: { value: titleEntry.texture }, uAlpha: { value: 0 } },
    });
    this.titleAspect = titleEntry.aspect;
    this.title = new Mesh(gl, { geometry: new Plane(gl), program: this.titleProgram });
    this.title.setParent(this.plane);
  }

  update(scroll, direction, viewport, dt) {
    const p = this.plane;
    p.position.x = this.x - scroll.current - this.extra;
    const x = p.position.x;
    const H = viewport.width / 2;
    const B = Math.abs(this.bend);
    if (B === 0) {
      p.position.y = 0;
      p.rotation.z = 0;
    } else {
      const R = (H * H + B * B) / (2 * B);
      const ex = Math.min(Math.abs(x), H);
      const arc = R - Math.sqrt(R * R - ex * ex);
      const sign = this.bend > 0 ? 1 : -1;
      p.position.y = -arc * sign;
      p.rotation.z = -Math.sign(x) * Math.asin(ex / R) * sign;
    }

    const u = this.program.uniforms;
    u.uTime.value += 2.4 * dt;
    u.uSpeed.value = scroll.current - scroll.last;

    // smooth fade-in once the image is ready
    if (this.alpha < this.targetAlpha) {
      this.alpha = Math.min(1, this.alpha + dt * 2.5);
      u.uAlpha.value = this.titleProgram.uniforms.uAlpha.value = this.alpha;
    }

    // infinite loop: move planes that leave one side to the other
    const half = p.scale.x / 2;
    if (direction === "right" && x + half < -H) this.extra -= this.widthTotal;
    if (direction === "left" && x - half > H) this.extra += this.widthTotal;
  }

  resize(screen, viewport, zoom) {
    const s = screen.height / 1500;
    const p = this.plane;
    p.scale.y = (viewport.height * (900 * s * zoom)) / screen.height;
    p.scale.x = (viewport.width * (700 * s * zoom)) / screen.width;
    this.program.uniforms.uPlaneSizes.value = [p.scale.x, p.scale.y];

    const th = 0.15; // title height relative to the poster
    this.title.scale.set((th * p.scale.y * this.titleAspect) / p.scale.x, th, 1);
    this.title.position.y = -0.5 - th * 0.5 - 0.05 / p.scale.y;

    const padding = 2;
    this.width = p.scale.x + padding;
    this.widthTotal = this.width * this.length;
    this.x = this.width * this.index;
  }
}

/* ---------- gallery app ---------- */
class Gallery {
  constructor(container, opts) {
    this.container = container;
    this.opts = opts;
    this.scroll = { ease: opts.scrollEase, current: 0, target: 0, last: 0, position: 0 };
    this.running = false;
    this.inView = false;
    this.lastT = 0;
    this.pointer = null;

    this.renderer = new Renderer({ alpha: true, antialias: true, dpr: Math.min(window.devicePixelRatio || 1, 2) });
    this.gl = this.renderer.gl;
    this.gl.clearColor(0, 0, 0, 0);
    this.gl.canvas.setAttribute("aria-hidden", "true");
    container.appendChild(this.gl.canvas);

    this.camera = new Camera(this.gl, { fov: 45 });
    this.camera.position.z = 20;
    this.scene = new Transform();
    this.geometry = new Plane(this.gl, { heightSegments: 50, widthSegments: 100 });

    const imageTex = createImageTextures(this.gl);
    const textTex = createTextTextures(this.gl, opts.font, opts.textColor);
    const doubled = [...WORKS, ...WORKS]; // duplicate for the seamless loop
    this.medias = doubled.map((w, index) => new Media({
      gl: this.gl, geometry: this.geometry, scene: this.scene,
      imageEntry: imageTex(w.image), titleEntry: textTex(w.title),
      index, length: doubled.length, bend: opts.bend, borderRadius: opts.borderRadius,
    }));

    this.onResize();
    this.bind();
    this.loop = this.loop.bind(this);
  }

  onResize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    this.screen = { width: w, height: h };
    this.renderer.setSize(w, h);
    this.camera.perspective({ aspect: w / h });
    const fov = (this.camera.fov * Math.PI) / 180;
    const vh = 2 * Math.tan(fov / 2) * this.camera.position.z;
    this.viewport = { width: vh * this.camera.aspect, height: vh };
    this.medias.forEach((m) => m.resize(this.screen, this.viewport, this.opts.zoom));
    if (!this.running) this.render(0); // keep the canvas correct while paused
  }

  snap() {
    const width = this.medias[0].width;
    const i = Math.round(Math.abs(this.scroll.target) / width);
    this.scroll.target = Math.sign(this.scroll.target || 1) * width * i;
  }

  bind() {
    const c = this.container;
    const xOf = (e) => e.clientX;

    c.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      this.pointer = { id: e.pointerId, x: xOf(e), y: e.clientY, moved: false };
      this.scroll.position = this.scroll.current;
      this.start(); // make sure frames run while dragging
    });
    window.addEventListener("pointermove", (e) => {
      if (!this.pointer || e.pointerId !== this.pointer.id) return;
      const dx = this.pointer.x - xOf(e);
      if (Math.abs(dx) > 6) this.pointer.moved = true;
      this.scroll.target = this.scroll.position + dx * this.opts.scrollSpeed * 0.025;
    });
    const up = (e) => {
      if (!this.pointer || e.pointerId !== this.pointer.id) return;
      const tap = !this.pointer.moved && e.type === "pointerup";
      this.pointer = null;
      if (tap) this.openAt(e.clientX);
      else this.snap();
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);

    let rq = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(rq);
      rq = requestAnimationFrame(() => this.onResize());
    }).observe(c);

    new IntersectionObserver(([e]) => {
      this.inView = e.isIntersecting;
      this.inView ? this.start() : this.stop();
    }, { rootMargin: "80px" }).observe(c);
    document.addEventListener("visibilitychange", () => (document.hidden ? this.stop() : this.inView && this.start()));
  }

  openAt(clientX) {
    if (!window.openWorkLightboxData) return;
    const rect = this.gl.canvas.getBoundingClientRect();
    const vx = ((clientX - rect.left) / this.screen.width) * this.viewport.width - this.viewport.width / 2;
    const hit = this.medias.find((m) => Math.abs(m.plane.position.x - vx) <= m.plane.scale.x / 2);
    if (!hit) return;
    const work = WORKS[hit.index % WORKS.length];
    window.openWorkLightboxData({
      img: work.image,
      title: work.title,
      cat: [work.client, work.year, work.series].filter(Boolean).join("  ·  "),
      desc: work.desc,
    });
  }

  start() {
    if (this.running || document.hidden) return;
    this.running = true;
    this.lastT = 0;
    this.raf = requestAnimationFrame(this.loop);
  }
  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  render(dt) {
    const s = this.scroll;
    // frame-rate independent easing
    const k = 1 - Math.pow(1 - s.ease, dt * 60 || 1);
    s.current = lerp(s.current, s.target, k);
    const direction = s.current > s.last ? "right" : "left";
    this.medias.forEach((m) => m.update(s, direction, this.viewport, dt));
    this.renderer.render({ scene: this.scene, camera: this.camera });
    s.last = s.current;
  }

  loop(t) {
    if (!this.running) return;
    const dt = this.lastT ? Math.min((t - this.lastT) / 1000, 0.05) : 1 / 60;
    this.lastT = t;
    this.render(dt);
    this.raf = requestAnimationFrame(this.loop);
  }
}

/* ---------- init: only when the section approaches the viewport ---------- */
const container = document.getElementById("workGalleryCanvas");
if (container) {
  const boot = async () => {
    // wait for web fonts so poster titles are drawn in Inter Tight, not a fallback
    try {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
    } catch (_) { /* fonts API unavailable */ }
    const cs = getComputedStyle(container);
    const font = `${cs.fontWeight || "700"} ${cs.fontSize || "28px"} ${cs.fontFamily}`;
    try {
      new Gallery(container, { ...CONFIG, font, textColor: cs.color || "#141412" });
      container.classList.add("is-ready");
    } catch (err) {
      container.classList.add("is-failed"); // no WebGL — CSS hides the empty stage
      console.warn("Selected work gallery disabled:", err);
    }
  };

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      boot();
    }, { rootMargin: "600px 0px" });
    io.observe(container);
  } else {
    boot();
  }
}
