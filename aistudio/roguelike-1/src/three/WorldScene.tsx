import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BIOMES, ENEMY_AFFIXES, RARITY_META } from '../game/data';
import { chebyshev } from '../game/dungeon';
import { computePlayerStats } from '../game/loot';
import { AppPhase, BiomeId, CombatEvent, GameState } from '../game/types';
import {
  ArticulatedActorRig,
  buildBiomeDecorProp,
  buildBrazierProp,
  buildClueSteleProp,
  buildDescentPortalProp,
  buildEnemyRig,
  buildGothicPillarProp,
  buildHeroRig,
  buildLootChestProp,
  buildRunicForgeProp,
  buildWeaponMesh,
} from './models';
import { BiomeTextureSet, createBiomeTextureSet, disposeBiomeTextureSet } from './textures';

export const TILE_SIZE = 2.0;

interface WorldSceneProps {
  gameStateRef: React.MutableRefObject<GameState>;
  phaseRef: React.MutableRefObject<AppPhase>;
  floorVersion: number;
  onTileClick: (tx: number, tz: number) => void;
  onTileHover?: (tx: number, tz: number) => void;
}

interface VisualActor {
  rig: ArticulatedActorRig;
  x: number;
  z: number;
  facing: number;
  walkPhase: number;
  attackTimer: number;
  hitFlashTimer: number;
  koTimer: number; // > 0 when dying topple animation plays
  alive: boolean;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  color: THREE.Color;
}

interface FloatingLabel {
  el: HTMLDivElement;
  worldX: number;
  worldY: number;
  worldZ: number;
  life: number;
  maxLife: number;
}

interface ProjectileFx {
  mesh: THREE.Mesh;
  startX: number;
  startZ: number;
  endX: number;
  endZ: number;
  t: number;
  dur: number;
}

// Pre-allocated math helpers (zero GC inside animation loop)
const _vec3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _intersect = new THREE.Vector3();
const _whiteColor = new THREE.Color(0xffffff);

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const WorldScene: React.FC<WorldSceneProps> = ({
  gameStateRef,
  phaseRef,
  floorVersion,
  onTileClick,
  onTileHover,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const floatLayerRef = useRef<HTMLDivElement | null>(null);
  const onTileClickRef = useRef(onTileClick);
  const onTileHoverRef = useRef(onTileHover);
  const floorVersionRef = useRef(floorVersion);
  const rebuildFloorFnRef = useRef<(() => void) | null>(null);

  onTileClickRef.current = onTileClick;
  onTileHoverRef.current = onTileHover;

  useEffect(() => {
    if (floorVersionRef.current !== floorVersion) {
      floorVersionRef.current = floorVersion;
      rebuildFloorFnRef.current?.();
    }
  }, [floorVersion]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Mandatory studio environment reflections (RoomEnvironment) on every device
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    const aspect = (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight);
    const camera = new THREE.PerspectiveCamera(32, aspect, 0.5, 150);

    // 3-Point Dark Fantasy Lighting Rig (1 shadow-casting directional key + cool Hemisphere + dynamic torch PointLights)
    const hemiLight = new THREE.HemisphereLight(0x6c82a8, 0x26211e, 0.8);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffd2a1, 1.55);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 48;
    keyLight.shadow.camera.left = -16;
    keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 16;
    keyLight.shadow.camera.bottom = -16;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);
    scene.add(keyLight.target);

    // Warm rim/lantern light following hero + 3 dynamic nearest brazier point lights (total 4 <= budget 6)
    const heroTorch = new THREE.PointLight(0xff8e3c, 5.2, 16, 1.55);
    scene.add(heroTorch);

    const brazierLights: THREE.PointLight[] = [];
    for (let i = 0; i < 3; i++) {
      const pl = new THREE.PointLight(0xff7829, 4.4, 13, 1.6);
      scene.add(pl);
      brazierLights.push(pl);
    }

    // Scene containers
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);
    const actorsGroup = new THREE.Group();
    scene.add(actorsGroup);
    const fxGroup = new THREE.Group();
    scene.add(fxGroup);

    // Hover cursor & active combat selection rings (offset Y >= 0.025 to prevent Z-fighting)
    const hoverRing = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.78, 24),
      new THREE.MeshBasicMaterial({
        color: 0xe6b663,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    hoverRing.rotation.x = -Math.PI / 2;
    hoverRing.position.y = 0.03;
    hoverRing.visible = false;
    fxGroup.add(hoverRing);

    const playerTurnRing = new THREE.Mesh(
      new THREE.RingGeometry(0.72, 0.86, 28),
      new THREE.MeshBasicMaterial({
        color: 0xd9a24e,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    playerTurnRing.rotation.x = -Math.PI / 2;
    playerTurnRing.position.y = 0.026;
    fxGroup.add(playerTurnRing);

    const telegraphRings: THREE.Mesh[] = [];
    const telegraphGeo = new THREE.RingGeometry(0.2, 2.2, 28);
    const telegraphMat = new THREE.MeshBasicMaterial({
      color: 0xe83b2c,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(telegraphGeo, telegraphMat);
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.035;
      m.visible = false;
      fxGroup.add(m);
      telegraphRings.push(m);
    }

    // Pooled InstancedMesh particle ring buffer (180 particles, zero per-frame allocations)
    const MAX_PARTICLES = 180;
    const pGeo = new THREE.OctahedronGeometry(0.08, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const particleMesh = new THREE.InstancedMesh(pGeo, pMat, MAX_PARTICLES);
    particleMesh.frustumCulled = false;
    scene.add(particleMesh);

    const particles: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      x: 0,
      y: -50,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 1,
      scale: 0,
      color: new THREE.Color(0xffaa44),
    }));
    let pCursor = 0;

    function spawnParticle(
      x: number,
      y: number,
      z: number,
      vx: number,
      vy: number,
      vz: number,
      maxLife: number,
      scale: number,
      colorHex: number
    ) {
      const p = particles[pCursor];
      pCursor = (pCursor + 1) % MAX_PARTICLES;
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      p.vx = vx;
      p.vy = vy;
      p.vz = vz;
      p.life = maxLife;
      p.maxLife = maxLife;
      p.scale = scale;
      p.color.setHex(colorHex);
    }

    function spawnBurst(tx: number, tz: number, colorHex: number, count = 14) {
      const wx = tx * TILE_SIZE;
      const wz = tz * TILE_SIZE;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 1.2 + Math.random() * 2.8;
        spawnParticle(
          wx,
          0.95 + Math.random() * 0.4,
          wz,
          Math.cos(a) * spd,
          1.4 + Math.random() * 2.4,
          Math.sin(a) * spd,
          0.45 + Math.random() * 0.35,
          0.6 + Math.random() * 0.7,
          colorHex
        );
      }
    }

    // Active projectiles & floating damage texts
    const projectiles: ProjectileFx[] = [];
    const floatingLabels: FloatingLabel[] = [];
    const projGeo = new THREE.SphereGeometry(0.18, 10, 8);

    function spawnFloatingText(tx: number, tz: number, text: string, color: string) {
      const layer = floatLayerRef.current;
      if (!layer) return;
      const el = document.createElement('div');
      el.textContent = text;
      el.className =
        'absolute font-mono-num font-bold text-sm pointer-events-none whitespace-nowrap text-shadow-iron';
      el.style.color = color;
      el.style.transform = 'translate(-50%, -50%)';
      layer.appendChild(el);
      floatingLabels.push({
        el,
        worldX: tx * TILE_SIZE,
        worldY: 2.1,
        worldZ: tz * TILE_SIZE,
        life: 1.05,
        maxLife: 1.05,
      });
    }

    function spawnProjectile(fromX: number, fromZ: number, toX: number, toZ: number, colorHex: number) {
      const mat = new THREE.MeshBasicMaterial({ color: colorHex });
      const mesh = new THREE.Mesh(projGeo, mat);
      mesh.position.set(fromX * TILE_SIZE, 1.15, fromZ * TILE_SIZE);
      fxGroup.add(mesh);
      projectiles.push({
        mesh,
        startX: fromX * TILE_SIZE,
        startZ: fromZ * TILE_SIZE,
        endX: toX * TILE_SIZE,
        endZ: toZ * TILE_SIZE,
        t: 0,
        dur: 0.24,
      });
    }

    // Dynamic world state tracking
    let currentTextures: BiomeTextureSet | null = null;
    let currentBiome: BiomeId | null = null;
    let heroVisual: VisualActor | null = null;
    const enemyVisuals = new Map<string, VisualActor>();
    const secretWallMeshes = new Map<string, { mesh: THREE.Mesh; revealed: boolean; glowLight?: THREE.Mesh }>();
    const chestVisuals = new Map<string, { group: THREE.Group; lid: THREE.Group; glow: THREE.Mesh; opened: boolean }>();
    const steleVisuals = new Map<string, { runeMesh: THREE.Mesh }>();
    const brazierFlames: THREE.Object3D[] = [];
    const brazierPositions: { x: number; z: number }[] = [];
    let portalVisual: { group: THREE.Group; ringA: THREE.Mesh; ringB: THREE.Mesh; vortex: THREE.Mesh } | null = null;

    // Camera state
    const camTarget = new THREE.Vector3();
    const camPos = new THREE.Vector3();
    let camInitialized = false;
    let trauma = 0;
    let hitstopTimer = 0;
    let titleAngle = 0.68;

    function clearGroup(grp: THREE.Group) {
      while (grp.children.length > 0) {
        const child = grp.children[0];
        grp.remove(child);
        child.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = obj as THREE.Mesh;
            m.geometry?.dispose();
            if (Array.isArray(m.material)) {
              m.material.forEach((mat) => mat.dispose());
            } else {
              m.material?.dispose();
            }
          }
        });
      }
    }

    function buildCurrentFloorScene() {
      const state = gameStateRef.current;
      const { floor, player } = state;
      const biomeDef = BIOMES[floor.biome];

      clearGroup(worldGroup);
      clearGroup(actorsGroup);
      enemyVisuals.clear();
      secretWallMeshes.clear();
      chestVisuals.clear();
      steleVisuals.clear();
      brazierFlames.length = 0;
      brazierPositions.length = 0;
      portalVisual = null;

      if (currentTextures && currentBiome !== floor.biome) {
        disposeBiomeTextureSet(currentTextures);
        currentTextures = null;
      }
      if (!currentTextures) {
        currentTextures = createBiomeTextureSet(
          floor.biome,
          renderer.capabilities.getMaxAnisotropy()
        );
        currentBiome = floor.biome;
      }

      // Apply Biome Lighting & Fog
      scene.background = new THREE.Color(biomeDef.bgColor);
      scene.fog = new THREE.FogExp2(biomeDef.fogColor, biomeDef.fogDensity);
      keyLight.color.setHex(biomeDef.keyLightColor);
      keyLight.intensity = biomeDef.keyLightIntensity;
      hemiLight.color.setHex(biomeDef.hemiSky);
      hemiLight.groundColor.setHex(biomeDef.hemiGround);
      hemiLight.intensity = biomeDef.hemiIntensity;
      heroTorch.color.setHex(biomeDef.torchColor);

      // Materials using generated PBR procedural textures (color = 0xffffff so albedo map isn't darkened)
      const floorMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: currentTextures.floorMap,
        bumpMap: currentTextures.floorBump,
        bumpScale: 0.06,
        roughness: floor.biome === 'obsidian' ? 0.38 : 0.78,
        metalness: floor.biome === 'obsidian' ? 0.28 : 0.08,
      });

      const secretFloorMat = new THREE.MeshStandardMaterial({
        color: 0xd4b67d,
        map: currentTextures.floorMap,
        bumpMap: currentTextures.floorBump,
        bumpScale: 0.05,
        roughness: 0.52,
        metalness: 0.22,
      });

      const wallMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: currentTextures.wallMap,
        bumpMap: currentTextures.wallBump,
        bumpScale: 0.09,
        roughness: 0.82,
        metalness: 0.08,
      });

      const corniceMat = new THREE.MeshStandardMaterial({
        color: 0x16171f,
        roughness: 0.9,
        metalness: 0.14,
      });

      // Count floor & wall tiles for InstancedMesh batching (super fast!)
      const floorCoords: { x: number; z: number }[] = [];
      const secretFloorCoords: { x: number; z: number }[] = [];
      const wallCoords: { x: number; z: number }[] = [];

      for (let z = 0; z < floor.height; z++) {
        for (let x = 0; x < floor.width; x++) {
          const t = floor.tiles[z][x];
          if (t === 'void') continue;
          if (t === 'wall') {
            wallCoords.push({ x, z });
          } else if (t === 'secret_wall') {
            // Individual mesh so it can smoothly crumble/sink when revealed!
            secretFloorCoords.push({ x, z });
            const swMat = new THREE.MeshStandardMaterial({
              color: 0xffffff,
              map: currentTextures.secretWallMap,
              bumpMap: currentTextures.wallBump,
              bumpScale: 0.09,
              roughness: 0.72,
              metalness: 0.14,
              emissive: 0x6b4514,
              emissiveIntensity: 0.22,
            });
            const swGeo = new THREE.BoxGeometry(TILE_SIZE, 1.52, TILE_SIZE);
            const swMesh = new THREE.Mesh(swGeo, swMat);
            swMesh.position.set(x * TILE_SIZE, 0.76, z * TILE_SIZE);
            swMesh.castShadow = true;
            swMesh.receiveShadow = true;
            worldGroup.add(swMesh);
            secretWallMeshes.set(`${x},${z}`, { mesh: swMesh, revealed: false });
          } else if (t === 'secret_floor') {
            secretFloorCoords.push({ x, z });
          } else {
            floorCoords.push({ x, z });
          }
        }
      }

      // Instanced Floors
      const floorGeo = new THREE.BoxGeometry(TILE_SIZE, 0.24, TILE_SIZE);
      if (floorCoords.length > 0) {
        const inst = new THREE.InstancedMesh(floorGeo, floorMat, floorCoords.length);
        inst.receiveShadow = true;
        floorCoords.forEach((c, i) => {
          _mat4.makeTranslation(c.x * TILE_SIZE, -0.12, c.z * TILE_SIZE);
          inst.setMatrixAt(i, _mat4);
        });
        inst.instanceMatrix.needsUpdate = true;
        inst.computeBoundingSphere();
        worldGroup.add(inst);
      }

      if (secretFloorCoords.length > 0) {
        const instS = new THREE.InstancedMesh(floorGeo.clone(), secretFloorMat, secretFloorCoords.length);
        instS.receiveShadow = true;
        secretFloorCoords.forEach((c, i) => {
          _mat4.makeTranslation(c.x * TILE_SIZE, -0.12, c.z * TILE_SIZE);
          instS.setMatrixAt(i, _mat4);
        });
        instS.instanceMatrix.needsUpdate = true;
        instS.computeBoundingSphere();
        worldGroup.add(instS);
      }

      // Instanced Sculpted Masonry Walls + Cornice Caps
      if (wallCoords.length > 0) {
        const wallH = 1.48;
        const wallGeo = new THREE.BoxGeometry(TILE_SIZE, wallH, TILE_SIZE);
        const capGeo = new THREE.BoxGeometry(TILE_SIZE + 0.08, 0.16, TILE_SIZE + 0.08);
        const wallInst = new THREE.InstancedMesh(wallGeo, wallMat, wallCoords.length);
        const capInst = new THREE.InstancedMesh(capGeo, corniceMat, wallCoords.length);
        wallInst.castShadow = true;
        wallInst.receiveShadow = true;
        capInst.receiveShadow = true;

        wallCoords.forEach((c, i) => {
          _mat4.makeTranslation(c.x * TILE_SIZE, wallH * 0.5, c.z * TILE_SIZE);
          wallInst.setMatrixAt(i, _mat4);
          _mat4.makeTranslation(c.x * TILE_SIZE, wallH + 0.08, c.z * TILE_SIZE);
          capInst.setMatrixAt(i, _mat4);
        });
        wallInst.instanceMatrix.needsUpdate = true;
        capInst.instanceMatrix.needsUpdate = true;
        wallInst.computeBoundingSphere();
        capInst.computeBoundingSphere();
        worldGroup.add(wallInst, capInst);
      }

      // Architectural & Biome Props
      for (const prop of floor.props) {
        if (prop.kind === 'brazier') {
          const { group, flame } = buildBrazierProp(
            biomeDef.torchColor,
            currentTextures.contactShadowMap
          );
          group.position.set(prop.x * TILE_SIZE, 0, prop.z * TILE_SIZE);
          group.scale.setScalar(prop.scale);
          worldGroup.add(group);
          brazierFlames.push(flame);
          brazierPositions.push({ x: prop.x * TILE_SIZE, z: prop.z * TILE_SIZE });
        } else if (
          prop.kind === 'urn' ||
          prop.kind === 'tree' ||
          prop.kind === 'crystal' ||
          prop.kind === 'bones'
        ) {
          const decor = buildBiomeDecorProp(
            prop.kind,
            biomeDef.accentColor,
            currentTextures.contactShadowMap
          );
          decor.position.set(prop.x * TILE_SIZE, 0, prop.z * TILE_SIZE);
          decor.rotation.y = prop.rotY;
          decor.scale.setScalar(prop.scale);
          worldGroup.add(decor);
        }
      }

      // Sculpted Gothic Pillars framing the Spawn Sanctuary corners + inlaid bronze sanctuary medallion
      const spawnRoom = floor.rooms.find((r) => r.kind === 'spawn');
      if (spawnRoom) {
        const medallion = new THREE.Mesh(
          new THREE.RingGeometry(1.15, 1.32, 32),
          new THREE.MeshStandardMaterial({
            color: biomeDef.accentColor,
            emissive: biomeDef.accentColor,
            emissiveIntensity: 0.45,
            metalness: 0.85,
            roughness: 0.25,
            side: THREE.DoubleSide,
          })
        );
        medallion.rotation.x = -Math.PI / 2;
        medallion.position.set(floor.spawn.x * TILE_SIZE, 0.022, floor.spawn.z * TILE_SIZE);
        worldGroup.add(medallion);

        // Two tall gothic pillars flanking the top edge of spawn sanctuary (never blocking paths)
        const pillarSpots = [
          { x: spawnRoom.x, z: spawnRoom.z + spawnRoom.h - 1 },
          { x: spawnRoom.x + spawnRoom.w - 1, z: spawnRoom.z },
        ];
        for (const ps of pillarSpots) {
          const pil = buildGothicPillarProp(currentTextures.contactShadowMap);
          pil.position.set(ps.x * TILE_SIZE, 0, ps.z * TILE_SIZE);
          worldGroup.add(pil);
        }
      }

      // Clue Steles
      for (const clue of floor.clues) {
        const { group, runeMesh } = buildClueSteleProp(
          biomeDef.accentColor,
          currentTextures.contactShadowMap
        );
        group.position.set(clue.x * TILE_SIZE, 0, clue.z * TILE_SIZE);
        worldGroup.add(group);
        steleVisuals.set(clue.id, { runeMesh });
      }

      // Runic Forge
      if (floor.forge) {
        const forgeObj = buildRunicForgeProp(currentTextures.contactShadowMap);
        forgeObj.position.set(floor.forge.x * TILE_SIZE, 0, floor.forge.z * TILE_SIZE);
        worldGroup.add(forgeObj);
      }

      // Descent Portal
      const pv = buildDescentPortalProp(currentTextures.contactShadowMap);
      pv.group.position.set(floor.portal.x * TILE_SIZE, 0, floor.portal.z * TILE_SIZE);
      worldGroup.add(pv.group);
      portalVisual = pv;

      // Loot Chests / Ground Items
      for (const l of floor.loot) {
        const rarHex = l.item ? RARITY_META[l.item.rarity].hex : 0xf0b254;
        const ch = buildLootChestProp(l.kind === 'relic_chest', rarHex, currentTextures.contactShadowMap);
        ch.group.position.set(l.x * TILE_SIZE, 0, l.z * TILE_SIZE);
        if (l.opened) {
          ch.lid.rotation.x = -1.2;
          ch.glow.visible = false;
        }
        worldGroup.add(ch.group);
        chestVisuals.set(l.id, { ...ch, opened: l.opened });
      }

      // Hero Rig
      const weapon = player.equipment.weapon;
      const wKind = weapon?.weaponKind ?? 'sword';
      const wRarityHex = weapon ? RARITY_META[weapon.rarity].hex : 0xd9a24e;
      const hRig = buildHeroRig(
        wKind,
        wRarityHex,
        currentTextures.metalBump,
        currentTextures.contactShadowMap
      );
      hRig.root.position.set(player.x * TILE_SIZE, 0, player.z * TILE_SIZE);
      actorsGroup.add(hRig.root);
      heroVisual = {
        rig: hRig,
        x: player.x * TILE_SIZE,
        z: player.z * TILE_SIZE,
        facing: player.facing,
        walkPhase: 0,
        attackTimer: 0,
        hitFlashTimer: 0,
        koTimer: 0,
        alive: true,
      };

      // Enemy Rigs
      for (const e of floor.enemies) {
        if (!e.alive) continue;
        const eRig = buildEnemyRig(
          e.archetype,
          currentTextures.metalBump,
          currentTextures.contactShadowMap
        );
        if (e.isElite && !e.isBoss) {
          eRig.root.scale.setScalar(1.15);
        }
        if (e.affix) {
          const affixHex = ENEMY_AFFIXES[e.affix].hex;
          const auraGeo = new THREE.RingGeometry(
            e.isBoss ? 0.62 : 0.44,
            e.isBoss ? 0.74 : 0.54,
            24
          );
          const auraMat = new THREE.MeshBasicMaterial({
            color: affixHex,
            transparent: true,
            opacity: 0.78,
            side: THREE.DoubleSide,
          });
          const auraMesh = new THREE.Mesh(auraGeo, auraMat);
          auraMesh.rotation.x = -Math.PI / 2;
          auraMesh.position.y = 0.04;
          eRig.root.add(auraMesh);
        }
        eRig.root.position.set(e.x * TILE_SIZE, 0, e.z * TILE_SIZE);
        eRig.root.rotation.y = e.facing;
        actorsGroup.add(eRig.root);
        enemyVisuals.set(e.id, {
          rig: eRig,
          x: e.x * TILE_SIZE,
          z: e.z * TILE_SIZE,
          facing: e.facing,
          walkPhase: Math.random() * Math.PI * 2,
          attackTimer: 0,
          hitFlashTimer: 0,
          koTimer: 0,
          alive: true,
        });
      }

      // Snap camera on new floor
      camTarget.set(player.x * TILE_SIZE, 0.7, player.z * TILE_SIZE);
      camPos.set(camTarget.x + 12.2, 15.0, camTarget.z + 12.2);
      camInitialized = true;
    }

    buildCurrentFloorScene();
    rebuildFloorFnRef.current = buildCurrentFloorScene;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Input Raycasting (throttled pointermove + click/tap picking)
    let lastHoverTime = 0;
    const screenToTile = (clientX: number, clientY: number): { tx: number; tz: number } | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointer, camera);
      if (!_raycaster.ray.intersectPlane(_groundPlane, _intersect)) return null;
      const tx = Math.round(_intersect.x / TILE_SIZE);
      const tz = Math.round(_intersect.z / TILE_SIZE);
      const floor = gameStateRef.current.floor;
      if (tx < 0 || tx >= floor.width || tz < 0 || tz >= floor.height) return null;
      return { tx, tz };
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (phaseRef.current !== 'playing') {
        hoverRing.visible = false;
        return;
      }
      const now = performance.now();
      if (now - lastHoverTime < 40) return;
      lastHoverTime = now;
      const tile = screenToTile(e.clientX, e.clientY);
      if (tile) {
        hoverRing.visible = true;
        hoverRing.position.x = tile.tx * TILE_SIZE;
        hoverRing.position.z = tile.tz * TILE_SIZE;
        onTileHoverRef.current?.(tile.tx, tile.tz);
      } else {
        hoverRing.visible = false;
      }
    };

    let downPos = { x: 0, y: 0 };
    const handlePointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (phaseRef.current !== 'playing') return;
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 14) return;
      const tile = screenToTile(e.clientX, e.clientY);
      if (tile) {
        onTileClickRef.current(tile.tx, tile.tz);
      }
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    // ResizeObserver for crisp responsive framing on desktop & mobile
    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // WebGL context loss guard
    const onContextLost = (ev: Event) => {
      ev.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    // Main loop with Software-WebGL afterDraw() pacing
    let running = true;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let ambientTimer = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (!running) return;
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function consumeCombatEvents(events: CombatEvent[]) {
      while (events.length > 0) {
        const ev = events.shift()!;
        if (ev.kind === 'crit') {
          hitstopTimer = 0.055;
          trauma = Math.min(1, trauma + 0.55);
          spawnBurst(ev.x, ev.z, 0xffd263, 20);
          spawnFloatingText(ev.x, ev.z, ev.text, '#ffd263');
          if (heroVisual && !ev.isPlayer) heroVisual.attackTimer = 0.34;
        } else if (ev.kind === 'slash' || ev.kind === 'damage') {
          trauma = Math.min(1, trauma + (ev.isPlayer ? 0.38 : 0.24));
          spawnBurst(ev.x, ev.z, ev.isPlayer ? 0xe03d34 : 0xe6c9a8, 12);
          spawnFloatingText(ev.x, ev.z, ev.text, ev.isPlayer ? '#ff6459' : '#f2ede4');
          if (heroVisual && !ev.isPlayer) heroVisual.attackTimer = 0.28;
        } else if (ev.kind === 'fire') {
          trauma = Math.min(1, trauma + 0.36);
          if (ev.fromX !== undefined && ev.fromZ !== undefined) {
            spawnProjectile(ev.fromX, ev.fromZ, ev.x, ev.z, 0xff6e2b);
          }
          spawnBurst(ev.x, ev.z, 0xff6e2b, 18);
          spawnFloatingText(ev.x, ev.z, ev.text, '#ff914d');
          if (heroVisual && !ev.isPlayer) heroVisual.attackTimer = 0.32;
        } else if (ev.kind === 'shadow') {
          spawnBurst(ev.x, ev.z, 0xb87cf5, 16);
          spawnFloatingText(ev.x, ev.z, ev.text, '#cfa6ff');
          if (heroVisual) heroVisual.attackTimer = 0.28;
        } else if (ev.kind === 'poison') {
          spawnBurst(ev.x, ev.z, 0x45de8a, 10);
          spawnFloatingText(ev.x, ev.z, ev.text, '#67eb9f');
        } else if (ev.kind === 'heal') {
          spawnBurst(ev.x, ev.z, 0x5be39d, 12);
          spawnFloatingText(ev.x, ev.z, ev.text, '#6ef2ac');
        } else if (ev.kind === 'secret' || ev.kind === 'levelup') {
          trauma = Math.min(1, trauma + 0.3);
          spawnBurst(ev.x, ev.z, 0xf2bf5e, 24);
          spawnFloatingText(ev.x, ev.z, ev.text, '#f7cb72');
        } else if (ev.kind === 'loot') {
          spawnBurst(ev.x, ev.z, 0xf2bf5e, 10);
          spawnFloatingText(ev.x, ev.z, ev.text, '#f0c778');
        } else {
          spawnFloatingText(ev.x, ev.z, ev.text, '#d6cfc2');
        }

        // Trigger hit flash on target actor
        if (ev.isPlayer && (ev.kind === 'damage' || ev.kind === 'fire') && heroVisual) {
          heroVisual.hitFlashTimer = 0.08;
        } else if (ev.targetId) {
          const evis = enemyVisuals.get(ev.targetId);
          if (evis) evis.hitFlashTimer = 0.08;
        }
        // Trigger attack swing on attacking enemy
        if (ev.isPlayer && ev.fromX !== undefined && ev.fromZ !== undefined) {
          for (const e of gameStateRef.current.floor.enemies) {
            if (e.x === ev.fromX && e.z === ev.fromZ) {
              const evis = enemyVisuals.get(e.id);
              if (evis) evis.attackTimer = 0.34;
            }
          }
        }
      }
    }

    function animateActor(vis: VisualActor, dt: number, targetX: number, targetZ: number, targetFace: number) {
      const dx = targetX - vis.x;
      const dz = targetZ - vis.z;
      const dist = Math.hypot(dx, dz);
      const damp = 1 - Math.exp(-11 * dt);
      vis.x += dx * damp;
      vis.z += dz * damp;

      // Shortest angular interpolation
      let angleDiff = targetFace - vis.facing;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      vis.facing += angleDiff * (1 - Math.exp(-12 * dt));

      vis.rig.root.position.x = vis.x;
      vis.rig.root.position.z = vis.z;
      vis.rig.root.rotation.y = vis.facing;

      if (!vis.alive) {
        // KO topple & dissolve sink transition (0.45s)
        vis.koTimer = Math.min(1, vis.koTimer + dt * 2.2);
        vis.rig.root.rotation.x = -vis.koTimer * (Math.PI * 0.48);
        vis.rig.root.position.y = -vis.koTimer * 0.35;
        if (vis.koTimer >= 1) vis.rig.root.visible = false;
        return;
      }

      // Gait synced to real displacement (never skates!)
      if (dist > 0.04) {
        vis.walkPhase += dist * 5.2;
      } else {
        vis.walkPhase += dt * 1.8;
      }

      const movingAmp = Math.min(1, dist * 3.5);
      const stride = Math.sin(vis.walkPhase) * 0.55 * movingAmp;
      vis.rig.leftLeg.rotation.x = stride;
      vis.rig.rightLeg.rotation.x = -stride;
      vis.rig.body.position.y = 0.9 + Math.abs(Math.sin(vis.walkPhase)) * 0.06 * movingAmp + Math.sin(elapsed * 2.4) * 0.02;

      if (vis.rig.cloak) {
        vis.rig.cloak.rotation.x = 0.14 + movingAmp * 0.32 + Math.sin(elapsed * 3.1) * 0.04;
      }
      if (vis.rig.halo) {
        vis.rig.halo.rotation.z += dt * 1.1;
      }

      // Attack windup -> active swing -> recovery curve
      if (vis.attackTimer > 0) {
        vis.attackTimer = Math.max(0, vis.attackTimer - dt);
        const p = 1 - vis.attackTimer / 0.32;
        if (p < 0.35) {
          // Windup back
          vis.rig.rightArm.rotation.x = -1.6 * (p / 0.35);
          vis.rig.body.rotation.y = -0.35 * (p / 0.35);
        } else {
          // Forward cleave strike
          const sp = (p - 0.35) / 0.65;
          vis.rig.rightArm.rotation.x = -1.6 + sp * 2.55;
          vis.rig.body.rotation.y = -0.35 + sp * 0.65;
        }
      } else {
        vis.rig.rightArm.rotation.x = THREE.MathUtils.damp(vis.rig.rightArm.rotation.x, -stride * 0.45, 10, dt);
        vis.rig.leftArm.rotation.x = THREE.MathUtils.damp(vis.rig.leftArm.rotation.x, stride * 0.45, 10, dt);
        vis.rig.body.rotation.y = THREE.MathUtils.damp(vis.rig.body.rotation.y, 0, 10, dt);
      }

      // White emissive hit flash (45-80ms)
      if (vis.hitFlashTimer > 0) {
        vis.hitFlashTimer = Math.max(0, vis.hitFlashTimer - dt);
        const flashOn = vis.hitFlashTimer > 0;
        for (const mesh of vis.rig.hitMeshes) {
          const mat = mesh.material as THREE.MeshStandardMaterial;
          if (flashOn) {
            mat.emissive.copy(_whiteColor);
            mat.emissiveIntensity = 1.6;
          } else {
            const orig = vis.rig.baseEmissive.get(mesh);
            if (orig) mat.emissive.copy(orig);
            mat.emissiveIntensity = orig && orig.getHex() > 0 ? 1.8 : 0;
          }
        }
      }
    }

    function tick() {
      if (!running) return;
      const now = performance.now();
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);
      elapsed += dt;

      const state = gameStateRef.current;
      const phase = phaseRef.current;
      const { floor, player } = state;
      const biomeDef = BIOMES[floor.biome];

      // Consume queued combat visual events
      if (state.pendingEvents.length > 0) {
        consumeCombatEvents(state.pendingEvents);
      }

      // Sim hitstop pauses world motion briefly while camera shake & hit flash tick
      const simDt = hitstopTimer > 0 ? 0 : dt;
      if (hitstopTimer > 0) hitstopTimer = Math.max(0, hitstopTimer - dt);

      // Dynamically sync newly dropped loot chests
      if (currentTextures) {
        for (const l of floor.loot) {
          const existing = chestVisuals.get(l.id);
          if (!existing) {
            const rarHex = l.item ? RARITY_META[l.item.rarity].hex : 0xf0b254;
            const ch = buildLootChestProp(
              l.kind === 'relic_chest',
              rarHex,
              currentTextures.contactShadowMap
            );
            ch.group.position.set(l.x * TILE_SIZE, 0, l.z * TILE_SIZE);
            worldGroup.add(ch.group);
            chestVisuals.set(l.id, { ...ch, opened: l.opened });
          } else if (l.opened && !existing.opened) {
            existing.opened = true;
            existing.glow.visible = false;
          }
        }
      }

      // Animate opening chest lids & spinning clue runes
      chestVisuals.forEach((ch) => {
        const targetRot = ch.opened ? -1.35 : 0;
        ch.lid.rotation.x = THREE.MathUtils.damp(ch.lid.rotation.x, targetRot, 8, dt);
        if (!ch.opened) {
          ch.glow.rotation.y += dt * 2.1;
        }
      });

      steleVisuals.forEach((sv, id) => {
        const clue = floor.clues.find((c) => c.id === id);
        sv.runeMesh.rotation.y += dt * 1.6;
        sv.runeMesh.position.y = 1.12 + Math.sin(elapsed * 2.5) * 0.06;
        if (clue?.discovered) {
          (sv.runeMesh.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.6;
        }
      });

      // Animate Secret Wall crumbling into floor when discovered + subtle shimmer when hero is near
      const pStats = computePlayerStats(player);
      for (const s of floor.secrets) {
        const sw = secretWallMeshes.get(`${s.wallX},${s.wallZ}`);
        if (!sw) continue;
        if (s.revealed) {
          sw.revealed = true;
          sw.mesh.position.y = THREE.MathUtils.damp(sw.mesh.position.y, -1.2, 5, dt);
          if (sw.mesh.position.y < -0.9) sw.mesh.visible = false;
        } else {
          const d = chebyshev(player.x, player.z, s.wallX, s.wallZ);
          const mat = sw.mesh.material as THREE.MeshStandardMaterial;
          const near = d <= pStats.secretSenseRadius;
          mat.emissiveIntensity = near ? 0.55 + Math.sin(elapsed * 4) * 0.25 : 0.14;
        }
      }

      // Animate Portal Rings & Boss Seal Status
      if (portalVisual) {
        const bossAlive = floor.enemies.some((e) => e.alive && e.isBoss);
        portalVisual.ringA.rotation.z += dt * (bossAlive ? 0.5 : 1.5);
        portalVisual.ringB.rotation.z -= dt * (bossAlive ? 0.8 : 2.1);
        const vMat = portalVisual.vortex.material as THREE.MeshStandardMaterial;
        vMat.color.setHex(bossAlive ? 0xc4362d : 0x45d6c6);
        vMat.emissive.setHex(bossAlive ? 0x9c1e16 : 0x26b5a5);
      }

      // Flickering Brazier Flames, Dynamic Nearest Brazier Lights & Hero Torch
      brazierFlames.forEach((fl, i) => {
        const flick = 0.88 + Math.sin(elapsed * 12 + i * 2.1) * 0.16;
        fl.scale.set(0.95 + Math.cos(elapsed * 9 + i) * 0.06, flick, 0.95);
        fl.rotation.y = elapsed * 0.8 + i;
      });
      heroTorch.intensity = 4.9 + Math.sin(elapsed * 9.5) * 0.35;

      if (heroVisual && brazierPositions.length > 0) {
        const hx = heroVisual.x;
        const hz = heroVisual.z;
        brazierPositions.sort(
          (a, b) =>
            (a.x - hx) * (a.x - hx) +
            (a.z - hz) * (a.z - hz) -
            ((b.x - hx) * (b.x - hx) + (b.z - hz) * (b.z - hz))
        );
        for (let i = 0; i < brazierLights.length; i++) {
          const bp = brazierPositions[i];
          if (bp) {
            brazierLights[i].position.set(bp.x, 1.65, bp.z);
            brazierLights[i].color.setHex(biomeDef.torchColor);
            brazierLights[i].intensity = 4.2 + Math.sin(elapsed * 10 + i * 2.4) * 0.45;
          }
        }
      }

      // Sync Hero equipped weapon mesh dynamically
      if (heroVisual && currentTextures) {
        const w = player.equipment.weapon;
        const wk = w?.weaponKind ?? 'sword';
        const wHex = w ? RARITY_META[w.rarity].hex : 0xd9a24e;
        const key = `${wk}_${wHex}`;
        if (heroVisual.rig.currentWeaponKey !== key) {
          while (heroVisual.rig.weaponSocket.children.length > 0) {
            heroVisual.rig.weaponSocket.remove(heroVisual.rig.weaponSocket.children[0]);
          }
          heroVisual.rig.weaponSocket.add(buildWeaponMesh(wk, wHex, currentTextures.metalBump));
          heroVisual.rig.currentWeaponKey = key;
        }

        animateActor(
          heroVisual,
          simDt,
          player.x * TILE_SIZE,
          player.z * TILE_SIZE,
          player.facing
        );
        heroTorch.position.set(heroVisual.x, 2.35, heroVisual.z);
        playerTurnRing.position.x = heroVisual.x;
        playerTurnRing.position.z = heroVisual.z;
        playerTurnRing.visible = phase === 'playing';
        (playerTurnRing.material as THREE.MeshBasicMaterial).color.setHex(
          state.inCombat
            ? state.activeActorId === 'player'
              ? 0xe8b554
              : 0xb84035
            : 0x7398ba
        );
      }

      // Animate Enemies & Telegraph Ground Rings
      let tgIdx = 0;
      for (const e of floor.enemies) {
        const ev = enemyVisuals.get(e.id);
        if (!ev) continue;
        ev.alive = e.alive;
        animateActor(ev, simDt, e.x * TILE_SIZE, e.z * TILE_SIZE, e.facing);

        if (e.alive && e.telegraphing && tgIdx < telegraphRings.length) {
          const ring = telegraphRings[tgIdx++];
          ring.visible = true;
          ring.position.x = e.telegraphing.targetX * TILE_SIZE;
          ring.position.z = e.telegraphing.targetZ * TILE_SIZE;
          const pulse = 0.92 + Math.sin(elapsed * 8) * 0.08;
          ring.scale.setScalar(pulse);
        }
      }
      for (let i = tgIdx; i < telegraphRings.length; i++) {
        telegraphRings[i].visible = false;
      }

      // Ambient biome ash/ember/spore motes
      ambientTimer += dt;
      if (ambientTimer > 0.14 && heroVisual) {
        ambientTimer = 0;
        spawnParticle(
          heroVisual.x + (Math.random() - 0.5) * 16,
          0.3 + Math.random() * 2.2,
          heroVisual.z + (Math.random() - 0.5) * 16,
          (Math.random() - 0.5) * 0.35,
          0.45 + Math.random() * 0.55,
          (Math.random() - 0.5) * 0.35,
          2.2,
          0.45,
          biomeDef.accentColor
        );
      }

      // Update Pooled InstancedMesh Particles (zero GC)
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const p = particles[i];
        if (!p.active) {
          _scale.set(0, 0, 0);
          _vec3.set(0, -50, 0);
          _mat4.compose(_vec3, _quat, _scale);
          particleMesh.setMatrixAt(i, _mat4);
          continue;
        }
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          _scale.set(0, 0, 0);
          _vec3.set(0, -50, 0);
          _mat4.compose(_vec3, _quat, _scale);
          particleMesh.setMatrixAt(i, _mat4);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vy -= 2.2 * dt;
        const s = p.scale * (p.life / p.maxLife);
        _vec3.set(p.x, Math.max(0.05, p.y), p.z);
        _scale.set(s, s, s);
        _mat4.compose(_vec3, _quat, _scale);
        particleMesh.setMatrixAt(i, _mat4);
        particleMesh.setColorAt(i, p.color);
      }
      particleMesh.instanceMatrix.needsUpdate = true;
      if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;

      // Update Projectiles
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const pr = projectiles[i];
        pr.t += dt;
        const k = Math.min(1, pr.t / pr.dur);
        pr.mesh.position.set(
          THREE.MathUtils.lerp(pr.startX, pr.endX, k),
          1.15 + Math.sin(k * Math.PI) * 0.65,
          THREE.MathUtils.lerp(pr.startZ, pr.endZ, k)
        );
        if (k >= 1) {
          fxGroup.remove(pr.mesh);
          (pr.mesh.material as THREE.Material).dispose();
          projectiles.splice(i, 1);
        }
      }

      // Camera Choreography: Live orbital tour on 'title', silky isometric follow in 'playing'
      if (heroVisual) {
        if (phase === 'title') {
          titleAngle += dt * 0.18;
          const r = 13.5;
          const tx = heroVisual.x;
          const tz = heroVisual.z;
          camTarget.set(tx, 1.0, tz);
          camPos.set(tx + Math.cos(titleAngle) * r, 10.5, tz + Math.sin(titleAngle) * r);
          camera.position.copy(camPos);
          camera.lookAt(camTarget);
        } else {
          const desiredTargetX = heroVisual.x;
          const desiredTargetZ = heroVisual.z;
          const k = 1 - Math.exp(-6.5 * dt);
          if (!camInitialized) {
            camTarget.set(desiredTargetX, 0.7, desiredTargetZ);
            camInitialized = true;
          } else {
            camTarget.x += (desiredTargetX - camTarget.x) * k;
            camTarget.z += (desiredTargetZ - camTarget.z) * k;
          }
          // Slightly wider pull-back on portrait mobile viewports so surrounding tiles stay visible
          const zoomMult = camera.aspect < 0.75 ? 1.32 : 1.0;
          const desiredPosX = camTarget.x + 12.2 * zoomMult;
          const desiredPosY = 15.0 * zoomMult;
          const desiredPosZ = camTarget.z + 12.2 * zoomMult;
          camPos.x += (desiredPosX - camPos.x) * k;
          camPos.y += (desiredPosY - camPos.y) * k;
          camPos.z += (desiredPosZ - camPos.z) * k;

          // Trauma^2 impact shake
          trauma = Math.max(0, trauma - dt * 2.4);
          const shake = trauma * trauma * 0.48;
          camera.position.set(
            camPos.x + (Math.random() - 0.5) * shake,
            camPos.y + (Math.random() - 0.5) * shake,
            camPos.z + (Math.random() - 0.5) * shake
          );
          camera.lookAt(camTarget);
        }

        // Keep tight directional shadow frustum centered on hero
        keyLight.position.set(heroVisual.x + 9, 17, heroVisual.z + 6);
        keyLight.target.position.set(heroVisual.x, 0, heroVisual.z);
        keyLight.target.updateMatrixWorld();
      }

      // Project floating combat text into 2D overlay (guarded by v.z in [-1, 1])
      if (floatingLabels.length > 0 && floatLayerRef.current) {
        const w = container?.clientWidth || window.innerWidth;
        const h = container?.clientHeight || window.innerHeight;
        for (let i = floatingLabels.length - 1; i >= 0; i--) {
          const fl = floatingLabels[i];
          fl.life -= dt;
          fl.worldY += dt * 1.1;
          if (fl.life <= 0) {
            fl.el.remove();
            floatingLabels.splice(i, 1);
            continue;
          }
          _vec3.set(fl.worldX, fl.worldY, fl.worldZ).project(camera);
          if (_vec3.z < -1 || _vec3.z > 1) {
            fl.el.style.opacity = '0';
          } else {
            const sx = (_vec3.x * 0.5 + 0.5) * w;
            const sy = (-_vec3.y * 0.5 + 0.5) * h;
            fl.el.style.left = `${sx.toFixed(1)}px`;
            fl.el.style.top = `${sy.toFixed(1)}px`;
            fl.el.style.opacity = `${Math.min(1, (fl.life / fl.maxLife) * 1.5).toFixed(2)}`;
          }
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      running = false;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      floatingLabels.forEach((fl) => fl.el.remove());
      clearGroup(worldGroup);
      clearGroup(actorsGroup);
      clearGroup(fxGroup);
      if (currentTextures) disposeBiomeTextureSet(currentTextures);
      envRT.dispose();
      pGeo.dispose();
      pMat.dispose();
      projGeo.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="fixed inset-0 w-full h-full overflow-hidden">
      <div
        ref={mountRef}
        data-testid="webgl-canvas-mount"
        className="w-full h-full cursor-pointer"
      />
      <div
        ref={floatLayerRef}
        className="fixed inset-0 pointer-events-none overflow-hidden z-10"
        aria-hidden="true"
      />
    </div>
  );
};
