/* ==========================================================================
   Original WebGL2 + GLSL Interactive Gemini-Palette Milky Way Backdrop
   Features:
   - Diagonal sweeping Milky Way nebula band (domain-warped FBM star clouds,
     luminous galactic core & soft cosmic dust lanes)
   - 3-depth parallax starfield concentrated along the galactic plane +
     delicate 4-point Gemini diamond sparkles
   - Seamless Light Mode (airy celestial starlight mist) & Dark Mode
     (deep midnight sapphire-indigo-cyan Milky Way)
   - Critically-damped pointer spring physics (3D starfield parallax & glow)
   - Multi-ring click/tap stardust ripple wave & luminous flash burst
   - Graceful Canvas 2D fallback + automatic tab-visibility pause
   ========================================================================== */

(function () {
  "use strict";

  const VERTEX_SHADER_SRC = `#version 300 es
    out vec2 vUv;
    void main() {
      vec2 pos = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
      vUv = pos;
      gl_Position = vec4(pos * 2.0 - 1.0, 0.0, 1.0);
    }
  `;

  const FRAGMENT_SHADER_SRC = `#version 300 es
    precision highp float;

    in vec2 vUv;
    out vec4 fragColor;

    uniform vec2  u_res;
    uniform float u_time;
    uniform float u_dark;
    uniform vec2  u_pointer;
    uniform vec2  u_pointerVel;
    uniform vec4  u_taps[3];

    mat2 rot2(float a) {
      float c = cos(a);
      float s = sin(a);
      return mat2(c, -s, s, c);
    }

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    vec2 hash22(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.xx + p3.yz) * p3.zy);
    }

    float valueNoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      float a = hash12(i);
      float b = hash12(i + vec2(1.0, 0.0));
      float c = hash12(i + vec2(0.0, 1.0));
      float d = hash12(i + vec2(1.0, 1.0));
      return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
    }

    // Smooth 4-octave fractal Brownian motion for organic cosmic nebula clouds
    float fbm(vec2 p) {
      float v = 0.0;
      float amp = 0.52;
      mat2 m = mat2(0.80, 0.60, -0.60, 0.80);
      for (int i = 0; i < 4; i++) {
        v += amp * valueNoise(p);
        p = m * p * 2.04 + vec2(13.7, 9.2);
        amp *= 0.5;
      }
      return v;
    }

    // Rotate screen coords into galactic-band frame (sweeping diagonal bottom-left -> top-right)
    vec2 toGalacticCoords(vec2 p, vec2 ptrShift) {
      vec2 g = rot2(-0.46) * (p + ptrShift);
      // Gentle S-curve arch across the sky like a real Milky Way panorama
      g.y += sin(g.x * 1.45 + 0.3) * 0.075;
      return g;
    }

    // Render the volumetric Milky Way river + Gemini atmospheric glow
    vec3 sampleMilkyWay(vec2 uv, float aspect, float t, float dark, vec2 ptr) {
      vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
      vec2 ptrP = (ptr - 0.5) * vec2(aspect, 1.0);

      vec2 g = toGalacticCoords(p, -ptrP * 0.06);

      // Slow organic drift along the galactic river
      vec2 flow = vec2(t * 0.022, -t * 0.008);

      // Two-stage domain warping for silky nebula wisps
      float warp1 = fbm(g * vec2(1.75, 2.55) + flow);
      float warp2 = fbm(g * vec2(2.85, 3.80) - flow * 0.8 + vec2(warp1 * 1.35, -warp1 * 0.9));
      float dustNoise = fbm(g * vec2(3.60, 5.20) + vec2(warp2 * 1.1, warp1 * 0.8) + flow * 0.5);

      // Galactic band cross-section envelopes
      float coreBand  = exp(-pow(g.y / (0.21 + 0.07 * warp1), 2.0));
      float wideHalo  = exp(-pow(g.y / (0.50 + 0.10 * warp2), 2.0));
      float ridgeCore = exp(-pow((g.y + (warp2 - 0.5) * 0.14) / 0.085, 2.0));

      // Subtle dark cosmic dust rift weaving along the Milky Way core
      float dustRift = smoothstep(0.46, 0.78, dustNoise) * exp(-pow((g.y - 0.02) / 0.11, 2.0));

      // Nebula density variations along the galactic length
      float nebulaCloud = smoothstep(0.24, 0.84, warp2) * coreBand;
      float cyanFilament = smoothstep(0.42, 0.88, warp1 * 0.65 + warp2 * 0.5) * coreBand;
      float violetMist = smoothstep(0.30, 0.82, fbm(g * 2.1 - flow * 0.6 + 4.3)) * wideHalo;

      // Soft pointer-following celestial bloom
      float ptrBloom = exp(-dot(p - ptrP * 0.78, p - ptrP * 0.78) * 3.8);

      // --- Dark Mode: Deep velvety cosmos + radiant Gemini blue/violet/cyan Milky Way ---
      vec3 darkBase = mix(vec3(0.020, 0.032, 0.078), vec3(0.042, 0.068, 0.155), wideHalo * 0.75);
      vec3 darkCol = darkBase;
      darkCol += vec3(0.11, 0.30, 0.76) * wideHalo * (0.42 + 0.45 * warp1);
      darkCol += vec3(0.30, 0.22, 0.74) * violetMist * 0.58;
      darkCol += vec3(0.06, 0.56, 0.78) * cyanFilament * 0.65;
      darkCol += vec3(0.28, 0.56, 0.98) * nebulaCloud * 0.55;
      // Luminous pearl-silver starlight spine along the galactic center
      darkCol += vec3(0.76, 0.88, 1.00) * ridgeCore * (0.28 + 0.36 * warp2);
      // Carve subtle realistic dark interstellar dust rifts
      darkCol *= (1.0 - dustRift * 0.38);
      // Soft interactive cursor aura
      darkCol += vec3(0.14, 0.34, 0.68) * ptrBloom * 0.32;

      // --- Light Mode: Airy pearl-sky canvas + luminous pastel-sapphire Milky Way mist ---
      vec3 lightBase = vec3(0.945, 0.956, 0.988);
      vec3 lightCol = lightBase;
      lightCol = mix(lightCol, vec3(0.72, 0.83, 0.99), wideHalo * (0.48 + 0.25 * warp1));
      lightCol = mix(lightCol, vec3(0.76, 0.72, 0.99), violetMist * 0.44);
      lightCol = mix(lightCol, vec3(0.56, 0.87, 0.99), cyanFilament * 0.46);
      lightCol = mix(lightCol, vec3(0.42, 0.64, 0.98), nebulaCloud * 0.36);
      // Luminous bright starlight ribbon in the center of the daytime galaxy
      lightCol += vec3(0.12, 0.14, 0.18) * ridgeCore * (0.42 + 0.30 * warp2);
      lightCol = mix(lightCol, lightCol * vec3(0.90, 0.93, 0.98), dustRift * 0.24);
      lightCol += vec3(0.08, 0.13, 0.20) * ptrBloom * 0.34;

      return mix(lightCol, darkCol, dark);
    }

    // 3-depth parallax starfield concentrated along the Milky Way river
    vec3 renderStarfield(vec2 uv, float aspect, float t, float dark, vec2 ptr, vec2 rippleShift, float rippleGlow) {
      vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
      vec2 ptrP = (ptr - 0.5) * vec2(aspect, 1.0);
      vec3 stars = vec3(0.0);

      for (int layer = 0; layer < 3; layer++) {
        float fl = float(layer);
        // Layer 0: dense fine Milky Way star-dust; Layer 1: medium stars; Layer 2: hero Gemini sparkles
        float gridScale  = (layer == 0) ? 28.0 : ((layer == 1) ? 14.5 : 7.2);
        float parallax   = (layer == 0) ? 0.025 : ((layer == 1) ? 0.055 : 0.105);
        float driftSpeed = (layer == 0) ? 0.010 : ((layer == 1) ? 0.020 : 0.034);

        vec2 layerP = p - ptrP * parallax + rippleShift * (0.28 + fl * 0.18);
        vec2 gBand = toGalacticCoords(layerP, vec2(0.0));
        float bandDensity = exp(-pow(gBand.y / (layer == 0 ? 0.26 : 0.42), 2.0));

        vec2 drift = vec2(t * driftSpeed, -t * driftSpeed * 0.35);
        vec2 sp = layerP * gridScale + drift;
        vec2 cell = floor(sp);
        vec2 f = fract(sp) - 0.5;

        vec2 rnd = hash22(cell + fl * 73.19);
        float rnd3 = hash12(cell * 1.37 + fl * 19.3);

        // Concentrate stars organically along the Milky Way band while leaving gentle background stars
        float threshold = mix(0.84, 0.36, bandDensity);
        if (layer == 2) threshold = mix(0.92, 0.68, bandDensity);

        if (rnd.x > threshold) {
          vec2 jitter = (rnd - 0.5) * 0.64;

          // Subtle kinetic cursor parting on nearer layers
          vec2 worldStar = (cell + 0.5 + jitter - drift) / gridScale;
          vec2 toPtr = worldStar - ptrP;
          float dPtr = length(toPtr);
          vec2 brush = (dPtr > 0.001)
            ? (toPtr / dPtr) * exp(-dPtr * dPtr * 22.0) * (0.04 + fl * 0.045)
            : vec2(0.0);

          vec2 d = f - jitter - brush * gridScale * 0.25;
          float twinkle = 0.58 + 0.42 * sin(t * (1.4 + rnd.y * 2.8) + rnd3 * 42.0);
          float sizeBoost = 0.65 + 0.85 * rnd3;

          float core = exp(-dot(d, d) * (layer == 0 ? 185.0 : (layer == 1 ? 120.0 : 88.0)) / sizeBoost);
          float spark = 0.0;
          if (layer >= 1 && rnd3 > 0.45) {
            // Crisp 4-point Gemini starlight spikes on brighter stars
            float sx = exp(-(abs(d.x) * 58.0 + abs(d.y) * 9.5));
            float sy = exp(-(abs(d.y) * 58.0 + abs(d.x) * 9.5));
            float diag = exp(-(abs(d.x) * 26.0 + abs(d.y) * 26.0));
            spark = (sx + sy) * 0.42 + diag * 0.55;
          }

          float lum = (core + spark * (layer == 2 ? 0.95 : 0.45)) * twinkle * (1.0 + rippleGlow * 0.75);

          // Natural star color temperatures tinted toward the Gemini sapphire-cyan-lavender spectrum
          vec3 sTint = mix(vec3(0.76, 0.88, 1.00), vec3(0.48, 0.86, 1.00), rnd.y);
          if (rnd3 > 0.78) sTint = mix(sTint, vec3(0.78, 0.70, 1.00), 0.65);

          vec3 lightStarCol = mix(vec3(0.18, 0.46, 0.96), vec3(0.12, 0.72, 0.95), rnd.y);
          vec3 finalCol = mix(lightStarCol * 0.78, sTint, dark);
          float layerWeight = (layer == 0) ? 0.55 : ((layer == 1) ? 0.78 : 0.95);
          stars += finalCol * lum * layerWeight * mix(0.68, 1.05, dark);
        }
      }
      return stars;
    }

    void main() {
      vec2 uv = vUv;
      float aspect = u_res.x / max(u_res.y, 1.0);
      float t = u_time;

      // Multi-ring click/tap stardust ripples (up to 3 simultaneous)
      vec2 rippleOffset = vec2(0.0);
      float rippleLight = 0.0;

      for (int i = 0; i < 3; i++) {
        vec4 tap = u_taps[i];
        float age = tap.z;
        float strength = tap.w;
        if (strength > 0.001 && age >= 0.0 && age < 3.4) {
          vec2 delta = (uv - tap.xy) * vec2(aspect, 1.0);
          float dist = length(delta);
          float onset = smoothstep(0.0, 0.045, age);
          float front = age * 0.76;
          float width = 0.048 + age * 0.040;
          float decay = exp(-age * 1.42) * onset * strength;

          float primary = exp(-pow((dist - front) / width, 2.0));
          float echoFront = max(0.0, front - 0.13);
          float echo = exp(-pow((dist - echoFront) / (width * 0.85), 2.0)) * 0.42 * smoothstep(0.08, 0.24, age);
          float flash = exp(-dot(delta, delta) / 0.020) * exp(-age * 4.5) * onset * strength;

          vec2 dir = delta / max(dist, 0.0005);
          float ring = (primary + echo) * decay;
          rippleOffset += dir * ring * 0.028;
          rippleLight += ring * 0.58 + flash * 0.72;
        }
      }

      // Layer 1: Sweeping Milky Way nebula with subtle chromatic ripple refraction
      vec3 bgR = sampleMilkyWay(uv + rippleOffset * 1.16, aspect, t, u_dark, u_pointer);
      vec3 bgG = sampleMilkyWay(uv + rippleOffset * 1.00, aspect, t, u_dark, u_pointer);
      vec3 bgB = sampleMilkyWay(uv + rippleOffset * 0.84, aspect, t, u_dark, u_pointer);
      vec3 color = vec3(bgR.r, bgG.g, bgB.b);

      // Layer 2: 3-depth parallax starfield & Gemini diamond sparkles
      color += renderStarfield(uv, aspect, t, u_dark, u_pointer, rippleOffset, rippleLight);

      // Luminous ripple ring shimmer
      vec3 rippleTint = mix(vec3(0.22, 0.54, 0.98), vec3(0.48, 0.86, 1.00), u_dark);
      color += rippleTint * rippleLight * mix(0.26, 0.42, u_dark);

      // Layer 3: Subtle 1px TPDF film grain (eliminates 8-bit banding cleanly)
      float g1 = hash12(gl_FragCoord.xy + fract(t * 0.07) * 19.0);
      float g2 = hash12(gl_FragCoord.xy * 1.13 + 7.31);
      float tpdfGrain = (g1 + g2 - 1.0) * mix(0.015, 0.020, u_dark);
      color = clamp(color + tpdfGrain, 0.0, 1.0);

      fragColor = vec4(color, 1.0);
    }
  `;

  function compileShader(gl, type, src) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const info = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error("GLSL compile error: " + info);
    }
    return shader;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const info = gl.getProgramInfoLog(prog);
      gl.deleteProgram(prog);
      throw new Error("GLSL link error: " + info);
    }
    return prog;
  }

  function stepSpring(state, targetX, targetY, omega, dt) {
    if (dt <= 0) return;
    const expTerm = Math.exp(-omega * dt);
    const dx = state.x - targetX;
    const bx = state.vx + omega * dx;
    state.x = targetX + (dx + bx * dt) * expTerm;
    state.vx = (state.vx - bx * omega * dt) * expTerm;

    const dy = state.y - targetY;
    const by = state.vy + omega * dy;
    state.y = targetY + (dy + by * dt) * expTerm;
    state.vy = (state.vy - by * omega * dt) * expTerm;
  }

  const GeminiBackdrop = (function () {
    let canvas = null;
    let gl = null;
    let ctx2d = null;
    let program = null;
    let vao = null;
    let uniforms = null;

    let initialized = false;
    let enabled = false;
    let rafId = null;
    let lastTs = 0;
    let elapsed = 0;
    let targetDark = 0;
    let currentDark = 0;

    const pointerTarget = { x: 0.55, y: 0.52 };
    const pointerSpring = { x: 0.55, y: 0.52, vx: 0, vy: 0 };

    const taps = [
      [0.5, 0.5, 10.0, 0.0],
      [0.5, 0.5, 10.0, 0.0],
      [0.5, 0.5, 10.0, 0.0],
    ];
    let tapCursor = 0;
    const tapFlat = new Float32Array(12);

    const reducedMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function initCanvas() {
      if (initialized) return;
      canvas = document.getElementById("geminiCanvas");
      if (!canvas) return;
      initialized = true;

      try {
        gl = canvas.getContext("webgl2", {
          alpha: false,
          antialias: false,
          depth: false,
          stencil: false,
          powerPreference: "high-performance",
        });
        if (gl) {
          program = createProgram(gl, VERTEX_SHADER_SRC, FRAGMENT_SHADER_SRC);
          vao = gl.createVertexArray();
          uniforms = {
            res: gl.getUniformLocation(program, "u_res"),
            time: gl.getUniformLocation(program, "u_time"),
            dark: gl.getUniformLocation(program, "u_dark"),
            pointer: gl.getUniformLocation(program, "u_pointer"),
            pointerVel: gl.getUniformLocation(program, "u_pointerVel"),
            taps:
              gl.getUniformLocation(program, "u_taps[0]") ||
              gl.getUniformLocation(program, "u_taps"),
          };
        }
      } catch (err) {
        console.warn("[GeminiBackdrop] WebGL2 unavailable, falling back to Canvas 2D:", err);
        gl = null;
      }

      if (!gl) {
        ctx2d = canvas.getContext("2d");
      }

      resize();
      window.addEventListener("resize", resize, { passive: true });
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("pointerdown", onPointerDown, { passive: true });
      document.addEventListener("visibilitychange", onVisibilityChange);
    }

    function resize() {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const w = Math.max(1, Math.floor(window.innerWidth * dpr));
      const h = Math.max(1, Math.floor(window.innerHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      if (gl) {
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
    }

    function onPointerMove(e) {
      if (!enabled) return;
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      pointerTarget.x = Math.max(0, Math.min(1, e.clientX / w));
      pointerTarget.y = Math.max(0, Math.min(1, 1 - e.clientY / h));
    }

    function onPointerDown(e) {
      if (!enabled) return;
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      const ux = Math.max(0, Math.min(1, e.clientX / w));
      const uy = Math.max(0, Math.min(1, 1 - e.clientY / h));
      pointerTarget.x = ux;
      pointerTarget.y = uy;
      taps[tapCursor] = [ux, uy, 0.0, 1.0];
      tapCursor = (tapCursor + 1) % taps.length;
    }

    function onVisibilityChange() {
      if (!enabled) return;
      if (document.visibilityState === "hidden") {
        stopLoop();
      } else {
        startLoop();
      }
    }

    function drawFallback2D() {
      if (!ctx2d || !canvas) return;
      const w = canvas.width;
      const h = canvas.height;
      const grad = ctx2d.createLinearGradient(0, h, w, 0);
      if (currentDark > 0.5) {
        grad.addColorStop(0, "#060b1a");
        grad.addColorStop(0.5, "#172d6e");
        grad.addColorStop(1, "#0a2a47");
      } else {
        grad.addColorStop(0, "#f1f5ff");
        grad.addColorStop(0.5, "#dbeafe");
        grad.addColorStop(1, "#e0f2fe");
      }
      ctx2d.fillStyle = grad;
      ctx2d.fillRect(0, 0, w, h);

      for (let i = 0; i < taps.length; i++) {
        const tap = taps[i];
        if (tap[3] > 0.01 && tap[2] < 2.2) {
          const r = tap[2] * Math.max(w, h) * 0.45;
          const alpha = Math.max(0, (1 - tap[2] / 2.2) * 0.35);
          ctx2d.beginPath();
          ctx2d.arc(tap[0] * w, (1 - tap[1]) * h, r, 0, Math.PI * 2);
          ctx2d.strokeStyle =
            currentDark > 0.5
              ? `rgba(96, 165, 250, ${alpha})`
              : `rgba(26, 115, 232, ${alpha})`;
          ctx2d.lineWidth = 3;
          ctx2d.stroke();
        }
      }
    }

    function frame(ts) {
      if (!enabled) return;
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      if (!reducedMotion) {
        elapsed += dt;
      }

      currentDark += (targetDark - currentDark) * Math.min(1, dt * 6.0);
      stepSpring(pointerSpring, pointerTarget.x, pointerTarget.y, 5.8, dt);

      for (let i = 0; i < taps.length; i++) {
        if (taps[i][3] > 0.0) {
          taps[i][2] += dt;
          if (taps[i][2] > 3.5) {
            taps[i][3] = 0.0;
          }
        }
        tapFlat[i * 4 + 0] = taps[i][0];
        tapFlat[i * 4 + 1] = taps[i][1];
        tapFlat[i * 4 + 2] = taps[i][2];
        tapFlat[i * 4 + 3] = taps[i][3];
      }

      if (gl && program) {
        gl.useProgram(program);
        gl.bindVertexArray(vao);
        gl.uniform2f(uniforms.res, canvas.width, canvas.height);
        gl.uniform1f(uniforms.time, elapsed);
        gl.uniform1f(uniforms.dark, currentDark);
        gl.uniform2f(uniforms.pointer, pointerSpring.x, pointerSpring.y);
        gl.uniform2f(uniforms.pointerVel, pointerSpring.vx, pointerSpring.vy);
        gl.uniform4fv(uniforms.taps, tapFlat);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      } else {
        drawFallback2D();
      }

      rafId = window.requestAnimationFrame(frame);
    }

    function startLoop() {
      if (rafId !== null) return;
      lastTs = 0;
      rafId = window.requestAnimationFrame(frame);
    }

    function stopLoop() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function triggerWelcomePulse() {
      taps[tapCursor] = [0.58, 0.52, 0.0, 0.85];
      tapCursor = (tapCursor + 1) % taps.length;
    }

    return {
      setDark(isDark) {
        targetDark = isDark ? 1.0 : 0.0;
        if (!initialized) {
          currentDark = targetDark;
        }
      },
      setEnabled(nextEnabled, withPulse) {
        enabled = !!nextEnabled;
        if (enabled) {
          initCanvas();
          resize();
          if (withPulse) triggerWelcomePulse();
          if (document.visibilityState !== "hidden") {
            startLoop();
          }
        } else {
          stopLoop();
        }
      },
    };
  })();

  window.GeminiBackdrop = GeminiBackdrop;
})();
