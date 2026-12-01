import * as THREE from 'three';
import type { PropId } from '../types';
import {
  DESK_DEPTH,
  DESK_THICKNESS,
  DESK_TOP_Y,
  DESK_WIDTH,
  TRASH_BIN_POS,
} from '../sim/deskCatalog';
import {
  createCdCoverTexture,
  createClockTexture,
  createCorkboardTexture,
  createFloppyLabelTexture,
  createFloorTexture,
  createNotepadTexture,
  createRugTexture,
  createSodaCanTexture,
  createWallpaperTexture,
  createWoodTextures,
} from './textures';

export interface SceneDynamicHandles {
  crtScreenCanvas: HTMLCanvasElement;
  crtScreenTexture: THREE.CanvasTexture;
  crtScreenMaterial: THREE.MeshStandardMaterial;
  monitorPowerLed: THREE.MeshStandardMaterial;
  pcPowerLed: THREE.MeshStandardMaterial;
  pcHddLed: THREE.MeshStandardMaterial;
  cdTrayGroup: THREE.Group;
  cdDiscMesh: THREE.Mesh;
  modemLedMaterials: THREE.MeshStandardMaterial[];
  lampBulbMaterial: THREE.MeshStandardMaterial;
  lampLight: THREE.PointLight;
  crtGlowLight: THREE.PointLight;
  speakerLedMaterial: THREE.MeshStandardMaterial;
  nokiaScreenMaterial: THREE.MeshStandardMaterial;
  clockUpdater: () => void;
  steamParticles: THREE.Points;
  propGroups: Map<PropId, THREE.Group>;
  clickableMeshes: THREE.Object3D[];
}

function tagInteractive(group: THREE.Object3D, propId: PropId, part?: string) {
  group.traverse((obj) => {
    obj.userData.propId = propId;
    if (part) obj.userData.part = part;
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

export function buildRoomAndDesk(scene: THREE.Scene, anisotropy: number) {
  const roomGroup = new THREE.Group();
  const { map: deskWoodMap, bumpMap: deskWoodBump } = createWoodTextures(anisotropy);
  const wallpaperMap = createWallpaperTexture(anisotropy);
  const floorMap = createFloorTexture(anisotropy);
  const rugMap = createRugTexture(anisotropy);
  const corkMap = createCorkboardTexture(anisotropy);

  // Wooden floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 6.4),
    new THREE.MeshStandardMaterial({ map: floorMap, roughness: 0.72, metalness: 0.04 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  roomGroup.add(floor);

  // Vintage rug offset slightly above floor (+0.008m) so it never z-fights
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.012, 1.85),
    new THREE.MeshStandardMaterial({ map: rugMap, roughness: 0.92, metalness: 0.0 }),
  );
  rug.position.set(0, 0.006, 0.45);
  rug.receiveShadow = true;
  roomGroup.add(rug);

  // Back wall & side walls (cozy bedroom corner)
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallpaperMap,
    roughness: 0.88,
    metalness: 0.02,
  });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 3.6), wallMat);
  backWall.position.set(0, 1.8, -0.54);
  backWall.receiveShadow = true;
  roomGroup.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.6), wallMat);
  leftWall.position.set(-2.05, 1.8, 0.9);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.receiveShadow = true;
  roomGroup.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.6), wallMat);
  rightWall.position.set(2.05, 1.8, 0.9);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.receiveShadow = true;
  roomGroup.add(rightWall);

  // Wooden baseboard along back wall
  const baseboardMat = new THREE.MeshStandardMaterial({ color: 0x3f2716, roughness: 0.65 });
  const baseboard = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.11, 0.025), baseboardMat);
  baseboard.position.set(0, 0.055, -0.525);
  roomGroup.add(baseboard);

  // Corkboard mounted flush on back wall behind desk
  const corkFrame = new THREE.Group();
  const frameWood = new THREE.MeshStandardMaterial({ color: 0x6b4324, roughness: 0.65 });
  const corkBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.56, 0.02),
    new THREE.MeshStandardMaterial({ map: corkMap, roughness: 0.86 }),
  );
  corkFrame.add(corkBoard);
  const borderTop = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.032, 0.032), frameWood);
  borderTop.position.y = 0.29;
  const borderBot = borderTop.clone();
  borderBot.position.y = -0.29;
  const borderL = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.61, 0.032), frameWood);
  borderL.position.x = -0.47;
  const borderR = borderL.clone();
  borderR.position.x = 0.47;
  corkFrame.add(borderTop, borderBot, borderL, borderR);
  corkFrame.position.set(-0.32, 1.56, -0.525);
  roomGroup.add(corkFrame);

  // Evening Window on left wall casting cool twilight glow
  const winGroup = new THREE.Group();
  const winGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.25),
    new THREE.MeshStandardMaterial({
      color: 0x1b2d52,
      emissive: 0x1e3a6e,
      emissiveIntensity: 0.9,
      roughness: 0.18,
    }),
  );
  winGroup.add(winGlass);
  const winFrameMat = new THREE.MeshStandardMaterial({ color: 0xd8cfc0, roughness: 0.55 });
  const wfTop = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.06, 0.06), winFrameMat);
  wfTop.position.y = 0.64;
  const wfBot = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.07, 0.12), winFrameMat);
  wfBot.position.y = -0.64;
  const wfL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.3, 0.06), winFrameMat);
  wfL.position.x = -0.59;
  const wfR = wfL.clone();
  wfR.position.x = 0.59;
  const wfMid = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.24, 0.04), winFrameMat);
  winGroup.add(wfTop, wfBot, wfL, wfR, wfMid);
  // Venetian blinds slats
  for (let i = 0; i < 6; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.025, 0.015), winFrameMat);
    slat.position.set(0, 0.54 - i * 0.06, 0.03);
    slat.rotation.x = 0.35;
    winGroup.add(slat);
  }
  winGroup.position.set(-2.02, 1.55, 0.15);
  winGroup.rotation.y = Math.PI / 2;
  roomGroup.add(winGroup);

  // Wall shelf on right with retro game boxes & books
  const shelf = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.03, 0.2),
    new THREE.MeshStandardMaterial({ map: deskWoodMap, roughness: 0.55 }),
  );
  shelf.position.set(0.55, 1.56, -0.43);
  roomGroup.add(shelf);
  const bookColors = [0x991b1b, 0x1e3a8a, 0x14532d, 0x92400e, 0x4c1d95, 0x334155];
  bookColors.forEach((col, idx) => {
    const bh = 0.17 + (idx % 3) * 0.028;
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, bh, 0.15),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.72 }),
    );
    book.position.set(0.28 + idx * 0.042, 1.575 + bh / 2, -0.43);
    roomGroup.add(book);
  });

  // === COMPUTER DESK (Multi-part composite) ===
  const deskGroup = new THREE.Group();
  const deskMat = new THREE.MeshStandardMaterial({
    map: deskWoodMap,
    bumpMap: deskWoodBump,
    bumpScale: 0.004,
    roughness: 0.44,
    metalness: 0.05,
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x3c2515, roughness: 0.55 });
  const handleMat = new THREE.MeshStandardMaterial({ color: 0xbdb9b0, roughness: 0.25, metalness: 0.85 });

  // Tabletop
  const topSlab = new THREE.Mesh(
    new THREE.BoxGeometry(DESK_WIDTH, DESK_THICKNESS, DESK_DEPTH),
    deskMat,
  );
  topSlab.position.set(0, DESK_TOP_Y - DESK_THICKNESS / 2, 0);
  topSlab.castShadow = true;
  topSlab.receiveShadow = true;
  deskGroup.add(topSlab);

  // Edge trim strip along front of desk
  const frontTrim = new THREE.Mesh(
    new THREE.BoxGeometry(DESK_WIDTH + 0.004, DESK_THICKNESS + 0.002, 0.012),
    darkTrimMat,
  );
  frontTrim.position.set(0, DESK_TOP_Y - DESK_THICKNESS / 2, DESK_DEPTH / 2 + 0.002);
  deskGroup.add(frontTrim);

  // Cable grommet hole on back right
  const grommet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.006, 16),
    new THREE.MeshStandardMaterial({ color: 0x1e1c1a, roughness: 0.5 }),
  );
  grommet.position.set(0.32, DESK_TOP_Y + 0.002, -0.34);
  deskGroup.add(grommet);

  // Left drawer pedestal (3 drawers with handles)
  const pedH = DESK_TOP_Y - DESK_THICKNESS;
  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.42, pedH, 0.72), deskMat);
  pedestal.position.set(-DESK_WIDTH / 2 + 0.24, pedH / 2, -0.02);
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  deskGroup.add(pedestal);

  for (let d = 0; d < 3; d++) {
    const dy = 0.14 + d * 0.22;
    const face = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.19, 0.02), darkTrimMat);
    face.position.set(-DESK_WIDTH / 2 + 0.24, dy, 0.345);
    deskGroup.add(face);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.016, 0.024), handleMat);
    handle.position.set(-DESK_WIDTH / 2 + 0.24, dy + 0.01, 0.362);
    deskGroup.add(handle);
  }

  // Right leg panel + modest back modesty panel
  const rightPanel = new THREE.Mesh(new THREE.BoxGeometry(0.048, pedH, 0.72), deskMat);
  rightPanel.position.set(DESK_WIDTH / 2 - 0.05, pedH / 2, -0.02);
  rightPanel.castShadow = true;
  rightPanel.receiveShadow = true;
  deskGroup.add(rightPanel);

  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.42, 0.024), deskMat);
  backPanel.position.set(0.22, 0.46, -0.35);
  deskGroup.add(backPanel);

  // Woven fabric Mousepad (slightly elevated above tabletop to prevent z-fighting)
  const mousePad = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.005, 0.21),
    new THREE.MeshStandardMaterial({ color: 0x1e324a, roughness: 0.92 }),
  );
  mousePad.position.set(0.3, DESK_TOP_Y + 0.0025, 0.21);
  mousePad.receiveShadow = true;
  deskGroup.add(mousePad);

  // Power strip under desk with warm red switch glow
  const powerStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.032, 0.065),
    new THREE.MeshStandardMaterial({ color: 0xd8d3c8, roughness: 0.55 }),
  );
  powerStrip.position.set(0.28, 0.018, -0.22);
  deskGroup.add(powerStrip);
  const stripSwitch = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 0.014, 0.018),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 1.8 }),
  );
  stripSwitch.position.set(0.38, 0.036, -0.22);
  deskGroup.add(stripSwitch);

  roomGroup.add(deskGroup);

  // === MESH TRASH BIN next to desk ===
  const trashGroup = new THREE.Group();
  const binMat = new THREE.MeshStandardMaterial({
    color: 0x33373d,
    roughness: 0.42,
    metalness: 0.72,
    side: THREE.DoubleSide,
  });
  const binRimMat = new THREE.MeshStandardMaterial({ color: 0x222529, roughness: 0.3, metalness: 0.85 });
  const binBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.165, 0.125, 0.36, 20, 1, true),
    binMat,
  );
  binBody.position.y = 0.18;
  const binBottom = new THREE.Mesh(new THREE.CircleGeometry(0.125, 20), binMat);
  binBottom.rotation.x = -Math.PI / 2;
  binBottom.position.y = 0.005;
  const binTopRim = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.01, 10, 24), binRimMat);
  binTopRim.rotation.x = Math.PI / 2;
  binTopRim.position.y = 0.36;
  trashGroup.add(binBody, binBottom, binTopRim);
  // Crumpled paper balls already inside trash bin
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xe7e1d1, roughness: 0.9 });
  const paper1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.036, 0), paperMat);
  paper1.position.set(0.03, 0.045, -0.02);
  const paper2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.03, 0), paperMat);
  paper2.position.set(-0.04, 0.04, 0.03);
  trashGroup.add(paper1, paper2);
  trashGroup.position.set(TRASH_BIN_POS[0], 0, TRASH_BIN_POS[2]);
  roomGroup.add(trashGroup);

  scene.add(roomGroup);
}

export function buildInteractiveProps(scene: THREE.Scene, anisotropy: number): SceneDynamicHandles {
  const propGroups = new Map<PropId, THREE.Group>();
  const clickableMeshes: THREE.Object3D[] = [];

  const beigePlastic = new THREE.MeshStandardMaterial({ color: 0xcfc4ab, roughness: 0.62, metalness: 0.03 });
  const beigeDark = new THREE.MeshStandardMaterial({ color: 0xafa38b, roughness: 0.72, metalness: 0.04 });
  const darkCharcoal = new THREE.MeshStandardMaterial({ color: 0x24272c, roughness: 0.5, metalness: 0.14 });
  const silverMetal = new THREE.MeshStandardMaterial({ color: 0xb8bec7, roughness: 0.24, metalness: 0.85 });

  // 1. CRT MONITOR 17" (Composite multi-part model)
  const monitorGroup = new THREE.Group();
  const crtCanvas = document.createElement('canvas');
  crtCanvas.width = 512;
  crtCanvas.height = 384;
  const crtTexture = new THREE.CanvasTexture(crtCanvas);
  crtTexture.colorSpace = THREE.SRGBColorSpace;
  crtTexture.anisotropy = anisotropy;

  const crtScreenMat = new THREE.MeshStandardMaterial({
    map: crtTexture,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: crtTexture,
    emissiveIntensity: 0.85,
    roughness: 0.14,
    metalness: 0.08,
  });

  // Front bezel box
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.36, 0.14), beigePlastic);
  bezel.position.set(0, 0.03, 0.09);
  monitorGroup.add(bezel);

  // Recessed dark screen cavity frame
  const innerRim = new THREE.Mesh(new THREE.BoxGeometry(0.365, 0.285, 0.03), beigeDark);
  innerRim.position.set(0, 0.045, 0.152);
  monitorGroup.add(innerRim);

  // Curved CRT glass display plane
  const crtScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.258), crtScreenMat);
  crtScreen.position.set(0, 0.045, 0.169);
  crtScreen.userData.part = 'screen';
  monitorGroup.add(crtScreen);

  // Deep tapered CRT tube housing at back
  const rearHousing = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.29, 0.23), beigePlastic);
  rearHousing.position.set(0, 0.04, -0.07);
  monitorGroup.add(rearHousing);
  const rearCap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.11), beigeDark);
  rearCap.position.set(0, 0.04, -0.19);
  monitorGroup.add(rearCap);

  // Swivel pedestal neck & wide circular base (bottom rests at y = -0.21)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.055, 20), beigeDark);
  neck.position.set(0, -0.165, 0.02);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.155, 0.026, 24), beigePlastic);
  foot.position.set(0, -0.197, 0.02);
  monitorGroup.add(neck, foot);

  // Monitor Power Button & Green LED
  const monPowerBtn = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.015, 0.012), beigeDark);
  monPowerBtn.position.set(0.155, -0.12, 0.162);
  monPowerBtn.userData.part = 'monitor_power';
  const monPowerLedMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 2.0,
  });
  const monLed = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.008, 0.008), monPowerLedMat);
  monLed.position.set(0.125, -0.12, 0.162);
  monitorGroup.add(monPowerBtn, monLed);

  // Dynamic CRT soft light projecting forward onto keyboard
  const crtGlowLight = new THREE.PointLight(0x7fb4ff, 0.85, 1.8, 2);
  crtGlowLight.position.set(0, 0.05, 0.28);
  monitorGroup.add(crtGlowLight);

  tagInteractive(monitorGroup, 'monitor');
  crtScreen.userData.part = 'screen';
  monPowerBtn.userData.part = 'monitor_power';
  scene.add(monitorGroup);
  propGroups.set('monitor', monitorGroup);
  clickableMeshes.push(monitorGroup);

  // 2. BEIGE ATX PC TOWER (with motorized CD-ROM tray, Power/Reset buttons & LEDs)
  const towerGroup = new THREE.Group();
  const towerCase = new THREE.Mesh(new THREE.BoxGeometry(0.215, 0.455, 0.435), beigePlastic);
  towerGroup.add(towerCase);

  const frontBezel = new THREE.Mesh(new THREE.BoxGeometry(0.218, 0.452, 0.026), beigeDark);
  frontBezel.position.set(0, 0, 0.215);
  towerGroup.add(frontBezel);

  // 5.25" CD-ROM Drive Bay Faceplate
  const cdBayFrame = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.046, 0.012), beigePlastic);
  cdBayFrame.position.set(0, 0.16, 0.228);
  towerGroup.add(cdBayFrame);

  // Sliding CD-ROM Tray Group (moves along +Z when opened!)
  const cdTrayGroup = new THREE.Group();
  cdTrayGroup.position.set(0, 0.16, 0.228);
  const trayPlatter = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.01, 0.145), darkCharcoal);
  trayPlatter.position.set(0, -0.004, -0.068);
  const trayLip = new THREE.Mesh(new THREE.BoxGeometry(0.156, 0.024, 0.01), beigePlastic);
  trayLip.position.set(0, 0, 0.005);
  const cdDiscMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.058, 0.058, 0.003, 28),
    new THREE.MeshStandardMaterial({
      color: 0xd8e8ff,
      roughness: 0.14,
      metalness: 0.92,
      emissive: 0x1e3a8a,
      emissiveIntensity: 0.2,
    }),
  );
  cdDiscMesh.position.set(0, 0.004, -0.065);
  cdDiscMesh.visible = false;
  cdTrayGroup.add(trayPlatter, trayLip, cdDiscMesh);
  towerGroup.add(cdTrayGroup);

  // Physical Eject Button on CD-ROM
  const ejectBtn = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.01, 0.01), silverMetal);
  ejectBtn.position.set(0.062, 0.142, 0.236);
  towerGroup.add(ejectBtn);

  // 3.5" Floppy Drive Slot
  const fddSlot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.026, 0.01), beigePlastic);
  fddSlot.position.set(0, 0.065, 0.228);
  const fddSlit = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.005, 0.012), darkCharcoal);
  fddSlit.position.set(0, 0.066, 0.231);
  towerGroup.add(fddSlot, fddSlit);

  // Power Button (big round), Reset Button (small square), Power LED (green), HDD LED (orange)
  const powerBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.014, 18), silverMetal);
  powerBtn.rotation.x = Math.PI / 2;
  powerBtn.position.set(-0.042, -0.045, 0.232);
  towerGroup.add(powerBtn);

  const resetBtn = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.014), beigePlastic);
  resetBtn.position.set(0.006, -0.045, 0.232);
  towerGroup.add(resetBtn);

  const pcPowerLedMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 2.2,
  });
  const pcPowerLed = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.009, 0.008), pcPowerLedMat);
  pcPowerLed.position.set(0.045, -0.036, 0.231);

  const pcHddLedMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xf97316,
    emissiveIntensity: 0.4,
  });
  const pcHddLed = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.009, 0.008), pcHddLedMat);
  pcHddLed.position.set(0.045, -0.056, 0.231);
  towerGroup.add(pcPowerLed, pcHddLed);

  // Front intake louver slats
  for (let i = 0; i < 6; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.007, 0.008), darkCharcoal);
    slat.position.set(0, -0.12 - i * 0.016, 0.23);
    towerGroup.add(slat);
  }

  // Classic "Designed for Windows XP" tiny sticker
  const xpSticker = new THREE.Mesh(
    new THREE.BoxGeometry(0.028, 0.022, 0.004),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.25, metalness: 0.3 }),
  );
  xpSticker.position.set(-0.06, 0.01, 0.23);
  towerGroup.add(xpSticker);

  tagInteractive(towerGroup, 'tower');
  ejectBtn.userData.part = 'pc_eject';
  powerBtn.userData.part = 'pc_power';
  resetBtn.userData.part = 'pc_reset';
  scene.add(towerGroup);
  propGroups.set('tower', towerGroup);
  clickableMeshes.push(towerGroup);

  // 3. MECHANICAL BEIGE KEYBOARD
  const kbGroup = new THREE.Group();
  const kbBase = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.026, 0.155), beigePlastic);
  kbBase.position.y = -0.005;
  kbGroup.add(kbBase);
  const keyMat = new THREE.MeshStandardMaterial({ color: 0xeae4d5, roughness: 0.45 });
  // InstancedMesh for 68 crisp tactile keycaps
  const keyGeo = new THREE.BoxGeometry(0.017, 0.014, 0.017);
  const keyInst = new THREE.InstancedMesh(keyGeo, keyMat, 68);
  const dummy = new THREE.Object3D();
  let kIdx = 0;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 17; c++) {
      if (kIdx >= 68) break;
      const gap = c >= 13 ? 0.012 : 0;
      dummy.position.set(-0.195 + c * 0.022 + gap, 0.012, -0.044 + r * 0.023);
      dummy.updateMatrix();
      keyInst.setMatrixAt(kIdx++, dummy.matrix);
    }
  }
  keyInst.instanceMatrix.needsUpdate = true;
  keyInst.computeBoundingSphere();
  kbGroup.add(keyInst);

  // Spacebar
  const spaceBar = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.014, 0.018), keyMat);
  spaceBar.position.set(-0.045, 0.012, 0.048);
  kbGroup.add(spaceBar);

  // Num/Caps Lock LEDs
  const kbLedMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.5 });
  const kbLed = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.004, 0.006), kbLedMat);
  kbLed.position.set(0.16, 0.01, -0.06);
  kbGroup.add(kbLed);

  tagInteractive(kbGroup, 'keyboard');
  scene.add(kbGroup);
  propGroups.set('keyboard', kbGroup);
  clickableMeshes.push(kbGroup);

  // 4. BALL MOUSE
  const mouseGroup = new THREE.Group();
  const mouseBody = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.028, 0.106), beigePlastic);
  mouseBody.position.y = -0.002;
  const mouseArch = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 12), beigePlastic);
  mouseArch.scale.set(0.92, 0.55, 1.38);
  mouseArch.position.set(0, 0.006, 0.005);
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.008, 12), darkCharcoal);
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(0, 0.018, -0.026);
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.067, 0.003, 0.003), beigeDark);
  seam.position.set(0, 0.014, -0.012);
  mouseGroup.add(mouseBody, mouseArch, wheel, seam);
  tagInteractive(mouseGroup, 'mouse');
  scene.add(mouseGroup);
  propGroups.set('mouse', mouseGroup);
  clickableMeshes.push(mouseGroup);

  // 5. EXTERNAL 56K DIAL-UP MODEM (with 6 blinking LEDs!)
  const modemGroup = new THREE.Group();
  const modemBody = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.036, 0.115), darkCharcoal);
  const modemTopTrim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.008, 0.098), beigeDark);
  modemTopTrim.position.y = 0.02;
  const modemFrontStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.155, 0.018, 0.008),
    new THREE.MeshStandardMaterial({ color: 0x111316, roughness: 0.25 }),
  );
  modemFrontStrip.position.set(0, 0, 0.058);
  modemGroup.add(modemBody, modemTopTrim, modemFrontStrip);

  const modemLedMaterials: THREE.MeshStandardMaterial[] = [];
  const ledColors = [0x22c55e, 0xef4444, 0xf59e0b, 0x22c55e, 0x22c55e, 0xef4444];
  for (let i = 0; i < 6; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: ledColors[i],
      emissive: ledColors[i],
      emissiveIntensity: i === 0 ? 2.2 : 0.1,
    });
    modemLedMaterials.push(mat);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.007, 0.005), mat);
    led.position.set(-0.055 + i * 0.022, 0.0, 0.062);
    modemGroup.add(led);
  }
  tagInteractive(modemGroup, 'modem');
  scene.add(modemGroup);
  propGroups.set('modem', modemGroup);
  clickableMeshes.push(modemGroup);

  // 6. VINTAGE ARTICULATED DESK LAMP (warm cozy glow!)
  const lampGroup = new THREE.Group();
  const lampMetal = new THREE.MeshStandardMaterial({ color: 0x234438, roughness: 0.34, metalness: 0.45 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a448, roughness: 0.22, metalness: 0.88 });
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.088, 0.028, 22), lampMetal);
  lampBase.position.y = -0.195;
  const lampSwitch = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.026), brassMat);
  lampSwitch.position.set(0.035, -0.178, 0.035);
  const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 12), brassMat);
  arm1.position.set(-0.02, -0.09, -0.01);
  arm1.rotation.z = 0.22;
  const joint = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 12), brassMat);
  joint.position.set(-0.044, 0.015, -0.01);
  const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.19, 12), brassMat);
  arm2.position.set(0.02, 0.09, 0.01);
  arm2.rotation.z = -0.62;
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.095, 0.115, 22, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x1e4d3b, roughness: 0.32, metalness: 0.35, side: THREE.DoubleSide }),
  );
  shade.position.set(0.088, 0.125, 0.025);
  shade.rotation.z = -0.35;
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffb347,
    emissiveIntensity: 3.2,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 14), lampBulbMat);
  bulb.position.set(0.082, 0.105, 0.025);

  const lampLight = new THREE.PointLight(0xffb55e, 2.8, 3.6, 1.7);
  lampLight.position.set(0.11, 0.06, 0.05);
  lampGroup.add(lampBase, lampSwitch, arm1, joint, arm2, shade, bulb, lampLight);
  tagInteractive(lampGroup, 'lamp');
  scene.add(lampGroup);
  propGroups.set('lamp', lampGroup);
  clickableMeshes.push(lampGroup);

  // 7 & 8. STEREO SPEAKERS (Left & Right)
  const speakerLedMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 1.8,
  });
  const buildSpeaker = (id: 'speaker_left' | 'speaker_right', hasControls: boolean) => {
    const g = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.185, 0.11), beigePlastic);
    const grille = new THREE.Mesh(
      new THREE.BoxGeometry(0.078, 0.115, 0.01),
      new THREE.MeshStandardMaterial({ color: 0x2f3237, roughness: 0.85 }),
    );
    grille.position.set(0, 0.018, 0.054);
    g.add(box, grille);
    if (hasControls) {
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.014, 14), darkCharcoal);
      knob.rotation.x = Math.PI / 2;
      knob.position.set(0.02, -0.062, 0.058);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 8, 8), speakerLedMat);
      led.position.set(-0.024, -0.062, 0.058);
      g.add(knob, led);
    }
    tagInteractive(g, id);
    scene.add(g);
    propGroups.set(id, g);
    clickableMeshes.push(g);
  };
  buildSpeaker('speaker_left', false);
  buildSpeaker('speaker_right', true);

  // 9, 10, 11. CD JEWEL CASES (Windows XP, 100 Games 2003, MP3 Hits 2003)
  const cdDefs: { id: PropId; discId: 'winxp' | 'games2003' | 'mp3hits' }[] = [
    { id: 'cd_winxp', discId: 'winxp' },
    { id: 'cd_games', discId: 'games2003' },
    { id: 'cd_mp3', discId: 'mp3hits' },
  ];
  for (const def of cdDefs) {
    const g = new THREE.Group();
    const coverTex = createCdCoverTexture(def.discId, anisotropy);
    const caseTray = new THREE.Mesh(
      new THREE.BoxGeometry(0.142, 0.011, 0.125),
      new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.35 }),
    );
    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(0.132, 0.004, 0.118),
      new THREE.MeshStandardMaterial({ map: coverTex, roughness: 0.22, metalness: 0.05 }),
    );
    cover.position.y = 0.006;
    const spine = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.013, 0.125),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.25 }),
    );
    spine.position.x = -0.068;
    g.add(caseTray, cover, spine);
    tagInteractive(g, def.id);
    scene.add(g);
    propGroups.set(def.id, g);
    clickableMeshes.push(g);
  }

  // 12. CERAMIC MUG WITH HOT TEA & STEAM
  const mugGroup = new THREE.Group();
  const mugMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.28, metalness: 0.06 });
  const mugOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.098, 22), mugMat);
  const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.007, 10, 18, Math.PI), mugMat);
  mugHandle.rotation.z = -Math.PI / 2;
  mugHandle.position.set(0.04, 0.0, 0);
  const teaLiquid = new THREE.Mesh(
    new THREE.CircleGeometry(0.036, 18),
    new THREE.MeshStandardMaterial({ color: 0x3b1808, roughness: 0.12, metalness: 0.1 }),
  );
  teaLiquid.rotation.x = -Math.PI / 2;
  teaLiquid.position.y = 0.044;
  mugGroup.add(mugOuter, mugHandle, teaLiquid);

  // Subtle rising steam particles above mug
  const steamGeo = new THREE.BufferGeometry();
  const steamPositions = new Float32Array(12 * 3);
  for (let i = 0; i < 12; i++) {
    steamPositions[i * 3] = (Math.random() - 0.5) * 0.03;
    steamPositions[i * 3 + 1] = 0.06 + (i / 12) * 0.12;
    steamPositions[i * 3 + 2] = (Math.random() - 0.5) * 0.03;
  }
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPositions, 3));
  const steamParticles = new THREE.Points(
    steamGeo,
    new THREE.PointsMaterial({ color: 0xfef3c7, size: 0.014, transparent: true, opacity: 0.35, depthWrite: false }),
  );
  mugGroup.add(steamParticles);
  tagInteractive(mugGroup, 'mug');
  scene.add(mugGroup);
  propGroups.set('mug', mugGroup);
  clickableMeshes.push(mugGroup);

  // 13. NOKIA 3310
  const nokiaGroup = new THREE.Group();
  const nokiaShell = new THREE.Mesh(
    new THREE.BoxGeometry(0.048, 0.02, 0.112),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42 }),
  );
  const nokiaFaceplate = new THREE.Mesh(
    new THREE.BoxGeometry(0.039, 0.005, 0.095),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.35 }),
  );
  nokiaFaceplate.position.y = 0.01;
  const nokiaScreenMat = new THREE.MeshStandardMaterial({
    color: 0x6b8e23,
    emissive: 0x84cc16,
    emissiveIntensity: 0.35,
    roughness: 0.25,
  });
  const nokiaScreen = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.004, 0.028), nokiaScreenMat);
  nokiaScreen.position.set(0, 0.012, -0.024);
  const nokiaPad = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, 0.005, 0.044),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5 }),
  );
  nokiaPad.position.set(0, 0.012, 0.022);
  nokiaGroup.add(nokiaShell, nokiaFaceplate, nokiaScreen, nokiaPad);
  tagInteractive(nokiaGroup, 'nokia');
  scene.add(nokiaGroup);
  propGroups.set('nokia', nokiaGroup);
  clickableMeshes.push(nokiaGroup);

  // 14. RUBIK'S CUBE (Multi-colored 6 faces)
  const rubikGroup = new THREE.Group();
  const rCore = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.056, 0.056), darkCharcoal);
  rubikGroup.add(rCore);
  const faceCols = [0xdc2626, 0xf97316, 0xfef08a, 0xffffff, 0x2563eb, 0x16a34a];
  const dirs: [number, number, number][] = [
    [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
  ];
  dirs.forEach((d, idx) => {
    const sticker = new THREE.Mesh(
      new THREE.BoxGeometry(
        d[0] !== 0 ? 0.003 : 0.048,
        d[1] !== 0 ? 0.003 : 0.048,
        d[2] !== 0 ? 0.003 : 0.048,
      ),
      new THREE.MeshStandardMaterial({ color: faceCols[idx], roughness: 0.3 }),
    );
    sticker.position.set(d[0] * 0.029, d[1] * 0.029, d[2] * 0.029);
    rubikGroup.add(sticker);
  });
  tagInteractive(rubikGroup, 'rubik');
  scene.add(rubikGroup);
  propGroups.set('rubik', rubikGroup);
  clickableMeshes.push(rubikGroup);

  // 15. FLOPPY DISK 3.5"
  const floppyGroup = new THREE.Group();
  const floppyBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.006, 0.094),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 }),
  );
  const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.007, 0.03), silverMetal);
  shutter.position.set(0.008, 0, -0.032);
  const fLabel = new THREE.Mesh(
    new THREE.BoxGeometry(0.068, 0.007, 0.044),
    new THREE.MeshStandardMaterial({ map: createFloppyLabelTexture(anisotropy), roughness: 0.7 }),
  );
  fLabel.position.set(0, 0.0005, 0.02);
  floppyGroup.add(floppyBody, shutter, fLabel);
  tagInteractive(floppyGroup, 'floppy');
  scene.add(floppyGroup);
  propGroups.set('floppy', floppyGroup);
  clickableMeshes.push(floppyGroup);

  // 16. RETRO RED-LED ALARM CLOCK
  const clockGroup = new THREE.Group();
  const clockTexObj = createClockTexture(anisotropy);
  const clockBody = new THREE.Mesh(new THREE.BoxGeometry(0.142, 0.066, 0.064), darkCharcoal);
  const clockFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.124, 0.046),
    new THREE.MeshStandardMaterial({
      map: clockTexObj.texture,
      emissive: 0xff3b30,
      emissiveMap: clockTexObj.texture,
      emissiveIntensity: 1.4,
      roughness: 0.18,
    }),
  );
  clockFace.position.set(0, 0.002, 0.033);
  const snoozeBar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.008, 0.022), silverMetal);
  snoozeBar.position.set(0, 0.035, 0);
  clockGroup.add(clockBody, clockFace, snoozeBar);
  tagInteractive(clockGroup, 'clock');
  scene.add(clockGroup);
  propGroups.set('clock', clockGroup);
  clickableMeshes.push(clockGroup);

  // 17. SPIRAL NOTEPAD WITH HANDWRITTEN WINDOWS XP KEY + PEN
  const padGroup = new THREE.Group();
  const padBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.128, 0.012, 0.172),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 }),
  );
  const padPages = new THREE.Mesh(
    new THREE.BoxGeometry(0.122, 0.008, 0.164),
    new THREE.MeshStandardMaterial({ map: createNotepadTexture(anisotropy), roughness: 0.85 }),
  );
  padPages.position.y = 0.007;
  const pen = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0045, 0.0045, 0.135, 10),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.3 }),
  );
  pen.rotation.x = Math.PI / 2;
  pen.rotation.z = 0.25;
  pen.position.set(0.032, 0.016, 0.01);
  padGroup.add(padBack, padPages, pen);
  tagInteractive(padGroup, 'notepad');
  scene.add(padGroup);
  propGroups.set('notepad', padGroup);
  clickableMeshes.push(padGroup);

  // 18. RETRO SODA CAN
  const sodaGroup = new THREE.Group();
  const canBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.114, 22),
    new THREE.MeshStandardMaterial({
      map: createSodaCanTexture(anisotropy),
      roughness: 0.24,
      metalness: 0.65,
    }),
  );
  const canTop = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.032, 0.008, 22), silverMetal);
  canTop.position.y = 0.059;
  const canBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.006, 22), silverMetal);
  canBottom.position.y = -0.059;
  sodaGroup.add(canBody, canTop, canBottom);
  tagInteractive(sodaGroup, 'soda');
  scene.add(sodaGroup);
  propGroups.set('soda', sodaGroup);
  clickableMeshes.push(sodaGroup);

  return {
    crtScreenCanvas: crtCanvas,
    crtScreenTexture: crtTexture,
    crtScreenMaterial: crtScreenMat,
    monitorPowerLed: monPowerLedMat,
    pcPowerLed: pcPowerLedMat,
    pcHddLed: pcHddLedMat,
    cdTrayGroup,
    cdDiscMesh,
    modemLedMaterials,
    lampBulbMaterial: lampBulbMat,
    lampLight,
    crtGlowLight,
    speakerLedMaterial: speakerLedMat,
    nokiaScreenMaterial: nokiaScreenMat,
    clockUpdater: clockTexObj.update,
    steamParticles,
    propGroups,
    clickableMeshes,
  };
}
