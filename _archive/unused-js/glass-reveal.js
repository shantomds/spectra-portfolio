/* Glass Icon Reveal — lightweight WebGL2 liquid-glass effect for skill tiles
   Adapted from zanwei/glass-icon-reveal (MIT). Self-contained, no dependencies.
   Renders into <canvas> elements with class "glass-tile-canvas". */
(() => {
  "use strict";
  const TEX = 512;
  const BOX = 0.75;

  /* ---- GLSL ---- */
  const VERT = `#version 300 es
in vec2 aPos;
void main(){gl_Position=vec4(aPos,0.,1.);}`;

  const FRAG = `#version 300 es
precision highp float;
out vec4 O;
uniform vec2 uRes;
uniform sampler2D uTex;
uniform float uTime;
uniform float uPlateAlpha;
uniform vec3 uBg;
uniform vec3 uLogoCol;

float sbox(vec2 p,vec2 b,float r){vec2 d=abs(p)-b;return length(max(d,vec2(0.)))+min(max(d.x,d.y),0.)-r;}

void main(){
  vec2 uv=gl_FragCoord.xy/uRes;
  vec2 p=uv*2.-1.;
  float ar=uRes.x/uRes.y;
  p.x*=ar;

  // glass tile shape
  float n=4.8;
  vec2 ap=abs(p)*1.1;
  float g=pow(pow(ap.x,n)+pow(ap.y,n),1./n);
  float sd=g-1.;

  // time-based animation
  float t=uTime;
  float grow=1.-exp(-t*3.);
  float morph=1.-exp(-max(t-.4,0.)*4.);
  float zoomIn=smoothstep(0.,2.5,t);
  float release=smoothstep(3.5,5.,t);
  float plateA=uPlateAlpha*grow*(1.-release*.7);

  // refraction offset  
  vec2 nrm=normalize(sign(p)*pow(ap,vec2(n-1.))*pow(max(g,1e-6),1.-n));
  float edge=smoothstep(0.,.15,-sd);
  float rim=smoothstep(-.15,0.,sd)*smoothstep(.3,0.,sd);
  float dome=.1*(1.-min(g*g,1.));

  // chromatic dispersion in the rim
  vec3 acc=vec3(0.);
  for(int i=0;i<12;i++){
    float lam=float(i)/11.;
    float disp=.03*(1.-2.*lam);
    vec2 off=nrm*((.04+disp)*edge+dome*.3)*(1.-release);
    vec2 suv=uv+off;
    suv=mix(suv,vec2(.5),(.5-zoomIn*.35)*(1.-release));
    vec4 s=texture(uTex,suv);
    // spectrum weights
    float r=exp(-.5*pow((lam-.34)/.2,2.));
    float gw=exp(-.5*pow((lam-.58)/.1,2.));
    float b=exp(-.5*pow((lam-.8)/.11,2.));
    vec3 w=vec3(r,gw,b);
    acc+=mix(uBg,mix(uLogoCol,s.rgb,s.a),s.a)*w;
  }
  acc/=vec3(1.8,1.6,1.7); // normalize spectrum

  // glass surface lighting
  float bevel=smoothstep(.01,.0,-sd)*smoothstep(-.12,-.02,sd);
  float sheen=.3*exp(-pow((dot(p,normalize(vec2(.8,.6)))-smoothstep(1.,4.,t)*2.+1.)/.2,2.))*(1.-release);
  vec3 glass=acc+vec3(bevel*.15)+vec3(sheen*.2);

  // soft shadow + halo
  float shadow=.03*exp(-max(sd,0.)/.06);
  vec3 bg=uBg-vec3(shadow);

  float cov=smoothstep(.01,-.01,sd)*plateA;
  vec3 col=mix(bg,glass,cov);

  // bare logo underneath after reveal
  vec4 bare=texture(uTex,uv);
  col=mix(col,mix(uBg,bare.rgb,bare.a),release*bare.a);

  col+=vec3(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
  O=vec4(col,1.);
}`;

  /* ---- Helpers ---- */
  function hexToVec3(hex) {
    let h = hex.replace("#", "");
    if (h.length === 3) h = h.replace(/./g, "$&$&");
    const v = parseInt(h.slice(0, 6), 16) || 0;
    return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  function extractGlyphCanvas(img, size = 256) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0, size, size);
    const id = ctx.getImageData(0, 0, size, size);
    const d = id.data;
    const half = size * 0.5;
    for (let y = 0; y < size; y++) {
      const ny = (y + 0.5 - half) / half;
      const ny4 = ny * ny * ny * ny;
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const nx = (x + 0.5 - half) / half;
        const superR = Math.pow(nx * nx * nx * nx + ny4, 0.25);
        // Mask out outer white background and glass rim of source icon
        if (superR > 0.74) {
          d[idx + 3] = 0;
          continue;
        }
        const lum = (0.299 * d[idx] + 0.587 * d[idx + 1] + 0.114 * d[idx + 2]) / 255;
        const t = Math.max(0, Math.min(1, (lum - 0.38) / 0.26));
        const a = t * t * (3 - 2 * t);
        d[idx] = 255;
        d[idx + 1] = 255;
        d[idx + 2] = 255;
        d[idx + 3] = Math.round(a * 255);
      }
    }
    ctx.putImageData(id, 0, 0);
    return c;
  }

  /* ---- Per-tile renderer ---- */
  function initTile(wrap) {
    const canvas = wrap.querySelector(".glass-tile-canvas");
    if (!canvas) return;

    const iconSrc = wrap.dataset.icon;
    const bgColor = wrap.dataset.bg || "#001e36";
    const logoColor = wrap.dataset.logoColor || "#31A8FF";
    wrap.style.setProperty("--tile-glow", logoColor);

    const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: false });
    if (!gl) {
      // Fallback: show the icon as a regular image
      const img = document.createElement("img");
      img.src = iconSrc;
      img.alt = "";
      img.style.cssText = "width:38px;height:38px;position:relative;z-index:3";
      canvas.replaceWith(img);
      return;
    }

    // Compile shaders
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.warn("Glass tile shader error:", gl.getShaderInfoLog(sh));
        return null;
      }
      return sh;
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

    // Full-screen triangle
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    // Uniforms
    const U = {};
    const count = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(prog, i);
      U[info.name] = gl.getUniformLocation(prog, info.name);
    }

    // Texture
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(U.uTex, 0);

    let loaded = false;
    let time = 0;
    let playing = false;
    let visible = false;
    let raf = 0;
    let last = 0;
    let dirty = true;
    const bg = hexToVec3(bgColor);
    const logo = hexToVec3(logoColor);

    loadImage(iconSrc).then((img) => {
      const glyph = extractGlyphCanvas(img, 256);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, glyph);
      loaded = true;
      time = 0;
      playing = true;
      dirty = true;
      kick();
    }).catch(() => {});

    function render() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;
      const w = Math.round(cw * dpr);
      const h = Math.round(ch * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(U.uRes, w, h);
      gl.uniform1f(U.uTime, time);
      gl.uniform1f(U.uPlateAlpha, 1);
      gl.uniform3fv(U.uBg, bg);
      gl.uniform3fv(U.uLogoCol, logo);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function tick(now) {
      raf = 0;
      if (!loaded) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (playing) {
        time += dt;
        if (time > 6) {
          playing = false;
          time = 6;
        }
        dirty = true;
      }
      if (dirty) {
        render();
        dirty = false;
      }
      if (visible && playing) raf = requestAnimationFrame(tick);
    }

    function kick() {
      if (raf || !visible) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }

    // Replay on click/hover
    function replay() {
      time = 0;
      playing = true;
      dirty = true;
      kick();
    }
    wrap.addEventListener("mouseenter", replay);
    wrap.addEventListener("click", replay);

    // IntersectionObserver for visibility
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) kick();
      else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    });
    io.observe(wrap);

    // ResizeObserver
    const ro = new ResizeObserver(() => { dirty = true; kick(); });
    ro.observe(canvas);
  }

  /* ---- Init all tiles ---- */
  document.querySelectorAll(".glass-reveal-tile").forEach(initTile);
})();
