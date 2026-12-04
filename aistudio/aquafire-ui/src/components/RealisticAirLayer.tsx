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

// Real-Time WebGL Atmospheric Wind-Mist, Stratospheric Silk Ribbons & Aerodynamic Slipstream Shader.
// Uses horizontally stretched curl-warped ridged FBM to render luminous silver-azure jet streams,
// curling alpine cloud veils along margins, aerodynamic airflow over floating cards, and interactive wind vortices.
const FRAGMENT_SHADER_SRC = `
precision highp float;

varying vec2 vUv;

uniform float uTime;
uniform float uMix;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uGust;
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
    p = ROT * p * 2.04 + vec2(13.7, 19.3);
    amp *= 0.5;
  }
  return value;
}

// Sharp silky filaments for real high-altitude cirrus & wind-mist ribbons
float silkRidge(vec2 p) {
  float value = 0.0;
  float amp = 0.55;
  for (int i = 0; i < 4; i++) {
    float n = noise(p);
    float r = 1.0 - abs(n * 2.0 - 1.0);
    value += amp * r * r;
    p = ROT * p * 2.12 + vec2(9.2, 23.4);
    amp *= 0.5;
  }
  return value;
}

// Samples laminar-to-turbulent horizontal wind currents flowing left-to-right with gentle upward lift
float sampleAirStream(vec2 p, float t, float freqX, float freqY) {
  vec2 q = vec2(p.x * freqX - t * 0.85, p.y * freqY - p.x * 0.28);
  float eddy = fbm(vec2(q.x * 0.55 - t * 0.35, q.y * 0.72));
  vec2 warped = vec2(
    q.x + (eddy - 0.5) * 1.45,
    q.y + sin(q.x * 1.9 + t * 0.75) * 0.34 + (eddy - 0.5) * 1.15
  );
  float veil = fbm(warped);
  float silk = silkRidge(warped * 1.35 + vec2(-t * 0.45, veil * 0.9));
  return veil * 0.44 + silk * 0.56;
}

// Photorealistic sunlit alpine-sky mist palette: cool atmospheric silver -> warm sunlit pearl
vec3 atmosphericAirColor(float density, float sunWarmth) {
  density = clamp(density, 0.0, 1.0);
  vec3 c0 = vec3(0.0, 0.0, 0.0);
  vec3 c1 = vec3(0.38, 0.56, 0.74);  // delicate atmospheric haze
  vec3 c2 = vec3(0.74, 0.87, 0.97);  // silky silver-white wind ribbon
  vec3 c3 = mix(vec3(0.94, 0.98, 1.00), vec3(1.00, 0.96, 0.89), sunWarmth * 0.55); // sunlit cirrus highlight

  vec3 col = mix(c0, c1, smoothstep(0.08, 0.36, density));
  col = mix(col, c2, smoothstep(0.36, 0.70, density));
  col = mix(col, c3, smoothstep(0.70, 0.98, density));
  return col;
}

void main() {
  if (uMix <= 0.003) {
    gl_FragColor = vec4(0.0);
    return;
  }

  vec2 uv = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = vec2(uv.x * aspect, uv.y);

  // 1. Wide, whisper-delicate stratospheric wind ribbons drifting effortlessly across the sky
  //    Sharp filamentous ridges with wide clear gaps so they read like real mountain mist, never painted fog.
  float jetA = sampleAirStream(p, uTime * 0.52, 1.15, 4.8);
  float jetB = sampleAirStream(p + vec2(6.1, 2.3), uTime * 0.36, 0.85, 3.4);
  float wispA = pow(smoothstep(0.60, 0.94, jetA), 1.85);
  float wispB = pow(smoothstep(0.64, 0.96, jetB), 2.1);
  // Modulate across screen smoothly so ribbons weave organically in & out
  float waveEnvelope = smoothstep(0.25, 0.85, fbm(vec2(p.x * 0.65 - uTime * 0.12, p.y * 0.9)));
  float jetStreams = (wispA * 0.34 + wispB * 0.22) * (0.45 + 0.55 * waveEnvelope);

  // 2. Subtle sunlit atmospheric crepuscular rays slanting softly from upper-right sky
  float rayCoord = p.x * 1.65 + p.y * 0.95;
  float rayNoise = fbm(vec2(rayCoord * 2.2 - uTime * 0.08, p.y * 0.6));
  float sunMask = smoothstep(0.15, 0.95, uv.y) * smoothstep(0.05, 0.85, uv.x);
  float sunShafts = pow(smoothstep(0.42, 0.88, rayNoise), 1.6) * sunMask * 0.16;

  // 3. Very light, whisper-thin alpine mist skimming only the lowest 7% horizon (never obscuring bottom controls)
  float mistNoise = sampleAirStream(p + vec2(0.0, 5.2), uTime * 0.32, 1.6, 3.6);
  float bottomGrad = smoothstep(0.085, 0.0, uv.y);
  float bottomMist = bottomGrad * pow(smoothstep(0.38, 0.92, mistNoise), 1.6) * 0.26;

  // 4. Razor-thin laminar airflow sheen grazing visible floating card top rims (NO puffy blue hats!)
  float cardSlipstream = 0.0;
  float slipNoise = sampleAirStream(p + vec2(11.3, 1.9), uTime * 0.95, 1.8, 9.5);
  for (int i = 0; i < 8; i++) {
    if (i >= uCardCount) break;
    vec4 c = uCards[i];
    float dy = uv.y - c.z;
    if (dy > -0.004 && dy < 0.024) {
      float span = max(c.y - c.x, 0.05);
      float tCard = clamp((uv.x - c.x) / span, 0.0, 1.0);
      float horiz = smoothstep(c.x - 0.02, c.x + 0.06, uv.x) *
                    smoothstep(c.y + 0.04, c.y - 0.06, uv.x);
      // Intermittent thin silver wind-shear filament sliding horizontally along the rim
      float streak = smoothstep(0.54, 0.92, fbm(vec2(uv.x * 7.5 - uTime * 1.15 + float(i) * 2.7, uTime * 0.25)));
      float vert = smoothstep(0.014, 0.0, abs(dy - 0.005 - sin(tCard * 3.14159) * 0.004));
      float wisp = horiz * vert * streak * smoothstep(0.45, 0.92, slipNoise) * c.w * 0.28;
      cardSlipstream = max(cardSlipstream, wisp);
    }
  }

  // 5. Delicate swirling cursor wind vortex on hover/click (silvery air spiral, zero heavy blob)
  float pointerVortex = 0.0;
  if (uGust > 0.01) {
    vec2 dp = vec2((uv.x - uPointer.x) * aspect, uv.y - uPointer.y);
    float dist = length(dp);
    float angle = atan(dp.y, dp.x);
    float spiral = pow(sin(angle * 3.0 - dist * 38.0 + uTime * 6.5) * 0.5 + 0.5, 2.0);
    float ring = smoothstep(0.14 * (0.65 + uGust * 0.45), 0.015, dist) *
                 smoothstep(0.0, 0.035, dist);
    pointerVortex = ring * spiral * (0.55 + slipNoise * 0.45) * uGust * 0.46;
  }

  float combined = 1.0 - (1.0 - jetStreams)
                       * (1.0 - sunShafts)
                       * (1.0 - bottomMist)
                       * (1.0 - cardSlipstream)
                       * (1.0 - pointerVortex);

  float sunWarmth = smoothstep(0.20, 0.95, uv.x * 0.65 + uv.y * 0.35);
  vec3 col = atmosphericAirColor(clamp(combined * 1.15, 0.0, 1.0), sunWarmth);

  // Subtle pearlescent sky lift strictly proportional to wisp density
  vec3 finalRgb = col * uMix * 0.78;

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
 * Cinema-grade WebGL GLSL Real-Time Atmospheric Wind & Volumetric Mist Overlay.
 * Renders silky high-altitude jet-stream ribbons, drifting alpine cloud mist,
 * laminar aerodynamic slipstreams over floating cards, and interactive cursor wind vortices.
 */
export function RealisticAirLayer({ theme }: { theme: ElementTheme }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mixRef = useRef({ value: theme === 'air' ? 1 : 0 });
  const targetMixRef = useRef(theme === 'air' ? 1 : 0);
  const wakeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const nextTarget = theme === 'air' ? 1 : 0;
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
    const uGust = gl.getUniformLocation(program, 'uGust');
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

    const pointer = { x: 0.5, y: 0.5, gust: 0 };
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
      pointer.gust = Math.max(pointer.gust, 0.45);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (mixRef.current.value < 0.05) return;
      pointer.x = e.clientX / Math.max(cssW, 1);
      pointer.y = 1 - e.clientY / Math.max(cssH, 1);
      pointer.gust = 1.0;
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
          elapsed = 6.4;
        }
        pointer.gust = Math.max(0, pointer.gust - dt * 1.25);
        scanCards(now);

        gl.uniform1f(uTime, elapsed);
        gl.uniform1f(uMix, mix);
        gl.uniform2f(uResolution, renderW, renderH);
        gl.uniform2f(uPointer, pointer.x, pointer.y);
        gl.uniform1f(uGust, pointer.gust);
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
      data-testid="realistic-air-canvas"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[18] h-full w-full mix-blend-screen"
    />
  );
}
