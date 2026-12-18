/* ==========================================================================
   Celestia 3D Spiral Galaxy Interactive Full-Screen Backdrop
   Adapted from Celestia.html for non-intrusive webpage background usage:
   - 5-layer canvas stack (sky, drifting stars, 40k+ particle WebGL 3D spiral
     galaxy, click starburst/ripple effects, subtle film grain)
   - Lazy initialization when enabled; automatic pause when disabled/hidden
   - Preserves normal page scrolling, link clicking, and text selection
   - Pointer move tilts 3D view & gently repels foreground stars; clicking
     anywhere emits Celestia starlight ripple + 36 four-point starbursts;
     dragging on open backdrop orbits the 3D galaxy (double-click resets)
   ========================================================================== */

(function () {
  "use strict";

  function buildGalaxyData() {
    let s = 17895;
    const r = () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return (s + 0.5) / 4294967296;
    };
    const ga = () => Math.sqrt(-2 * Math.log(r())) * Math.cos(Math.PI * 2 * r());
    const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
    const mix = (a, b, k) => a + (b - a) * k;
    const TAU = 2 * Math.PI;
    const a = [];

    function push(x, y, z, size, c, alpha, type, seed) {
      a.push(x, y, z, size, c[0], c[1], c[2], alpha, type, seed);
    }

    const palette = [
      [0.21, 0.44, 1.0],
      [0.32, 0.7, 1.0],
      [0.68, 0.55, 1.0],
      [0.97, 0.58, 0.92],
      [1.0, 0.84, 0.76],
      [0.82, 0.94, 1.0],
    ];

    function tint(rad, arm, theta) {
      let col = palette[clamp(Math.floor(r() * 5.4), 0, 5)];
      const blue = arm % 2 === 0 ? [0.29, 0.64, 1.0] : [0.48, 0.38, 0.98];
      const mag = Math.max(0, Math.sin(theta * 1.57 + arm * 0.9 + rad * 4.4)) * 0.38;
      col = col.map((x, j) => mix(mix(x, blue[j], 0.42), [0.92, 0.44, 1.0][j], mag));
      return col.map((x, j) => mix(x, [1.0, 0.9, 0.76][j], Math.exp((-rad * rad) / 0.067) * 0.97));
    }

    function spiral() {
      const arm = r() < 0.77 ? (r() < 0.5 ? 0 : 2) : r() < 0.5 ? 1 : 3;
      const rad = 0.1 + Math.pow(r(), 0.78) * 0.91;
      const ang =
        (arm * Math.PI) / 2 +
        3.48 * Math.log(1 + rad * 3.25) +
        0.28 * Math.sin(4.3 * rad + arm) +
        0.055 * Math.sin(17 * rad + arm);
      const th = ang + ga() * (0.1 + 0.145 * (1 - rad)) + 0.024 * Math.sin(rad * 61 + arm);
      const wave = 1 + 0.027 * Math.sin(ang * 9 + rad * 48);
      return [
        rad * wave * Math.cos(th),
        rad * wave * Math.sin(th),
        ga() * (0.015 + 0.024 * Math.exp(-rad * 2.7)),
        rad,
        arm,
        th,
      ];
    }

    // Diffuse interstellar gas
    for (let i = 0; i < 5400; i++) {
      const [x, y, z, rad, arm, th] = spiral();
      const cl = 0.55 + 0.45 * Math.sin(rad * 45 + Math.cos(th * 8)) ** 2;
      const ci = tint(rad, arm, th);
      push(
        x,
        y,
        z,
        0.022 + r() * 0.089 * (1.12 - 0.38 * rad),
        ci,
        (0.037 + 0.048 * r()) * cl * Math.exp(-rad * 0.53) * (0.37 + 0.63 * Math.min(1, rad * 3.6)),
        0,
        r()
      );
    }

    // Dense narrow cloud lanes and knots
    for (let i = 0; i < 4900; i++) {
      const [x, y, z, rad, arm, th] = spiral();
      const cloud = 0.44 + 0.56 * Math.cos(th * 8.5 + rad * 44) ** 4;
      push(
        x,
        y,
        z,
        0.005 + r() * 0.021,
        tint(rad, arm, th),
        (0.044 + r() * 0.12) * cloud * (1 - 0.38 * rad) * (0.39 + 0.61 * Math.min(1, rad * 3.4)),
        0,
        r()
      );
    }

    // Central ellipsoidal bulge & compact nucleus
    for (let i = 0; i < 1450; i++) {
      const rad = Math.min(0.55, Math.abs(ga()) * 0.128);
      const ang = r() * TAU;
      const z = ga() * 0.064 * (1 - rad);
      const color = [1, 0.83 + r() * 0.14, 0.59 + r() * 0.31];
      push(
        rad * Math.cos(ang),
        rad * Math.sin(ang),
        z,
        0.011 + r() * 0.05,
        color,
        (0.019 + 0.026 * r()) * Math.exp(-rad * 5),
        0,
        r()
      );
    }

    // Disc stars concentrated in spiral arms
    for (let i = 0; i < 24000; i++) {
      let [x, y, z, rad, arm, th] = spiral();
      if (i % 6 === 0) {
        rad = Math.sqrt(r()) * 1.04;
        th = r() * TAU;
        x = rad * Math.cos(th);
        y = rad * Math.sin(th);
        z = ga() * 0.03;
      }
      const col = tint(rad, arm, th);
      const bright = r();
      let size = bright > 0.997 ? 0.015 : 0.001 + Math.pow(r(), 2.5) * 0.004;
      if (rad < 0.2) size *= 0.75;
      push(x, y, z, size, col, (0.18 + 0.65 * bright) * (1 - 0.32 * rad), bright > 0.997 ? 2 : 1, r());
    }

    // Bulge stars
    for (let i = 0; i < 2000; i++) {
      const rad = Math.min(0.55, Math.abs(ga()) * 0.16);
      const ang = r() * TAU;
      const z = ga() * 0.078 * Math.exp(-rad * 3);
      push(
        rad * Math.cos(ang),
        rad * Math.sin(ang),
        z,
        0.001 + 0.004 * r() ** 2,
        [1, 0.78 + r() * 0.2, 0.62 + r() * 0.37],
        0.25 + r() * 0.62,
        1,
        r()
      );
    }

    // Outer halo stars
    for (let i = 0; i < 2200; i++) {
      const rad = 0.22 + Math.pow(r(), 0.65) * 1.03;
      const th = r() * TAU;
      push(rad * Math.cos(th), rad * Math.sin(th), ga() * 0.052, 0.0015 + r() * 0.002, [0.44, 0.63, 1.0], 0.16 + r() * 0.38, 1, r());
    }

    // Diffuse inter-arm disc
    for (let i = 0; i < 2700; i++) {
      const rad = Math.sqrt(r()) * 1.08;
      const theta = r() * TAU;
      push(
        rad * Math.cos(theta),
        rad * Math.sin(theta),
        ga() * 0.04,
        0.046 + r() * 0.089,
        [0.24, 0.34, 0.91],
        (0.013 + 0.021 * r()) * Math.exp(-rad * 1.3),
        0,
        r()
      );
    }

    // Bright hot stars on arms
    for (let i = 0; i < 80; i++) {
      const [x, y, z] = spiral();
      push(x, y, z, 0.009 + r() * 0.018, [0.7, 0.9, 1.0], 0.43 + r() * 0.51, 2, r());
    }

    // Galactic core glow
    for (let i = 0; i < 26; i++) {
      push(ga() * 0.026, ga() * 0.026, ga() * 0.012, 0.05 + r() * 0.11, [1, 0.93, 0.83], 0.035 + r() * 0.05, 0, r());
    }
    push(0, 0, 0, 0.16, [1, 0.97, 0.9], 0.75, 2, 0.4);
    return new Float32Array(a);
  }

  const VERTEX_SRC = `attribute vec4 pos;
attribute vec4 color;
attribute vec2 kind;
uniform vec3 rotation;
uniform vec4 view;
uniform vec4 pulse;
uniform float time, height;
varying vec4 C;
varying vec2 F;
varying float lum;
void main(){
 vec3 p=pos.xyz;
 float d=length(p.xy);
 float theta=time*(.017+.043*exp(-3.*d));
 p.xy=mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*p.xy;
 float c=cos(rotation.x),s=sin(rotation.x);
 p.yz=mat2(c,s,-s,c)*p.yz;
 c=cos(rotation.y);s=sin(rotation.y);
 p.xz=mat2(c,s,-s,c)*p.xz;
 c=cos(rotation.z);s=sin(rotation.z);
 p.xy=mat2(c,s,-s,c)*p.xy;
 float lens=4.9/(4.9-p.z);
 vec2 xy=p.xy*lens*view.z+view.xy;
 float dist=length(xy-pulse.xy);
 float wave=exp(-pow((dist-pulse.z)/.075,2.))*pulse.w;
 vec2 outward=(xy-pulse.xy)/(dist+.0001);
 xy+=outward*.033*wave;
 gl_Position=vec4(xy*vec2(view.w,1.),0.,1.);
 float hw=pos.w*lens*view.z;
 gl_PointSize=max(1.,hw*height);
 float flicker=kind.x>.5?(.87+.13*sin(time*(1.2+kind.y*2.5)+kind.y*91.)):1.;
 C=vec4(color.rgb,color.a*flicker);
 F=kind;
 lum=(1.+wave*1.45)*mix(.34,1.,sqrt(abs(cos(rotation.x)*cos(rotation.y))));
}`;

  const FRAGMENT_SRC = `precision mediump float;
varying vec4 C;
varying vec2 F;
varying float lum;
void main(){
 vec2 p=gl_PointCoord*2.-1.;
 float r=length(p);
 float a;
 if(F.x<.5){
  a=exp(-r*r*4.8)*(1.-smoothstep(.62,1.,r));
 }else if(F.x<1.5){
  a=exp(-r*r*6.8)*(1.-smoothstep(.75,1.,r));
 }else{
  float spikes=(exp(-abs(p.x)*49.)+exp(-abs(p.y)*49.))*exp(-r*3.8);
  a=exp(-r*r*19.)*.94+exp(-r*r*5.2)*.20+spikes*.53;
  a*=(1.-smoothstep(.77,1.,r));
 }
 gl_FragColor=vec4(C.rgb*a*C.a*lum,a*C.a);
}`;

  const { sin, cos, PI, exp, min, max, abs, pow, sqrt, hypot, floor } = Math;
  const TAU = PI * 2;
  const clamp = (x, a = 0, b = 1) => max(a, min(b, x));
  const mix = (a, b, k) => a + (b - a) * k;

  const INTERACTIVE_SELECTOR =
    "a, button, input, textarea, select, .card, .pub-card, .profile-card, .award-row, .top-nav";

  const GeminiBackdrop = (function () {
    let initialized = false;
    let enabled = false;
    let rafId = null;

    let data = null;
    let surface = null;
    let gl = null;
    let soft = null;
    let program = null;
    let loc = {};
    let sky = null;
    let bg = null;
    let fx = null;
    let grain = null;

    let seed = 22789;
    function rnd() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    let W = 1,
      H = 1,
      D = 1,
      U = 1,
      R = 1;
    let stars = [];
    let bursts = [];
    let sprites = [];
    let lite = [];

    const state = {
      x: 0,
      y: 0,
      tx: 0,
      ty: 0,
      rx: 0,
      ry: 0,
      yaw: 0,
      pitch: 0,
      zoom: 1,
      z: 1,
      velX: 0,
      velY: 0,
      held: false,
      inside: false,
    };

    let clock = 0;
    let now = 0;
    let last = 0;
    let lastDraw = 0;
    let dirty = true;

    let pointerId = -1;
    let lastX = 0;
    let lastY = 0;
    let moved = 0;

    const reduce =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");

    function startWebGL() {
      try {
        gl = surface.getContext("webgl", {
          alpha: false,
          antialias: false,
          preserveDrawingBuffer: false,
          powerPreference: "low-power",
        });
        if (!gl) throw new Error("WebGL unavailable");
        program = gl.createProgram();
        const compile = (code, type) => {
          const sh = gl.createShader(type);
          gl.shaderSource(sh, code);
          gl.compileShader(sh);
          if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
            throw new Error(gl.getShaderInfoLog(sh));
          }
          gl.attachShader(program, sh);
        };
        compile(VERTEX_SRC, gl.VERTEX_SHADER);
        compile(FRAGMENT_SRC, gl.FRAGMENT_SHADER);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
          throw new Error(gl.getProgramInfoLog(program));
        }
        gl.useProgram(program);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        for (const [k, size, off] of [
          ["pos", 4, 0],
          ["color", 4, 4],
          ["kind", 2, 8],
        ]) {
          const l = gl.getAttribLocation(program, k);
          gl.enableVertexAttribArray(l);
          gl.vertexAttribPointer(l, size, gl.FLOAT, false, 40, off * 4);
        }
        for (const k of ["rotation", "view", "pulse", "time", "height"]) {
          loc[k] = gl.getUniformLocation(program, k);
        }
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.disable(gl.DEPTH_TEST);
        gl.clearColor(0, 0, 0, 1);
        surface.addEventListener(
          "webglcontextlost",
          (e) => {
            e.preventDefault();
            initFallback2D();
            resize();
          },
          { once: true }
        );
      } catch (err) {
        initFallback2D();
      }
    }

    function initFallback2D() {
      gl = null;
      if (soft) return;
      const cv = document.createElement("canvas");
      cv.id = "celestiaGalaxy";
      surface.replaceWith(cv);
      surface = cv;
      soft = cv.getContext("2d", { alpha: false });
      for (let j = 0; j < data.length; j += 10) {
        const k = data[j + 8];
        const keep = k === 2 || (k === 0 ? (j / 10) % 3 === 0 : (j / 10) % 5 === 0);
        if (keep) lite.push(j);
      }
      const colors = [
        [85, 147, 255],
        [132, 115, 255],
        [205, 155, 255],
        [255, 229, 183],
        [193, 224, 255],
      ];
      for (const c of colors) {
        const scv = document.createElement("canvas");
        scv.width = scv.height = 64;
        const ct = scv.getContext("2d");
        const g = ct.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, "rgb(" + c.join(",") + ")");
        g.addColorStop(0.37, "rgba(" + c.join(",") + ",.54)");
        g.addColorStop(0.78, "rgba(" + c.join(",") + ",.06)");
        g.addColorStop(1, "rgba(" + c.join(",") + ",0)");
        ct.fillStyle = g;
        ct.fillRect(0, 0, 64, 64);
        sprites.push(scv);
      }
    }

    function glow(c, x, y, r, col, alpha, ratio = 1) {
      if (r <= 0 || alpha <= 0) return;
      c.save();
      c.translate(x, y);
      c.scale(1, ratio);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, "rgba(" + col + "," + alpha + ")");
      g.addColorStop(0.45, "rgba(" + col + "," + alpha * 0.44 + ")");
      g.addColorStop(1, "rgba(" + col + ",0)");
      c.fillStyle = g;
      c.fillRect(-r, -r, r * 2, r * 2);
      c.restore();
    }

    function four(c, x, y, r, opacity, a = 0, s = 1) {
      if (opacity < 0.01 || r < 0.1) return;
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.scale(r * s, r);
      c.globalAlpha = clamp(opacity);
      c.fillStyle = "#e6f4ff";
      c.beginPath();
      c.moveTo(0, -1);
      c.bezierCurveTo(0.075, -0.24, 0.14, -0.09, 0.84, 0);
      c.bezierCurveTo(0.14, 0.09, 0.075, 0.24, 0, 1);
      c.bezierCurveTo(-0.075, 0.24, -0.14, 0.09, -0.84, 0);
      c.bezierCurveTo(-0.14, -0.09, -0.075, -0.24, 0, -1);
      c.fill();
      c.restore();
    }

    function resize() {
      if (!initialized) return;
      W = Math.max(1, window.innerWidth);
      H = Math.max(1, window.innerHeight);
      U = min(W, H);
      D = min(window.devicePixelRatio || 1, 2, sqrt(3800000 / W / H));
      R = U * 0.48;

      for (const c of [sky, bg, fx, grain]) {
        c.canvas.width = Math.round(W * D);
        c.canvas.height = Math.round(H * D);
        c.setTransform(D, 0, 0, D, 0, 0);
      }

      const gd = min(D, 1.55, sqrt(2500000 / W / H));
      surface.width = Math.round(W * gd);
      surface.height = Math.round(H * gd);
      if (gl) gl.viewport(0, 0, surface.width, surface.height);
      else if (soft) soft.setTransform(gd, 0, 0, gd, 0, 0);

      const g = sky.createLinearGradient(W * 0.25, H, W * 0.8, -H * 0.18);
      ["#03091e", "#071338", "#102554", "#1c427b", "#30669b"].forEach((col, j) =>
        g.addColorStop(j / 4, col)
      );
      sky.fillStyle = g;
      sky.fillRect(0, 0, W, H);
      glow(sky, W * 0.94, H * 0.045, W * 0.54, "95,183,239", 0.52, (H / W) * 1.3);
      glow(sky, W * 0.13, H * 0.12, W * 0.49, "58,77,166", 0.5, (H / W) * 1.1);
      glow(sky, W * 0.84, H * 0.92, W * 0.43, "13,58,140", 0.65, (H / W) * 1.6);
      glow(sky, W * 0.28, H * 0.95, W * 0.6, "0,4,24", 0.67, (H / W) * 1.3);
      glow(sky, W * 0.5, H * 0.5, R * 1.75, "43,42,111", 0.31);

      const img = grain.createImageData(grain.canvas.width, grain.canvas.height);
      for (let i = 0; i < img.data.length; i += 4) {
        const val = Math.random() * 255;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = val;
        img.data[i + 3] = 255;
      }
      grain.putImageData(img, 0, 0);

      seed = 23947;
      stars = [];
      for (let i = 0; i < clamp(Math.round((W * H) / 13000), 48, 148); i++) {
        let x, y;
        for (let j = 0; j < 38; j++) {
          x = rnd();
          y = rnd();
          if (stars.every((p) => hypot((x - p.x) * W, (y - p.y) * H) > 0.047 * U)) break;
        }
        const z = rnd();
        const large = i % 13 === 5;
        stars.push({
          x,
          y,
          z,
          r: (large ? 5.6 + 2.9 * rnd() : 1.8 + z * 2.7) * clamp(U / 730, 0.73, 1.29),
          phase: rnd() * TAU,
          large,
        });
      }
      dirty = true;
    }

    function tap(x, y) {
      const pieces = Array.from({ length: 36 }, (_, i) => ({
        a: ((i + 0.8 * rnd()) * TAU) / 36,
        v: 0.1 + 0.65 * rnd(),
        r: 1.4 + rnd() * 4.6,
        k: rnd(),
      }));
      bursts.push({ x, y, t: now, pieces });
      if (bursts.length > 5) bursts.shift();
      dirty = true;
    }

    function updatePoint(e) {
      state.tx = (2 * e.clientX) / W - 1;
      state.ty = (2 * e.clientY) / H - 1;
      state.inside = true;
      dirty = true;
    }

    function isOpenBackdrop(target) {
      if (!target || !target.closest) return true;
      return !target.closest(INTERACTIVE_SELECTOR);
    }

    function onPointerDown(e) {
      if (!enabled || e.button !== 0) return;
      updatePoint(e);
      if (isOpenBackdrop(e.target)) {
        pointerId = e.pointerId;
        state.held = true;
        lastX = e.clientX;
        lastY = e.clientY;
        moved = 0;
        state.velX = state.velY = 0;
      } else {
        // Clicking anywhere on cards still triggers a subtle Celestia starlight ripple!
        tap(e.clientX, e.clientY);
      }
    }

    function onPointerMove(e) {
      if (!enabled) return;
      if (state.held && pointerId !== e.pointerId) return;
      updatePoint(e);
      if (!state.held) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      moved += hypot(dx, dy);
      state.yaw += (dx * 4.2) / U;
      state.pitch += (dy * 4.2) / U;
      state.velX = clamp((dx * 4.2) / U, -0.14, 0.14);
      state.velY = clamp((dy * 4.2) / U, -0.14, 0.14);
    }

    function onPointerUp(e) {
      if (!enabled) return;
      if (pointerId !== e.pointerId) return;
      pointerId = -1;
      state.held = false;
      if (moved < 8 && e.type === "pointerup") {
        tap(e.clientX, e.clientY);
      }
      if (e.pointerType !== "mouse") {
        state.tx = state.ty = 0;
        state.inside = false;
      }
    }

    function onPointerLeave() {
      if (!enabled || state.held) return;
      state.inside = false;
      state.tx = state.ty = 0;
      dirty = true;
    }

    function onDblClick(e) {
      if (!enabled || !isOpenBackdrop(e.target)) return;
      state.yaw = state.pitch = state.velX = state.velY = 0;
      state.zoom = 1;
      dirty = true;
    }

    function onVisibilityChange() {
      if (!enabled) return;
      if (document.visibilityState === "hidden") stopLoop();
      else startLoop();
    }

    function drawGalaxy(ax, ay, az, t, px, py, pulse) {
      const scale = R * state.z;
      const b = pulse;
      const age = b ? now - b.t : 10;
      const wave = b ? max(0, 1 - age / 1.55) ** 2 : 0;

      if (gl) {
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform3f(loc.rotation, ax, ay, az);
        gl.uniform4f(loc.view, (px * 2) / H, (py * 2) / H, (scale * 2) / H, H / W);
        gl.uniform4f(
          loc.pulse,
          b ? ((b.x - W / 2) * 2) / H : 0,
          b ? ((H / 2 - b.y) * 2) / H : 0,
          (age * 1.05 * U) / H,
          wave
        );
        gl.uniform1f(loc.time, t);
        gl.uniform1f(loc.height, surface.height);
        gl.drawArrays(gl.POINTS, 0, data.length / 10);
      } else if (soft) {
        soft.globalAlpha = 1;
        soft.globalCompositeOperation = "source-over";
        soft.fillStyle = "#000";
        soft.fillRect(0, 0, W, H);
        soft.globalCompositeOperation = "lighter";
        const a = cos(ax),
          b1 = sin(ax),
          c = cos(ay),
          d = sin(ay),
          e = cos(az),
          f = sin(az);
        for (const j of lite) {
          let x = data[j],
            y = data[j + 1],
            z = data[j + 2];
          const k = data[j + 8];
          const rad = hypot(x, y);
          const th = t * (0.017 + 0.043 * exp(-3 * rad));
          const co = cos(th),
            si = sin(th);
          [x, y] = [x * co - y * si, x * si + y * co];
          [y, z] = [y * a - z * b1, y * b1 + z * a];
          [x, z] = [x * c - z * d, x * d + z * c];
          [x, y] = [x * e - y * f, x * f + y * e];
          const lens = 4.9 / (4.9 - z);
          let dx = W / 2 + px + x * lens * scale;
          let dy = H / 2 - py - y * lens * scale;
          const r = max(0.55, data[j + 3] * lens * scale);
          let power = 0.34 + 0.66 * sqrt(abs(cos(ax) * cos(ay)));
          if (b) {
            const dr = hypot(dx - b.x, dy - b.y) || 1;
            const w = exp(-pow((dr - age * 0.525 * U) / (0.0375 * H), 2)) * wave;
            dx += ((dx - b.x) / dr) * w * 0.0165 * H;
            dy += ((dy - b.y) / dr) * w * 0.0165 * H;
            power *= 1 + w * 1.45;
          }
          if (dx + r < 0 || dx - r > W || dy + r < 0 || dy - r > H) continue;
          const red = data[j + 4],
            green = data[j + 5],
            blue = data[j + 6],
            alpha = data[j + 7] * power;
          const ci =
            red > 0.9 && green > 0.72
              ? 3
              : red > 0.65 && green < 0.68
              ? 2
              : green > 0.64
              ? 0
              : red > 0.38
              ? 1
              : 0;
          if (k < 0.5) {
            soft.globalAlpha = clamp(alpha * 2.5);
            soft.drawImage(sprites[ci], dx - r, dy - r, 2 * r, 2 * r);
          } else if (k < 1.5) {
            soft.globalAlpha = clamp(alpha * 1.5);
            soft.fillStyle =
              "rgb(" + floor(red * 255) + "," + floor(green * 255) + "," + floor(blue * 255) + ")";
            soft.fillRect(dx - r * 0.38, dy - r * 0.38, max(0.7, r * 0.76), max(0.7, r * 0.76));
          } else {
            soft.globalAlpha = clamp(alpha);
            soft.drawImage(sprites[ci], dx - r, dy - r, r * 2, r * 2);
            four(soft, dx, dy, r * 0.57, alpha * 0.62, 0, 0.72);
          }
        }
        soft.globalAlpha = 1;
        soft.globalCompositeOperation = "source-over";
      }
    }

    function frame(stamp) {
      if (!enabled) return;
      rafId = window.requestAnimationFrame(frame);
      if (last && stamp - lastDraw < (gl ? 15 : 29)) return;
      const dt = last ? min(0.06, (stamp - last) * 0.001) : 0.016;
      last = lastDraw = stamp;
      now += dt;
      const still = reduce ? reduce.matches : false;
      if (!still) clock += dt;

      const s = state;
      if (!s.held) {
        if (!still) {
          s.yaw += s.velX * dt * 42;
          s.pitch += s.velY * dt * 42;
        }
        s.velX *= exp(-dt * 8.8);
        s.velY *= exp(-dt * 8.8);
      }
      const k = 1 - exp(-dt * (s.held ? 24 : 8));
      s.x = mix(s.x, s.tx, k);
      s.y = mix(s.y, s.ty, k);
      s.rx = mix(s.rx, s.pitch, k);
      s.ry = mix(s.ry, s.yaw, k);
      s.z = mix(s.z, s.zoom, k);

      if (
        still &&
        !dirty &&
        !bursts.length &&
        abs(s.tx - s.x) + abs(s.ty - s.y) + abs(s.zoom - s.z) + abs(s.pitch - s.rx) + abs(s.yaw - s.ry) < 0.0005
      ) {
        return;
      }
      dirty = false;

      const t = clock;
      const ax = 0.72 + 0.078 * sin(t * 0.33) + s.y * 0.29 + s.rx;
      const ay = 0.12 + s.x * 0.29 + s.ry;
      const az = 0.25 + 0.037 * sin(t * 0.35) + s.x * 0.025;
      const cx = s.x * U * 0.016;
      const cy = U * (0.01 * sin(t * 0.68) - s.y * 0.014);

      bursts = bursts.filter((b) => now - b.t < 1.6);
      const newest = bursts[bursts.length - 1];
      drawGalaxy(ax, ay, az, t, cx, cy, newest);

      bg.clearRect(0, 0, W, H);
      fx.clearRect(0, 0, W, H);

      const mx = ((s.x + 1) * W) / 2;
      const my = ((s.y + 1) * H) / 2;
      glow(bg, W / 2 + cx, H / 2 - cy, R * 1.2, "55,78,186", 0.12);
      if (s.inside) glow(bg, mx, my, R * 0.41, "103,169,248", 0.12);

      for (const p of stars) {
        let x = ((p.x + t * (0.0008 + 0.0012 * p.z)) % 1) * W + cos(t * 0.33 + p.phase) * 8 - s.x * p.z * 21;
        let y = p.y * H + sin(t * 0.55 + p.phase) * 9 - s.y * p.z * 13;
        const d = hypot(x - mx, y - my) || 1;
        let r = p.r;
        let extra = 0;
        if (s.inside) {
          const gVal = exp(-pow(d / (U * 0.14), 2)) * U * 0.047;
          x += ((x - mx) * gVal) / d;
          y += ((y - my) * gVal) / d;
        }
        for (const b of bursts) {
          const bd = hypot(x - b.x, y - b.y) || 1;
          const age = now - b.t;
          const amp = exp(-pow((bd - age * U * 0.525) / (U * 0.08), 2)) * max(0, 1 - age / 1.55);
          x += ((x - b.x) * amp * U * 0.058) / bd;
          y += ((y - b.y) * amp * U * 0.058) / bd;
          extra += amp;
        }
        let alpha = 0.36 + 0.34 * (0.5 + 0.5 * sin(t * (0.68 + p.z) + p.phase)) + 0.21 * p.z;
        const edge = clamp((hypot(x - W / 2, y - H / 2) / (R * s.z) - 0.35) * 3, 0.2, 1);
        alpha *= edge;
        r *= 1 + 0.17 * sin(t * 1.25 + p.phase) + extra * 1.5;
        if (p.large || extra > 0.28) glow(bg, x, y, r * 2.5, "154,216,255", 0.3 * alpha);
        four(bg, x, y, r, alpha + extra * 0.52, 0.1 * sin(t * 0.62 + p.phase) + extra * 0.39, 0.83);
      }

      const X = W / 2 + cx;
      const Y = H / 2 - cy;
      glow(fx, X, Y, R * state.z * 0.28, "170,194,255", 0.15);
      glow(fx, X, Y, R * state.z * 0.11, "255,222,187", 0.18);
      four(fx, X, Y, R * state.z * 0.12, 0.43 + 0.14 * sin(t * 0.9), 0.04, 0.42);

      for (const b of bursts) {
        const age = now - b.t;
        const h = age / 1.6;
        const kFade = 1 - h;
        const br = age * U * 0.525;
        glow(fx, b.x, b.y, U * (0.065 + 0.14 * h), "167,218,255", 0.38 * kFade ** 3);
        for (let j = 0; j < 2; j++) {
          const rr = br - j * U * 0.05;
          if (rr <= 0) continue;
          const width = 0.031 * U;
          const gr = fx.createRadialGradient(b.x, b.y, max(0, rr - width), b.x, b.y, rr + width);
          for (const [f, a] of [
            [0, 0],
            [0.38, 0.07],
            [0.49, 0.17],
            [0.506, 0.39],
            [0.55, 0.13],
            [1, 0],
          ]) {
            gr.addColorStop(f, "rgba(176,222,255," + a * kFade * kFade * (j ? 0.39 : 1) + ")");
          }
          fx.fillStyle = gr;
          fx.fillRect(b.x - rr - width, b.y - rr - width, 2 * (rr + width), 2 * (rr + width));
        }
        for (const p of b.pieces) {
          const pr = U * p.v * (1 - exp(-age * 2.7)) * 0.75;
          const pa = p.a + 0.19 * h;
          four(
            fx,
            b.x + cos(pa) * pr,
            b.y + sin(pa) * pr,
            (p.r * kFade * U) / 680,
            kFade * (0.6 + p.k),
            pa + h,
            0.85
          );
        }
      }
    }

    function init() {
      if (initialized) return;
      const skyCv = document.getElementById("celestiaSky");
      const starsCv = document.getElementById("celestiaStars");
      surface = document.getElementById("celestiaGalaxy");
      const fxCv = document.getElementById("celestiaEffects");
      const grainCv = document.getElementById("celestiaGrain");
      if (!skyCv || !starsCv || !surface || !fxCv || !grainCv) return;

      initialized = true;
      data = buildGalaxyData();
      sky = skyCv.getContext("2d");
      bg = starsCv.getContext("2d");
      fx = fxCv.getContext("2d");
      grain = grainCv.getContext("2d");

      startWebGL();
      resize();

      window.addEventListener("resize", resize, { passive: true });
      window.addEventListener("pointerdown", onPointerDown, { passive: true });
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("pointerup", onPointerUp, { passive: true });
      window.addEventListener("pointercancel", onPointerUp, { passive: true });
      document.addEventListener("pointerleave", onPointerLeave, { passive: true });
      window.addEventListener("dblclick", onDblClick, { passive: true });
      document.addEventListener("visibilitychange", onVisibilityChange);
    }

    function startLoop() {
      if (rafId !== null) return;
      last = 0;
      rafId = window.requestAnimationFrame(frame);
    }

    function stopLoop() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    return {
      setDark() {
        // Celestia's cosmic sky works across both light frosted cards and dark glass cards
      },
      setEnabled(nextEnabled, withPulse) {
        enabled = !!nextEnabled;
        if (enabled) {
          init();
          resize();
          if (withPulse) tap(W * 0.56, H * 0.48);
          if (document.visibilityState !== "hidden") startLoop();
        } else {
          stopLoop();
        }
      },
    };
  })();

  window.GeminiBackdrop = GeminiBackdrop;
})();
