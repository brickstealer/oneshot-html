import * as THREE from 'three';
import { HardwarePart } from '../game/catalog';
import { createPartStickerTexture, createPcbTexture } from './textures';

export interface HardwareMeshHandle {
  group: THREE.Group;
  fans: THREE.Object3D[];
  rgbMeshes: THREE.Mesh[];
}

function makeMat(
  color: string | number,
  roughness: number,
  metalness: number,
  emissive?: string | number,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive: emissive ?? 0x000000,
    emissiveIntensity,
  });
}

function buildFanWheel(radius: number, hubColor: string): THREE.Group {
  const fan = new THREE.Group();
  const bladeMat = makeMat('#1f242d', 0.45, 0.25);
  const hubMat = makeMat(hubColor, 0.3, 0.7);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.34, radius * 0.34, 0.014, 14),
    hubMat
  );
  fan.add(hub);

  const bladeGeo = new THREE.BoxGeometry(radius * 0.72, 0.004, radius * 0.28);
  const bladeCount = 7;
  for (let i = 0; i < bladeCount; i++) {
    const angle = (i / bladeCount) * Math.PI * 2;
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.set(
      Math.cos(angle) * radius * 0.54,
      0,
      Math.sin(angle) * radius * 0.54
    );
    blade.rotation.y = -angle;
    blade.rotation.x = 0.36;
    fan.add(blade);
  }
  return fan;
}

/**
 * Builds a realistic composite 3D model (6-14 sub-parts) for any hardware item in the catalog.
 */
export function buildHardwareMesh(
  part: HardwarePart,
  anisotropy: number
): HardwareMeshHandle {
  switch (part.category) {
    case 'motherboard':
      return buildMotherboard(part, anisotropy);
    case 'cpu':
      return buildCpu(part, anisotropy);
    case 'ram':
      return buildRam(part, anisotropy);
    case 'gpu':
      return buildGpu(part, anisotropy);
    case 'cooler':
      return buildCooler(part, anisotropy);
    case 'ssd':
      return buildSsd(part, anisotropy);
    case 'psu':
      return buildPsu(part, anisotropy);
  }
}

function buildMotherboard(
  part: HardwarePart,
  anisotropy: number
): HardwareMeshHandle {
  const group = new THREE.Group();
  const rgbMeshes: THREE.Mesh[] = [];

  const pcbTex = createPcbTexture(part, anisotropy);
  const pcbMat = new THREE.MeshStandardMaterial({
    map: pcbTex,
    roughness: 0.55,
    metalness: 0.15,
  });
  const heatsinkMat = makeMat(part.visual.secondaryColor, 0.3, 0.82);
  const darkSlotMat = makeMat('#0f131a', 0.65, 0.1);
  const silverMat = makeMat('#cbd5e1', 0.25, 0.9);
  const copperMat = makeMat('#b45309', 0.28, 0.88);

  // Main ATX PCB board (0.42 x 0.48 x 0.012)
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.012), pcbMat);
  pcb.castShadow = true;
  pcb.receiveShadow = true;
  group.add(pcb);

  // Rear I/O Armor + VRM Heatsinks (left & top of CPU socket)
  const ioShroud = new THREE.Mesh(
    new THREE.BoxGeometry(0.068, 0.22, 0.046),
    heatsinkMat
  );
  ioShroud.position.set(-0.17, 0.11, 0.025);
  group.add(ioShroud);

  const topVrm = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.044, 0.036),
    heatsinkMat
  );
  topVrm.position.set(-0.04, 0.205, 0.02);
  group.add(topVrm);

  // CPU Socket frame + retention latch arm
  const socketBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.095, 0.095, 0.012),
    silverMat
  );
  socketBase.position.set(-0.03, 0.09, 0.011);
  group.add(socketBase);

  const socketInner = new THREE.Mesh(
    new THREE.BoxGeometry(0.072, 0.072, 0.014),
    makeMat(part.socket === 'LGA1700' ? '#78716c' : '#d6d3d1', 0.5, 0.4)
  );
  socketInner.position.set(-0.03, 0.09, 0.011);
  group.add(socketInner);

  const latchArm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.003, 0.003, 0.105, 8),
    silverMat
  );
  latchArm.position.set(0.026, 0.09, 0.016);
  group.add(latchArm);

  // 2 DIMM RAM Slots with retention latches
  for (let i = 0; i < 2; i++) {
    const sx = 0.095 + i * 0.035;
    const slot = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, 0.185, 0.016),
      darkSlotMat
    );
    slot.position.set(sx, 0.09, 0.014);
    group.add(slot);

    const latchTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.014, 0.02),
      makeMat(part.visual.accentColor, 0.45, 0.2)
    );
    latchTop.position.set(sx, 0.188, 0.015);
    group.add(latchTop);
  }

  // Metal-reinforced PCIe x16 Slot
  const pcieSlot = new THREE.Mesh(
    new THREE.BoxGeometry(0.19, 0.018, 0.02),
    silverMat
  );
  pcieSlot.position.set(-0.05, -0.115, 0.016);
  group.add(pcieSlot);

  // Secondary PCIe x4 slot
  const pcie2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.014, 0.016),
    darkSlotMat
  );
  pcie2.position.set(-0.08, -0.185, 0.014);
  group.add(pcie2);

  // M.2 NVMe slot & standoff
  const m2Connector = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.032, 0.014),
    darkSlotMat
  );
  m2Connector.position.set(0.035, -0.05, 0.012);
  group.add(m2Connector);

  // Chipset Heatsink (bottom-right) + Brand Accent
  const chipset = new THREE.Mesh(
    new THREE.BoxGeometry(0.125, 0.11, 0.022),
    heatsinkMat
  );
  chipset.position.set(0.11, -0.145, 0.016);
  group.add(chipset);

  // 24-pin ATX Power header + CMOS battery + Capacitors
  const atx24 = new THREE.Mesh(
    new THREE.BoxGeometry(0.02, 0.09, 0.022),
    darkSlotMat
  );
  atx24.position.set(0.185, 0.04, 0.016);
  group.add(atx24);

  const cmos = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.008, 16),
    silverMat
  );
  cmos.rotation.x = Math.PI / 2;
  cmos.position.set(0.03, -0.175, 0.01);
  group.add(cmos);

  // Solid capacitors row near VRM
  const capGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.016, 10);
  for (let i = 0; i < 6; i++) {
    const cap = new THREE.Mesh(capGeo, i % 2 === 0 ? silverMat : copperMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(-0.115, 0.02 + i * 0.026, 0.014);
    group.add(cap);
  }

  // Optional RGB Accent Strip on I/O shroud & chipset
  if (part.visual.rgb) {
    const rgbMat = makeMat(
      part.visual.accentColor,
      0.2,
      0.1,
      part.visual.accentColor,
      0.0
    );
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.15, 0.006),
      rgbMat
    );
    strip.position.set(-0.142, 0.11, 0.05);
    group.add(strip);
    rgbMeshes.push(strip);
  }

  return { group, fans: [], rgbMeshes };
}

function buildCpu(part: HardwarePart, anisotropy: number): HardwareMeshHandle {
  const group = new THREE.Group();
  const pcbMat = makeMat(part.visual.pcbColor ?? '#0f766e', 0.45, 0.2);
  const ihsTex = createPartStickerTexture(part, anisotropy);
  const ihsMat = new THREE.MeshStandardMaterial({
    map: ihsTex,
    roughness: 0.24,
    metalness: 0.85,
  });
  const goldMat = makeMat('#eab308', 0.25, 0.92);

  // Substrate green/teal PCB
  const sub = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.072, 0.006), pcbMat);
  sub.castShadow = true;
  group.add(sub);

  // Nickel-plated Integrated Heat Spreader (IHS)
  const ihs = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.058, 0.009), ihsMat);
  ihs.position.z = 0.0065;
  group.add(ihs);

  // Underside gold pin/pad grid
  const pads = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.062, 0.002), goldMat);
  pads.position.z = -0.004;
  group.add(pads);

  // Corner orientation triangle
  const tri = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 0.007), goldMat);
  tri.position.set(-0.028, -0.028, 0.002);
  group.add(tri);

  return { group, fans: [], rgbMeshes: [] };
}

function buildRam(part: HardwarePart, anisotropy: number): HardwareMeshHandle {
  const group = new THREE.Group();
  const rgbMeshes: THREE.Mesh[] = [];

  const spreaderMat = makeMat(part.visual.primaryColor, 0.34, 0.72);
  const trimMat = makeMat(part.visual.secondaryColor, 0.45, 0.5);
  const goldMat = makeMat('#eab308', 0.22, 0.95);
  const stickerTex = createPartStickerTexture(part, anisotropy);
  const stickerMat = new THREE.MeshStandardMaterial({
    map: stickerTex,
    roughness: 0.4,
    metalness: 0.2,
  });

  // Main heatspreader body (oriented vertically for DIMM slot: X=thin, Y=tall, Z=depth)
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.011, 0.175, 0.044),
    spreaderMat
  );
  body.castShadow = true;
  group.add(body);

  // Gold edge connector fingers (facing -Z into motherboard slot)
  const fingers = new THREE.Mesh(
    new THREE.BoxGeometry(0.004, 0.168, 0.01),
    goldMat
  );
  fingers.position.z = -0.024;
  group.add(fingers);

  // Sculpted side fins / brand sticker
  const sticker = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.095, 0.024),
    stickerMat
  );
  sticker.position.z = 0.004;
  group.add(sticker);

  // Top spine or glowing RGB light bar (facing +Z toward viewer)
  if (part.visual.rgb) {
    const rgbMat = makeMat(
      '#f8fafc',
      0.2,
      0.05,
      part.visual.accentColor,
      0.0
    );
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.01, 0.17, 0.01),
      rgbMat
    );
    bar.position.z = 0.024;
    group.add(bar);
    rgbMeshes.push(bar);
  } else {
    const spine = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.172, 0.008),
      trimMat
    );
    spine.position.z = 0.023;
    group.add(spine);
  }

  return { group, fans: [], rgbMeshes };
}

function buildGpu(part: HardwarePart, anisotropy: number): HardwareMeshHandle {
  const group = new THREE.Group();
  const fans: THREE.Object3D[] = [];
  const rgbMeshes: THREE.Mesh[] = [];

  const len = 0.36 * (part.visual.lengthFactor ?? 0.85);
  const depth = 0.145;
  const thickness = (part.visual.fanCount ?? 2) >= 3 ? 0.068 : 0.05;

  const shroudMat = makeMat(part.visual.primaryColor, 0.38, 0.55);
  const backplateMat = makeMat(part.visual.secondaryColor, 0.3, 0.78);
  const finMat = makeMat('#cbd5e1', 0.28, 0.9);
  const copperMat = makeMat('#c2631b', 0.25, 0.9);
  const goldMat = makeMat('#eab308', 0.22, 0.94);

  // Top Backplate (visible from above)
  const backplate = new THREE.Mesh(
    new THREE.BoxGeometry(len, 0.006, depth),
    backplateMat
  );
  backplate.position.y = thickness * 0.5;
  backplate.castShadow = true;
  group.add(backplate);

  // Internal Aluminum Fin Stack
  const fins = new THREE.Mesh(
    new THREE.BoxGeometry(len * 0.92, thickness * 0.68, depth * 0.88),
    finMat
  );
  fins.position.y = 0.002;
  group.add(fins);

  // Main Shroud Casing
  const shroud = new THREE.Mesh(
    new THREE.BoxGeometry(len, thickness * 0.78, depth),
    shroudMat
  );
  shroud.position.y = -thickness * 0.08;
  shroud.castShadow = true;
  group.add(shroud);

  // Copper Heatpipes peeking out the side
  for (let i = 0; i < 3; i++) {
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0045, 0.0045, len * 0.72, 8),
      copperMat
    );
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(0, -0.006 + i * 0.011, depth * 0.49);
    group.add(pipe);
  }

  // PCIe Gold Edge Connector (at -Z rear edge)
  const pcieEdge = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.005, 0.018),
    goldMat
  );
  pcieEdge.position.set(-len * 0.16, thickness * 0.38, -depth * 0.54);
  group.add(pcieEdge);

  // Rear Metal I/O Bracket (at -X end)
  const bracket = new THREE.Mesh(
    new THREE.BoxGeometry(0.008, thickness * 1.35, depth * 1.04),
    finMat
  );
  bracket.position.set(-len * 0.505, -0.004, 0);
  group.add(bracket);

  // Side Brand Plate facing viewer (+Z)
  const stickerTex = createPartStickerTexture(part, anisotropy);
  const sidePlate = new THREE.Mesh(
    new THREE.BoxGeometry(len * 0.52, thickness * 0.54, 0.004),
    new THREE.MeshStandardMaterial({
      map: stickerTex,
      roughness: 0.35,
      metalness: 0.4,
    })
  );
  sidePlate.position.set(0.01, 0.002, depth * 0.505);
  group.add(sidePlate);

  // Accent / RGB Light Bar along front-top edge (+Z)
  const accentMat = makeMat(
    part.visual.accentColor,
    0.25,
    0.2,
    part.visual.accentColor,
    part.visual.rgb ? 0.0 : 0.0
  );
  const lightBar = new THREE.Mesh(
    new THREE.BoxGeometry(len * 0.85, 0.008, 0.008),
    accentMat
  );
  lightBar.position.set(0, thickness * 0.38, depth * 0.505);
  group.add(lightBar);
  if (part.visual.rgb) rgbMeshes.push(lightBar);

  // Underside Cooling Fans (1, 2, or 3 spinning fans!)
  const fanCount = part.visual.fanCount ?? 2;
  const fanRadius = Math.min(depth * 0.41, (len * 0.86) / (fanCount * 2.15));
  for (let i = 0; i < fanCount; i++) {
    const frac = fanCount === 1 ? 0 : i / (fanCount - 1) - 0.5;
    const fx = frac * (len * 0.64);
    const fan = buildFanWheel(fanRadius, part.visual.accentColor);
    fan.position.set(fx, -thickness * 0.49, 0);
    group.add(fan);
    fans.push(fan);
  }

  return { group, fans, rgbMeshes };
}

function buildCooler(
  part: HardwarePart,
  anisotropy: number
): HardwareMeshHandle {
  const group = new THREE.Group();
  const fans: THREE.Object3D[] = [];
  const rgbMeshes: THREE.Mesh[] = [];

  const style = part.visual.coolerStyle ?? 'tower';
  const finMat = makeMat(part.visual.primaryColor, 0.3, 0.85);
  const frameMat = makeMat(part.visual.secondaryColor, 0.5, 0.25);
  const copperMat = makeMat('#c2631b', 0.26, 0.9);

  if (style === 'stock') {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.058, 0.036, 20),
      finMat
    );
    base.rotation.x = Math.PI / 2;
    base.position.z = 0.018;
    group.add(base);

    const shroud = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.018, 20, 1, true),
      frameMat
    );
    shroud.rotation.x = Math.PI / 2;
    shroud.position.z = 0.044;
    group.add(shroud);

    const fan = buildFanWheel(0.052, part.visual.accentColor);
    fan.rotation.x = Math.PI / 2;
    fan.position.z = 0.045;
    group.add(fan);
    fans.push(fan);
  } else if (style === 'aio') {
    // Liquid Pump Block with glowing infinity ring
    const pump = new THREE.Mesh(
      new THREE.CylinderGeometry(0.046, 0.048, 0.048, 24),
      frameMat
    );
    pump.rotation.x = Math.PI / 2;
    pump.position.z = 0.024;
    pump.castShadow = true;
    group.add(pump);

    const ringMat = makeMat(
      part.visual.accentColor,
      0.2,
      0.1,
      part.visual.accentColor,
      0.0
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.031, 0.0045, 10, 24),
      ringMat
    );
    ring.position.z = 0.049;
    group.add(ring);
    rgbMeshes.push(ring);

    // Braided coolant hoses curving smoothly up to the top radiator
    const hoseMat = makeMat('#111827', 0.8, 0.1);
    for (let h = 0; h < 2; h++) {
      const offset = h === 0 ? -0.014 : 0.014;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.042, offset, 0.032),
        new THREE.Vector3(0.115, 0.05 + offset, 0.085),
        new THREE.Vector3(0.095, 0.145, 0.055),
        new THREE.Vector3(0.035 + offset, 0.165, 0.035),
      ]);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 18, 0.0075, 8, false),
        hoseMat
      );
      group.add(tube);
    }

    // Top 240mm Radiator bar with dual fans
    const rad = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.028, 0.11),
      frameMat
    );
    rad.position.set(0.03, 0.175, 0.045);
    group.add(rad);

    for (let i = 0; i < 2; i++) {
      const f = buildFanWheel(0.046, part.visual.accentColor);
      f.position.set(-0.025 + i * 0.11, 0.155, 0.045);
      group.add(f);
      fans.push(f);
    }
  } else {
    // Single or Dual Tower Air Cooler
    const isDual = style === 'dual_tower';
    const coldplate = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.055, 0.012),
      copperMat
    );
    coldplate.position.z = 0.006;
    group.add(coldplate);

    // Copper heatpipes rising along +Z
    for (let p = -1.5; p <= 1.5; p += 1) {
      const pipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.004, 0.004, 0.135, 8),
        copperMat
      );
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(p * 0.014, isDual ? 0.03 : 0.02, 0.072);
      group.add(pipe);
    }

    // Fin tower block(s)
    const stackCount = isDual ? 2 : 1;
    for (let s = 0; s < stackCount; s++) {
      const sx = isDual ? (s === 0 ? -0.042 : 0.042) : 0;
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(isDual ? 0.062 : 0.078, 0.125, 0.115),
        finMat
      );
      tower.position.set(sx, 0, 0.082);
      tower.castShadow = true;
      group.add(tower);
    }

    // Top cover plate with brand label facing +Z
    const capTex = createPartStickerTexture(part, anisotropy);
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(isDual ? 0.148 : 0.082, 0.128, 0.008),
      new THREE.MeshStandardMaterial({
        map: capTex,
        roughness: 0.35,
        metalness: 0.45,
      })
    );
    cap.position.set(0, 0, 0.142);
    group.add(cap);

    // Side cooling fan mounted on +X side of fin tower
    const fanFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.118, 0.11),
      frameMat
    );
    fanFrame.position.set(isDual ? 0.084 : 0.05, 0, 0.082);
    group.add(fanFrame);

    const fan = buildFanWheel(0.048, part.visual.accentColor);
    fan.rotation.z = Math.PI / 2;
    fan.position.set(isDual ? 0.095 : 0.061, 0, 0.082);
    group.add(fan);
    fans.push(fan);
  }

  return { group, fans, rgbMeshes };
}

function buildSsd(part: HardwarePart, anisotropy: number): HardwareMeshHandle {
  const group = new THREE.Group();
  const pcbMat = makeMat(part.visual.pcbColor ?? '#111827', 0.5, 0.2);
  const goldMat = makeMat('#eab308', 0.24, 0.94);
  const stickerTex = createPartStickerTexture(part, anisotropy);
  const labelMat = new THREE.MeshStandardMaterial({
    map: stickerTex,
    roughness: 0.38,
    metalness: 0.35,
  });

  // M.2 2280 Stick
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.032, 0.005), pcbMat);
  pcb.castShadow = true;
  group.add(pcb);

  // Gold M-Key fingers on +X side
  const fingers = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.03, 0.006),
    goldMat
  );
  fingers.position.x = 0.056;
  group.add(fingers);

  // Heatsink / Controller Label facing +Z
  const topThickness = part.tier >= 3 ? 0.011 : 0.004;
  const cover = new THREE.Mesh(
    new THREE.BoxGeometry(0.092, 0.028, topThickness),
    labelMat
  );
  cover.position.set(-0.005, 0, topThickness * 0.5 + 0.002);
  group.add(cover);

  return { group, fans: [], rgbMeshes: [] };
}

function buildPsu(part: HardwarePart, anisotropy: number): HardwareMeshHandle {
  const group = new THREE.Group();
  const fans: THREE.Object3D[] = [];

  const bodyMat = makeMat(part.visual.primaryColor, 0.45, 0.55);
  const grillMat = makeMat('#0f131a', 0.6, 0.4);
  const accentMat = makeMat(part.visual.accentColor, 0.4, 0.3);
  const stickerTex = createPartStickerTexture(part, anisotropy);
  const labelMat = new THREE.MeshStandardMaterial({
    map: stickerTex,
    roughness: 0.4,
    metalness: 0.3,
  });

  // Main ATX PSU steel chassis (0.21 x 0.135 x 0.21)
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(0.21, 0.135, 0.21),
    bodyMat
  );
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  // Side specification sticker (+Z face visible through PSU shroud window)
  const label = new THREE.Mesh(
    new THREE.BoxGeometry(0.17, 0.088, 0.004),
    labelMat
  );
  label.position.z = 0.106;
  group.add(label);

  // Top intake grill + fan
  const grill = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.072, 0.006, 20),
    grillMat
  );
  grill.position.y = 0.068;
  group.add(grill);

  const fan = buildFanWheel(0.064, part.visual.accentColor);
  fan.position.y = 0.064;
  group.add(fan);
  fans.push(fan);

  // Modular cable ports (+X side)
  for (let i = 0; i < 4; i++) {
    const port = new THREE.Mesh(
      new THREE.BoxGeometry(0.008, 0.022, 0.028),
      grillMat
    );
    port.position.set(0.106, -0.02 + (i % 2) * 0.036, -0.04 + Math.floor(i / 2) * 0.055);
    group.add(port);
  }

  // Rear AC rocker switch (-X side)
  const rocker = new THREE.Mesh(
    new THREE.BoxGeometry(0.01, 0.028, 0.02),
    accentMat
  );
  rocker.position.set(-0.106, 0.015, 0.04);
  group.add(rocker);

  return { group, fans, rgbMeshes: [] };
}

/**
 * Builds an articulated stylized anti-static gloved technician hand
 * that physically holds the selected 3D hardware component!
 */
export function buildTechnicianHand(): {
  root: THREE.Group;
  mountPoint: THREE.Group;
} {
  const root = new THREE.Group();
  const gloveMat = makeMat('#243042', 0.65, 0.12);
  const cuffMat = makeMat('#0ea5e9', 0.55, 0.1);
  const gripMat = makeMat('#111827', 0.85, 0.05);

  // Forearm sleeve extending behind the hand (+Z / -Y)
  const forearm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.05, 0.26, 12),
    makeMat('#1e242d', 0.78, 0.05)
  );
  forearm.rotation.x = Math.PI / 2 - 0.18;
  forearm.position.set(0.03, -0.09, 0.22);
  root.add(forearm);

  // ESD wristband cuff
  const cuff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.025, 12),
    cuffMat
  );
  cuff.rotation.x = Math.PI / 2 - 0.18;
  cuff.position.set(0.02, -0.068, 0.115);
  root.add(cuff);

  // Palm
  const palm = new THREE.Mesh(
    new THREE.BoxGeometry(0.088, 0.028, 0.095),
    gloveMat
  );
  palm.position.set(0.015, -0.045, 0.045);
  palm.rotation.x = 0.12;
  root.add(palm);

  // 4 Articulated Fingers curling around the bottom/side of the held component
  for (let i = 0; i < 4; i++) {
    const finger = new THREE.Group();
    const seg1 = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.009, 0.036, 4, 8),
      gloveMat
    );
    seg1.rotation.x = Math.PI / 2 - 0.42;
    seg1.position.set(0, 0.008, -0.022);
    finger.add(seg1);

    const tip = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.008, 0.026, 4, 8),
      gripMat
    );
    tip.rotation.x = Math.PI / 2 - 0.95;
    tip.position.set(0, 0.03, -0.048);
    finger.add(tip);

    finger.position.set(-0.018 + i * 0.022, -0.045, 0.0);
    root.add(finger);
  }

  // Opposing Thumb on the left side
  const thumb = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.011, 0.045, 4, 8),
    gripMat
  );
  thumb.rotation.z = 0.65;
  thumb.rotation.x = Math.PI / 2 - 0.35;
  thumb.position.set(-0.045, -0.022, 0.02);
  root.add(thumb);

  // Mount point where the grabbed 3D hardware mesh attaches cleanly in the hand
  const mountPoint = new THREE.Group();
  mountPoint.position.set(0.0, 0.025, -0.06);
  root.add(mountPoint);

  return { root, mountPoint };
}
