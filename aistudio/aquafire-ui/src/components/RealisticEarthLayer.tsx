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

// Real-Time WebGL Forest Canopy Sunbeams, Low-Lying Mossy Valley Mist & Mineral Vein Shimmer Shader.
// Designed for photorealistic restraint: slanted golden-amber volumetric sunbeams piercing upper canopy,
// whisper-thin cool emerald valley mist skimming only the bottom horizon, razor-thin sunlit quartz glints
// along visible card top rims, and interactive seismic amber-emerald shimmer on pointer interaction.
const FRAGMENT_SHADER_SRC = `
precision highp float;

varying vec2 vUv;

uniform float uTime;
uniform float uMix;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uPulse;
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
    p = ROT * p * 2.02 + vec2(11.3, 17.9);
    amp *= 0.5;
  }
  return value;
}

float ridgeNoise(vec2 p) {
  float value = 0.0;
  float amp = 0.55;
  for (int i = 0; i < 4; i++) {
    float n = noise(p);
    float r = 1.0 - abs(n * 2.0 - 1.0);
    value += amp * r * r;
    p = ROT * p * 2.1 + vec2(7.4, 15.8);
    amp *= 0.5;
  }
  return value;
}

void main() {
  if (uMix <= 0.003) {
    gl_FragColor = vec4(0.0);
    return;
  }

  vec2 uv = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = vec2(uv.x * aspect, uv.y);

  // 1. Warm golden-amber volumetric crepuscular sunbeams filtering diagonally through forest cedar canopy
  float rayAxis = p.x * 1.45 - p.y * 0.78;
  float rayA = fbm(vec2(rayAxis * 2.6 + uTime * 0.045, p.y * 0.55 - uTime * 0.02));
  float rayB = ridgeNoise(vec2(rayAxis * 4.2 - uTime * 0.03, p.y * 0.85));
  float canopyFade = smoothstep(0.18, 0.96, uv.y) * smoothstep(0.0, 0.28, uv.x) * smoothstep(1.0, 0.68, uv.x);
  float sunbeams = (pow(smoothstep(0.46, 0.90, rayA), 1.8) * 0.14 + pow(smoothstep(0.58, 0.95, rayB), 2.2) * 0.10) * canopyFade;

  // 2. Whisper-thin emerald valley morning mist skimming only the lowest 7% horizon
  float mistFbm = fbm(vec2(p.x * 1.35 - uTime * 0.08, p.y * 4.2 + uTime * 0.03));
  float bottomMask = smoothstep(0.08, 0.0, uv.y);
  float valleyMist = bottomMask * pow(smoothstep(0.40, 0.92, mistFbm), 1.7) * 0.24;

  // 3. Razor-thin sunlit golden quartz / dew shimmer grazing visible floating card top rims
  float cardMineralGlint = 0.0;
  for (int i = 0; i < 8; i++) {
    if (i >= uCardCount) break;
    vec4 c = uCards[i];
    float dy = uv.y - c.z;
    if (dy > -0.003 && dy < 0.020) {
      float span = max(c.y - c.x, 0.05);
      float tCard = clamp((uv.x - c.x) / span, 0.0, 1.0);
      float horiz = smoothstep(c.x - 0.01, c.x + 0.07, uv.x) *
                    smoothstep(c.y + 0.01, c.y - 0.07, uv.x);
      float glintWave = smoothstep(
        0.58,
        0.94,
        fbm(vec2(uv.x * 6.5 - uTime * 0.35 + float(i) * 3.1, uTime * 0.14))
      );
      float vert = smoothstep(0.011, 0.0, abs(dy - 0.003 - sin(tCard * 3.14159) * 0.002));
      float glint = horiz * vert * glintWave * c.w * 0.26;
      cardMineralGlint = max(cardMineralGlint, glint);
    }
  }

  // 4. Interactive warm golden-emerald seismic aura / sunlit pollen shimmer on pointer move/click
  float pointerShimmer = 0.0;
  if (uPulse > 0.01) {
    vec2 dp = vec2((uv.x - uPointer.x) * aspect, uv.y - uPointer.y);
    float dist = length(dp);
    float ringWave = sin(dist * 46.0 - uTime * 5.2) * 0.5 + 0.5;
    float radial = smoothstep(0.15 * (0.6 + uPulse * 0.45), 0.012, dist) * smoothstep(0.0, 0.022, dist);
    float mineralTex = fbm(dp * 14.0 + vec2(uTime * 0.3, -uTime * 0.2));
    pointerShimmer = radial * (0.45 + 0.55 * ringWave) * (0.55 + 0.45 * mineralTex) * uPulse * 0.42;
  }

  // Natural woodland color palette: golden sunrise amber rays + cool sunlit moss mist + warm quartz glint
  vec3 sunCol = vec3(0.98, 0.86, 0.54) * sunbeams;
  vec3 mistCol = vec3(0.46, 0.74, 0.52) * valleyMist;
  vec3 glintCol = vec3(0.94, 0.90, 0.56) * cardMineralGlint;
  vec3 pulseCol = mix(vec3(0.56, 0.86, 0.46), vec3(0.98, 0.84, 0.46), 0.55) * pointerShimmer;

  vec3 finalRgb = (sunCol + mistCol + glintCol + pulseCol) * uMix * 0.82;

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
 * Photorealistic WebGL GLSL Forest Canopy Sunbeams, Valley Mist & Mineral Shimmer Overlay.
 * Activates exclusively in Earth theme (0% GPU/CPU cost when inactive).
 */
export function RealisticEarthLayer({ theme }: { theme: ElementTheme }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mixRef = useRef({ value: theme === 'earth' ? 1 : 0 });
  const targetMixRef = useRef(theme === 'earth' ? 1 : 0);
  const wakeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const nextTarget = theme === 'earth' ? 1 : 0;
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
    const uPulse = gl.getUniformLocation(program, 'uPulse');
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

    const pointer = { x: 0.5, y: 0.5, pulse: 0 };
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
      pointer.pulse = Math.max(pointer.pulse, 0.4);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (mixRef.current.value < 0.05) return;
      pointer.x = e.clientX / Math.max(cssW, 1);
      pointer.y = 1 - e.clientY / Math.max(cssH, 1);
      pointer.pulse = 1.0;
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
          elapsed = 4.8;
        }
        pointer.pulse = Math.max(0, pointer.pulse - dt * 1.1);
        scanCards(now);

        gl.uniform1f(uTime, elapsed);
        gl.uniform1f(uMix, mix);
        gl.uniform2f(uResolution, renderW, renderH);
        gl.uniform2f(uPointer, pointer.x, pointer.y);
        gl.uniform1f(uPulse, pointer.pulse);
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
      data-testid="realistic-earth-canvas"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[18] h-full w-full mix-blend-screen"
    />
  );
}
