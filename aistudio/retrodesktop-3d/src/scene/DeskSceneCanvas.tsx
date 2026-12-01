import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  CameraPreset,
  DiscId,
  InteractionMode,
  PcSystemState,
  PropId,
  XpWindowState,
} from '../types';
import { DESK_TOP_Y, PROP_CATALOG, PROP_MAP } from '../sim/deskCatalog';
import { DeskPhysicsWorld } from '../sim/physics';
import { buildInteractiveProps, buildRoomAndDesk, type SceneDynamicHandles } from './models';
import { renderCrtPreviewCanvas } from './textures';
import { retroAudio } from '../utils/retroAudio';

export interface DeskSceneHandle {
  setCameraPreset: (preset: CameraPreset) => void;
  throwProp: (id: PropId) => void;
  tossInTrash: (id: PropId) => void;
  spinProp: (id: PropId) => void;
  resetProp: (id: PropId) => void;
  resetAll: () => void;
  sweepDesk: () => void;
  pulseNokia: () => void;
}

interface DeskSceneCanvasProps {
  pcState: PcSystemState;
  windows: XpWindowState[];
  lampOn: boolean;
  speakersOn: boolean;
  interactionMode: InteractionMode;
  selectedProp: PropId | null;
  monitorFocusOpen: boolean;
  onSelectProp: (id: PropId | null) => void;
  onHoverProp: (id: PropId | null) => void;
  onOpenMonitorFocus: () => void;
  onHardwareAction: (action: 'pc_power' | 'pc_reset' | 'pc_eject' | 'monitor_power' | 'lamp' | 'nokia') => void;
  onInsertDiscFromDrop: (discId: DiscId) => void;
  onStatusToast: (msg: string) => void;
}

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  overview: { pos: [0.08, 1.44, 1.56], target: [0.02, 0.9, -0.05] },
  monitor: { pos: [-0.04, 1.03, 0.56], target: [-0.04, 0.99, -0.06] },
  tower: { pos: [0.68, 1.12, 0.78], target: [0.56, 0.98, 0.04] },
  lamp: { pos: [-0.52, 1.24, 0.92], target: [-0.48, 0.88, 0.08] },
  side: { pos: [-1.18, 1.38, 1.35], target: [0.04, 0.86, 0.02] },
};

// Reusable scratch math objects outside render loop (zero GC)
const _mouse = new THREE.Vector2();
const _rayPoint = new THREE.Vector3();
const _dragPlane = new THREE.Plane();
const _camDir = new THREE.Vector3();
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _screenBoxPos = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const DeskSceneCanvas = forwardRef<DeskSceneHandle, DeskSceneCanvasProps>(
  function DeskSceneCanvas(props, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const propsRef = useRef(props);
    propsRef.current = props;

    const physicsRef = useRef<DeskPhysicsWorld | null>(null);
    const cameraAnimRef = useRef<{ active: boolean; pos: THREE.Vector3; target: THREE.Vector3 }>({
      active: false,
      pos: new THREE.Vector3(...CAMERA_PRESETS.overview.pos),
      target: new THREE.Vector3(...CAMERA_PRESETS.overview.target),
    });
    const nokiaPulseUntilRef = useRef<number>(0);

    useImperativeHandle(ref, () => ({
      setCameraPreset(preset: CameraPreset) {
        const cfg = CAMERA_PRESETS[preset];
        cameraAnimRef.current.pos.set(...cfg.pos);
        cameraAnimRef.current.target.set(...cfg.target);
        cameraAnimRef.current.active = true;
      },
      throwProp(id: PropId) {
        physicsRef.current?.throwOffDesk(id, (Math.random() - 0.5) * 0.6, 1);
        retroAudio.playImpact(3.2);
      },
      tossInTrash(id: PropId) {
        physicsRef.current?.tossIntoTrash(id);
        retroAudio.playClick();
      },
      spinProp(id: PropId) {
        physicsRef.current?.spinProp(id);
        retroAudio.playClick();
      },
      resetProp(id: PropId) {
        physicsRef.current?.resetProp(id);
        retroAudio.playClick();
      },
      resetAll() {
        physicsRef.current?.resetAll();
        retroAudio.playClick();
      },
      sweepDesk() {
        physicsRef.current?.sweepAllOffDesk();
        retroAudio.playImpact(4.4);
      },
      pulseNokia() {
        nokiaPulseUntilRef.current = performance.now() + 2600;
      },
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareGl();

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x1b1512);
      scene.fog = new THREE.FogExp2(0x1b1512, 0.14);

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;
      const aspect = width / height;

      const camera = new THREE.PerspectiveCamera(aspect < 1 ? 62 : 44, aspect, 0.05, 30);
      camera.position.set(
        CAMERA_PRESETS.overview.pos[0],
        CAMERA_PRESETS.overview.pos[1] + (aspect < 1 ? 0.12 : 0),
        CAMERA_PRESETS.overview.pos[2] + (aspect < 1 ? 0.45 : 0),
      );

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.96;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      // Studio PBR Environment reflection (mandatory on every device)
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.28;
      pmremGenerator.dispose();

      // Warm / Cool Lighting Rig (<= 1 shadow caster)
      const hemiLight = new THREE.HemisphereLight(0x7898cc, 0x3b2414, 0.48);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xffd7a3, 1.08);
      keyLight.position.set(1.8, 3.2, 2.2);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 8;
      const d = 2.0;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      // Subtle cool twilight window fill from the left
      const windowFill = new THREE.PointLight(0x527acc, 0.72, 4.5, 1.8);
      windowFill.position.set(-1.75, 1.5, 0.2);
      scene.add(windowFill);

      const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      buildRoomAndDesk(scene, anisotropy);
      const handles: SceneDynamicHandles = buildInteractiveProps(scene, anisotropy);

      // Selection halo ring sitting cleanly on desk/under selected prop
      const selectionRing = new THREE.Mesh(
        new THREE.RingGeometry(0.06, 0.078, 28),
        new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.75,
          depthWrite: false,
        }),
      );
      selectionRing.rotation.x = -Math.PI / 2;
      selectionRing.visible = false;
      scene.add(selectionRing);

      // Physics world
      const physics = new DeskPhysicsWorld((_propId, speed) => {
        retroAudio.playImpact(speed);
      });
      physicsRef.current = physics;

      // Sync initial transforms immediately
      for (const spec of PROP_CATALOG) {
        const t = physics.getTransform(spec.id);
        const g = handles.propGroups.get(spec.id);
        if (t && g) {
          g.position.set(t.x, t.y, t.z);
          g.quaternion.set(t.qx, t.qy, t.qz, t.qw);
        }
      }

      // OrbitControls
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(...CAMERA_PRESETS.overview.target);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.minDistance = 0.42;
      controls.maxDistance = 2.9;
      controls.maxPolarAngle = Math.PI * 0.49;
      controls.minPolarAngle = 0.25;
      controls.minAzimuthAngle = -Math.PI * 0.55;
      controls.maxAzimuthAngle = Math.PI * 0.55;
      controls.update();

      controls.addEventListener('start', () => {
        cameraAnimRef.current.active = false;
      });

      // Pre-warm shaders on GPU
      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // Raycasting & 3D Grab/Throw Pointer Handlers
      const raycaster = new THREE.Raycaster();
      let pointerDownPos = { x: 0, y: 0 };
      let pointerDownTime = 0;
      let activeDragProp: PropId | null = null;
      let draggedDistance = 0;
      let lastPointerMoveTime = 0;
      let lastTapProp: PropId | null = null;
      let lastTapTime = 0;

      const updateMouseCoords = (clientX: number, clientY: number) => {
        const rect = renderer.domElement.getBoundingClientRect();
        _mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        _mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      };

      const pickProp = (clientX: number, clientY: number) => {
        updateMouseCoords(clientX, clientY);
        raycaster.setFromCamera(_mouse, camera);
        const hits = raycaster.intersectObjects(handles.clickableMeshes, true);
        if (hits.length === 0) return null;
        const first = hits[0];
        const propId = first.object.userData.propId as PropId | undefined;
        const part = first.object.userData.part as string | undefined;
        if (!propId) return null;
        return { propId, part, point: first.point };
      };

      const onPointerDown = (e: PointerEvent) => {
        if (propsRef.current.monitorFocusOpen) return;
        pointerDownPos = { x: e.clientX, y: e.clientY };
        pointerDownTime = performance.now();
        draggedDistance = 0;

        const hit = pickProp(e.clientX, e.clientY);
        if (!hit) {
          return;
        }

        // In 'grab' mode (or right-click), start dragging the picked prop directly!
        const shouldGrab =
          propsRef.current.interactionMode === 'grab' || e.button === 2;

        if (shouldGrab) {
          activeDragProp = hit.propId;
          propsRef.current.onSelectProp(hit.propId);
          controls.enabled = false;

          // Build drag plane facing camera through the grabbed point, slightly lifted
          camera.getWorldDirection(_camDir);
          const liftY = Math.max(hit.point.y + 0.06, DESK_TOP_Y + 0.08);
          _screenBoxPos.set(hit.point.x, liftY, hit.point.z);
          _dragPlane.setFromNormalAndCoplanarPoint(_camDir.negate(), _screenBoxPos);
          physics.startGrab(hit.propId, _screenBoxPos);
          renderer.domElement.setPointerCapture(e.pointerId);
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        if (propsRef.current.monitorFocusOpen) return;
        const now = performance.now();

        if (activeDragProp) {
          draggedDistance += Math.hypot(
            e.clientX - pointerDownPos.x,
            e.clientY - pointerDownPos.y,
          );
          updateMouseCoords(e.clientX, e.clientY);
          raycaster.setFromCamera(_mouse, camera);
          if (raycaster.ray.intersectPlane(_dragPlane, _rayPoint)) {
            const dt = Math.max(0.01, (now - lastPointerMoveTime) / 1000);
            physics.moveGrab({ x: _rayPoint.x, y: _rayPoint.y, z: _rayPoint.z }, dt);
          }
          lastPointerMoveTime = now;
          return;
        }

        // Throttled hover raycast (<= 20 Hz)
        if (now - lastPointerMoveTime < 55) return;
        lastPointerMoveTime = now;
        const hit = pickProp(e.clientX, e.clientY);
        propsRef.current.onHoverProp(hit ? hit.propId : null);
        renderer.domElement.style.cursor = hit
          ? propsRef.current.interactionMode === 'grab'
            ? 'grab'
            : 'pointer'
          : 'default';
      };

      const onPointerUp = (e: PointerEvent) => {
        if (propsRef.current.monitorFocusOpen) return;
        const moveDist = Math.hypot(
          e.clientX - pointerDownPos.x,
          e.clientY - pointerDownPos.y,
        );
        const elapsed = performance.now() - pointerDownTime;

        if (activeDragProp) {
          const releasedProp = activeDragProp;
          const spec = PROP_MAP[releasedProp];
          // Check if user dragged a CD right next to the PC tower -> insert it automatically!
          if (spec.discId && physics.isPropNearTower(releasedProp) && moveDist > 18) {
            physics.endGrab();
            physics.resetProp(releasedProp);
            propsRef.current.onInsertDiscFromDrop(spec.discId);
          } else {
            physics.endGrab();
          }
          activeDragProp = null;
          controls.enabled = true;
          try {
            renderer.domElement.releasePointerCapture(e.pointerId);
          } catch {
            // ignore
          }
        }

        // Short tap/click interaction (didn't drag far)
        if (moveDist < 8 && elapsed < 380) {
          const hit = pickProp(e.clientX, e.clientY);
          if (!hit) {
            propsRef.current.onSelectProp(null);
            return;
          }

          propsRef.current.onSelectProp(hit.propId);
          const now = performance.now();
          const isDoubleTap = lastTapProp === hit.propId && now - lastTapTime < 450;
          lastTapProp = hit.propId;
          lastTapTime = now;

          // Direct physical hardware sub-part clicks!
          if (hit.part === 'pc_power') {
            propsRef.current.onHardwareAction('pc_power');
          } else if (hit.part === 'pc_reset') {
            propsRef.current.onHardwareAction('pc_reset');
          } else if (hit.part === 'pc_eject') {
            propsRef.current.onHardwareAction('pc_eject');
          } else if (hit.part === 'monitor_power') {
            propsRef.current.onHardwareAction('monitor_power');
          } else if (hit.propId === 'monitor' && (isDoubleTap || hit.part === 'screen')) {
            propsRef.current.onOpenMonitorFocus();
          } else if (hit.propId === 'lamp' && isDoubleTap) {
            propsRef.current.onHardwareAction('lamp');
          } else if (hit.propId === 'nokia' && isDoubleTap) {
            propsRef.current.onHardwareAction('nokia');
          } else if (hit.propId === 'monitor') {
            propsRef.current.onStatusToast('Нажмите на экран монитора, чтобы сесть за Windows XP');
          }
        }
      };

      const onContextMenu = (e: MouseEvent) => e.preventDefault();

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointermove', onPointerMove);
      renderer.domElement.addEventListener('pointerup', onPointerUp);
      renderer.domElement.addEventListener('contextmenu', onContextMenu);

      // WebGL context loss safety
      const onContextLost = (e: Event) => {
        e.preventDefault();
      };
      renderer.domElement.addEventListener('webglcontextlost', onContextLost);

      const onResize = () => {
        if (!container) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        const nextAspect = w / h;
        camera.fov = nextAspect < 1 ? 62 : 44;
        camera.aspect = nextAspect;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        renderer.render(scene, camera);
      };
      window.addEventListener('resize', onResize);

      // Render & Physics Loop with Software-WebGL afterDraw() pacing
      let frameId = 0;
      let disposed = false;
      let lastTime = performance.now();
      let lastCrtRedraw = 0;
      let lastClockUpdate = 0;
      let cdTrayOffset = 0;

      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (gl && typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) return;
            const st = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
            if (st === gl.UNSIGNALED) {
              frameId = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              frameId = window.setTimeout(cb, 80);
            }
          };
          frameId = window.setTimeout(poll, 5);
        } else {
          frameId = window.setTimeout(cb, 90);
        }
      };

      const tick = () => {
        if (disposed) return;
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        const elapsedSec = now / 1000;
        const cur = propsRef.current;

        // 1. Step 3D Rigid-Body Physics
        physics.step(dt);
        for (const spec of PROP_CATALOG) {
          const t = physics.getTransform(spec.id);
          const g = handles.propGroups.get(spec.id);
          if (t && g) {
            g.position.set(t.x, t.y, t.z);
            g.quaternion.set(t.qx, t.qy, t.qz, t.qw);
          }
        }

        // 2. Selection ring under selected prop
        if (cur.selectedProp && !cur.monitorFocusOpen) {
          const g = handles.propGroups.get(cur.selectedProp);
          const spec = PROP_MAP[cur.selectedProp];
          if (g && spec) {
            selectionRing.visible = true;
            const ringScale = Math.max(spec.halfExtents[0], spec.halfExtents[2]) * 14;
            selectionRing.scale.set(ringScale, ringScale, 1);
            selectionRing.position.set(
              g.position.x,
              Math.max(0.015, g.position.y - spec.halfExtents[1] + 0.006),
              g.position.z,
            );
          }
        } else {
          selectionRing.visible = false;
        }

        // 3. Smooth damped camera preset transitions
        if (cameraAnimRef.current.active) {
          const alpha = 1 - Math.exp(-7.5 * dt);
          _camGoalPos.copy(cameraAnimRef.current.pos);
          _camGoalTarget.copy(cameraAnimRef.current.target);
          camera.position.lerp(_camGoalPos, alpha);
          controls.target.lerp(_camGoalTarget, alpha);
          if (
            camera.position.distanceTo(_camGoalPos) < 0.012 &&
            controls.target.distanceTo(_camGoalTarget) < 0.012
          ) {
            cameraAnimRef.current.active = false;
          }
        }
        controls.update();

        // 4. Animate Desk Lamp, PC LEDs, CD-ROM Tray, Modem LEDs, Steam, Nokia Glow
        handles.lampLight.intensity = cur.lampOn ? 2.9 : 0.0;
        handles.lampBulbMaterial.emissiveIntensity = cur.lampOn ? 3.2 : 0.05;

        const pcOn = cur.pcState.phase !== 'off';
        handles.pcPowerLed.emissiveIntensity = pcOn ? 2.4 : 0.05;
        const hddActive =
          pcOn &&
          (cur.pcState.phase === 'booting' ||
            cur.pcState.phase === 'setup_tui_copy' ||
            cur.pcState.phase === 'setup_gui_install' ||
            Math.sin(elapsedSec * 11) > 0.72);
        handles.pcHddLed.emissiveIntensity = hddActive ? 2.5 : 0.05;

        // Monitor Power LED & CRT screen glow
        const screenLit = pcOn && cur.pcState.monitorPower;
        handles.monitorPowerLed.color.setHex(
          !cur.pcState.monitorPower ? 0x333333 : pcOn ? 0x22c55e : 0xf59e0b,
        );
        handles.monitorPowerLed.emissive.copy(handles.monitorPowerLed.color);
        handles.monitorPowerLed.emissiveIntensity = cur.pcState.monitorPower ? 2.0 : 0.0;
        handles.crtScreenMaterial.emissiveIntensity = screenLit ? 0.92 : 0.08;
        handles.crtGlowLight.intensity = screenLit ? 0.85 : 0.0;

        // Animated CD-ROM Tray sliding out/in + spinning disc
        const targetTrayZ = cur.pcState.cdTrayOpen ? 0.12 : 0.0;
        cdTrayOffset = THREE.MathUtils.damp(cdTrayOffset, targetTrayZ, 9, dt);
        handles.cdTrayGroup.position.z = 0.228 + cdTrayOffset;
        handles.cdDiscMesh.visible = cur.pcState.insertedDisc !== null;
        if (handles.cdDiscMesh.visible && !cur.pcState.cdTrayOpen && pcOn) {
          handles.cdDiscMesh.rotation.y += dt * 10;
        }

        // External 56k Modem 6 LEDs choreography!
        const dStatus = cur.pcState.dialUpStatus;
        handles.modemLedMaterials.forEach((mat, idx) => {
          if (idx === 0) {
            mat.emissiveIntensity = 2.0; // PWR always on
          } else if (dStatus === 'dialing' || dStatus === 'verifying') {
            mat.emissiveIntensity = Math.sin(elapsedSec * (14 + idx * 3)) > 0 ? 2.6 : 0.08;
          } else if (dStatus === 'connected') {
            if (idx === 1 || idx === 2) mat.emissiveIntensity = 2.2;
            else mat.emissiveIntensity = Math.sin(elapsedSec * (9 + idx * 5)) > 0.2 ? 2.4 : 0.15;
          } else {
            mat.emissiveIntensity = 0.08;
          }
        });

        // Speaker LED
        handles.speakerLedMaterial.emissiveIntensity = cur.speakersOn ? 1.8 : 0.05;

        // Nokia backlight pulse
        const nokiaLit = now < nokiaPulseUntilRef.current;
        handles.nokiaScreenMaterial.emissiveIntensity = nokiaLit ? 2.6 : 0.28;

        // Mug tea steam animation (only rise when mug is roughly upright)
        const mugGroup = handles.propGroups.get('mug');
        if (mugGroup) {
          const isUpright = Math.abs(mugGroup.rotation.x) < 0.7 && Math.abs(mugGroup.rotation.z) < 0.7;
          handles.steamParticles.visible = isUpright;
          if (isUpright) {
            const posAttr = handles.steamParticles.geometry.getAttribute('position') as THREE.BufferAttribute;
            for (let i = 0; i < posAttr.count; i++) {
              let py = posAttr.getY(i) + dt * 0.055;
              if (py > 0.19) py = 0.055;
              posAttr.setY(i, py);
            }
            posAttr.needsUpdate = true;
          }
        }

        // Update Live CRT CanvasTexture (4 Hz on desktop, 2 Hz on software WebGL)
        const crtInterval = isSoftwareGl ? 500 : 220;
        if (now - lastCrtRedraw > crtInterval) {
          lastCrtRedraw = now;
          renderCrtPreviewCanvas(handles.crtScreenCanvas, cur.pcState, cur.windows, elapsedSec);
          handles.crtScreenTexture.needsUpdate = true;
        }

        // Update digital alarm clock once per second
        if (now - lastClockUpdate > 1000) {
          lastClockUpdate = now;
          handles.clockUpdater();
        }

        renderer.render(scene, camera);

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      // Render first frame & start loop
      renderCrtPreviewCanvas(
        handles.crtScreenCanvas,
        propsRef.current.pcState,
        propsRef.current.windows,
        0,
      );
      handles.crtScreenTexture.needsUpdate = true;
      tick();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        window.removeEventListener('resize', onResize);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('contextmenu', onContextMenu);
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        controls.dispose();
        envRT.dispose();
        handles.crtScreenTexture.dispose();
        renderer.dispose();
      };
    }, []);

    return (
      <div
        ref={mountRef}
        data-testid="desk-3d-viewport"
        className="w-full h-full relative"
        aria-label="3D симуляция рабочего места 2003 года"
      />
    );
  },
);
