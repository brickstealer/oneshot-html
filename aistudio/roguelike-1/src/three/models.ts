import * as THREE from 'three';
import { EnemyArchetypeId, WeaponKind } from '../game/types';

export interface ArticulatedActorRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  cloak?: THREE.Mesh;
  weaponSocket: THREE.Group;
  halo?: THREE.Object3D;
  shieldMesh?: THREE.Object3D;
  hitMeshes: THREE.Mesh[];
  baseEmissive: Map<THREE.Mesh, THREE.Color>;
  currentWeaponKey?: string;
}

function createContactShadow(shadowMap: THREE.Texture, radius = 0.62): THREE.Mesh {
  const geo = new THREE.CircleGeometry(radius, 20);
  const mat = new THREE.MeshBasicMaterial({
    map: shadowMap,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.018;
  return m;
}

function registerHitMeshes(group: THREE.Object3D): {
  hitMeshes: THREE.Mesh[];
  baseEmissive: Map<THREE.Mesh, THREE.Color>;
} {
  const hitMeshes: THREE.Mesh[] = [];
  const baseEmissive = new Map<THREE.Mesh, THREE.Color>();
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (mesh.material instanceof THREE.MeshStandardMaterial) {
        hitMeshes.push(mesh);
        baseEmissive.set(mesh, mesh.material.emissive.clone());
      }
    }
  });
  return { hitMeshes, baseEmissive };
}

/**
 * Builds detailed, sculpted beveled 3D weapons (sword, greatsword, axe, daggers, staff).
 */
export function buildWeaponMesh(
  kind: WeaponKind,
  rarityColorHex: number,
  metalBump: THREE.Texture
): THREE.Group {
  const g = new THREE.Group();

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xd0d6df,
    metalness: 0.88,
    roughness: 0.22,
    bumpMap: metalBump,
    bumpScale: 0.015,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xb88b4a,
    metalness: 0.82,
    roughness: 0.3,
  });
  const gripMat = new THREE.MeshStandardMaterial({
    color: 0x3b261c,
    metalness: 0.08,
    roughness: 0.86,
  });
  const runeGlowMat = new THREE.MeshStandardMaterial({
    color: rarityColorHex,
    emissive: rarityColorHex,
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.3,
  });

  if (kind === 'sword' || kind === 'greatsword') {
    const scaleL = kind === 'greatsword' ? 1.42 : 1.0;
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, 0);
    bladeShape.lineTo(0.055 * (kind === 'greatsword' ? 1.25 : 1), 0.08);
    bladeShape.lineTo(0.036 * (kind === 'greatsword' ? 1.2 : 1), 0.82 * scaleL);
    bladeShape.lineTo(0, 0.96 * scaleL);
    bladeShape.lineTo(-0.036 * (kind === 'greatsword' ? 1.2 : 1), 0.82 * scaleL);
    bladeShape.lineTo(-0.055 * (kind === 'greatsword' ? 1.25 : 1), 0.08);
    bladeShape.closePath();

    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    bladeGeo.center();
    const blade = new THREE.Mesh(bladeGeo, steelMat);
    blade.position.y = 0.52 * scaleL;
    g.add(blade);

    // Glowing rune fuller inset
    const fuller = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.008, 0.56 * scaleL, 6),
      runeGlowMat
    );
    fuller.position.y = 0.44 * scaleL;
    g.add(fuller);

    // Sculpted curved crossguard
    const guard = new THREE.Mesh(
      new THREE.TorusGeometry(0.14 * scaleL, 0.022, 8, 16, Math.PI * 0.72),
      bronzeMat
    );
    guard.rotation.z = Math.PI * 0.64;
    guard.position.y = 0.14;
    g.add(guard);

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.24, 10), gripMat);
    grip.position.y = -0.06;
    g.add(grip);

    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.04, 1), bronzeMat);
    pommel.position.y = -0.2;
    g.add(pommel);
  } else if (kind === 'axe') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 1.15, 10), gripMat);
    shaft.position.y = 0.36;
    g.add(shaft);

    const headShape = new THREE.Shape();
    headShape.moveTo(0, -0.06);
    headShape.quadraticCurveTo(0.18, -0.18, 0.3, -0.26);
    headShape.quadraticCurveTo(0.38, 0, 0.3, 0.26);
    headShape.quadraticCurveTo(0.18, 0.18, 0, 0.06);
    headShape.quadraticCurveTo(-0.18, 0.18, -0.3, 0.26);
    headShape.quadraticCurveTo(-0.38, 0, -0.3, -0.26);
    headShape.quadraticCurveTo(-0.18, -0.18, 0, -0.06);

    const axeGeo = new THREE.ExtrudeGeometry(headShape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    axeGeo.center();
    const axeHead = new THREE.Mesh(axeGeo, steelMat);
    axeHead.position.y = 0.84;
    g.add(axeHead);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.18, 12), bronzeMat);
    collar.position.y = 0.84;
    g.add(collar);

    const runeCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), runeGlowMat);
    runeCore.position.set(0, 0.84, 0.035);
    g.add(runeCore);
  } else if (kind === 'daggers') {
    const curveShape = new THREE.Shape();
    curveShape.moveTo(0, 0);
    curveShape.quadraticCurveTo(0.06, 0.24, 0.01, 0.56);
    curveShape.quadraticCurveTo(-0.04, 0.26, -0.025, 0);
    curveShape.closePath();

    const dagGeo = new THREE.ExtrudeGeometry(curveShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 2,
    });
    dagGeo.center();
    const blade = new THREE.Mesh(dagGeo, steelMat);
    blade.position.y = 0.32;
    g.add(blade);

    const edgeGlow = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), runeGlowMat);
    edgeGlow.position.y = 0.08;
    g.add(edgeGlow);

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.18, 8), gripMat);
    grip.position.y = -0.04;
    g.add(grip);
  } else {
    // Twisted Arcane Staff
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.25, 0),
      new THREE.Vector3(0.03, 0.2, 0.02),
      new THREE.Vector3(-0.03, 0.65, -0.02),
      new THREE.Vector3(0.02, 1.05, 0.01),
    ]);
    const shaft = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.028, 8, false), gripMat);
    g.add(shaft);

    const cradle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 16), bronzeMat);
    cradle.position.set(0.02, 1.18, 0.01);
    g.add(cradle);

    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), runeGlowMat);
    orb.position.set(0.02, 1.18, 0.01);
    g.add(orb);
  }

  g.rotation.x = Math.PI * 0.44;
  return g;
}

/**
 * Builds the sculpted, articulated Hero Knight/Hunter (14 parts, Lathe + Extrude + PBR steel/cloth).
 */
export function buildHeroRig(
  weaponKind: WeaponKind,
  rarityHex: number,
  metalBump: THREE.Texture,
  shadowMap: THREE.Texture
): ArticulatedActorRig {
  const root = new THREE.Group();
  root.add(createContactShadow(shadowMap, 0.64));

  const body = new THREE.Group();
  body.position.y = 0.92;
  root.add(body);

  const darkArmorMat = new THREE.MeshStandardMaterial({
    color: 0x3b404c,
    metalness: 0.84,
    roughness: 0.28,
    bumpMap: metalBump,
    bumpScale: 0.02,
  });
  const trimGoldMat = new THREE.MeshStandardMaterial({
    color: 0xc99a52,
    metalness: 0.86,
    roughness: 0.25,
  });
  const clothMat = new THREE.MeshStandardMaterial({
    color: 0x6b1d24,
    metalness: 0.06,
    roughness: 0.88,
    side: THREE.DoubleSide,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x2a211d,
    metalness: 0.1,
    roughness: 0.82,
  });
  const visorGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd085,
    emissive: 0xffae42,
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });

  // Sculpted hourglass breastplate via LatheGeometry
  const torsoPts = [
    new THREE.Vector2(0.16, -0.34),
    new THREE.Vector2(0.22, -0.18),
    new THREE.Vector2(0.19, -0.02),
    new THREE.Vector2(0.29, 0.22),
    new THREE.Vector2(0.27, 0.34),
    new THREE.Vector2(0.14, 0.4),
  ];
  const cuirass = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 16), darkArmorMat);
  cuirass.scale.set(1.08, 1, 0.82);
  body.add(cuirass);

  // Bronze chest belt & gorget collar
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.035, 8, 18), leatherMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = -0.16;
  body.add(belt);

  const gorget = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.042, 8, 16), trimGoldMat);
  gorget.rotation.x = Math.PI / 2;
  gorget.position.y = 0.36;
  body.add(gorget);

  // Flowing sculpted crimson cloak draped down the back
  const cloakShape = new THREE.Shape();
  cloakShape.moveTo(-0.24, 0.34);
  cloakShape.lineTo(0.24, 0.34);
  cloakShape.quadraticCurveTo(0.34, -0.25, 0.28, -0.78);
  cloakShape.lineTo(0.08, -0.68);
  cloakShape.lineTo(-0.08, -0.82);
  cloakShape.lineTo(-0.3, -0.72);
  cloakShape.quadraticCurveTo(-0.34, -0.25, -0.24, 0.34);
  const cloakGeo = new THREE.ExtrudeGeometry(cloakShape, {
    depth: 0.025,
    bevelEnabled: false,
  });
  const cloak = new THREE.Mesh(cloakGeo, clothMat);
  cloak.position.set(0, 0.04, -0.22);
  cloak.rotation.x = 0.14;
  body.add(cloak);

  // Head + fluted knight sallet helm + crest + glowing eye slit
  const head = new THREE.Group();
  head.position.y = 0.56;
  body.add(head);

  const helmPts = [
    new THREE.Vector2(0.12, -0.14),
    new THREE.Vector2(0.175, -0.02),
    new THREE.Vector2(0.185, 0.12),
    new THREE.Vector2(0.14, 0.23),
    new THREE.Vector2(0.02, 0.28),
  ];
  const helm = new THREE.Mesh(new THREE.LatheGeometry(helmPts, 16), darkArmorMat);
  head.add(helm);

  const crest = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.024, 6, 14, Math.PI * 0.9), trimGoldMat);
  crest.rotation.y = Math.PI / 2;
  crest.position.y = 0.12;
  head.add(crest);

  const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.14, 0.03, 12, 1, false, -0.65, 1.3), visorGlowMat);
  visor.position.set(0, 0.04, 0.05);
  head.add(visor);

  // Articulated Right Arm + Pauldron + Weapon Socket
  const rightArm = new THREE.Group();
  rightArm.position.set(0.35, 0.27, 0);
  body.add(rightArm);

  const rPauldron = new THREE.Mesh(
    new THREE.SphereGeometry(0.155, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
    darkArmorMat
  );
  rPauldron.rotation.z = -0.35;
  rightArm.add(rPauldron);

  const rTrim = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.016, 6, 14), trimGoldMat);
  rTrim.rotation.x = Math.PI / 2;
  rTrim.rotation.y = 0.35;
  rTrim.position.y = -0.04;
  rightArm.add(rTrim);

  const rArmLimb = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.44, 10), leatherMat);
  rArmLimb.position.y = -0.22;
  rightArm.add(rArmLimb);

  const rGauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.06, 0.22, 10), darkArmorMat);
  rGauntlet.position.y = -0.38;
  rightArm.add(rGauntlet);

  const weaponSocket = new THREE.Group();
  weaponSocket.position.set(0, -0.46, 0.14);
  weaponSocket.add(buildWeaponMesh(weaponKind, rarityHex, metalBump));
  rightArm.add(weaponSocket);

  // Articulated Left Arm + Pauldron + Kite Shield
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.35, 0.27, 0);
  body.add(leftArm);

  const lPauldron = rPauldron.clone();
  lPauldron.rotation.z = 0.35;
  leftArm.add(lPauldron);

  const lArmLimb = rArmLimb.clone();
  leftArm.add(lArmLimb);

  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(0, 0.3);
  shieldShape.lineTo(0.22, 0.22);
  shieldShape.quadraticCurveTo(0.24, -0.08, 0, -0.36);
  shieldShape.quadraticCurveTo(-0.24, -0.08, -0.22, 0.22);
  shieldShape.closePath();
  const shieldGeo = new THREE.ExtrudeGeometry(shieldShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  shieldGeo.center();
  const shieldMesh = new THREE.Mesh(shieldGeo, darkArmorMat);
  shieldMesh.position.set(-0.1, -0.32, 0.14);
  shieldMesh.rotation.y = -0.45;
  leftArm.add(shieldMesh);

  const bossOrb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), trimGoldMat);
  bossOrb.position.set(0, 0.02, 0.03);
  shieldMesh.add(bossOrb);

  // Articulated Legs with Armored Greaves
  const makeLeg = (xOff: number) => {
    const leg = new THREE.Group();
    leg.position.set(xOff, 0.62, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.078, 0.32, 10), leatherMat);
    thigh.position.y = -0.15;
    leg.add(thigh);
    const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.068, 0.34, 10), darkArmorMat);
    greave.position.y = -0.42;
    leg.add(greave);
    const boot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), darkArmorMat);
    boot.scale.set(0.9, 0.55, 1.45);
    boot.position.set(0, -0.57, 0.04);
    leg.add(boot);
    return leg;
  };

  const leftLeg = makeLeg(-0.13);
  const rightLeg = makeLeg(0.13);
  root.add(leftLeg, rightLeg);

  const { hitMeshes, baseEmissive } = registerHitMeshes(root);

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    cloak,
    weaponSocket,
    shieldMesh,
    hitMeshes,
    baseEmissive,
    currentWeaponKey: `${weaponKind}_${rarityHex}`,
  };
}

/**
 * Builds 6 visually distinct, sculpted dark-fantasy enemy models.
 */
export function buildEnemyRig(
  archetype: EnemyArchetypeId,
  metalBump: THREE.Texture,
  shadowMap: THREE.Texture
): ArticulatedActorRig {
  const root = new THREE.Group();
  const isBoss = archetype === 'ashen_sovereign';
  const scale = isBoss ? 1.42 : archetype === 'crimson_ravager' ? 1.24 : archetype === 'shadow_stalker' ? 0.92 : 1.02;
  root.scale.setScalar(scale);
  root.add(createContactShadow(shadowMap, isBoss ? 0.85 : 0.62));

  const body = new THREE.Group();
  body.position.y = archetype === 'blight_weaver' ? 1.1 : 0.88;
  root.add(body);

  const head = new THREE.Group();
  head.position.y = 0.54;
  body.add(head);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.32, 0.24, 0);
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.32, 0.24, 0);
  body.add(rightArm);

  const weaponSocket = new THREE.Group();
  weaponSocket.position.set(0, -0.4, 0.14);
  rightArm.add(weaponSocket);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.13, 0.58, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.13, 0.58, 0);
  root.add(leftLeg, rightLeg);

  let halo: THREE.Object3D | undefined;
  let cloak: THREE.Mesh | undefined;

  const boneMat = new THREE.MeshStandardMaterial({ color: 0xcabca1, roughness: 0.78, metalness: 0.08 });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x383c47,
    metalness: 0.82,
    roughness: 0.34,
    bumpMap: metalBump,
    bumpScale: 0.02,
  });

  if (archetype === 'bone_warden') {
    // Sculpted ribcage + spine + horned skull helm + tower shield + halberd
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.56, 8), boneMat);
    body.add(spine);
    for (let i = 0; i < 3; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.19 - i * 0.02, 0.022, 6, 14, Math.PI * 1.45), boneMat);
      rib.rotation.x = Math.PI / 2;
      rib.rotation.z = -Math.PI * 0.22;
      rib.position.y = 0.22 - i * 0.11;
      body.add(rib);
    }
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), boneMat);
    head.add(skull);
    const helmCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      ironMat
    );
    helmCap.position.y = 0.03;
    head.add(helmCap);
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x6ce8ff, emissive: 0x38c7f5, emissiveIntensity: 2.2 });
    const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), eyeMat);
    lEye.position.set(-0.055, 0.01, 0.13);
    const rEye = lEye.clone();
    rEye.position.x = 0.055;
    head.add(lEye, rEye);

    // Arms & legs
    const bLimb = new THREE.CylinderGeometry(0.042, 0.036, 0.44, 8);
    const la = new THREE.Mesh(bLimb, boneMat);
    la.position.y = -0.2;
    leftArm.add(la);
    const ra = la.clone();
    rightArm.add(ra);
    const ll = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.56, 8), boneMat);
    ll.position.y = -0.28;
    leftLeg.add(ll);
    rightLeg.add(ll.clone());

    // Tower shield on left arm
    const shShape = new THREE.Shape();
    shShape.moveTo(-0.22, 0.38);
    shShape.lineTo(0.22, 0.38);
    shShape.lineTo(0.18, -0.34);
    shShape.lineTo(0, -0.44);
    shShape.lineTo(-0.18, -0.34);
    shShape.closePath();
    const shield = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shShape, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01 }),
      ironMat
    );
    shield.position.set(-0.08, -0.22, 0.15);
    shield.rotation.y = -0.3;
    leftArm.add(shield);

    weaponSocket.add(buildWeaponMesh('axe', 0x6ce8ff, metalBump));
  } else if (archetype === 'shadow_stalker') {
    const darkLeather = new THREE.MeshStandardMaterial({ color: 0x1e1d29, roughness: 0.74, metalness: 0.25 });
    const eyeGlow = new THREE.MeshStandardMaterial({ color: 0xffd054, emissive: 0xffa629, emissiveIntensity: 2.3 });
    const torso = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.14, -0.28),
          new THREE.Vector2(0.2, 0.0),
          new THREE.Vector2(0.24, 0.26),
          new THREE.Vector2(0.12, 0.36),
        ],
        12
      ),
      darkLeather
    );
    torso.rotation.x = 0.22; // agile hunched posture
    body.add(torso);

    const hood = new THREE.Mesh(
      new THREE.ConeGeometry(0.2, 0.42, 12),
      darkLeather
    );
    hood.rotation.x = -0.28;
    hood.position.set(0, 0.06, -0.02);
    head.add(hood);
    const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), eyeGlow);
    e1.position.set(-0.05, 0, 0.12);
    const e2 = e1.clone();
    e2.position.x = 0.05;
    head.add(e1, e2);

    const limbGeo = new THREE.CylinderGeometry(0.055, 0.042, 0.44, 8);
    const la = new THREE.Mesh(limbGeo, darkLeather);
    la.position.y = -0.2;
    leftArm.add(la);
    rightArm.add(la.clone());

    const dag1 = buildWeaponMesh('daggers', 0xb97bf5, metalBump);
    weaponSocket.add(dag1);
    const dag2 = buildWeaponMesh('daggers', 0xb97bf5, metalBump);
    dag2.position.set(0, -0.38, 0.14);
    leftArm.add(dag2);

    const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.05, 0.56, 8), darkLeather);
    lg.position.y = -0.28;
    leftLeg.add(lg);
    rightLeg.add(lg.clone());
  } else if (archetype === 'ash_cultist') {
    const robeMat = new THREE.MeshStandardMaterial({ color: 0x4a1d24, roughness: 0.88, metalness: 0.05 });
    const goldMask = new THREE.MeshStandardMaterial({ color: 0xd4a455, metalness: 0.88, roughness: 0.24 });
    const robePts = [
      new THREE.Vector2(0.36, -0.84),
      new THREE.Vector2(0.27, -0.35),
      new THREE.Vector2(0.21, 0.05),
      new THREE.Vector2(0.26, 0.3),
      new THREE.Vector2(0.13, 0.38),
    ];
    const robe = new THREE.Mesh(new THREE.LatheGeometry(robePts, 16), robeMat);
    body.add(robe);

    const cowl = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), robeMat);
    head.add(cowl);
    const mask = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.22, 8), goldMask);
    mask.position.set(0, -0.01, 0.1);
    head.add(mask);

    const sleeveGeo = new THREE.CylinderGeometry(0.075, 0.11, 0.44, 10);
    const la = new THREE.Mesh(sleeveGeo, robeMat);
    la.position.y = -0.2;
    leftArm.add(la);
    rightArm.add(la.clone());

    weaponSocket.add(buildWeaponMesh('staff', 0xff6b38, metalBump));
  } else if (archetype === 'crimson_ravager') {
    const crimsonPlate = new THREE.MeshStandardMaterial({
      color: 0x5c1a1c,
      metalness: 0.72,
      roughness: 0.36,
      bumpMap: metalBump,
      bumpScale: 0.025,
    });
    const magmaGlow = new THREE.MeshStandardMaterial({
      color: 0xff5a2b,
      emissive: 0xff3b14,
      emissiveIntensity: 2.0,
    });
    const chest = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.2, -0.3),
          new THREE.Vector2(0.32, 0.08),
          new THREE.Vector2(0.38, 0.32),
          new THREE.Vector2(0.18, 0.42),
        ],
        14
      ),
      crimsonPlate
    );
    chest.scale.set(1.15, 1, 0.9);
    body.add(chest);

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), magmaGlow);
    core.position.set(0, 0.12, 0.3);
    body.add(core);

    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), ironMat);
    head.add(helm);
    // Curved demon horns via TubeGeometry
    for (const side of [-1, 1]) {
      const hCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.12, 0.08, 0),
        new THREE.Vector3(side * 0.28, 0.2, 0.04),
        new THREE.Vector3(side * 0.22, 0.36, 0.12),
      ]);
      const horn = new THREE.Mesh(new THREE.TubeGeometry(hCurve, 10, 0.036, 8, false), boneMat);
      head.add(horn);
    }

    const armGeo = new THREE.CylinderGeometry(0.1, 0.08, 0.48, 10);
    const la = new THREE.Mesh(armGeo, crimsonPlate);
    la.position.y = -0.22;
    leftArm.position.x = -0.44;
    leftArm.add(la);
    rightArm.position.x = 0.44;
    rightArm.add(la.clone());

    weaponSocket.add(buildWeaponMesh('axe', 0xff4c24, metalBump));

    const legGeo = new THREE.CylinderGeometry(0.11, 0.09, 0.58, 10);
    const ll = new THREE.Mesh(legGeo, ironMat);
    ll.position.y = -0.28;
    leftLeg.position.x = -0.17;
    rightLeg.position.x = 0.17;
    leftLeg.add(ll);
    rightLeg.add(ll.clone());
  } else if (archetype === 'blight_weaver') {
    // Floating eldritch carapace + glowing emerald core + 4 articulated tendrils
    const chitinMat = new THREE.MeshStandardMaterial({
      color: 0x1d2b25,
      metalness: 0.42,
      roughness: 0.32,
    });
    const blightGlow = new THREE.MeshStandardMaterial({
      color: 0x52f2a2,
      emissive: 0x2ed883,
      emissiveIntensity: 2.1,
    });
    const shell = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.05, -0.42),
          new THREE.Vector2(0.24, -0.1),
          new THREE.Vector2(0.32, 0.22),
          new THREE.Vector2(0.16, 0.42),
          new THREE.Vector2(0.02, 0.5),
        ],
        14
      ),
      chitinMat
    );
    body.add(shell);

    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), blightGlow);
    orb.position.set(0, 0.08, 0.22);
    body.add(orb);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.02, 8, 20), blightGlow);
    ring.rotation.x = Math.PI * 0.35;
    body.add(ring);
    halo = ring;

    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const tCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(ang) * 0.2, 0, Math.sin(ang) * 0.2),
        new THREE.Vector3(Math.cos(ang) * 0.48, -0.25, Math.sin(ang) * 0.48),
        new THREE.Vector3(Math.cos(ang) * 0.32, -0.78, Math.sin(ang) * 0.32),
      ]);
      const tendril = new THREE.Mesh(new THREE.TubeGeometry(tCurve, 12, 0.03, 7, false), chitinMat);
      body.add(tendril);
    }
  } else {
    // Ashen Sovereign (Floor Boss): Crowned Dark Paladin King with runic halo & burning greatsword
    const obsidianArmor = new THREE.MeshStandardMaterial({
      color: 0x22202a,
      metalness: 0.9,
      roughness: 0.22,
      bumpMap: metalBump,
      bumpScale: 0.02,
    });
    const tarnishedGold = new THREE.MeshStandardMaterial({
      color: 0xe3ad54,
      metalness: 0.9,
      roughness: 0.22,
    });
    const bossGlow = new THREE.MeshStandardMaterial({
      color: 0xff9b38,
      emissive: 0xff621f,
      emissiveIntensity: 2.3,
    });
    const royalMantle = new THREE.MeshStandardMaterial({
      color: 0x3b1218,
      roughness: 0.88,
      side: THREE.DoubleSide,
    });

    const cuirass = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.18, -0.34),
          new THREE.Vector2(0.28, 0.02),
          new THREE.Vector2(0.36, 0.3),
          new THREE.Vector2(0.16, 0.44),
        ],
        16
      ),
      obsidianArmor
    );
    body.add(cuirass);

    const mantleGeo = new THREE.PlaneGeometry(0.68, 1.05, 4, 4);
    cloak = new THREE.Mesh(mantleGeo, royalMantle);
    cloak.position.set(0, -0.15, -0.28);
    cloak.rotation.x = 0.16;
    body.add(cloak);

    // Crowned helm
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), obsidianArmor);
    head.add(helm);
    const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.024, 8, 16), tarnishedGold);
    crownBand.rotation.x = Math.PI / 2;
    crownBand.position.y = 0.12;
    head.add(crownBand);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.16, 6), tarnishedGold);
      spike.position.set(Math.cos(a) * 0.16, 0.22, Math.sin(a) * 0.16);
      head.add(spike);
    }
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.032, 0.04), bossGlow);
    visor.position.set(0, 0.02, 0.16);
    head.add(visor);

    // Floating runic halo behind shoulders
    const haloGroup = new THREE.Group();
    haloGroup.position.set(0, 0.56, -0.26);
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.025, 8, 28), tarnishedGold);
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.015, 6, 20), bossGlow);
    haloGroup.add(outerRing, innerRing);
    body.add(haloGroup);
    halo = haloGroup;

    // Massive pauldrons + arms + greatsword
    for (const [arm, dir] of [
      [leftArm, -1],
      [rightArm, 1],
    ] as [THREE.Group, number][]) {
      arm.position.x = dir * 0.42;
      const paul = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), obsidianArmor);
      paul.rotation.z = -dir * 0.35;
      arm.add(paul);
      const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.072, 0.48, 10), obsidianArmor);
      limb.position.y = -0.24;
      arm.add(limb);
    }

    weaponSocket.add(buildWeaponMesh('greatsword', 0xff7b29, metalBump));

    const legGeo = new THREE.CylinderGeometry(0.105, 0.082, 0.6, 10);
    const ll = new THREE.Mesh(legGeo, obsidianArmor);
    ll.position.y = -0.29;
    leftLeg.position.x = -0.16;
    rightLeg.position.x = 0.16;
    leftLeg.add(ll);
    rightLeg.add(ll.clone());
  }

  const { hitMeshes, baseEmissive } = registerHitMeshes(root);
  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    cloak,
    weaponSocket,
    halo,
    hitMeshes,
    baseEmissive,
  };
}

/**
 * Architectural & Interactive Sculpted 3D Props
 */
export function buildBrazierProp(flameHex: number, shadowMap: THREE.Texture): {
  group: THREE.Group;
  flame: THREE.Group;
} {
  const g = new THREE.Group();
  g.add(createContactShadow(shadowMap, 0.58));

  const ironMat = new THREE.MeshStandardMaterial({ color: 0x22232b, metalness: 0.85, roughness: 0.34 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x9e743b, metalness: 0.82, roughness: 0.3 });

  const bowlPts = [
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.12, 0.36),
    new THREE.Vector2(0.36, 0.64),
    new THREE.Vector2(0.42, 0.82),
    new THREE.Vector2(0.35, 0.82),
    new THREE.Vector2(0.24, 0.66),
  ];
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 16), ironMat);
  bowl.castShadow = true;
  g.add(bowl);

  const rimBand = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.024, 8, 18), bronzeMat);
  rimBand.rotation.x = Math.PI / 2;
  rimBand.position.y = 0.78;
  g.add(rimBand);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.028, 0.72, 6), ironMat);
    leg.position.set(Math.cos(a) * 0.2, 0.34, Math.sin(a) * 0.2);
    leg.rotation.z = Math.cos(a) * 0.24;
    leg.rotation.x = -Math.sin(a) * 0.24;
    g.add(leg);
  }

  // Glowing coal bed
  const coalMat = new THREE.MeshStandardMaterial({
    color: 0x8f240e,
    emissive: 0xd93c14,
    emissiveIntensity: 1.4,
    roughness: 0.7,
  });
  const coals = new THREE.Mesh(new THREE.SphereGeometry(0.29, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), coalMat);
  coals.scale.set(1, 0.45, 1);
  coals.position.y = 0.72;
  g.add(coals);

  // Layered rich flame tongues (calibrated emissive so ACES tone-mapping keeps vivid orange/amber, not white!)
  const flame = new THREE.Group();
  flame.position.y = 0.78;

  const outerFlameMat = new THREE.MeshBasicMaterial({
    color: flameHex,
    transparent: true,
    opacity: 0.88,
  });
  const coreFlameMat = new THREE.MeshBasicMaterial({
    color: 0xffd269,
    transparent: true,
    opacity: 0.92,
  });

  const mainTongue = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.62, 8), outerFlameMat);
  mainTongue.position.y = 0.28;
  flame.add(mainTongue);

  const innerCore = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.38, 7), coreFlameMat);
  innerCore.position.y = 0.18;
  flame.add(innerCore);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const lick = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.36, 6), outerFlameMat);
    lick.position.set(Math.cos(a) * 0.12, 0.16, Math.sin(a) * 0.12);
    lick.rotation.z = -Math.cos(a) * 0.25;
    lick.rotation.x = Math.sin(a) * 0.25;
    flame.add(lick);
  }

  g.add(flame);
  return { group: g, flame };
}

export function buildClueSteleProp(accentHex: number, shadowMap: THREE.Texture): {
  group: THREE.Group;
  runeMesh: THREE.Mesh;
} {
  const g = new THREE.Group();
  g.add(createContactShadow(shadowMap, 0.64));

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x3b3d4a, roughness: 0.8, metalness: 0.12 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x9c763e, metalness: 0.8, roughness: 0.32 });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.26, 8), stoneMat);
  plinth.position.y = 0.13;
  g.add(plinth);

  const steleShape = new THREE.Shape();
  steleShape.moveTo(-0.3, 0);
  steleShape.lineTo(0.3, 0);
  steleShape.lineTo(0.25, 1.38);
  steleShape.quadraticCurveTo(0, 1.72, -0.25, 1.38);
  steleShape.closePath();

  const slabGeo = new THREE.ExtrudeGeometry(steleShape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.032,
    bevelSegments: 2,
  });
  slabGeo.center();
  const slab = new THREE.Mesh(slabGeo, stoneMat);
  slab.position.y = 1.02;
  slab.castShadow = true;
  g.add(slab);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 6, 16), trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.28;
  g.add(collar);

  const runeMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.5,
  });
  const runeMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), runeMat);
  runeMesh.position.set(0, 1.24, 0.13);
  g.add(runeMesh);

  // Subtle carved glowing rune bars below the crystal
  for (let i = 0; i < 3; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.26 - i * 0.05, 0.032, 0.03), runeMat);
    bar.position.set(0, 0.94 - i * 0.13, 0.12);
    g.add(bar);
  }

  return { group: g, runeMesh };
}

export function buildGothicPillarProp(shadowMap: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  g.add(createContactShadow(shadowMap, 0.56));
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x353744, roughness: 0.82, metalness: 0.1 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x7a6544, roughness: 0.45, metalness: 0.6 });

  const pts = [
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.4, 0.22),
    new THREE.Vector2(0.28, 0.34),
    new THREE.Vector2(0.25, 1.55),
    new THREE.Vector2(0.36, 1.72),
    new THREE.Vector2(0.4, 1.88),
    new THREE.Vector2(0.0, 1.88),
  ];
  const shaft = new THREE.Mesh(new THREE.LatheGeometry(pts, 12), stoneMat);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  g.add(shaft);

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 14), trimMat);
  band.rotation.x = Math.PI / 2;
  band.position.y = 1.52;
  g.add(band);

  return g;
}

export function buildRunicForgeProp(shadowMap: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  g.add(createContactShadow(shadowMap, 0.78));

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x302e38, roughness: 0.85, metalness: 0.1 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x2a2d36, metalness: 0.85, roughness: 0.3 });
  const coalMat = new THREE.MeshStandardMaterial({
    color: 0xff6e2b,
    emissive: 0xff4812,
    emissiveIntensity: 2.3,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.42, 8), stoneMat);
  base.position.y = 0.21;
  g.add(base);

  // Sculpted blacksmith anvil silhouette
  const anvilShape = new THREE.Shape();
  anvilShape.moveTo(-0.34, 0);
  anvilShape.lineTo(0.34, 0);
  anvilShape.lineTo(0.22, 0.24);
  anvilShape.lineTo(0.48, 0.34);
  anvilShape.lineTo(0.48, 0.48);
  anvilShape.lineTo(-0.46, 0.48);
  anvilShape.lineTo(-0.62, 0.38);
  anvilShape.lineTo(-0.22, 0.24);
  anvilShape.closePath();

  const anvilGeo = new THREE.ExtrudeGeometry(anvilShape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  anvilGeo.center();
  const anvil = new THREE.Mesh(anvilGeo, ironMat);
  anvil.position.y = 0.66;
  anvil.castShadow = true;
  g.add(anvil);

  const crucible = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.045, 8, 20), coalMat);
  crucible.rotation.x = Math.PI / 2;
  crucible.position.y = 0.42;
  g.add(crucible);

  return g;
}

export function buildDescentPortalProp(shadowMap: THREE.Texture): {
  group: THREE.Group;
  ringA: THREE.Mesh;
  ringB: THREE.Mesh;
  vortex: THREE.Mesh;
} {
  const g = new THREE.Group();
  g.add(createContactShadow(shadowMap, 0.96));

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x353744, roughness: 0.8, metalness: 0.14 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xc4954c, metalness: 0.86, roughness: 0.24 });

  // Stepped dais
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.98, 0.22, 16), stoneMat);
  dais.position.y = 0.11;
  g.add(dais);

  // Sculpted gothic stone arch
  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.12, 10, 24, Math.PI), stoneMat);
  arch.position.y = 0.96;
  arch.castShadow = true;
  g.add(arch);

  for (const sx of [-0.76, 0.76]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.96, 10), stoneMat);
    col.position.set(sx, 0.52, 0);
    col.castShadow = true;
    g.add(col);
  }

  const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.035, 8, 24), bronzeMat);
  ringA.position.y = 1.04;
  g.add(ringA);

  const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.025, 8, 20), bronzeMat);
  ringB.position.y = 1.04;
  g.add(ringB);

  const vortexMat = new THREE.MeshStandardMaterial({
    color: 0xd9483b,
    emissive: 0xc22b23,
    emissiveIntensity: 1.6,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  });
  const vortex = new THREE.Mesh(new THREE.CircleGeometry(0.52, 24), vortexMat);
  vortex.position.y = 1.04;
  g.add(vortex);

  return { group: g, ringA, ringB, vortex };
}

export function buildLootChestProp(
  isRelic: boolean,
  rarityHex: number,
  shadowMap: THREE.Texture
): { group: THREE.Group; lid: THREE.Group; glow: THREE.Mesh } {
  const g = new THREE.Group();
  g.add(createContactShadow(shadowMap, 0.56));

  const woodMat = new THREE.MeshStandardMaterial({
    color: isRelic ? 0x3b232a : 0x453122,
    roughness: 0.78,
    metalness: 0.12,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: isRelic ? 0xd9a74e : 0x626773,
    metalness: 0.86,
    roughness: 0.25,
  });
  const gemMat = new THREE.MeshStandardMaterial({
    color: rarityHex,
    emissive: rarityHex,
    emissiveIntensity: 2.0,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.36, 0.48), woodMat);
  base.position.y = 0.18;
  base.castShadow = true;
  g.add(base);

  for (const bx of [-0.26, 0.26]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.51), trimMat);
    band.position.set(bx, 0.19, 0);
    g.add(band);
  }

  // Vaulted curved lid hinged at back
  const lid = new THREE.Group();
  lid.position.set(0, 0.36, -0.24);
  const lidMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.72, 12, 1, false, 0, Math.PI),
    woodMat
  );
  lidMesh.rotation.z = Math.PI / 2;
  lidMesh.position.set(0, 0, 0.24);
  lid.add(lidMesh);
  g.add(lid);

  const glow = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), gemMat);
  glow.position.set(0, 0.36, 0.26);
  g.add(glow);

  return { group: g, lid, glow };
}

export function buildBiomeDecorProp(
  kind: 'urn' | 'tree' | 'crystal' | 'bones',
  accentHex: number,
  shadowMap: THREE.Texture
): THREE.Group {
  const g = new THREE.Group();
  g.add(createContactShadow(shadowMap, 0.45));

  if (kind === 'urn') {
    const clayMat = new THREE.MeshStandardMaterial({ color: 0x5c4f44, roughness: 0.76, metalness: 0.1 });
    const pts = [
      new THREE.Vector2(0.14, 0),
      new THREE.Vector2(0.26, 0.26),
      new THREE.Vector2(0.22, 0.56),
      new THREE.Vector2(0.12, 0.72),
      new THREE.Vector2(0.16, 0.8),
    ];
    const urn = new THREE.Mesh(new THREE.LatheGeometry(pts, 14), clayMat);
    urn.castShadow = true;
    g.add(urn);
  } else if (kind === 'tree') {
    const barkMat = new THREE.MeshStandardMaterial({ color: 0x2c2420, roughness: 0.92, metalness: 0.04 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 1.2,
      roughness: 0.5,
    });
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.14, 0.65, 0.08),
      new THREE.Vector3(-0.08, 1.35, -0.06),
      new THREE.Vector3(0.06, 1.9, 0.04),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.14, 8, false), barkMat);
    trunk.castShadow = true;
    g.add(trunk);

    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const bCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 1.25 + i * 0.15, 0),
        new THREE.Vector3(Math.cos(a) * 0.45, 1.65, Math.sin(a) * 0.45),
        new THREE.Vector3(Math.cos(a) * 0.68, 1.95, Math.sin(a) * 0.68),
      ]);
      const branch = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 8, 0.055, 6, false), barkMat);
      g.add(branch);
      const pod = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), glowMat);
      pod.position.set(Math.cos(a) * 0.62, 1.9, Math.sin(a) * 0.62);
      g.add(pod);
    }
  } else if (kind === 'crystal') {
    const crysMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 1.1,
      roughness: 0.15,
      metalness: 0.35,
    });
    for (let i = 0; i < 3; i++) {
      const h = 0.7 + i * 0.32;
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.16 - i * 0.02, h, 6), crysMat);
      shard.position.set((i - 1) * 0.18, h * 0.5, (i % 2) * 0.14);
      shard.rotation.z = (i - 1) * 0.22;
      g.add(shard);
    }
  } else {
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xc6b79c, roughness: 0.82 });
    for (let i = 0; i < 4; i++) {
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), boneMat);
      const a = (i / 3) * Math.PI * 2;
      skull.position.set(i < 3 ? Math.cos(a) * 0.16 : 0, i < 3 ? 0.13 : 0.33, i < 3 ? Math.sin(a) * 0.16 : 0);
      g.add(skull);
    }
  }
  return g;
}
