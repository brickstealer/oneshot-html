import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCardEmitterSegments,
  sampleBlackbodyFire,
  stepSparkStreaks,
  type SparkStreak,
} from './firePhysics';

test('sampleBlackbodyFire transitions monotonically from dark soot to white-hot core', () => {
  const cold = sampleBlackbodyFire(0);
  const crimson = sampleBlackbodyFire(0.24);
  const orange = sampleBlackbodyFire(0.55);
  const hot = sampleBlackbodyFire(0.98);

  assert.equal(cold.r, 0);
  assert.ok(crimson.r > crimson.g && crimson.g >= crimson.b);
  assert.ok(orange.r === 255 || orange.r > 230);
  assert.ok(orange.g > crimson.g);
  assert.equal(hot.r, 255);
  assert.ok(hot.g >= 245 && hot.b >= 210);
});

test('buildCardEmitterSegments filters small/offscreen rects and flips Y to WebGL UV space', () => {
  const segments = buildCardEmitterSegments(
    [
      { left: 100, top: 200, width: 400, height: 220 },
      { left: 10, top: 10, width: 60, height: 30 }, // too small & above header threshold
      { left: 50, top: 1200, width: 300, height: 150 }, // below viewport
    ],
    1000,
    1000,
    6,
  );

  assert.equal(segments.length, 1);
  assert.ok(segments[0].x0 > 0.1 && segments[0].x1 < 0.5);
  assert.equal(segments[0].y, 0.8);
  assert.equal(segments[0].intensity, 0.95);
});

test('stepSparkStreaks accelerates sparks upward with prev coordinates and prunes expired', () => {
  const initial: SparkStreak[] = [
    {
      x: 200,
      y: 500,
      prevX: 200,
      prevY: 500,
      vx: 10,
      vy: -140,
      thickness: 1.5,
      life: 0.1,
      maxLife: 1.5,
      heat: 1,
      seed: 0.4,
    },
    {
      x: 100,
      y: 300,
      prevX: 100,
      prevY: 300,
      vx: 0,
      vy: -100,
      thickness: 1.2,
      life: 1.49,
      maxLife: 1.5,
      heat: 0.2,
      seed: 0.8,
    },
  ];

  const next = stepSparkStreaks(initial, 0.04, 2.0);
  assert.equal(next.length, 1);
  assert.equal(next[0].prevX, 200);
  assert.equal(next[0].prevY, 500);
  assert.ok(next[0].y < 500);
  assert.ok(next[0].heat < 1);
});
