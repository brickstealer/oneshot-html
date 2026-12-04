import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeHoverTilt,
  computeParallaxRange,
  sampleBuoyancy,
  stepFireParticles,
  stepRipples,
  stepWaterBubbles,
  type FireParticle,
  type SurfaceRipple,
  type WaterBubble,
} from './buoyancy';

test('sampleBuoyancy returns bounded organic oscillation for water and fire', () => {
  const waterA = sampleBuoyancy(0, 0, 6, 'water');
  const waterB = sampleBuoyancy(1.8, 0, 6, 'water');
  const fireA = sampleBuoyancy(1.8, 0, 6, 'fire');

  assert.notEqual(waterA.y, waterB.y);
  assert.ok(Math.abs(waterB.y) <= 8);
  assert.ok(Math.abs(waterB.rotation) <= 1.2);
  assert.notEqual(waterB.y, fireA.y);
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
