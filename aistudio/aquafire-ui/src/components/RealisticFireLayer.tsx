import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import type { ElementTheme } from '../utils/buoyancy';
import { buildCardEmitterSegments } from '../utils/firePhysics';

const VERTEX_SHADER_SRC = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

// Photographic Real-Time Domain-Warped Ridged FBM Fire Shader.
// Uses anisotropic vertical stretching, 2-stage convective curl warping, and ridged flame filaments
// to carve razor-sharp, separated licking tongues of fire (matching real filmed fire — zero blobs or bars).
const FRAGMENT_SHADER_SRC = `
precision highp float;

varying vec2 vUv;

uniform float uTime;
uniform float uMix;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uFlare;
uniform vec4 uCards[8];
uniform int uCardCount;

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.53);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);

  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));

  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

const mat2 ROT = mat2(0.80, -0.60, 0.60, 0.80);

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 5; i++) {
    value += amp * noise(p);
    p = ROT * p * 2.06 + vec2(11.3, 27.9);
    amp *= 0.5;
  }
  return value;
}

// Ridged filament noise creates crisp licking fire veins & sharp flickering tips
float ridgedFbm(vec2 p) {
  float value = 0.0;
  float amp = 0.55;
  for (int i = 0; i < 4; i++) {
    float n = noise(p);
    float ridge = 1.0 - abs(n * 2.0 - 1.0);
    value += amp * ridge * ridge;
    p = ROT * p * 2.15 + vec2(17.1, 9.7);
    amp *= 0.5;
  }
  return value;
}

// Cinematic Blackbody Fire Color Palette calibrated to match real volcanic flame photography
// (Rich translucent crimson & fiery orange body, golden inner tongues, pale-gold core ONLY in thin hot spines)
vec3 photographicFire(float t) {
  t = clamp(t, 0.0, 1.0);
  vec3 c0 = vec3(0.0, 0.0, 0.0);
  vec3 c1 = vec3(0.48, 0.035, 0.002); // deep smoked crimson tips
  vec3 c2 = vec3(0.95, 0.24, 0.012);  // rich burning orange body
  vec3 c3 = vec3(1.00, 0.64, 0.08);   // luminous golden flame vein
  vec3 c4 = vec3(1.00, 0.93, 0.68);   // incandescent hot spine

  vec3 col = mix(c0, c1, smoothstep(0.06, 0.28, t));
  col = mix(col, c2, smoothstep(0.28, 0.56, t));
  col = mix(col, c3, smoothstep(0.56, 0.82, t));
  col = mix(col, c4, smoothstep(0.82, 0.99, t));
  return col;
}

// Evaluates realistic vertically-stretched, curling, separated tongues of fire
float sampleTongues(vec2 p, float t, float freqX, float freqY) {
  // Anisotropic stretch: tighter horizontally so fire forms slender licking tongues, not wide pillows
  vec2 q = vec2(p.x * freqX, p.y * freqY);

  // Convective upward advection + organic horizontal wind curl
  float sway = fbm(vec2(q.x * 0.45, q.y * 0.55 - t * 1.45));
  vec2 warped = vec2(
    q.x + (sway - 0.5) * 1.85 + sin(q.y * 2.8 - t * 3.1) * 0.22,
    q.y - t * 2.55 + (sway - 0.5) * 0.75
  );

  float body = fbm(warped);
  float filaments = ridgedFbm(warped * 1.45 + vec2(body * 1.15, -t * 1.9));

  // Crisp wispy breakup so dark air pockets cleanly separate individual flames
  return body * 0.48 + filaments * 0.52;
}

void main() {
  if (uMix <= 0.003) {
    gl_FragColor = vec4(0.0);
    return;
  }

  vec2 uv = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = vec2(uv.x * aspect, uv.y);

  // 1. Separated roaring hearth flames along the bottom edge (slender, distinct flickering tongues, NO white fog bar)
  float hearthNoise = sampleTongues(p, uTime * 1.05, 5.4, 2.0);
  // Modulate base density across X so flames break into organic clusters instead of a solid horizontal wall
  float clusterMask = smoothstep(0.22, 0.78, fbm(vec2(p.x * 2.4, uTime * 0.38)));
  float bottomReach = 0.05 + clusterMask * 0.14 + (hearthNoise - 0.46) * 0.22;
  float bottomGrad = smoothstep(max(0.02, bottomReach), 0.0, uv.y);
  // Crisp flame erosion: subtract noise from gradient so flame tips tear into delicate sharp tendrils
  float bottomFire = smoothstep(0.36, 0.92, bottomGrad * (0.28 + hearthNoise * 1.32) - (1.0 - hearthNoise) * 0.24);
  // Keep bottom flame slightly controlled so lower cards stay readable
  bottomFire *= 0.82;

  // 2. Left & Right peripheral curling caldera flames hugging outer viewport edges
  float leftZone = smoothstep(0.15, 0.0, uv.x);
  float rightZone = smoothstep(0.85, 1.0, uv.x);
  float sideZone = max(leftZone, rightZone);
  float sideNoise = sampleTongues(p + vec2(7.3, 0.0), uTime * 1.12, 6.2, 1.9);
  float sideHeight = 0.14 + sideZone * 0.46 + (sideNoise - 0.48) * 0.34;
  float sideGrad = smoothstep(sideHeight, 0.0, uv.y) * smoothstep(0.0, 0.45, sideZone);
  float sideFire = smoothstep(0.34, 0.90, sideGrad * (0.25 + sideNoise * 1.38) - (1.0 - sideNoise) * 0.22);
  sideFire *= 0.92;

  // 3. Delicate intermittent real flames licking up off visible floating card ridges
  //    Broken into crisp narrow tongues with dark gaps — NEVER solid orange pillow bars!
  float cardFire = 0.0;
  float cardNoise = sampleTongues(p + vec2(19.4, 3.1), uTime * 1.25, 9.2, 3.6);
  for (int i = 0; i < 8; i++) {
    if (i >= uCardCount) break;
    vec4 c = uCards[i];
    // c.x = x0, c.y = x1, c.z = yTop (WebGL bottom-up), c.w = intensity
    float dy = uv.y - c.z;
    if (dy > -0.008 && dy < 0.13) {
      float horiz = smoothstep(c.x - 0.005, c.x + 0.03, uv.x) *
                    smoothstep(c.y + 0.005, c.y - 0.03, uv.x);
      // Intermittent hotspots along each card rim so 2-3 organic flame tufts dance rather than a full bar
      float hotspot = smoothstep(0.42, 0.82, fbm(vec2(uv.x * 13.5 + float(i) * 4.1, uTime * 0.55)));
      float localH = 0.015 + hotspot * 0.078 + (cardNoise - 0.5) * 0.065;
      float vert = smoothstep(max(0.01, localH), 0.0, max(dy, 0.0)) *
                   smoothstep(-0.008, 0.006, dy);
      float raw = horiz * vert * (0.22 + cardNoise * 1.48) - (1.0 - cardNoise) * 0.28;
      float tongue = smoothstep(0.38, 0.94, raw) * c.w * 0.78;
      cardFire = max(cardFire, tongue);
    }
  }

  // 4. Interactive cursor flame burst on hover/click
  float pointerFire = 0.0;
  if (uFlare > 0.01) {
    vec2 dp = vec2((uv.x - uPointer.x) * aspect, uv.y - uPointer.y);
    // Taper upward like a real slender flame lick
    float narrowX = dp.x * (2.6 + max(dp.y, 0.0) * 8.0);
    float dist = length(vec2(narrowX, (dp.y - 0.038) * 1.15));
    float flareShape = smoothstep(0.11 * (0.65 + uFlare * 0.45), 0.0, dist);
    float flareRaw = flareShape * (0.26 + cardNoise * 1.42) - (1.0 - cardNoise) * 0.22;
    pointerFire = smoothstep(0.34, 0.90, flareRaw) * uFlare * 0.86;
  }

  // Soft photographic composition of all real flame layers
  float combined = 1.0 - (1.0 - bottomFire)
                       * (1.0 - sideFire)
                       * (1.0 - cardFire)
                       * (1.0 - pointerFire);

  // Preserve delicate dark wispy contrast inside outer flames
  float heat = clamp(pow(combined, 1.15) * 1.06, 0.0, 1.0);
  vec3 col = photographicFire(heat);

  // Very subtle warm ambient ember glow directly hugging the flames
  vec3 warmGlow = vec3(0.32, 0.055, 0.004) * smoothstep(0.02, 0.36, combined) * 0.28;
  vec3 finalRgb = (col + warmGlow) * uMix;

  gl_FragColor = vec4(finalRgb, 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Cinema-grade WebGL GLSL Real-Time Turbulent Fire Overlay.
 * Renders crisp, domain-warped ridged FBM flame tongues along the bottom hearth,
 * peripheral caldera edges, floating obsidian card rims, and interactive cursor flares.
 */
export function RealisticFireLayer({ theme }: { theme: ElementTheme }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mixRef = useRef({ value: theme === 'fire' ? 1 : 0 });
  const targetMixRef = useRef(theme === 'fire' ? 1 : 0);
  const wakeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const nextTarget = theme === 'fire' ? 1 : 0;
    targetMixRef.current = nextTarget;
    const tween = gsap.to(mixRef.current, {
      value: nextTarget,
      duration: 0.85,
      ease: 'power2.inOut',
      overwrite: 'auto',
    });
    wakeRef.current?.();
    return () => {
      tween.kill();
    };
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      premultipliedAlpha: false,
    });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }
    gl.useProgram(program);

    const quadBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const aPos = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(program, 'uTime');
    const uMix = gl.getUniformLocation(program, 'uMix');
    const uResolution = gl.getUniformLocation(program, 'uResolution');
    const uPointer = gl.getUniformLocation(program, 'uPointer');
    const uFlare = gl.getUniformLocation(program, 'uFlare');
    const uCards = gl.getUniformLocation(program, 'uCards');
    const uCardCount = gl.getUniformLocation(program, 'uCardCount');

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let cssW = 0;
    let cssH = 0;
    let renderW = 0;
    let renderH = 0;

    const resize = () => {
      const nextCssW = window.innerWidth;
      const nextCssH = window.innerHeight;
      // Ignore mobile browser URL-bar micro-resizes when width hasn't changed to avoid WebGL buffer clears
      if (cssW > 0 && nextCssW === cssW && Math.abs(nextCssH - cssH) < 96) {
        return;
      }
      cssW = nextCssW;
      cssH = nextCssH;
      const isMobile = cssW < 640;
      const scale = isMobile
        ? Math.min(0.65, 380 / Math.max(cssW, 1))
        : Math.min(0.82, 1152 / Math.max(cssW, 1));
      const nextW = Math.max(isMobile ? 240 : 420, Math.round(cssW * scale));
      const nextH = Math.max(isMobile ? 180 : 260, Math.round(cssH * scale));
      if (nextW === renderW && nextH === renderH) return;
      renderW = nextW;
      renderH = nextH;
      canvas.width = renderW;
      canvas.height = renderH;
      gl.viewport(0, 0, renderW, renderH);
    };
    resize();

    const pointer = { x: 0.5, y: 0.25, flare: 0 };
    const cardData = new Float32Array(8 * 4);
    let cardCount = 0;
    let lastCardScan = 0;

    const scanCards = (now: number) => {
      if (now - lastCardScan < 180) return;
      lastCardScan = now;
      const nodes = document.querySelectorAll<HTMLElement>('[data-elemental-surface="true"]');
      const rects: Array<{ left: number; top: number; width: number; height: number }> = [];
      for (const el of nodes) {
        const r = el.getBoundingClientRect();
        rects.push({ left: r.left, top: r.top, width: r.width, height: r.height });
      }
      const segments = buildCardEmitterSegments(rects, cssW, cssH, 8);
      cardCount = segments.length;
      for (let i = 0; i < 8; i++) {
        const seg = segments[i];
        if (seg) {
          cardData[i * 4 + 0] = seg.x0;
          cardData[i * 4 + 1] = seg.x1;
          cardData[i * 4 + 2] = seg.y;
          cardData[i * 4 + 3] = seg.intensity;
        } else {
          cardData[i * 4 + 0] = 0;
          cardData[i * 4 + 1] = 0;
          cardData[i * 4 + 2] = 0;
          cardData[i * 4 + 3] = 0;
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (mixRef.current.value < 0.05) return;
      pointer.x = e.clientX / Math.max(cssW, 1);
      pointer.y = 1 - e.clientY / Math.max(cssH, 1);
      pointer.flare = Math.max(pointer.flare, 0.42);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (mixRef.current.value < 0.05) return;
      pointer.x = e.clientX / Math.max(cssW, 1);
      pointer.y = 1 - e.clientY / Math.max(cssH, 1);
      pointer.flare = 1.0;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    let rafId = 0;
    let isRunning = false;
    let isHidden = mixRef.current.value <= 0.004;
    canvas.style.visibility = isHidden ? 'hidden' : 'visible';
    let lastTime = performance.now();
    let elapsed = 0;

    const render = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.06);
      lastTime = now;

      const mix = mixRef.current.value;
      if (mix > 0.004) {
        if (!prefersReduced) {
          elapsed += dt;
        } else {
          elapsed = 4.2;
        }
        pointer.flare = Math.max(0, pointer.flare - dt * 1.45);
        scanCards(now);

        gl.uniform1f(uTime, elapsed);
        gl.uniform1f(uMix, mix);
        gl.uniform2f(uResolution, renderW, renderH);
        gl.uniform2f(uPointer, pointer.x, pointer.y);
        gl.uniform1f(uFlare, pointer.flare);
        gl.uniform4fv(uCards, cardData);
        gl.uniform1i(uCardCount, cardCount);

        gl.drawArrays(gl.TRIANGLES, 0, 6);
        if (isHidden) {
          canvas.style.visibility = 'visible';
          isHidden = false;
        }
        rafId = window.requestAnimationFrame(render);
      } else {
        if (!isHidden) {
          canvas.style.visibility = 'hidden';
          isHidden = true;
        }
        if (targetMixRef.current > 0.004) {
          rafId = window.requestAnimationFrame(render);
        } else {
          isRunning = false;
          rafId = 0;
        }
      }
    };

    const wake = () => {
      if (!isRunning) {
        isRunning = true;
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(render);
      }
    };
    wakeRef.current = wake;

    if (mixRef.current.value > 0.004 || targetMixRef.current > 0.004) {
      wake();
    }

    return () => {
      wakeRef.current = null;
      isRunning = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      gl.deleteBuffer(quadBuffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="realistic-fire-canvas"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[18] h-full w-full mix-blend-screen"
    />
  );
}
