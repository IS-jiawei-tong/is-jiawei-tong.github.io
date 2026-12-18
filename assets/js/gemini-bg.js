/* ==========================================================================
   Original WebGL2 + GLSL Interactive Gemini-Inspired Full-Screen Backdrop
   Features:
   - Multi-lobe volumetric Gaussian gradient (light & dark mode aware)
   - Analytically intersected 3D multi-faceted refractive prism crystal
     with RGB chromatic dispersion, Fresnel bevel ridges & lens bloom
   - Critically-damped pointer spring physics (3D tilt + volumetric follow)
   - Multi-ring click/tap prismatic ripple wave & crystal cleavage pulse
   - Ambient drifting starlight sparkles with pointer repulsion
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

    const float PI = 3.14159265359;

    // 14-plane sculpted 3D crystalline polyhedron (normals normalized, distances d)
    const int NUM_PLANES = 14;
    const vec4 CRYSTAL_PLANES[NUM_PLANES] = vec4[NUM_PLANES](
      // Crown apex facets
      vec4( 0.000,  0.960,  0.280, 0.50),
      vec4( 0.000, -0.960, -0.280, 0.50),
      // Upper crown bevels
      vec4( 0.720,  0.540,  0.436, 0.44),
      vec4(-0.720,  0.540,  0.436, 0.44),
      vec4( 0.720,  0.540, -0.436, 0.44),
      vec4(-0.720,  0.540, -0.436, 0.44),
      // Mid-girdle crisp facets
      vec4( 0.894,  0.050,  0.445, 0.42),
      vec4(-0.894, -0.050,  0.445, 0.42),
      vec4( 0.894, -0.050, -0.445, 0.42),
      vec4(-0.894,  0.050, -0.445, 0.42),
      // Lower pavilion facets
      vec4( 0.660, -0.620,  0.424, 0.45),
      vec4(-0.660, -0.620,  0.424, 0.45),
      vec4( 0.660, -0.620, -0.424, 0.45),
      vec4(-0.660, -0.620, -0.424, 0.45)
    );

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

    float gaussianLobe(vec2 p, vec2 center, vec2 radii) {
      vec2 d = (p - center) / radii;
      return exp(-dot(d, d));
    }

    // Volumetric Gemini atmospheric backdrop (blends smoothly between light & dark palettes)
    vec3 sampleBackdrop(vec2 uv, float aspect, float t, float dark, vec2 ptr) {
      vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
      vec2 ptrP = (ptr - 0.5) * vec2(aspect, 1.0);

      // Slow diagonal atmospheric drift
      float w1 = sin(t * 0.24 + p.x * 1.4 - p.y * 1.1) * 0.06;
      float w2 = cos(t * 0.19 - p.x * 1.1 + p.y * 1.5) * 0.06;
      vec2 q = p + vec2(w1, w2);

      // Orbiting Gaussian light lobes
      vec2 cBlue   = vec2(-0.34 + sin(t * 0.21) * 0.14,  0.18 + cos(t * 0.17) * 0.12) + ptrP * 0.09;
      vec2 cIndigo = vec2( 0.36 + cos(t * 0.18) * 0.15,  0.22 + sin(t * 0.23) * 0.11) - ptrP * 0.07;
      vec2 cCyan   = vec2( 0.28 + sin(t * 0.27) * 0.16, -0.26 + cos(t * 0.20) * 0.12) + ptrP * 0.11;
      vec2 cViolet = vec2(-0.38 + cos(t * 0.22) * 0.12, -0.24 + sin(t * 0.19) * 0.14);
      vec2 cBloom  = vec2( 0.18, 0.06) + ptrP * 0.24;

      float lBlue   = gaussianLobe(q, cBlue,   vec2(0.76, 0.62));
      float lIndigo = gaussianLobe(q, cIndigo, vec2(0.72, 0.58));
      float lCyan   = gaussianLobe(q, cCyan,   vec2(0.68, 0.56));
      float lViolet = gaussianLobe(q, cViolet, vec2(0.70, 0.60));
      float lBloom  = gaussianLobe(p, cBloom,  vec2(0.46, 0.40));

      // Light mode palette: luminous pearl-ice sky with Gemini sapphire, iris & aqua
      vec3 lightCol = vec3(0.925, 0.948, 0.992);
      lightCol = mix(lightCol, vec3(0.56, 0.74, 0.99), lBlue   * 0.52);
      lightCol = mix(lightCol, vec3(0.66, 0.62, 0.99), lIndigo * 0.44);
      lightCol = mix(lightCol, vec3(0.42, 0.86, 0.98), lCyan   * 0.46);
      lightCol = mix(lightCol, vec3(0.76, 0.72, 0.99), lViolet * 0.36);
      lightCol += vec3(0.10, 0.15, 0.22) * lBloom * 0.45;

      // Dark mode palette: cosmic obsidian-sapphire with electric Gemini cobalt, violet & cyan
      vec3 darkCol = vec3(0.028, 0.046, 0.105);
      darkCol += vec3(0.08, 0.27, 0.68) * lBlue   * 0.85;
      darkCol += vec3(0.24, 0.18, 0.62) * lIndigo * 0.78;
      darkCol += vec3(0.03, 0.46, 0.64) * lCyan   * 0.72;
      darkCol += vec3(0.18, 0.10, 0.44) * lViolet * 0.58;
      darkCol += vec3(0.14, 0.34, 0.62) * lBloom  * 0.52;

      return mix(lightCol, darkCol, dark);
    }

    // 4-point Gemini sparkle micro-particles across 2 depth layers
    vec3 renderSparkles(vec2 uv, float aspect, float t, float dark, vec2 ptr) {
      vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
      vec2 ptrP = (ptr - 0.5) * vec2(aspect, 1.0);
      vec3 acc = vec3(0.0);

      for (int layer = 0; layer < 2; layer++) {
        float scale = (layer == 0) ? 7.5 : 13.0;
        float speed = (layer == 0) ? 0.045 : 0.025;
        vec2 drift = vec2(t * speed, sin(t * 0.15 + float(layer) * 2.1) * 0.08);
        vec2 lp = p * scale + drift;
        vec2 cell = floor(lp);
        vec2 f = fract(lp) - 0.5;

        vec2 rnd = hash22(cell + float(layer) * 41.7);
        if (rnd.x > 0.62) {
          vec2 jitter = (rnd - 0.5) * 0.58;
          vec2 worldPos = (cell + 0.5 + jitter - drift) / scale;

          // Subtle pointer repulsion around cursor
          vec2 toPtr = worldPos - ptrP;
          float dPtr = length(toPtr);
          vec2 repel = (dPtr > 0.001) ? (toPtr / dPtr) * exp(-dPtr * dPtr * 18.0) * 0.18 : vec2(0.0);

          vec2 d = f - jitter - repel * scale * 0.25;
          float twinkle = 0.55 + 0.45 * sin(t * (1.8 + rnd.y * 2.4) + rnd.x * 28.0);

          // Soft circular bokeh + crisp 4-point diamond glint
          float dotGlow = exp(-dot(d, d) * 95.0);
          float star = exp(-(abs(d.x) * 28.0 + abs(d.y) * 28.0)) * 0.85
                     + exp(-(abs(d.x) * 65.0 + abs(d.y) * 9.0)) * 0.28
                     + exp(-(abs(d.y) * 65.0 + abs(d.x) * 9.0)) * 0.28;

          float intensity = (dotGlow * 0.55 + star * 0.65) * twinkle;
          vec3 tint = mix(vec3(0.24, 0.52, 0.98), vec3(0.18, 0.82, 0.98), rnd.y);
          vec3 sparkleCol = mix(tint * 0.65, mix(vec3(0.75, 0.88, 1.0), tint, 0.55), dark);
          acc += sparkleCol * intensity * ((layer == 0) ? 0.52 : 0.34);
        }
      }
      return acc;
    }

    // Analytical ray-convex-polyhedron intersection for razor-sharp 3D crystal facets
    struct CrystalHit {
      bool  hit;
      float tNear;
      float tFar;
      vec3  nNear;
      vec3  nFar;
      float edgeGlow;
    };

    CrystalHit intersectCrystal(vec3 ro, vec3 rd) {
      CrystalHit res;
      res.hit = false;
      float tNear = -1e5;
      float tFar  =  1e5;
      int nearIdx = -1;
      vec3 nNear = vec3(0.0, 0.0, 1.0);
      vec3 nFar  = vec3(0.0, 0.0, -1.0);

      for (int i = 0; i < NUM_PLANES; i++) {
        vec3 n = normalize(CRYSTAL_PLANES[i].xyz);
        float d = CRYSTAL_PLANES[i].w;
        float denom = dot(rd, n);
        float num = d - dot(ro, n);

        if (abs(denom) < 1e-6) {
          if (num < 0.0) return res;
        } else {
          float t = num / denom;
          if (denom < 0.0) {
            if (t > tNear) {
              tNear = t;
              nNear = n;
              nearIdx = i;
            }
          } else {
            if (t < tFar) {
              tFar = t;
              nFar = n;
            }
          }
        }
      }

      if (tNear < tFar && tFar > 0.0) {
        res.hit = true;
        res.tNear = max(tNear, 0.0);
        res.tFar = tFar;
        res.nNear = nNear;
        res.nFar = nFar;

        // Exact analytical distance to the nearest bevel ridge on the entry face
        vec3 hitPos = ro + rd * res.tNear;
        float minMargin = 10.0;
        for (int i = 0; i < NUM_PLANES; i++) {
          if (i == nearIdx) continue;
          vec3 n = normalize(CRYSTAL_PLANES[i].xyz);
          float margin = CRYSTAL_PLANES[i].w - dot(hitPos, n);
          minMargin = min(minMargin, max(margin, 0.0));
        }
        res.edgeGlow = exp(-minMargin * 38.0);
      }
      return res;
    }

    // Rotate 3D point by yaw, pitch, roll
    vec3 rotateCrystal(vec3 v, float yaw, float pitch, float roll) {
      v.xy = rot2(roll) * v.xy;
      v.yz = rot2(pitch) * v.yz;
      v.xz = rot2(yaw) * v.xz;
      return v;
    }

    void main() {
      vec2 uv = vUv;
      float aspect = u_res.x / max(u_res.y, 1.0);
      float t = u_time;

      // Compute combined multi-ring click/tap ripples
      vec2 rippleOffset = vec2(0.0);
      float rippleLight = 0.0;
      float rippleCrystalPulse = 0.0;

      for (int i = 0; i < 3; i++) {
        vec4 tap = u_taps[i];
        float age = tap.z;
        float strength = tap.w;
        if (strength > 0.001 && age >= 0.0 && age < 3.4) {
          vec2 delta = (uv - tap.xy) * vec2(aspect, 1.0);
          float dist = length(delta);
          float onset = smoothstep(0.0, 0.045, age);
          float front = age * 0.78;
          float width = 0.048 + age * 0.042;
          float decay = exp(-age * 1.45) * onset * strength;

          float primary = exp(-pow((dist - front) / width, 2.0));
          float echoFront = max(0.0, front - 0.13);
          float echo = exp(-pow((dist - echoFront) / (width * 0.85), 2.0)) * 0.42 * smoothstep(0.08, 0.25, age);
          float flash = exp(-dot(delta, delta) / 0.022) * exp(-age * 4.6) * onset * strength;

          vec2 dir = delta / max(dist, 0.0005);
          float ring = (primary + echo) * decay;
          rippleOffset += dir * ring * 0.032;
          rippleLight += ring * 0.55 + flash * 0.75;
          rippleCrystalPulse += (primary + flash) * decay;
        }
      }

      // Layer 1: Volumetric atmospheric backdrop with subtle chromatic ripple warp
      vec3 bgR = sampleBackdrop(uv + rippleOffset * 1.18, aspect, t, u_dark, u_pointer);
      vec3 bgG = sampleBackdrop(uv + rippleOffset * 1.00, aspect, t, u_dark, u_pointer);
      vec3 bgB = sampleBackdrop(uv + rippleOffset * 0.82, aspect, t, u_dark, u_pointer);
      vec3 color = vec3(bgR.r, bgG.g, bgB.b);

      // Luminous ripple ring highlight tint
      vec3 rippleTint = mix(vec3(0.20, 0.52, 0.98), vec3(0.45, 0.86, 1.0), u_dark);
      color += rippleTint * rippleLight * mix(0.28, 0.44, u_dark);

      // Layer 2: Ambient starlight sparkles
      color += renderSparkles(uv + rippleOffset * 0.5, aspect, t, u_dark, u_pointer);

      // Layer 3: 3D Refractive Faceted Prism Crystal
      // Frame crystal cleanly slightly right of center so it shines around & behind floating cards
      vec2 crystalAnchor = vec2(0.15 * aspect, 0.02);
      vec2 screenP = (uv - 0.5) * vec2(aspect, 1.0) - crystalAnchor;
      screenP += rippleOffset * 0.35;

      // Gentle levitation + pointer-reactive 3D tilt (with physical spring from JS)
      vec2 ptrCentered = u_pointer - 0.5;
      float floatY = sin(t * 0.65) * 0.032;
      float floatX = cos(t * 0.42) * 0.022;

      float yaw   = t * 0.22 - ptrCentered.x * 1.05 + u_pointerVel.x * 0.22;
      float pitch = 0.22 + sin(t * 0.48) * 0.12 + ptrCentered.y * 0.85 - u_pointerVel.y * 0.22;
      float roll  = -0.18 + sin(t * 0.31) * 0.06;

      // Camera ray in crystal-local space
      vec3 camRo = vec3(-floatX, -floatY, 2.35);
      vec3 camRd = normalize(vec3(screenP * 1.18, -1.65));

      vec3 localRo = rotateCrystal(camRo, yaw, pitch, roll);
      vec3 localRd = normalize(rotateCrystal(camRd, yaw, pitch, roll));

      // Soft ambient lens halo around the 3D crystal silhouette
      float haloDist = length(screenP - vec2(floatX, floatY) * 0.5);
      float crystalHalo = exp(-haloDist * haloDist * 5.2);
      vec3 haloCol = mix(vec3(0.32, 0.60, 1.0), vec3(0.18, 0.48, 0.98), u_dark);
      color += haloCol * crystalHalo * (0.20 + rippleCrystalPulse * 0.26);

      CrystalHit hit = intersectCrystal(localRo, localRd);
      if (hit.hit) {
        vec3 nFront = hit.nNear;
        vec3 nBack  = hit.nFar;
        float thickness = clamp(hit.tFar - hit.tNear, 0.0, 1.5);

        // Chromatic RGB refraction through crystal facets
        float dispBoost = 1.0 + rippleCrystalPulse * 0.85;
        vec3 refrR = refract(localRd, nFront, 1.0 / (1.42 + 0.04 * dispBoost));
        vec3 refrG = refract(localRd, nFront, 1.0 / 1.50);
        vec3 refrB = refract(localRd, nFront, 1.0 / (1.58 + 0.05 * dispBoost));

        // Exit dispersion shift into backdrop sampling coordinates
        vec2 uvR = uv + (refrR.xy - nBack.xy * 0.32) * (0.14 + thickness * 0.08);
        vec2 uvG = uv + (refrG.xy - nBack.xy * 0.32) * (0.14 + thickness * 0.08);
        vec2 uvB = uv + (refrB.xy - nBack.xy * 0.32) * (0.14 + thickness * 0.08);

        vec3 envR = sampleBackdrop(uvR, aspect, t, u_dark, u_pointer);
        vec3 envG = sampleBackdrop(uvG, aspect, t, u_dark, u_pointer);
        vec3 envB = sampleBackdrop(uvB, aspect, t, u_dark, u_pointer);
        vec3 refracted = vec3(envR.r, envG.g, envB.b);

        // Internal subsurface gemstone absorption & iridescent caustic sheen
        vec3 gemTint = mix(vec3(0.76, 0.88, 1.0), vec3(0.45, 0.72, 1.0), u_dark);
        refracted *= mix(vec3(1.0), gemTint, clamp(thickness * 0.85, 0.0, 0.78));

        // Internal caustic bands across angled facets
        float caustic = pow(max(0.0, 0.5 + 0.5 * sin(dot(nFront + nBack, vec3(7.0, 5.0, 6.0)) + t * 0.9)), 3.0);
        vec3 causticCol = mix(vec3(0.38, 0.65, 1.0), vec3(0.28, 0.86, 1.0), caustic);

        // Fresnel + dual-key studio specular lighting
        vec3 viewDir = -localRd;
        float ndotv = clamp(dot(nFront, viewDir), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 3.2);

        vec3 keyLight = normalize(vec3(0.65, 0.85, 0.90));
        vec3 rimLight = normalize(vec3(-0.80, -0.35, 0.55));
        vec3 halfKey = normalize(keyLight + viewDir);
        vec3 halfRim = normalize(rimLight + viewDir);

        float specKey = pow(max(dot(nFront, halfKey), 0.0), 42.0);
        float specRim = pow(max(dot(nFront, halfRim), 0.0), 18.0);
        float facetDiff = 0.5 + 0.5 * dot(nFront, keyLight);

        vec3 crystalCol = refracted * (0.86 + 0.24 * facetDiff);
        crystalCol += causticCol * (0.16 + 0.22 * caustic + rippleCrystalPulse * 0.25);
        crystalCol += mix(vec3(0.45, 0.68, 1.0), vec3(0.55, 0.88, 1.0), u_dark) * fresnel * (0.58 + rippleCrystalPulse * 0.35);
        crystalCol += vec3(0.95, 0.98, 1.0) * specKey * 0.82;
        crystalCol += vec3(0.42, 0.72, 1.0) * specRim * 0.42;

        // Crisp glowing crystal bevel ridges
        vec3 ridgeCol = mix(vec3(0.82, 0.92, 1.0), vec3(0.72, 0.94, 1.0), u_dark);
        crystalCol += ridgeCol * hit.edgeGlow * (0.55 + rippleCrystalPulse * 0.55);

        // Soft atmospheric depth blend so the crystal integrates ethereally into the background
        float crystalAlpha = mix(0.76, 0.86, u_dark);
        color = mix(color, crystalCol, crystalAlpha);
      }

      // Layer 4: Subtle 1px TPDF photographic film grain (eliminates gradient banding)
      float g1 = hash12(gl_FragCoord.xy + fract(t * 0.07) * 19.0);
      float g2 = hash12(gl_FragCoord.xy * 1.13 + 7.31);
      float tpdfGrain = (g1 + g2 - 1.0) * mix(0.016, 0.022, u_dark);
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

  // Critically damped 2D spring for silky physical inertia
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

    const pointerTarget = { x: 0.56, y: 0.52 };
    const pointerSpring = { x: 0.56, y: 0.52, vx: 0, vy: 0 };

    // Ring buffer of 3 simultaneous click/tap ripples: [uvX, uvY, age, strength]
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
      const grad = ctx2d.createLinearGradient(0, 0, w, h);
      if (currentDark > 0.5) {
        grad.addColorStop(0, "#081229");
        grad.addColorStop(0.5, "#172b66");
        grad.addColorStop(1, "#0b2e4d");
      } else {
        grad.addColorStop(0, "#eef5ff");
        grad.addColorStop(0.5, "#dbeafe");
        grad.addColorStop(1, "#e0f2fe");
      }
      ctx2d.fillStyle = grad;
      ctx2d.fillRect(0, 0, w, h);

      // Draw gentle click ripples in 2D fallback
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

      // Smoothly transition light <-> dark palette
      currentDark += (targetDark - currentDark) * Math.min(1, dt * 6.0);
      stepSpring(pointerSpring, pointerTarget.x, pointerTarget.y, 6.5, dt);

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
      taps[tapCursor] = [0.64, 0.52, 0.0, 0.9];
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
