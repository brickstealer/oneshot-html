import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CATEGORY_META,
  getPartById,
  HardwarePart,
  PART_CATEGORIES,
  PartCategory,
  SLOT_LABELS,
  SlotId,
} from '../game/catalog';
import {
  attemptInstallHeldPart,
  findBoxItem,
  OrderCompletionSummary,
  pickItemFromBox,
  planNextAutoplayAction,
  removeInstalledSlot,
  returnHeldItemToBox,
  runPowerTest,
  WorkshopState,
} from '../game/rules';
import { WorkshopAudio } from './audio';
import {
  buildHardwareMesh,
  buildTechnicianHand,
  HardwareMeshHandle,
} from './hardwareMeshes';
import {
  createBoxLabelTexture,
  createContactShadowTexture,
  createEsdMatTexture,
  createWoodBenchTexture,
  MonitorScreenRenderer,
} from './textures';

export type CameraStation =
  | 'title'
  | 'overview'
  | 'case'
  | 'monitor'
  | `box_${PartCategory}`;

export interface HoverInfo {
  kind: 'box_item' | 'slot' | 'box' | 'power_button';
  title: string;
  subtitle: string;
  accent?: string;
}

export interface WorkshopToast {
  id: number;
  kind: 'info' | 'success' | 'error' | 'warning';
  text: string;
}

export interface SceneCallbacks {
  onStateChange: (state: WorkshopState) => void;
  onStationChange: (station: CameraStation) => void;
  onHoverChange: (hover: HoverInfo | null) => void;
  onToast: (toast: WorkshopToast) => void;
  onOrderComplete: (summary: OrderCompletionSummary) => void;
  onAutoplayStatus: (stepLabel: string) => void;
}

interface BoxZone {
  category: PartCategory;
  pos: THREE.Vector3;
  size: [number, number, number];
  group: THREE.Group;
  collider: THREE.Mesh;
}

interface SlotAnchor {
  slot: SlotId;
  localPos: THREE.Vector3;
  size: [number, number, number];
  insertOffset: THREE.Vector3;
  guideMesh: THREE.Mesh;
  guideMat: THREE.MeshBasicMaterial;
  collider: THREE.Mesh;
}

interface ItemVisual {
  instanceId: string;
  part: HardwarePart;
  handle: HardwareMeshHandle;
  collider: THREE.Mesh;
}

interface SparkParticle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  isSmoke: boolean;
}

interface HandAnimation {
  mode: 'insert' | 'break_recoil' | 'pickup';
  elapsed: number;
  duration: number;
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  targetQuat: THREE.Quaternion;
  onDone: () => void;
}

type AutoPhase =
  | 'idle'
  | 'move_to_box'
  | 'reach_box'
  | 'move_to_case'
  | 'align_slot'
  | 'insert_slot'
  | 'remove_wrong'
  | 'move_to_power'
  | 'press_power'
  | 'celebrate';

interface AutoJob {
  phase: AutoPhase;
  timer: number;
  boxCategory?: PartCategory;
  instanceId?: string;
  slot?: SlotId;
}

// Reusable scratch math objects (zero GC inside animation loop)
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _quatA = new THREE.Quaternion();
const _quatB = new THREE.Quaternion();
const _mat4 = new THREE.Matrix4();
const _scale = new THREE.Vector3();
const _euler = new THREE.Euler();

const CASE_POS = new THREE.Vector3(0.06, 0.008, -0.06);
const MONITOR_POS = new THREE.Vector3(0.95, 0.0, -0.14);

const BOX_LAYOUT: Record<
  PartCategory,
  { pos: [number, number, number]; size: [number, number, number] }
> = {
  motherboard: { pos: [-0.94, 0.0, 0.24], size: [0.54, 0.16, 0.52] },
  gpu: { pos: [-0.94, 0.0, -0.34], size: [0.52, 0.16, 0.42] },
  psu: { pos: [-1.46, 0.0, 0.26], size: [0.38, 0.17, 0.36] },
  cooler: { pos: [-1.46, 0.0, -0.22], size: [0.38, 0.17, 0.36] },
  cpu: { pos: [-1.32, 0.38, -0.62], size: [0.28, 0.11, 0.26] },
  ram: { pos: [-0.96, 0.38, -0.62], size: [0.32, 0.11, 0.26] },
  ssd: { pos: [-0.6, 0.38, -0.62], size: [0.28, 0.11, 0.26] },
};

const SLOT_SPECS: Record<
  SlotId,
  {
    localPos: [number, number, number];
    size: [number, number, number];
    insertOffset: [number, number, number];
  }
> = {
  motherboard: {
    localPos: [-0.04, 0.47, -0.115],
    size: [0.43, 0.49, 0.04],
    insertOffset: [0, 0, 0.2],
  },
  cpu: {
    localPos: [-0.07, 0.56, -0.098],
    size: [0.09, 0.09, 0.035],
    insertOffset: [0, 0, 0.14],
  },
  ram1: {
    localPos: [0.055, 0.56, -0.088],
    size: [0.025, 0.185, 0.055],
    insertOffset: [0, 0, 0.14],
  },
  ram2: {
    localPos: [0.09, 0.56, -0.088],
    size: [0.025, 0.185, 0.055],
    insertOffset: [0, 0, 0.14],
  },
  ssd: {
    localPos: [-0.07, 0.42, -0.1],
    size: [0.125, 0.042, 0.03],
    insertOffset: [0, 0, 0.12],
  },
  cooler: {
    localPos: [-0.07, 0.56, -0.085],
    size: [0.15, 0.14, 0.15],
    insertOffset: [0, 0, 0.2],
  },
  gpu: {
    localPos: [-0.02, 0.355, -0.015],
    size: [0.37, 0.085, 0.155],
    insertOffset: [0, 0, 0.22],
  },
  psu: {
    localPos: [-0.21, 0.095, -0.02],
    size: [0.22, 0.145, 0.22],
    insertOffset: [0, 0, 0.24],
  },
};

export class WorkshopSceneController {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private audio = new WorkshopAudio();

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private monitorScreen: MonitorScreenRenderer;

  private caseGroup = new THREE.Group();
  private caseFans: THREE.Object3D[] = [];
  private caseRgbMeshes: THREE.Mesh[] = [];
  private powerButtonMesh!: THREE.Mesh;
  private powerButtonMat!: THREE.MeshStandardMaterial;
  private powerButtonWorldPos = new THREE.Vector3();

  private boxZones = new Map<PartCategory, BoxZone>();
  private slotAnchors = new Map<SlotId, SlotAnchor>();
  private itemVisuals = new Map<string, ItemVisual>();
  private interactables: THREE.Object3D[] = [];

  private hand: { root: THREE.Group; mountPoint: THREE.Group };
  private handWorldPos = new THREE.Vector3(0.4, 0.35, 0.65);
  private handTargetPos = new THREE.Vector3(0.4, 0.35, 0.65);
  private handAnim: HandAnimation | null = null;
  private handReachTarget: THREE.Vector3 | null = null;

  // Spark & Smoke pooled InstancedMesh
  private particleMesh!: THREE.InstancedMesh;
  private particles: SparkParticle[] = [];
  private readonly maxParticles = 60;

  private state: WorkshopState;
  private gameMode: 'title' | 'playing' | 'paused' = 'title';
  private station: CameraStation = 'title';
  private autoplayEnabled = false;
  private autoplaySpeed = 1;
  private autoJob: AutoJob = { phase: 'idle', timer: 0 };

  // Camera damping & gentle manual orbit offset
  private camPos = new THREE.Vector3(0.1, 1.05, 1.9);
  private camLook = new THREE.Vector3(-0.1, 0.36, -0.1);
  private desiredCamPos = new THREE.Vector3(0.1, 1.05, 1.9);
  private desiredCamLook = new THREE.Vector3(-0.1, 0.36, -0.1);
  private orbitYaw = 0;
  private orbitPitch = 0;
  private camTrauma = 0;
  private titleOrbitAngle = 0;

  // Input / Raycasting state
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private isDragging = false;
  private pointerDownPos = { x: 0, y: 0 };
  private lastPointerPos = { x: 0, y: 0 };
  private dragMoved = false;
  private lastHoverCheck = 0;
  private hoveredSlot: SlotId | null = null;
  private hoveredItemId: string | null = null;
  private lastHoverKey = '';
  private toastCounter = 1;

  // Frame loop management
  private frameId = 0;
  private lastFrameTime = performance.now();
  private disposed = false;
  private resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    initialState: WorkshopState,
    callbacks: SceneCallbacks
  ) {
    this.container = container;
    this.state = initialState;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#131720');
    this.scene.fog = new THREE.Fog('#131720', 4.5, 9.5);

    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.05, 25);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    // Mandatory studio environment reflection (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.monitorScreen = new MonitorScreenRenderer(maxAniso);

    this.setupLighting();
    this.buildWorkshopEnvironment(maxAniso);
    this.buildPcCase();
    this.buildMonitor();
    this.buildPartsBoxes(maxAniso);
    this.initParticlePool();

    this.hand = buildTechnicianHand();
    this.hand.root.visible = false;
    this.scene.add(this.hand.root);

    this.rebuildOrderHardwareMeshes();
    this.updateCameraTargetForStation();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.lastFrameTime = performance.now();
    this.tick();
  }

  private setupLighting() {
    // Cool ambient hemisphere fill paired with warm overhead workshop lamp key light
    const hemi = new THREE.HemisphereLight(0xbcd7ff, 0x262932, 0.85);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.2);
    keyLight.position.set(1.4, 2.8, 1.9);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 7.5;
    keyLight.shadow.camera.left = -2.2;
    keyLight.shadow.camera.right = 2.0;
    keyLight.shadow.camera.top = 1.6;
    keyLight.shadow.camera.bottom = -1.6;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    // Subtle cool rim/backlight from rear-right to sculpt metal bevels
    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.75);
    rimLight.position.set(-1.8, 1.5, -1.6);
    this.scene.add(rimLight);

    // Warm desk task lamp over the PC case interior
    const taskLight = new THREE.PointLight(0xffeed6, 1.15, 3.2, 1.6);
    taskLight.position.set(0.15, 1.15, 0.55);
    this.scene.add(taskLight);

    // Overhead parts-boxes light so messy parts inside boxes read crisply
    const boxesLight = new THREE.PointLight(0xfef3c7, 1.0, 2.8, 1.5);
    boxesLight.position.set(-1.1, 1.1, -0.1);
    this.scene.add(boxesLight);
  }

  private buildWorkshopEnvironment(anisotropy: number) {
    // Solid wooden workbench top grounded at y = 0
    const woodTex = createWoodBenchTexture(anisotropy);
    const benchMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.72,
      metalness: 0.05,
    });
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 1.8), benchMat);
    bench.position.set(-0.15, -0.04, -0.08);
    bench.receiveShadow = true;
    this.scene.add(bench);

    // Industrial steel frame front edge trim
    const steelMat = new THREE.MeshStandardMaterial({
      color: '#1e242d',
      roughness: 0.42,
      metalness: 0.78,
    });
    const trim = new THREE.Mesh(new THREE.BoxGeometry(3.82, 0.04, 0.04), steelMat);
    trim.position.set(-0.15, -0.04, 0.82);
    this.scene.add(trim);

    // Anti-static ESD mat on workbench (Y = +0.004 to prevent Z-fighting)
    const esdTex = createEsdMatTexture(anisotropy);
    const esdMat = new THREE.MeshStandardMaterial({
      map: esdTex,
      roughness: 0.85,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const matMesh = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.008, 0.82), esdMat);
    matMesh.position.set(0.08, 0.004, 0.02);
    matMesh.receiveShadow = true;
    this.scene.add(matMesh);

    // Raised parts shelf on rear-left for CPU / RAM / SSD boxes
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.035, 0.36), benchMat);
    shelf.position.set(-0.96, 0.362, -0.62);
    shelf.receiveShadow = true;
    shelf.castShadow = true;
    this.scene.add(shelf);

    for (const sx of [-1.46, -0.46]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 0.3), steelMat);
      leg.position.set(sx, 0.18, -0.62);
      this.scene.add(leg);
    }

    // Rear workshop wall & tool pegboard
    const wallMat = new THREE.MeshStandardMaterial({
      color: '#181e27',
      roughness: 0.88,
      metalness: 0.08,
    });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.8, 0.08), wallMat);
    backWall.position.set(0, 1.2, -0.92);
    backWall.receiveShadow = true;
    this.scene.add(backWall);

    const pegboard = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.92, 0.02),
      new THREE.MeshStandardMaterial({
        color: '#252d3a',
        roughness: 0.72,
        metalness: 0.35,
      })
    );
    pegboard.position.set(0.15, 1.05, -0.87);
    this.scene.add(pegboard);

    // Overhead aluminum LED task lamp bar
    const lampBar = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.04, 0.09),
      steelMat
    );
    lampBar.position.set(-0.15, 1.48, -0.1);
    this.scene.add(lampBar);

    const diffuser = new THREE.Mesh(
      new THREE.BoxGeometry(1.62, 0.012, 0.06),
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#fff4dc',
        emissiveIntensity: 1.5,
      })
    );
    diffuser.position.set(-0.15, 1.456, -0.1);
    this.scene.add(diffuser);

    // Decorative screwdriver & thermal paste tube on ESD mat corner
    const handleMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      roughness: 0.45,
      metalness: 0.1,
    });
    const shaftMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.25,
      metalness: 0.92,
    });
    const screwdriver = new THREE.Group();
    const sdHandle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.012, 0.09, 10),
      handleMat
    );
    sdHandle.rotation.z = Math.PI / 2;
    screwdriver.add(sdHandle);
    const sdShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.003, 0.003, 0.12, 8),
      shaftMat
    );
    sdShaft.rotation.z = Math.PI / 2;
    sdShaft.position.x = 0.1;
    screwdriver.add(sdShaft);
    screwdriver.position.set(0.42, 0.022, 0.3);
    screwdriver.rotation.y = 0.4;
    this.scene.add(screwdriver);
  }

  private buildPcCase() {
    this.caseGroup.position.copy(CASE_POS);
    this.scene.add(this.caseGroup);

    const chassisMat = new THREE.MeshStandardMaterial({
      color: '#1b2029',
      roughness: 0.48,
      metalness: 0.65,
    });
    const innerTrayMat = new THREE.MeshStandardMaterial({
      color: '#141820',
      roughness: 0.62,
      metalness: 0.45,
    });
    const shroudMat = new THREE.MeshStandardMaterial({
      color: '#181c24',
      roughness: 0.52,
      metalness: 0.55,
    });
    const footMat = new THREE.MeshStandardMaterial({
      color: '#0f131a',
      roughness: 0.85,
      metalness: 0.15,
    });

    // Contact shadow disc grounded right under case
    const shadowDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.58),
      new THREE.MeshBasicMaterial({
        map: createContactShadowTexture(),
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.set(0, 0.006, 0);
    this.caseGroup.add(shadowDisc);

    // 4 rubber feet
    for (const fx of [-0.31, 0.31]) {
      for (const fz of [-0.14, 0.14]) {
        const foot = new THREE.Mesh(
          new THREE.CylinderGeometry(0.026, 0.028, 0.02, 12),
          footMat
        );
        foot.position.set(fx, 0.01, fz);
        this.caseGroup.add(foot);
      }
    }

    // Bottom base plate
    const bottom = new THREE.Mesh(
      new THREE.BoxGeometry(0.74, 0.02, 0.38),
      chassisMat
    );
    bottom.position.set(0, 0.025, 0);
    bottom.receiveShadow = true;
    this.caseGroup.add(bottom);

    // Top roof panel with mesh cutout
    const topPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.74, 0.024, 0.38),
      chassisMat
    );
    topPanel.position.set(0, 0.77, 0);
    topPanel.castShadow = true;
    this.caseGroup.add(topPanel);

    // Rear wall (-X) with I/O & PCIe cutouts
    const rearWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.74, 0.38),
      chassisMat
    );
    rearWall.position.set(-0.36, 0.395, 0);
    rearWall.castShadow = true;
    this.caseGroup.add(rearWall);

    // Front wall (+X) frame + 3 front intake RGB fans!
    const frontTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, 0.12, 0.38),
      chassisMat
    );
    frontTop.position.set(0.36, 0.71, 0);
    this.caseGroup.add(frontTop);

    const frontSideBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, 0.74, 0.06),
      chassisMat
    );
    frontSideBack.position.set(0.36, 0.395, -0.16);
    this.caseGroup.add(frontSideBack);

    const frontSideFront = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, 0.74, 0.06),
      chassisMat
    );
    frontSideFront.position.set(0.36, 0.395, 0.16);
    this.caseGroup.add(frontSideFront);

    // Motherboard back tray (-Z)
    const mbTray = new THREE.Mesh(
      new THREE.BoxGeometry(0.71, 0.73, 0.02),
      innerTrayMat
    );
    mbTray.position.set(0, 0.395, -0.165);
    mbTray.receiveShadow = true;
    this.caseGroup.add(mbTray);

    // Brass standoffs on tray
    const standoffMat = new THREE.MeshStandardMaterial({
      color: '#d97706',
      roughness: 0.3,
      metalness: 0.9,
    });
    for (const sx of [-0.21, -0.04, 0.13]) {
      for (const sy of [0.27, 0.47, 0.67]) {
        const st = new THREE.Mesh(
          new THREE.CylinderGeometry(0.005, 0.005, 0.032, 8),
          standoffMat
        );
        st.rotation.x = Math.PI / 2;
        st.position.set(sx, sy, -0.145);
        this.caseGroup.add(st);
      }
    }

    // PSU Shroud (covers right half of bottom, leaves open window on left for PSU!)
    const shroudTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.016, 0.34),
      shroudMat
    );
    shroudTop.position.set(0.01, 0.19, 0.0);
    this.caseGroup.add(shroudTop);

    const shroudFrontRight = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.16, 0.016),
      shroudMat
    );
    shroudFrontRight.position.set(0.16, 0.11, 0.165);
    this.caseGroup.add(shroudFrontRight);

    // 3 Front Intake Fans + 1 Rear Exhaust Fan
    const addCaseFan = (
      pos: [number, number, number],
      rotZ: number,
      radius: number
    ) => {
      const fGroup = new THREE.Group();
      fGroup.position.set(...pos);
      fGroup.rotation.z = rotZ;

      const ringMat = new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#38bdf8',
        emissiveIntensity: 0,
        roughness: 0.3,
        metalness: 0.2,
      });
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius + 0.008, 0.007, 8, 22),
        ringMat
      );
      ring.rotation.x = Math.PI / 2;
      fGroup.add(ring);
      this.caseRgbMeshes.push(ring);

      const hub = new THREE.Group();
      const bladeMat = new THREE.MeshStandardMaterial({
        color: '#2d3748',
        roughness: 0.45,
        metalness: 0.3,
      });
      const center = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, 0.014, 12),
        bladeMat
      );
      hub.add(center);
      const bladeGeo = new THREE.BoxGeometry(radius * 0.72, 0.005, radius * 0.28);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const b = new THREE.Mesh(bladeGeo, bladeMat);
        b.position.set(Math.cos(a) * radius * 0.5, 0, Math.sin(a) * radius * 0.5);
        b.rotation.y = -a;
        b.rotation.x = 0.35;
        hub.add(b);
      }
      fGroup.add(hub);
      this.caseFans.push(hub);
      this.caseGroup.add(fGroup);
    };

    addCaseFan([0.33, 0.3, 0.0], Math.PI / 2, 0.072);
    addCaseFan([0.33, 0.47, 0.0], Math.PI / 2, 0.072);
    addCaseFan([0.33, 0.64, 0.0], Math.PI / 2, 0.072);
    addCaseFan([-0.33, 0.58, 0.0], Math.PI / 2, 0.068);

    // Physical Clickable Power Button on top-right of case
    this.powerButtonMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      emissive: '#38bdf8',
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.7,
    });
    this.powerButtonMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.028, 0.018, 20),
      this.powerButtonMat
    );
    this.powerButtonMesh.position.set(0.28, 0.788, 0.11);
    this.powerButtonMesh.userData = { interactKind: 'power_button' };
    this.caseGroup.add(this.powerButtonMesh);
    this.interactables.push(this.powerButtonMesh);
    this.powerButtonWorldPos.copy(this.powerButtonMesh.position).add(CASE_POS);

    // Build all 8 interactive slot guides + raycast colliders inside the PC Case
    (Object.keys(SLOT_SPECS) as SlotId[]).forEach((slot) => {
      const spec = SLOT_SPECS[slot];
      const guideMat = new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.0,
        wireframe: false,
        depthWrite: false,
      });
      const guideMesh = new THREE.Mesh(
        new THREE.BoxGeometry(...spec.size),
        guideMat
      );
      guideMesh.position.set(...spec.localPos);
      this.caseGroup.add(guideMesh);

      // Edge wireframe border on the guide for razor-sharp slot readability
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(...spec.size)),
        new THREE.LineBasicMaterial({
          color: '#7dd3fc',
          transparent: true,
          opacity: 0.85,
        })
      );
      guideMesh.add(edges);

      const collider = new THREE.Mesh(
        new THREE.BoxGeometry(
          spec.size[0] + 0.02,
          spec.size[1] + 0.02,
          spec.size[2] + 0.04
        ),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      collider.position.set(...spec.localPos);
      collider.userData = { interactKind: 'slot', slot };
      this.caseGroup.add(collider);
      this.interactables.push(collider);

      this.slotAnchors.set(slot, {
        slot,
        localPos: new THREE.Vector3(...spec.localPos),
        size: spec.size,
        insertOffset: new THREE.Vector3(...spec.insertOffset),
        guideMesh,
        guideMat,
        collider,
      });
    });
  }

  private buildMonitor() {
    const mGroup = new THREE.Group();
    mGroup.position.copy(MONITOR_POS);
    mGroup.rotation.y = -0.36;
    this.scene.add(mGroup);

    const frameMat = new THREE.MeshStandardMaterial({
      color: '#171b22',
      roughness: 0.45,
      metalness: 0.4,
    });
    const standMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      roughness: 0.3,
      metalness: 0.85,
    });

    // Base & Neck
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.016, 0.2), standMat);
    base.position.y = 0.008;
    mGroup.add(base);

    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 0.03), standMat);
    neck.position.set(0, 0.13, -0.04);
    mGroup.add(neck);

    // Monitor Bezel Housing
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.48, 0.036),
      frameMat
    );
    housing.position.set(0, 0.38, 0);
    housing.castShadow = true;
    mGroup.add(housing);

    // Live Dynamic CanvasTexture Screen
    const screenMat = new THREE.MeshBasicMaterial({
      map: this.monitorScreen.texture,
    });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.71, 0.43), screenMat);
    screen.position.set(0, 0.385, 0.0195);
    mGroup.add(screen);
  }

  private buildPartsBoxes(anisotropy: number) {
    const cardboardMat = new THREE.MeshStandardMaterial({
      color: '#a37e55',
      roughness: 0.88,
      metalness: 0.02,
    });
    const cardboardInnerMat = new THREE.MeshStandardMaterial({
      color: '#7c5d3b',
      roughness: 0.92,
      metalness: 0.02,
    });

    for (const cat of PART_CATEGORIES) {
      const cfg = BOX_LAYOUT[cat];
      const meta = CATEGORY_META[cat];
      const [w, h, d] = cfg.size;
      const wall = 0.012;

      const group = new THREE.Group();
      group.position.set(...cfg.pos);
      this.scene.add(group);

      // Floor of box
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(w, wall, d),
        cardboardInnerMat
      );
      floor.position.y = wall * 0.5;
      floor.receiveShadow = true;
      group.add(floor);

      // Front wall (+Z) with crisp Russian category label texture
      const frontTex = createBoxLabelTexture(meta.boxTitle, meta.accent, anisotropy);
      const frontMat = new THREE.MeshStandardMaterial({
        map: frontTex,
        roughness: 0.85,
        metalness: 0.02,
      });
      const frontWall = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, wall),
        frontMat
      );
      frontWall.position.set(0, h * 0.5, d * 0.5 - wall * 0.5);
      frontWall.castShadow = true;
      group.add(frontWall);

      // Back, Left, Right walls
      const backWall = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, wall),
        cardboardMat
      );
      backWall.position.set(0, h * 0.5, -d * 0.5 + wall * 0.5);
      group.add(backWall);

      const leftWall = new THREE.Mesh(
        new THREE.BoxGeometry(wall, h, d),
        cardboardMat
      );
      leftWall.position.set(-w * 0.5 + wall * 0.5, h * 0.5, 0);
      group.add(leftWall);

      const rightWall = new THREE.Mesh(
        new THREE.BoxGeometry(wall, h, d),
        cardboardMat
      );
      rightWall.position.set(w * 0.5 - wall * 0.5, h * 0.5, 0);
      group.add(rightWall);

      // Open folded cardboard flaps angled outward
      const leftFlap = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.008, d * 0.94),
        cardboardMat
      );
      leftFlap.position.set(-w * 0.5 - 0.028, h + 0.015, 0);
      leftFlap.rotation.z = 0.45;
      group.add(leftFlap);

      const rightFlap = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.008, d * 0.94),
        cardboardMat
      );
      rightFlap.position.set(w * 0.5 + 0.028, h + 0.015, 0);
      rightFlap.rotation.z = -0.45;
      group.add(rightFlap);

      // Clickable box collider (used when viewing from overview to open this box)
      const collider = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.02, h + 0.02, d + 0.02),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      collider.position.set(0, h * 0.5, 0);
      collider.userData = { interactKind: 'box', category: cat };
      group.add(collider);
      this.interactables.push(collider);

      this.boxZones.set(cat, {
        category: cat,
        pos: new THREE.Vector3(...cfg.pos),
        size: cfg.size,
        group,
        collider,
      });
    }
  }

  private initParticlePool() {
    const geo = new THREE.DodecahedronGeometry(0.012, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(geo, mat, this.maxParticles);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;

    const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < this.maxParticles; i++) {
      this.particleMesh.setMatrixAt(i, zeroMat);
      this.particleMesh.setColorAt(i, new THREE.Color(0xfbbf24));
      this.particles.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.6,
        isSmoke: false,
      });
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.particleMesh);
  }

  private spawnBurst(origin: THREE.Vector3, isSmoke = false, count = 22) {
    let spawned = 0;
    for (let i = 0; i < this.maxParticles && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.isSmoke = isSmoke;
      p.pos.copy(origin);
      p.life = 0;
      p.maxLife = isSmoke ? 1.1 + Math.random() * 0.5 : 0.38 + Math.random() * 0.3;

      if (isSmoke) {
        p.vel.set(
          (Math.random() - 0.5) * 0.25,
          0.35 + Math.random() * 0.45,
          0.15 + Math.random() * 0.25
        );
        this.particleMesh.setColorAt(i, new THREE.Color('#64748b'));
      } else {
        p.vel.set(
          (Math.random() - 0.5) * 1.6,
          0.6 + Math.random() * 1.2,
          0.35 + Math.random() * 1.1
        );
        this.particleMesh.setColorAt(
          i,
          new THREE.Color(Math.random() > 0.35 ? '#fbbf24' : '#f97316')
        );
      }
      spawned++;
    }
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  /**
   * Rebuilds all 3D hardware meshes for the current order (in messy boxes & installed in PC).
   */
  public rebuildOrderHardwareMeshes() {
    // Clean old hardware meshes & colliders
    for (const vis of this.itemVisuals.values()) {
      vis.handle.group.removeFromParent();
      const idx = this.interactables.indexOf(vis.collider);
      if (idx >= 0) this.interactables.splice(idx, 1);
    }
    this.itemVisuals.clear();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    for (const item of this.state.boxItems) {
      this.createVisualForBoxItem(item.instanceId, item.partId, maxAniso);
    }

    this.syncVisualsFromState();
  }

  private createVisualForBoxItem(
    instanceId: string,
    partId: string,
    anisotropy: number
  ) {
    if (this.itemVisuals.has(instanceId)) return;
    const part = getPartById(partId);
    const handle = buildHardwareMesh(part, anisotropy);

    // Compute clean bounding box collider for easy clicking in messy boxes
    const bbox = new THREE.Box3().setFromObject(handle.group);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    bbox.getSize(size);
    bbox.getCenter(center);

    const collider = new THREE.Mesh(
      new THREE.BoxGeometry(
        Math.max(size.x, 0.08),
        Math.max(size.y, 0.06),
        Math.max(size.z, 0.08)
      ),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    collider.position.copy(center);
    collider.userData = { interactKind: 'box_item', instanceId };
    handle.group.add(collider);
    this.interactables.push(collider);

    this.itemVisuals.set(instanceId, {
      instanceId,
      part,
      handle,
      collider,
    });
  }

  /**
   * Places every hardware mesh into its exact parent: messy box pile, technician hand, or installed PC slot.
   */
  private syncVisualsFromState() {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    // Ensure any newly spawned warehouse spare parts get 3D meshes
    for (const item of this.state.boxItems) {
      if (!this.itemVisuals.has(item.instanceId)) {
        this.createVisualForBoxItem(item.instanceId, item.partId, maxAniso);
      }
    }

    for (const item of this.state.boxItems) {
      const vis = this.itemVisuals.get(item.instanceId);
      if (!vis) continue;
      const g = vis.handle.group;

      if (item.broken) {
        g.visible = false;
        vis.collider.visible = false;
        g.removeFromParent();
        continue;
      }

      g.visible = true;

      if (item.instanceId === this.state.heldInstanceId) {
        // Held in the articulated 3D technician hand!
        this.hand.mountPoint.add(g);
        g.position.set(0, 0, 0);
        g.rotation.set(0, 0, 0);
        g.scale.setScalar(this.getHandScale(vis.part.category));
        vis.collider.userData.enabled = false;
      } else if (item.installedSlot) {
        const anchor = this.slotAnchors.get(item.installedSlot as SlotId);
        if (anchor) {
          this.caseGroup.add(g);
          g.position.copy(anchor.localPos);
          g.rotation.set(0, 0, 0);
          g.scale.setScalar(1);
          vis.collider.userData.enabled = false;
        }
      } else {
        // Messily lying inside its cardboard box!
        const zone = this.boxZones.get(item.category);
        if (zone) {
          zone.group.add(g);
          const scale = this.getBoxItemScale(item.category);
          g.scale.setScalar(scale);

          // Lay flat-ish inside the cardboard box with messy tilt
          const baseRx =
            item.category === 'motherboard' ||
            item.category === 'cpu' ||
            item.category === 'ssd'
              ? -Math.PI / 2
              : item.category === 'ram'
              ? -Math.PI / 2
              : 0;

          g.position.set(item.messPose.x, item.messPose.y, item.messPose.z);
          g.rotation.set(
            baseRx + item.messPose.rx,
            item.messPose.ry,
            item.messPose.rz
          );
          vis.collider.userData.enabled = true;
        }
      }
    }

    // Show/hide 3D technician hand
    const showHand =
      this.state.heldInstanceId !== null ||
      this.handAnim !== null ||
      this.handReachTarget !== null;
    this.hand.root.visible = showHand;

    // Update power LED & monitor screen
    this.powerButtonMat.emissive.set(
      this.state.poweredOn ? '#22c55e' : '#38bdf8'
    );
    this.powerButtonMat.emissiveIntensity = this.state.poweredOn ? 1.8 : 0.3;

    if (this.state.lastPost) {
      this.monitorScreen.renderPostResult(
        this.state.lastPost,
        this.state.order.orderNumber
      );
    } else {
      this.monitorScreen.renderStandby(this.state.order.orderNumber);
    }

    // Update RGB emissive glow on case & installed components
    const rgbIntensity = this.state.poweredOn ? 1.45 : 0.0;
    for (const m of this.caseRgbMeshes) {
      (m.material as THREE.MeshStandardMaterial).emissiveIntensity = rgbIntensity;
    }
    for (const vis of this.itemVisuals.values()) {
      const isInstalled = Boolean(
        this.state.boxItems.find((b) => b.instanceId === vis.instanceId)
          ?.installedSlot
      );
      const glow = this.state.poweredOn && isInstalled ? 1.6 : 0.0;
      for (const m of vis.handle.rgbMeshes) {
        (m.material as THREE.MeshStandardMaterial).emissiveIntensity = glow;
      }
    }
  }

  private getBoxItemScale(cat: PartCategory): number {
    switch (cat) {
      case 'motherboard':
        return 0.78;
      case 'gpu':
        return 0.85;
      case 'psu':
        return 0.82;
      case 'cooler':
        return 0.78;
      case 'ram':
        return 1.05;
      case 'cpu':
        return 1.15;
      case 'ssd':
        return 1.15;
    }
  }

  private getHandScale(cat: PartCategory): number {
    switch (cat) {
      case 'motherboard':
        return 0.62;
      case 'gpu':
        return 0.72;
      case 'psu':
        return 0.74;
      case 'cooler':
        return 0.76;
      default:
        return 1.0;
    }
  }

  // ==================== PUBLIC API FOR REACT HUD ====================

  public setGameMode(mode: 'title' | 'playing' | 'paused') {
    this.gameMode = mode;
    if (mode === 'title') {
      this.setStation('title');
      this.setAutoplay(false);
    } else if (mode === 'playing' && this.station === 'title') {
      this.setStation('case');
    }
  }

  public setMuted(muted: boolean) {
    this.audio.setMuted(muted);
  }

  public setStation(station: CameraStation) {
    this.station = station;
    this.orbitYaw = 0;
    this.orbitPitch = 0;
    this.updateCameraTargetForStation();
    this.callbacks.onStationChange(station);
  }

  public setAutoplay(enabled: boolean) {
    this.autoplayEnabled = enabled;
    this.handAnim = null;
    if (!enabled) {
      this.autoJob = { phase: 'idle', timer: 0 };
      this.handReachTarget = null;
      this.callbacks.onAutoplayStatus('');
      this.syncVisualsFromState();
    } else {
      // If user was holding something manually, put it back cleanly before autoplay takes over
      if (this.state.heldInstanceId) {
        this.state = returnHeldItemToBox(this.state);
        this.syncVisualsFromState();
        this.callbacks.onStateChange(this.state);
      }
      this.autoJob = { phase: 'idle', timer: 0.1 };
      this.callbacks.onAutoplayStatus('Планирование сборки...');
    }
  }

  public setAutoplaySpeed(speed: 1 | 2) {
    this.autoplaySpeed = speed;
  }

  public applyNewState(nextState: WorkshopState, rebuildMeshes = false) {
    this.state = nextState;
    if (rebuildMeshes) {
      this.rebuildOrderHardwareMeshes();
    } else {
      this.syncVisualsFromState();
    }
    this.callbacks.onStateChange(this.state);
  }

  public pickItemById(instanceId: string) {
    if (this.gameMode !== 'playing' || this.handAnim) return;
    const res = pickItemFromBox(this.state, instanceId);
    if (!res.ok) {
      this.emitToast('warning', res.message);
      return;
    }
    this.audio.playPickup();
    this.state = res.state;
    this.syncVisualsFromState();
    this.callbacks.onStateChange(this.state);
    this.emitToast('info', res.message);
    // Smoothly bring the player straight to the PC case to install the grabbed part!
    if (!this.autoplayEnabled && this.station.startsWith('box_')) {
      this.setStation('case');
    }
  }

  public putHeldItemBack() {
    if (!this.state.heldInstanceId || this.handAnim) return;
    this.audio.playPickup();
    this.state = returnHeldItemToBox(this.state);
    this.syncVisualsFromState();
    this.callbacks.onStateChange(this.state);
    this.emitToast('info', 'Деталь возвращена в коробку.');
  }

  public clickSlot(slot: SlotId) {
    if (this.gameMode !== 'playing' || this.handAnim) return;

    // If hand is empty & slot has an installed part -> remove it!
    if (!this.state.heldInstanceId && this.state.installed[slot]) {
      const rem = removeInstalledSlot(this.state, slot);
      if (rem.ok) {
        this.audio.playPickup();
        this.state = rem.state;
        this.syncVisualsFromState();
        this.callbacks.onStateChange(this.state);
        this.emitToast('info', rem.message);
      } else {
        this.emitToast('warning', rem.message);
      }
      return;
    }

    if (!this.state.heldInstanceId) {
      this.emitToast(
        'info',
        `Слот «${SLOT_LABELS[slot]}» пуст. Возьмите деталь из коробки.`
      );
      return;
    }

    // Play physical 3D hand insertion animation into the chosen slot!
    const anchor = this.slotAnchors.get(slot);
    if (!anchor) return;
    const slotWorld = anchor.localPos.clone().add(CASE_POS);
    const startWorld = slotWorld.clone().add(anchor.insertOffset);

    this.handWorldPos.copy(startWorld);
    this.handAnim = {
      mode: 'insert',
      elapsed: 0,
      duration: 0.28,
      startPos: startWorld,
      endPos: slotWorld,
      targetQuat: new THREE.Quaternion(),
      onDone: () => {
        const { state: nextState, result } = attemptInstallHeldPart(
          this.state,
          slot
        );
        this.state = nextState;
        this.syncVisualsFromState();
        this.callbacks.onStateChange(this.state);

        if (result.ok) {
          this.audio.playInstallClick(
            slot === 'motherboard' || slot === 'gpu' || slot === 'psu'
          );
          this.emitToast(
            result.matchesOrder ? 'success' : 'warning',
            result.message
          );
        } else if (result.breakage) {
          this.audio.playBreakCrunch();
          this.camTrauma = 0.75;
          this.spawnBurst(slotWorld, false, 26);
          this.emitToast('error', result.message);
        } else {
          this.emitToast('warning', result.message);
        }
      },
    };
  }

  public triggerPowerTest() {
    if (this.gameMode !== 'playing') return;

    // If PC is already running (e.g. non-matching build), pressing power turns it OFF so parts can be swapped
    if (this.state.poweredOn && !this.state.lastPost?.orderMatched) {
      this.state = { ...this.state, poweredOn: false, lastPost: null };
      this.audio.playInstallClick(false);
      this.syncVisualsFromState();
      this.callbacks.onStateChange(this.state);
      this.emitToast('info', 'Питание ПК выключено. Можно заменить комплектующие.');
      return;
    }

    this.setStation('monitor');
    const { state: nextState, post, completion } = runPowerTest(this.state);
    this.state = nextState;
    this.syncVisualsFromState();
    this.callbacks.onStateChange(this.state);

    if (post.criticalFailure === 'psu_overload') {
      this.audio.playBreakCrunch();
      this.camTrauma = 0.9;
      const psuPos = SLOT_SPECS.psu.localPos;
      this.spawnBurst(
        new THREE.Vector3(psuPos[0], psuPos[1], psuPos[2]).add(CASE_POS),
        true,
        28
      );
      this.spawnBurst(
        new THREE.Vector3(psuPos[0], psuPos[1], psuPos[2]).add(CASE_POS),
        false,
        18
      );
      this.emitToast('error', post.details[0]);
      return;
    }

    if (post.criticalFailure === 'overheat') {
      this.audio.playBreakCrunch();
      this.camTrauma = 0.65;
      const cpuPos = SLOT_SPECS.cpu.localPos;
      this.spawnBurst(
        new THREE.Vector3(cpuPos[0], cpuPos[1], cpuPos[2]).add(CASE_POS),
        true,
        22
      );
      this.emitToast('error', post.details[0]);
      return;
    }

    this.audio.playPostBeep(post.success);

    if (!post.success) {
      this.emitToast('warning', `${post.headline}: ${post.details[0]}`);
      return;
    }

    if (post.orderMatched && completion) {
      this.audio.playOrderComplete();
      this.emitToast('success', `Заказ #${completion.orderNumber} выполнен!`);
      this.callbacks.onOrderComplete(completion);
    } else {
      this.emitToast(
        'warning',
        'ПК включился, но сборка не совпадает с заказом. Выключите ПК и замените детали.'
      );
    }
  }

  private emitToast(kind: WorkshopToast['kind'], text: string) {
    this.callbacks.onToast({ id: this.toastCounter++, kind, text });
  }

  // ==================== CAMERA PRESETS ====================

  private updateCameraTargetForStation() {
    const isPortrait =
      this.container.clientHeight > this.container.clientWidth * 1.05;
    const zMul = isPortrait ? 1.32 : 1.0;

    if (this.station === 'title') {
      this.desiredCamPos.set(0.35, 1.05, 1.95 * zMul);
      this.desiredCamLook.set(-0.1, 0.36, -0.1);
      return;
    }
    if (this.station === 'overview') {
      this.desiredCamPos.set(-0.18, 1.08, 1.88 * zMul);
      this.desiredCamLook.set(-0.18, 0.32, -0.14);
      return;
    }
    if (this.station === 'case') {
      this.desiredCamPos.set(0.06, 0.48, 1.18 * zMul);
      this.desiredCamLook.set(0.05, 0.43, -0.06);
      return;
    }
    if (this.station === 'monitor') {
      this.desiredCamPos.set(0.65, 0.56, 1.14 * zMul);
      this.desiredCamLook.set(0.62, 0.38, -0.12);
      return;
    }
    if (this.station.startsWith('box_')) {
      const cat = this.station.slice(4) as PartCategory;
      const zone = this.boxZones.get(cat);
      if (zone) {
        const isShelf = zone.pos.y > 0.2;
        const desktopShift = isPortrait ? 0 : -0.1;
        this.desiredCamPos.set(
          zone.pos.x + desktopShift + 0.04,
          zone.pos.y + (isShelf ? 0.64 : 0.78) * (isPortrait ? 1.15 : 1),
          zone.pos.z + (isShelf ? 0.48 : 0.52) * zMul
        );
        this.desiredCamLook.set(
          zone.pos.x + desktopShift,
          zone.pos.y + 0.05,
          zone.pos.z
        );
      }
    }
  }

  // ==================== REAL-TIME 3D AUTOPLAY CHOREOGRAPHY ====================

  private tickAutoplay(dt: number) {
    if (!this.autoplayEnabled || this.gameMode !== 'playing' || this.handAnim) {
      return;
    }

    const stepDt = dt * this.autoplaySpeed;
    this.autoJob.timer -= stepDt;

    if (this.autoJob.phase === 'celebrate') {
      if (this.autoJob.timer <= 0) {
        this.autoJob = { phase: 'idle', timer: 0.25 };
      }
      return;
    }

    if (this.autoJob.timer > 0) return;

    switch (this.autoJob.phase) {
      case 'idle': {
        if (this.state.lastPost?.orderMatched) {
          this.autoJob = { phase: 'celebrate', timer: 2.0 };
          return;
        }
        // If powered on with mismatch, turn off first
        if (this.state.poweredOn) {
          this.triggerPowerTest();
          this.autoJob = { phase: 'idle', timer: 0.4 };
          return;
        }
        const action = planNextAutoplayAction(this.state);
        if (!action) return;

        if (action.type === 'remove_wrong' && action.slot) {
          this.setStation('case');
          this.callbacks.onAutoplayStatus(
            `Снимаем лишнюю деталь: ${SLOT_LABELS[action.slot]}`
          );
          this.autoJob = {
            phase: 'remove_wrong',
            timer: 0.55,
            slot: action.slot,
          };
        } else if (
          action.type === 'pick_and_install' &&
          action.boxCategory &&
          action.instanceId &&
          action.slot
        ) {
          this.setStation(`box_${action.boxCategory}`);
          const item = findBoxItem(this.state, action.instanceId);
          const part = item ? getPartById(item.partId) : null;
          this.callbacks.onAutoplayStatus(
            `Идём к коробке «${CATEGORY_META[action.boxCategory].short}»: берём ${part?.shortLabel ?? ''}`
          );
          this.autoJob = {
            phase: 'move_to_box',
            timer: 0.65,
            boxCategory: action.boxCategory,
            instanceId: action.instanceId,
            slot: action.slot,
          };
        } else if (action.type === 'power_test') {
          this.setStation('monitor');
          this.callbacks.onAutoplayStatus('Нажимаем кнопку питания и запускаем тест...');
          this.autoJob = { phase: 'move_to_power', timer: 0.65 };
        }
        break;
      }

      case 'remove_wrong': {
        if (this.autoJob.slot) {
          const rem = removeInstalledSlot(this.state, this.autoJob.slot);
          if (rem.ok) {
            this.audio.playPickup();
            this.state = returnHeldItemToBox(rem.state);
            this.syncVisualsFromState();
            this.callbacks.onStateChange(this.state);
          }
        }
        this.autoJob = { phase: 'idle', timer: 0.35 };
        break;
      }

      case 'move_to_box': {
        // Visually reach the 3D technician hand right down onto the target messy component!
        const vis = this.autoJob.instanceId
          ? this.itemVisuals.get(this.autoJob.instanceId)
          : null;
        if (vis) {
          const worldTarget = new THREE.Vector3();
          vis.handle.group.getWorldPosition(worldTarget);
          this.handReachTarget = worldTarget.clone().add(new THREE.Vector3(0, 0.08, 0.08));
          this.hand.root.visible = true;
        }
        this.autoJob.phase = 'reach_box';
        this.autoJob.timer = 0.48;
        break;
      }

      case 'reach_box': {
        // Grab the component into the 3D hand!
        this.handReachTarget = null;
        if (this.autoJob.instanceId) {
          const res = pickItemFromBox(this.state, this.autoJob.instanceId);
          if (res.ok) {
            this.audio.playPickup();
            this.state = res.state;
            this.syncVisualsFromState();
            this.callbacks.onStateChange(this.state);
          }
        }
        this.setStation('case');
        const slotName = this.autoJob.slot ? SLOT_LABELS[this.autoJob.slot] : '';
        this.callbacks.onAutoplayStatus(`Несём в корпус → ${slotName}`);
        this.autoJob.phase = 'move_to_case';
        this.autoJob.timer = 0.7;
        break;
      }

      case 'move_to_case': {
        // Align the 3D hand directly in front of the exact target slot!
        if (this.autoJob.slot) {
          const anchor = this.slotAnchors.get(this.autoJob.slot);
          if (anchor) {
            this.hoveredSlot = this.autoJob.slot;
            this.handReachTarget = anchor.localPos
              .clone()
              .add(CASE_POS)
              .add(anchor.insertOffset);
          }
        }
        this.autoJob.phase = 'align_slot';
        this.autoJob.timer = 0.45;
        break;
      }

      case 'align_slot': {
        // Physically push the component straight into the slot!
        this.handReachTarget = null;
        this.hoveredSlot = null;
        if (this.autoJob.slot) {
          this.clickSlot(this.autoJob.slot);
        }
        this.autoJob.phase = 'insert_slot';
        this.autoJob.timer = 0.45;
        break;
      }

      case 'insert_slot': {
        this.autoJob = { phase: 'idle', timer: 0.2 };
        break;
      }

      case 'move_to_power': {
        this.handReachTarget = this.powerButtonWorldPos
          .clone()
          .add(new THREE.Vector3(0, 0.06, 0.08));
        this.hand.root.visible = true;
        this.autoJob.phase = 'press_power';
        this.autoJob.timer = 0.48;
        break;
      }

      case 'press_power': {
        this.handReachTarget = null;
        this.triggerPowerTest();
        this.callbacks.onAutoplayStatus('Тест пройден! Переходим к следующему заказу...');
        this.autoJob = { phase: 'celebrate', timer: 2.2 };
        break;
      }
    }
  }

  // ==================== INPUT & RAYCASTING ====================

  private bindEvents() {
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    el.addEventListener('contextmenu', this.onContextMenu);
    el.addEventListener('webglcontextlost', this.onContextLost);
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
    if (this.state.heldInstanceId && !this.autoplayEnabled) {
      this.putHeldItemBack();
    }
  };

  private updatePointerNdc(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 || this.gameMode !== 'playing') return;
    this.isDragging = true;
    this.dragMoved = false;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
    this.lastPointerPos = { x: e.clientX, y: e.clientY };
    this.updatePointerNdc(e.clientX, e.clientY);
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.gameMode !== 'playing') return;
    this.updatePointerNdc(e.clientX, e.clientY);

    if (this.isDragging) {
      const dx = e.clientX - this.lastPointerPos.x;
      const dy = e.clientY - this.lastPointerPos.y;
      const totalDist = Math.hypot(
        e.clientX - this.pointerDownPos.x,
        e.clientY - this.pointerDownPos.y
      );
      if (totalDist > 7) {
        this.dragMoved = true;
        this.orbitYaw = THREE.MathUtils.clamp(
          this.orbitYaw - dx * 0.0035,
          -0.45,
          0.45
        );
        this.orbitPitch = THREE.MathUtils.clamp(
          this.orbitPitch + dy * 0.0028,
          -0.28,
          0.28
        );
      }
      this.lastPointerPos = { x: e.clientX, y: e.clientY };
      return;
    }

    const now = performance.now();
    if (now - this.lastHoverCheck > 45) {
      this.lastHoverCheck = now;
      this.performHoverRaycast();
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (!this.isDragging) return;
    this.isDragging = false;
    if (this.dragMoved || this.gameMode !== 'playing' || this.autoplayEnabled) {
      return;
    }

    this.updatePointerNdc(e.clientX, e.clientY);
    this.performClickRaycast();
  };

  private getFilteredHit(): THREE.Intersection | null {
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactables, false);

    for (const hit of hits) {
      const ud = hit.object.userData;
      if (ud.interactKind === 'box_item') {
        if (ud.enabled === false) continue;
        // Prioritize individual messy items when looking at a box or overview
        return hit;
      }
      if (ud.interactKind === 'power_button') {
        return hit;
      }
      if (ud.interactKind === 'slot') {
        if (this.station === 'case' || this.state.heldInstanceId) {
          return hit;
        }
        continue;
      }
      if (ud.interactKind === 'box') {
        // Only click the outer box container when NOT already inside that specific box
        if (this.station !== `box_${ud.category}`) {
          return hit;
        }
      }
    }
    return null;
  }

  private performHoverRaycast() {
    if (this.autoplayEnabled) return;
    const hit = this.getFilteredHit();
    this.hoveredSlot = null;
    this.hoveredItemId = null;

    if (!hit) {
      this.renderer.domElement.style.cursor = 'grab';
      if (this.lastHoverKey !== '') {
        this.lastHoverKey = '';
        this.callbacks.onHoverChange(null);
      }
      return;
    }

    this.renderer.domElement.style.cursor = 'pointer';
    const ud = hit.object.userData;
    let info: HoverInfo | null = null;
    let key = '';

    if (ud.interactKind === 'box_item') {
      const item = findBoxItem(this.state, ud.instanceId);
      if (item) {
        const part = getPartById(item.partId);
        this.hoveredItemId = item.instanceId;
        key = `item_${item.instanceId}`;
        info = {
          kind: 'box_item',
          title: `${part.brand} ${part.model}`,
          subtitle: `${part.specSummary} · Клик — взять в руку`,
          accent: CATEGORY_META[part.category].accent,
        };
      }
    } else if (ud.interactKind === 'slot') {
      const slot = ud.slot as SlotId;
      this.hoveredSlot = slot;
      const instId = this.state.installed[slot];
      const instItem = findBoxItem(this.state, instId);
      const instPart = instItem ? getPartById(instItem.partId) : null;
      key = `slot_${slot}_${instId ?? 'empty'}_${this.state.heldInstanceId ?? 'no'}`;
      info = {
        kind: 'slot',
        title: SLOT_LABELS[slot],
        subtitle: this.state.heldInstanceId
          ? 'Клик — установить деталь из руки'
          : instPart
          ? `Установлено: ${instPart.shortLabel} (клик — снять)`
          : 'Пустой слот',
        accent: '#38bdf8',
      };
    } else if (ud.interactKind === 'box') {
      const cat = ud.category as PartCategory;
      key = `box_${cat}`;
      info = {
        kind: 'box',
        title: `Коробка: ${CATEGORY_META[cat].label}`,
        subtitle: 'Клик — заглянуть внутрь',
        accent: CATEGORY_META[cat].accent,
      };
    } else if (ud.interactKind === 'power_button') {
      key = 'power';
      info = {
        kind: 'power_button',
        title: this.state.poweredOn ? 'Выключить ПК' : 'Кнопка питания (Тест POST)',
        subtitle: this.state.poweredOn
          ? 'Остановить питание для замены деталей'
          : 'Запустить проверку и диагностику сборки',
        accent: '#22c55e',
      };
    }

    if (key !== this.lastHoverKey) {
      this.lastHoverKey = key;
      this.callbacks.onHoverChange(info);
    }
  }

  private performClickRaycast() {
    const hit = this.getFilteredHit();
    if (!hit) return;
    const ud = hit.object.userData;

    if (ud.interactKind === 'box_item') {
      this.pickItemById(ud.instanceId);
    } else if (ud.interactKind === 'box') {
      this.setStation(`box_${ud.category as PartCategory}`);
    } else if (ud.interactKind === 'slot') {
      this.clickSlot(ud.slot as SlotId);
    } else if (ud.interactKind === 'power_button') {
      this.triggerPowerTest();
    }
  }

  // ==================== ANIMATION LOOP ====================

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    // Use generous dt cap on software WebGL so real-time autoplay choreography runs at true wall speed
    const maxDt = this.isSoftwareGl ? 0.25 : 0.05;
    const dt = Math.min((now - this.lastFrameTime) / 1000, maxDt);
    this.lastFrameTime = now;

    if (this.gameMode !== 'paused') {
      this.updateSimulation(dt);
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateSimulation(dt: number) {
    // 1. Live title camera tour
    if (this.gameMode === 'title') {
      this.titleOrbitAngle += dt * 0.22;
      const r = 1.95;
      this.desiredCamPos.set(
        Math.sin(this.titleOrbitAngle) * 0.65 - 0.1,
        0.96 + Math.sin(this.titleOrbitAngle * 0.7) * 0.1,
        r * 0.92 + Math.cos(this.titleOrbitAngle) * 0.2
      );
      this.desiredCamLook.set(-0.15, 0.34, -0.1);
    }

    // 2. Smoothly damp camera + apply manual orbit offset + breakage shake
    const camLambda = 6.5;
    _vecA.copy(this.desiredCamPos);
    if (this.gameMode === 'playing') {
      // Apply gentle orbit around desiredCamLook
      _vecB.copy(this.desiredCamPos).sub(this.desiredCamLook);
      const dist = _vecB.length();
      const baseYaw = Math.atan2(_vecB.x, _vecB.z);
      const basePitch = Math.asin(THREE.MathUtils.clamp(_vecB.y / Math.max(dist, 0.01), -0.95, 0.95));
      const yAngle = baseYaw + this.orbitYaw;
      const pAngle = THREE.MathUtils.clamp(basePitch + this.orbitPitch, 0.06, 1.38);
      _vecA.set(
        this.desiredCamLook.x + dist * Math.cos(pAngle) * Math.sin(yAngle),
        this.desiredCamLook.y + dist * Math.sin(pAngle),
        this.desiredCamLook.z + dist * Math.cos(pAngle) * Math.cos(yAngle)
      );
    }

    this.camPos.x = THREE.MathUtils.damp(this.camPos.x, _vecA.x, camLambda, dt);
    this.camPos.y = THREE.MathUtils.damp(this.camPos.y, _vecA.y, camLambda, dt);
    this.camPos.z = THREE.MathUtils.damp(this.camPos.z, _vecA.z, camLambda, dt);

    this.camLook.x = THREE.MathUtils.damp(this.camLook.x, this.desiredCamLook.x, camLambda, dt);
    this.camLook.y = THREE.MathUtils.damp(this.camLook.y, this.desiredCamLook.y, camLambda, dt);
    this.camLook.z = THREE.MathUtils.damp(this.camLook.z, this.desiredCamLook.z, camLambda, dt);

    this.camera.position.copy(this.camPos);
    if (this.camTrauma > 0.001) {
      const shake = this.camTrauma * this.camTrauma * 0.05;
      this.camera.position.x += (Math.random() - 0.5) * shake;
      this.camera.position.y += (Math.random() - 0.5) * shake;
      this.camTrauma = Math.max(0, this.camTrauma - dt * 2.2);
    }
    this.camera.lookAt(this.camLook);

    // 3. Autoplay state machine
    this.tickAutoplay(dt);

    // 4. Update 3D Technician Hand position & insertion animation
    this.updateTechnicianHand(dt);

    // 5. Update slot alignment guide visibility & hover highlights
    this.updateSlotGuides();

    // 6. Spin fans smoothly when PC is powered on!
    if (this.state.poweredOn) {
      const spin = dt * 16.0;
      for (const f of this.caseFans) {
        f.rotation.y += spin;
      }
      for (const vis of this.itemVisuals.values()) {
        const isInstalled = Boolean(
          this.state.boxItems.find((b) => b.instanceId === vis.instanceId)
            ?.installedSlot
        );
        if (isInstalled) {
          for (const f of vis.handle.fans) {
            f.rotation.y += spin * 1.15;
          }
        }
      }
    }

    // 7. Update pooled spark & smoke particles
    this.updateParticles(dt);
  }

  private updateTechnicianHand(dt: number) {
    if (!this.hand.root.visible) return;

    if (this.handAnim) {
      this.handAnim.elapsed += dt;
      const t = Math.min(1, this.handAnim.elapsed / this.handAnim.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.handWorldPos.lerpVectors(
        this.handAnim.startPos,
        this.handAnim.endPos,
        ease
      );
      this.hand.root.position.copy(this.handWorldPos);
      this.hand.root.quaternion.slerp(this.handAnim.targetQuat, 0.25);

      if (t >= 1) {
        const done = this.handAnim.onDone;
        this.handAnim = null;
        done();
      }
      return;
    }

    if (this.handReachTarget) {
      this.handTargetPos.copy(this.handReachTarget);
      _quatA.identity();
    } else if (this.hoveredSlot && this.state.heldInstanceId) {
      // Hovering over a PC slot -> bring the 3D hand right in front of that exact slot!
      const anchor = this.slotAnchors.get(this.hoveredSlot);
      if (anchor) {
        this.handTargetPos
          .copy(anchor.localPos)
          .add(CASE_POS)
          .add(anchor.insertOffset);
        _quatA.identity();
      }
    } else {
      // Carry component comfortably in the right foreground with both gloved hand and part clearly framed
      _vecC.set(0.22, -0.09, -0.72).applyQuaternion(this.camera.quaternion);
      this.handTargetPos.copy(this.camera.position).add(_vecC);
      _quatA.copy(this.camera.quaternion);
      _quatB.setFromEuler(_euler.set(0.14, -0.32, 0.06));
      _quatA.multiply(_quatB);
    }

    const handLambda = 11.0;
    this.handWorldPos.x = THREE.MathUtils.damp(
      this.handWorldPos.x,
      this.handTargetPos.x,
      handLambda,
      dt
    );
    this.handWorldPos.y = THREE.MathUtils.damp(
      this.handWorldPos.y,
      this.handTargetPos.y,
      handLambda,
      dt
    );
    this.handWorldPos.z = THREE.MathUtils.damp(
      this.handWorldPos.z,
      this.handTargetPos.z,
      handLambda,
      dt
    );
    this.hand.root.position.copy(this.handWorldPos);
    this.hand.root.quaternion.slerp(_quatA, 1 - Math.exp(-10 * dt));
  }

  private updateSlotGuides() {
    const heldItem = findBoxItem(this.state, this.state.heldInstanceId);
    const heldPart = heldItem ? getPartById(heldItem.partId) : null;

    for (const [slot, anchor] of this.slotAnchors) {
      const occupied = this.state.installed[slot] !== null;
      const isHovered = this.hoveredSlot === slot;

      if (!heldPart) {
        anchor.guideMesh.visible = isHovered && occupied;
        anchor.guideMat.color.set('#f59e0b');
        anchor.guideMat.opacity = 0.22;
        continue;
      }

      const expectedCat = slot === 'ram1' || slot === 'ram2' ? 'ram' : slot;
      const matchesCat = heldPart.category === expectedCat;

      if (occupied) {
        anchor.guideMesh.visible = isHovered;
        anchor.guideMat.color.set('#ef4444');
        anchor.guideMat.opacity = 0.25;
      } else if (matchesCat) {
        anchor.guideMesh.visible = true;
        anchor.guideMat.color.set(isHovered ? '#34d399' : '#38bdf8');
        anchor.guideMat.opacity = isHovered ? 0.42 : 0.2;
      } else {
        // Show subtle warning outline on wrong slots if directly hovered
        anchor.guideMesh.visible = isHovered;
        anchor.guideMat.color.set('#f97316');
        anchor.guideMat.opacity = 0.28;
      }
    }

    // Subtle lift on hovered messy item inside a box
    for (const item of this.state.boxItems) {
      if (item.broken || item.installedSlot || item.instanceId === this.state.heldInstanceId) {
        continue;
      }
      const vis = this.itemVisuals.get(item.instanceId);
      if (!vis) continue;
      const targetY =
        item.messPose.y + (this.hoveredItemId === item.instanceId ? 0.035 : 0);
      vis.handle.group.position.y = THREE.MathUtils.lerp(
        vis.handle.group.position.y,
        targetY,
        0.22
      );
    }
  }

  private updateParticles(dt: number) {
    let anyActive = false;
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyActive = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      if (!p.isSmoke) {
        p.vel.y -= 4.8 * dt;
      }
      p.pos.addScaledVector(p.vel, dt);
      const frac = 1 - p.life / p.maxLife;
      const s = p.isSmoke ? (1.2 + (1 - frac) * 2.8) * frac : frac * 0.9;
      _scale.set(s, s, s);
      _quatA.identity();
      _mat4.compose(p.pos, _quatA, _scale);
      this.particleMesh.setMatrixAt(i, _mat4);
    }
    if (anyActive) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private handleResize() {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 200);
    const height = Math.max(this.container.clientHeight, 200);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.updateCameraTargetForStation();
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    el.removeEventListener('contextmenu', this.onContextMenu);
    el.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.dispose();
    if (el.parentElement) {
      el.parentElement.removeChild(el);
    }
  }
}
