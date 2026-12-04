import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeHoverTilt,
  computeParallaxRange,
  sampleBuoyancy,
  stepEarthSpores,
  stepFifthMotes,
  stepFireParticles,
  stepRipples,
  stepWaterBubbles,
  stepWindMotes,
  type EarthSpore,
  type FifthMote,
  type FireParticle,
  type SurfaceRipple,
  type WaterBubble,
  type WindMote,
} from './buoyancy';

test('sampleBuoyancy returns bounded organic oscillation for all five elements', () => {
  const waterA = sampleBuoyancy(0, 0, 6, 'water');
  const waterB = sampleBuoyancy(1.8, 0, 6, 'water');
  const fireA = sampleBuoyancy(1.8, 0, 6, 'fire');
  const airA = sampleBuoyancy(1.8, 0, 6, 'air');
  const earthA = sampleBuoyancy(1.8, 0, 6, 'earth');
  const fifthA = sampleBuoyancy(1.8, 0, 6, 'fifth');

  assert.notEqual(waterA.y, waterB.y);
  assert.ok(Math.abs(waterB.y) <= 8);
  assert.ok(Math.abs(waterB.rotation) <= 1.2);
  assert.notEqual(waterB.y, fireA.y);
  assert.notEqual(waterB.y, airA.y);
  assert.notEqual(waterB.y, earthA.y);
  assert.notEqual(earthA.y, fifthA.y);
  assert.ok(Math.abs(airA.rotation) <= 1.5);
  assert.ok(Math.abs(earthA.rotation) <= 0.45);
  assert.ok(Math.abs(earthA.y) <= 4.0);
  assert.ok(Math.abs(fifthA.rotation) <= 0.65);
});

test('computeHoverTilt maps pointer edges to opposite tilt and valid glint percentages', () => {
  const rect = { left: 100, top: 200, width: 200, height: 100 };

  const center = computeHoverTilt(200, 250, rect, 6, 8);
  assert.equal(center.rotateX, 0);
  assert.equal(center.rotateY, 0);
  assert.equal(center.glintX, 50);
  assert.equal(center.glintY, 50);

  const topRight = computeHoverTilt(300, 200, rect, 6, 8);
  assert.equal(topRight.rotateX, 6);
  assert.equal(topRight.rotateY, 6);
  assert.equal(topRight.shiftX, -8);
  assert.equal(topRight.shiftY, 8);
  assert.equal(topRight.glintX, 100);
  assert.equal(topRight.glintY, 0);
});

test('stepRipples expands active ripples and removes expired ones', () => {
  const initial: SurfaceRipple[] = [
    {
      id: 1,
      x: 100,
      y: 100,
      radius: 10,
      maxRadius: 120,
      alpha: 0.6,
      speed: 100,
      lineWidth: 2,
      kind: 'click',
    },
    {
      id: 2,
      x: 200,
      y: 200,
      radius: 118,
      maxRadius: 120,
      alpha: 0.05,
      speed: 100,
      lineWidth: 1,
      kind: 'hover',
    },
  ];

  const after = stepRipples(initial, 0.05);
  assert.equal(after.length, 1);
  assert.equal(after[0].id, 1);
  assert.ok(after[0].radius > 10);
  assert.ok(after[0].alpha < 0.78);
});

test('stepWaterBubbles rises upward and prunes expired bubbles', () => {
  const bubbles: WaterBubble[] = [
    {
      x: 120,
      y: 400,
      vy: -60,
      radius: 4,
      wobblePhase: 0.4,
      alpha: 0.5,
      life: 0.2,
      maxLife: 2.0,
    },
    {
      x: 220,
      y: 300,
      vy: -50,
      radius: 3,
      wobblePhase: 1.2,
      alpha: 0.1,
      life: 1.98,
      maxLife: 2.0,
    },
  ];

  const next = stepWaterBubbles(bubbles, 0.05, 1.5);
  assert.equal(next.length, 1);
  assert.ok(next[0].y < 400);
  assert.ok(next[0].alpha > 0);
});

test('stepFireParticles advances flames, smoke, and embers cleanly', () => {
  const particles: FireParticle[] = [
    {
      x: 50,
      y: 300,
      vx: 0,
      vy: -80,
      radius: 20,
      alpha: 0.1,
      life: 0.5,
      maxLife: 2,
      kind: 'smoke',
      hueOffset: 0.2,
    },
    {
      x: 80,
      y: 320,
      vx: 0,
      vy: -130,
      radius: 24,
      alpha: 0.6,
      life: 0.2,
      maxLife: 1.1,
      kind: 'flame',
      hueOffset: 0.6,
    },
    {
      x: 50,
      y: 300,
      vx: 0,
      vy: -120,
      radius: 2.5,
      alpha: 0.5,
      life: 1.98,
      maxLife: 2,
      kind: 'ember',
      hueOffset: 0.5,
    },
  ];

  const next = stepFireParticles(particles, 0.05, 1.0);
  assert.equal(next.length, 2);
  assert.equal(next[0].kind, 'smoke');
  assert.ok(next[0].radius > 20);
  assert.equal(next[1].kind, 'flame');
  assert.ok(next[1].radius < 24);
  assert.ok(next[1].y < 320);
});

test('computeParallaxRange produces symmetric centered travel and clamps extremes', () => {
  const foreground = computeParallaxRange(0.5, 40);
  assert.equal(foreground.fromY, 20);
  assert.equal(foreground.toY, -20);
  assert.equal(foreground.fromY + foreground.toY, 0);

  const background = computeParallaxRange(-0.8, 50);
  assert.equal(background.fromY, -40);
  assert.equal(background.toY, 40);

  const clamped = computeParallaxRange(4.2, 500);
  assert.equal(clamped.depth, 1);
  assert.equal(clamped.fromY, 180);
  assert.equal(clamped.toY, -180);
});

test('stepWindMotes drifts horizontally, wraps past right edge, and prunes expired motes', () => {
  const motes: WindMote[] = [
    {
      x: 100,
      y: 240,
      vx: 80,
      vy: -12,
      size: 6,
      angle: 0,
      spin: 0.5,
      swayPhase: 0.4,
      alpha: 0.5,
      life: 0.4,
      maxLife: 4.0,
      kind: 'seed',
    },
    {
      x: 1485,
      y: 180,
      vx: 100,
      vy: -5,
      size: 8,
      angle: 0.1,
      spin: 0.2,
      swayPhase: 1.0,
      alpha: 0.6,
      life: 0.5,
      maxLife: 4.0,
      kind: 'feather',
    },
    {
      x: 300,
      y: 300,
      vx: 60,
      vy: 0,
      size: 2,
      angle: 0,
      spin: 0,
      swayPhase: 0.2,
      alpha: 0.2,
      life: 3.98,
      maxLife: 4.0,
      kind: 'glint',
    },
  ];

  const next = stepWindMotes(motes, 0.05, 1.2, 1440);
  assert.equal(next.length, 2);
  assert.ok(next[0].x > 100);
  assert.ok(next[0].alpha > 0);
  assert.equal(next[1].x, -36);
});

test('stepEarthSpores drifts forest pollen & leaves smoothly and prunes expired spores', () => {
  const spores: EarthSpore[] = [
    {
      x: 240,
      y: 500,
      vx: 8,
      vy: -22,
      size: 3.2,
      angle: 0.2,
      spin: 0.3,
      driftPhase: 0.7,
      alpha: 0.6,
      life: 0.5,
      maxLife: 4.5,
      kind: 'pollen',
    },
    {
      x: 600,
      y: 220,
      vx: 14,
      vy: 18,
      size: 7.5,
      angle: 0.1,
      spin: 0.4,
      driftPhase: 1.5,
      alpha: 0.5,
      life: 0.4,
      maxLife: 5.0,
      kind: 'leaf',
    },
    {
      x: 320,
      y: 420,
      vx: 0,
      vy: -15,
      size: 2.5,
      angle: 0,
      spin: 0,
      driftPhase: 0.3,
      alpha: 0.1,
      life: 3.99,
      maxLife: 4.0,
      kind: 'amber',
    },
  ];

  const next = stepEarthSpores(spores, 0.05, 2.0, 1440, 900);
  assert.equal(next.length, 2);
  assert.ok(next[0].y < 500);
  assert.ok(next[0].alpha > 0);
  assert.equal(next[1].kind, 'leaf');
  assert.ok(next[1].y > 220);
});

test('stepFifthMotes ascends helically, wraps top boundary, and prunes expired motes', () => {
  const motes: FifthMote[] = [
    {
      x: 720,
      y: 420,
      vx: 4,
      vy: -42,
      size: 2.8,
      orbitPhase: 0.6,
      orbitRadius: 24,
      alpha: 0.7,
      life: 0.5,
      maxLife: 4.0,
      spectrum: 'tangerine',
    },
    {
      x: 700,
      y: -35,
      vx: 0,
      vy: -60,
      size: 2.2,
      orbitPhase: 1.4,
      orbitRadius: 18,
      alpha: 0.6,
      life: 0.8,
      maxLife: 4.0,
      spectrum: 'gold',
    },
    {
      x: 400,
      y: 300,
      vx: 0,
      vy: -25,
      size: 2.0,
      orbitPhase: 0.2,
      orbitRadius: 12,
      alpha: 0.2,
      life: 3.99,
      maxLife: 4.0,
      spectrum: 'water',
    },
  ];

  const next = stepFifthMotes(motes, 0.05, 1.5, 1440, 900);
  assert.equal(next.length, 2);
  assert.ok(next[0].y < 420);
  assert.ok(next[0].alpha > 0);
  assert.equal(next[1].y, 920);
});


