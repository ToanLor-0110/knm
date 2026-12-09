import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Cpu, Minus, Plus, RotateCcw, Sun, Sunrise, Sunset, Wrench } from 'lucide-react';
import {
  WASTE_SAMPLES,
  type BinCategory,
  type PreSortKind,
  type WasteSampleItem,
} from '../data/projectData';
import { useTheme } from '../context/ThemeContext';
import {
  BIN_IDS,
  LID_JAM_ANGLE,
  LID_OPEN_ANGLE,
  LIQUID_DOOR_OPEN_ANGLE,
  MANUAL_BUTTON_Z,
  REAR_BAY_SPECS,
  REAR_COLLECTION_DOOR_OPEN_ANGLE,
  SERVICE_DOOR_OPEN_ANGLE,
  buildSmartBinCabinet,
  buildTrashSampleMesh,
  disposeObject3D,
  type AiFaultType,
  type AiHealth,
  type BinId,
  type RearRepairModuleKind,
  type SmartBinRig,
} from './three/smartBinMeshes';

export interface DropEvent {
  seq: number;
  sampleId: string;
  target: BinCategory;
}

export interface PreSortEvent {
  seq: number;
  sampleId: string;
  kind: PreSortKind;
}

interface SmartBin3DStageProps {
  mode: 'user' | 'collector';
  selectedItem: WasteSampleItem;
  isScanning: boolean;
  preSortPhase?: PreSortKind | null;
  preSortEvent?: PreSortEvent | null;
  activeCategory: BinCategory | null;
  qrCountdown: number;
  qrClaimed: boolean;
  scanId: string;
  dropEvent: DropEvent | null;
  fillLevels: Record<BinId, number>;
  collectorUnlocked: boolean;
  aiHealth: AiHealth;
  faultType: AiFaultType | null;
  repairStep: number;
  manualMode: boolean;
  awaitingManual: boolean;
  decisionSource: 'ai' | 'manual';
  manualBinName: string;
  manualOpenLid: BinId | null;
  jammedLid: BinId | null;
  rearBayOpen: boolean;
  onToggleRearBay: () => void;
  onTriggerSample: (sample: WasteSampleItem) => void;
  onManualLidAction: (bin: BinId) => void;
  onToggleManualMode: () => void;
  onRepairAi: () => void;
}

interface SampleSlot {
  sample: WasteSampleItem;
  mesh: THREE.Group;
  padMesh: THREE.Mesh;
  padMat: THREE.MeshBasicMaterial;
  homePos: THREE.Vector3;
}

interface FlightAnimation {
  sampleId: string;
  kind: 'drop' | 'reject';
  startPos: THREE.Vector3;
  startScale: number;
  targetPos: THREE.Vector3;
  progress: number;
}

interface PreSortAnimation {
  sampleId: string;
  kind: PreSortKind;
  startPos: THREE.Vector3;
  startScale: number;
  progress: number;
  durationSec: number;
  irFlashed: boolean;
}

function resetSampleSubparts(mesh: THREE.Group) {
  const liq = mesh.getObjectByName('milk-tea-liquid');
  if (liq) {
    liq.visible = true;
    liq.scale.set(1, 1, 1);
  }
  const straw = mesh.getObjectByName('milk-tea-straw');
  if (straw) {
    straw.visible = true;
    straw.position.set(0.01, 0.138, 0);
    straw.rotation.set(0, 0, -0.14);
    straw.scale.set(1, 1, 1);
  }
  const foodLid = mesh.getObjectByName('food-box-lid');
  if (foodLid) {
    foodLid.rotation.set(-0.24, 0, 0);
  }
  const leftover = mesh.getObjectByName('food-leftover');
  if (leftover) {
    leftover.visible = true;
    leftover.scale.set(1, 1, 1);
  }
}

type CameraPreset = 'default' | 'front' | 'left' | 'oled' | 'back' | 'top';
type StageFault = null | 'context-lost' | 'render-error';
type HoverTarget =
  | null
  | { kind: 'sample'; sample: WasteSampleItem }
  | { kind: 'button'; bin: BinId }
  | { kind: 'lid'; bin: BinId }
  | { kind: 'hatch' }
  | { kind: 'repair' }
  | { kind: 'camera' }
  | { kind: 'liquid-door' }
  | { kind: 'rear-bin-door' }
  | { kind: 'rear-door' }
  | { kind: 'rear-module'; module: RearRepairModuleKind };

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number]; label: string }
> = {
  default: { pos: [-1.52, 1.52, 3.16], target: [-0.02, 0.78, -0.02], label: 'Góc chuẩn' },
  front: { pos: [-0.02, 1.06, 3.38], target: [-0.02, 0.8, -0.16], label: 'Chính diện' },
  left: { pos: [-2.42, 1.24, 1.62], target: [-0.56, 0.72, -0.26], label: 'Khay nước & Cảm biến' },
  oled: { pos: [0.855, 1.52, 0.36], target: [0.855, 0.94, -0.32], label: 'Màn hình QR / NFC' },
  back: { pos: [-1.05, 1.32, -3.55], target: [-0.02, 0.86, -0.34], label: 'Mặt sau (3 túi & Mạch)' },
  top: { pos: [0.58, 2.38, 2.52], target: [-0.02, 0.88, -0.22], label: 'Góc trên 45°' },
};

const BIN_Z_OFFSET = -0.34;
const MIN_DISTANCE = 0.78;
const MAX_DISTANCE = 7.4;
const REFERENCE_ASPECT = 1.6;

function formatSolarTime(hours: number): string {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Procedural tiled campus/workshop courtyard floor texture for realistic sunlight shadow projection. */
function createCourtyardFloorTexture(isDark: boolean, sunlit: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const base = isDark ? (sunlit ? '#1c2622' : '#141e19') : sunlit ? '#e5e8e2' : '#dce3de';
    const alt = isDark ? (sunlit ? '#212d28' : '#17221d') : sunlit ? '#dde2db' : '#d5ddd8';
    const grout = isDark ? '#0e1512' : '#c2cbc5';

    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);

    const tile = 128;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? base : alt;
        ctx.fillRect(c * tile + 2, r * tile + 2, tile - 4, tile - 4);
      }
    }

    // Subtle terrazzo / concrete micro-grain
    for (let i = 0; i < 900; i++) {
      const gx = (i * 197) % 512;
      const gy = (i * 353) % 512;
      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.024)' : 'rgba(15,23,42,0.025)';
      ctx.fillRect(gx, gy, 2, 2);
    }

    // Soft grout seams
    ctx.strokeStyle = grout;
    ctx.lineWidth = 3;
    for (let i = 0; i <= 4; i++) {
      const p = i * tile;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(512, p);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 9);
  tex.anisotropy = 8;
  return tex;
}

/** Soft radial glow texture for the visible 3D solar orb in sunlight simulation mode. */
function createSunGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
    grad.addColorStop(0, 'rgba(255, 253, 240, 1)');
    grad.addColorStop(0.24, 'rgba(255, 232, 165, 0.88)');
    grad.addColorStop(0.55, 'rgba(255, 190, 92, 0.28)');
    grad.addColorStop(1, 'rgba(255, 170, 60, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function SmartBin3DStage({
  mode,
  selectedItem,
  isScanning,
  preSortPhase = null,
  preSortEvent = null,
  activeCategory,
  qrCountdown,
  qrClaimed,
  scanId,
  dropEvent,
  fillLevels,
  collectorUnlocked,
  aiHealth,
  faultType,
  repairStep,
  manualMode,
  awaitingManual,
  decisionSource,
  manualBinName,
  manualOpenLid,
  jammedLid,
  rearBayOpen,
  onToggleRearBay,
  onTriggerSample,
  onManualLidAction,
  onToggleManualMode,
  onRepairAi,
}: SmartBin3DStageProps) {
  const { theme } = useTheme();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [stageFault, setStageFault] = useState<StageFault>(null);
  const [rebuildKey, setRebuildKey] = useState(0);

  // Interactive Sunlight & Shadow simulation state (enabled by default for rich outdoor realism)
  const [sunEnabled, setSunEnabled] = useState(true);
  const [sunHour, setSunHour] = useState(9.5); // 09:30 crisp morning sun casting diagonal shadow
  const [sunAzimuth, setSunAzimuth] = useState(48); // Front-right solar angle

  // Interactive local inspection doors (left liquid drain canister door + 3 rear bag collection doors)
  const [liquidDoorOpen, setLiquidDoorOpen] = useState(false);
  const [rearCollectionOpen, setRearCollectionOpen] = useState(false);

  const hoverTargetRef = useRef<HoverTarget>(null);
  const irDropFlashRef = useRef<{ bin: BinId; until: number } | null>(null);

  const stateRef = useRef({
    mode,
    selectedItem,
    isScanning,
    preSortPhase,
    activeCategory,
    fillLevels,
    collectorUnlocked,
    aiHealth,
    faultType,
    repairStep,
    manualMode,
    awaitingManual,
    manualOpenLid,
    jammedLid,
    rearBayOpen,
    liquidDoorOpen,
    rearCollectionOpen,
    onToggleRearBay,
    onTriggerSample,
    onManualLidAction,
    onToggleManualMode,
    onRepairAi,
  });
  stateRef.current = {
    mode,
    selectedItem,
    isScanning,
    preSortPhase,
    activeCategory,
    fillLevels,
    collectorUnlocked,
    aiHealth,
    faultType,
    repairStep,
    manualMode,
    awaitingManual,
    manualOpenLid,
    jammedLid,
    rearBayOpen,
    liquidDoorOpen,
    rearCollectionOpen,
    onToggleRearBay,
    onTriggerSample,
    onManualLidAction,
    onToggleManualMode,
    onRepairAi,
  };

  const sceneRefs = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    hemiLight: THREE.HemisphereLight;
    keyLight: THREE.DirectionalLight;
    fillLight: THREE.DirectionalLight;
    rimLight: THREE.DirectionalLight;
    sunOrb: THREE.Sprite;
    floorMat: THREE.MeshStandardMaterial;
    floorTex: THREE.CanvasTexture;
    trayMat: THREE.MeshStandardMaterial;
    binRig: SmartBinRig;
    slots: SampleSlot[];
    activeFlight: FlightAnimation | null;
    activePreSort: PreSortAnimation | null;
    flyingStraw: THREE.Group;
    liquidStreamGroup: THREE.Group;
    foodDumpParticles: THREE.Group;
    draggingId: string | null;
  } | null>(null);

  const applyCameraPreset = useCallback((presetKey: CameraPreset) => {
    const ctx = sceneRefs.current;
    if (!ctx) return;
    const preset = CAMERA_PRESETS[presetKey];
    const target = new THREE.Vector3(...preset.target);
    const offset = new THREE.Vector3(...preset.pos).sub(target);
    if (presetKey !== 'oled') {
      offset.multiplyScalar(Math.max(1, REFERENCE_ASPECT / ctx.camera.aspect));
    }
    offset.clampLength(MIN_DISTANCE, MAX_DISTANCE);
    ctx.camera.position.copy(target).add(offset);
    ctx.controls.target.copy(target);
    ctx.controls.update();

    if (presetKey === 'left') {
      setLiquidDoorOpen(true);
      setRearCollectionOpen(false);
    } else if (presetKey === 'back') {
      setLiquidDoorOpen(false);
      setRearCollectionOpen(true);
    } else {
      setLiquidDoorOpen(false);
      setRearCollectionOpen(false);
    }
  }, []);

  const zoomBy = useCallback((factor: number) => {
    const ctx = sceneRefs.current;
    if (!ctx) return;
    const offset = ctx.camera.position.clone().sub(ctx.controls.target);
    offset.setLength(THREE.MathUtils.clamp(offset.length() * factor, MIN_DISTANCE, MAX_DISTANCE));
    ctx.camera.position.copy(ctx.controls.target).add(offset);
    ctx.controls.update();
  }, []);

  const rebuildStage = useCallback(() => {
    setStageFault(null);
    setRebuildKey((k) => k + 1);
  }, []);

  const handleRearBayToolbarToggle = useCallback(() => {
    const opening = !rearBayOpen;
    onToggleRearBay();
    const ctx = sceneRefs.current;
    // Automatically swing camera to the rear electronics view when opening from the front
    if (opening && ctx && ctx.camera.position.z > -0.45) {
      applyCameraPreset('back');
    }
  }, [rearBayOpen, onToggleRearBay, applyCameraPreset]);

  // Initialize Three.js WebGL stage
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    let disposed = false;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const isInitialDark = document.documentElement.dataset.theme === 'dark';
    const initialBg = isInitialDark ? '#0e1915' : '#dfeae7';
    scene.background = new THREE.Color(initialBg);
    scene.fog = new THREE.Fog(initialBg, 7.5, 16.5);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    roomEnv.dispose();
    scene.environment = envRenderTarget.texture;
    scene.environmentIntensity = isInitialDark ? 0.5 : 0.72;

    const width = Math.max(container.clientWidth, 280);
    const height = Math.max(container.clientHeight, 280);
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.05, 34);
    renderer.setSize(width, height, false);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = MIN_DISTANCE;
    controls.maxDistance = MAX_DISTANCE;
    controls.maxPolarAngle = Math.PI / 2 - 0.035;
    controls.enableZoom = false;
    controls.enablePan = false;

    // Dynamic lighting rig (supports both real-time Sunlight + Shadows and neutral Studio mode)
    const hemiLight = new THREE.HemisphereLight('#d8ecff', '#5c665f', 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff6e5', 2.2);
    keyLight.position.set(4.5, 5.2, 3.8);
    keyLight.target.position.set(0, 0.65, BIN_Z_OFFSET);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 0.8;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.camera.left = -4.2;
    keyLight.shadow.camera.right = 4.2;
    keyLight.shadow.camera.top = 4.2;
    keyLight.shadow.camera.bottom = -4.2;
    keyLight.shadow.bias = -0.00035;
    keyLight.shadow.normalBias = 0.016;
    scene.add(keyLight);
    scene.add(keyLight.target);

    const fillLight = new THREE.DirectionalLight('#bae6fd', 0.35);
    fillLight.position.set(-3.2, 2.2, -1.6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#ffffff', 0.3);
    rimLight.position.set(0.4, 2.8, -3.2);
    scene.add(rimLight);

    // Visible glowing solar orb in the sky when Sunlight simulation is enabled
    const sunOrbMat = new THREE.SpriteMaterial({
      map: createSunGlowTexture(),
      color: '#fff4d2',
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sunOrb = new THREE.Sprite(sunOrbMat);
    sunOrb.scale.set(1.6, 1.6, 1);
    scene.add(sunOrb);

    // Tiled campus/workshop courtyard floor for crisp, legible sunlight shadow projection
    const floorTex = createCourtyardFloorTexture(isInitialDark, true);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.86,
      metalness: 0.04,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(7.8, 72), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const trayMat = new THREE.MeshStandardMaterial({
      color: isInitialDark ? '#1a2822' : '#f6f8f6',
      roughness: 0.58,
      metalness: 0.08,
    });
    const tray = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.036, 0.64), trayMat);
    tray.position.set(0, 0.018, 0.72);
    tray.receiveShadow = true;
    tray.castShadow = true;
    scene.add(tray);

    const binRig = buildSmartBinCabinet();
    binRig.root.position.set(0, 0, BIN_Z_OFFSET);
    scene.add(binRig.root);

    if (document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!disposed) {
          binRig.redrawLabels();
        }
      });
    }

    // 10 interactive waste samples arranged cleanly in a 5x2 grid on the front tray
    const slots: SampleSlot[] = [];
    const cols = [-0.76, -0.38, 0, 0.38, 0.76];
    const rows = [0.54, 0.8];

    WASTE_SAMPLES.forEach((sample, idx) => {
      const x = cols[idx % 5];
      const z = rows[Math.floor(idx / 5)];
      const homePos = new THREE.Vector3(x, 0.036, z);

      const padMat = new THREE.MeshBasicMaterial({
        color:
          sample.category === 'organic'
            ? '#22954e'
            : sample.category === 'recycle'
              ? '#126bd6'
              : sample.category === 'residual'
                ? '#5c6167'
                : sample.rejectTone === 'warning'
                  ? '#f59e0b'
                  : '#ef4444',
        transparent: true,
        opacity: 0.34,
      });
      const padMesh = new THREE.Mesh(new THREE.RingGeometry(0.082, 0.104, 28), padMat);
      padMesh.rotation.x = -Math.PI / 2;
      padMesh.position.set(x, 0.038, z);
      scene.add(padMesh);

      const sampleMesh = buildTrashSampleMesh(sample);
      sampleMesh.position.copy(homePos);
      scene.add(sampleMesh);

      slots.push({ sample, mesh: sampleMesh, padMesh, padMat, homePos });
    });

    const scanWorldFocus = binRig.scanFocusPoint.clone().add(new THREE.Vector3(0, 0, BIN_Z_OFFSET));
    const worldLiquidGrate = binRig.liquidGrateTarget.clone().add(new THREE.Vector3(0, 0.02, BIN_Z_OFFSET + 0.02));
    const worldStrawChute = binRig.strawChuteTarget.clone().add(new THREE.Vector3(0, 0, BIN_Z_OFFSET));
    const worldOrganicHover = binRig.binDropTargets.organic.clone().add(new THREE.Vector3(0, 0.5, BIN_Z_OFFSET + 0.02));

    // Reusable 3D effect proxies for pre-sort animations (cleanly disposed on unmount)
    const flyingStraw = new THREE.Group();
    flyingStraw.visible = false;
    const fStrawShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0048, 0.0048, 0.19, 12),
      new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.36 })
    );
    fStrawShaft.position.y = -0.028;
    flyingStraw.add(fStrawShaft);
    const fStrawBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0051, 0.0051, 0.018, 12),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45 })
    );
    fStrawBand.position.y = 0.042;
    flyingStraw.add(fStrawBand);
    scene.add(flyingStraw);

    const liquidStreamGroup = new THREE.Group();
    liquidStreamGroup.visible = false;
    const teaStreamMat = new THREE.MeshStandardMaterial({
      color: '#c6905c',
      transparent: true,
      opacity: 0.85,
      roughness: 0.2,
    });
    const streamCore = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0085, 0.145, 10), teaStreamMat);
    streamCore.position.y = -0.072;
    liquidStreamGroup.add(streamCore);
    for (let d = 0; d < 3; d++) {
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 8, 8), teaStreamMat);
      drop.position.set((d - 1) * 0.012, -0.04 - d * 0.04, (d % 2) * 0.008);
      liquidStreamGroup.add(drop);
    }
    scene.add(liquidStreamGroup);

    const foodDumpParticles = new THREE.Group();
    foodDumpParticles.visible = false;
    const pRiceMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.72 });
    const pMeatMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.5 });
    const pVegMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.55 });
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(
        new THREE.DodecahedronGeometry(i % 3 === 1 ? 0.012 : 0.009, 0),
        i % 3 === 0 ? pRiceMat : i % 3 === 1 ? pMeatMat : pVegMat
      );
      foodDumpParticles.add(m);
    }
    scene.add(foodDumpParticles);

    const trayCenter = new THREE.Vector3(0, 0.06, 0.72);
    const dragVec = scanWorldFocus.clone().sub(trayCenter);
    const dragSlopeNormal = new THREE.Vector3(0, -dragVec.z, dragVec.y).normalize();

    const manualButtonMeshes = BIN_IDS.map((id) => binRig.manualButtons[id].mesh);
    const serviceDoorTargets = binRig.serviceDoorPivot.children;

    sceneRefs.current = {
      scene,
      camera,
      controls,
      hemiLight,
      keyLight,
      fillLight,
      rimLight,
      sunOrb,
      floorMat,
      floorTex,
      trayMat,
      binRig,
      slots,
      activeFlight: null,
      activePreSort: null,
      flyingStraw,
      liquidStreamGroup,
      foodDumpParticles,
      draggingId: null,
    };
    applyCameraPreset('default');

    // Raycasting & pointer interactions (front tray, lids, concealed header hatch, rear electronics door & PCBs)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const dragPlane = new THREE.Plane();
    const planeIntersect = new THREE.Vector3();
    let pointerDownClient = { x: 0, y: 0 };
    let isDraggingNow = false;
    let activeDragSlot: SampleSlot | null = null;

    const setRay = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
    };

    const pickInteractiveTarget = (): HoverTarget => {
      const cur = stateRef.current;

      // Left liquid drain canister door, 3 rear collection doors & elevated rear electronics hatch are clickable in all modes
      const liqDoorHits = raycaster.intersectObjects(binRig.liquidDoorHitMeshes, false);
      if (liqDoorHits.length) {
        return { kind: 'liquid-door' };
      }
      const rearColHits = raycaster.intersectObjects(binRig.rearCollectionDoorHitMeshes, false);
      if (rearColHits.length) {
        return { kind: 'rear-bin-door' };
      }

      const rearDoorHits = raycaster.intersectObjects(binRig.rearBay.doorHitMeshes, false);
      if (rearDoorHits.length) {
        return { kind: 'rear-door' };
      }
      if (cur.rearBayOpen && cur.aiHealth !== 'diagnosing') {
        const rearModHits = raycaster.intersectObjects(binRig.rearBay.moduleHitMeshes, false);
        if (rearModHits.length) {
          const mod = rearModHits[0].object.userData.rearRepairModule as RearRepairModuleKind | undefined;
          if (mod) return { kind: 'rear-module', module: mod };
        }
      }

      if (cur.mode !== 'user') return null;

      const hatchOpen = cur.manualMode || cur.aiHealth !== 'online';
      const canManualAct =
        cur.aiHealth !== 'diagnosing' &&
        !cur.isScanning &&
        (cur.manualMode || cur.aiHealth === 'fault' || cur.jammedLid !== null);

      if (hatchOpen) {
        const repairHits = raycaster.intersectObject(binRig.repairButton.mesh, false);
        if (repairHits.length && cur.aiHealth !== 'diagnosing') {
          return { kind: 'repair' };
        }
        if (canManualAct) {
          const btnHits = raycaster.intersectObjects(manualButtonMeshes, false);
          if (btnHits.length) {
            return { kind: 'button', bin: btnHits[0].object.userData.manualBin as BinId };
          }
        }
      }

      const hatchHits = raycaster.intersectObjects(serviceDoorTargets, true);
      if (hatchHits.length && cur.aiHealth !== 'diagnosing') {
        return { kind: 'hatch' };
      }

      if (cur.aiHealth === 'fault') {
        const camHits = raycaster.intersectObject(binRig.cameraHitMesh, false);
        if (camHits.length) {
          return { kind: 'camera' };
        }
      }

      if (canManualAct) {
        const lidHits = raycaster.intersectObjects(binRig.lidHitMeshes, false);
        if (lidHits.length) {
          return { kind: 'lid', bin: lidHits[0].object.userData.manualLid as BinId };
        }
      }

      if (cur.aiHealth !== 'diagnosing') {
        const sampleHits = raycaster.intersectObjects(
          slots.map((s) => s.mesh),
          true
        );
        if (sampleHits.length) {
          const hitSampleId = sampleHits[0].object.userData?.sampleId as string | undefined;
          const found = hitSampleId ? slots.find((s) => s.sample.id === hitSampleId) : null;
          if (found) return { kind: 'sample', sample: found.sample };
        }
      }

      return null;
    };

    const onPointerDown = (event: PointerEvent) => {
      setRay(event.clientX, event.clientY);

      const target = pickInteractiveTarget();
      if (!target) return;

      event.stopImmediatePropagation();

      if (target.kind === 'liquid-door') {
        setLiquidDoorOpen((v) => !v);
        return;
      }
      if (target.kind === 'rear-bin-door') {
        setRearCollectionOpen((v) => !v);
        return;
      }
      if (target.kind === 'rear-door') {
        stateRef.current.onToggleRearBay();
        return;
      }
      if (target.kind === 'rear-module' || target.kind === 'repair' || target.kind === 'camera') {
        stateRef.current.onRepairAi();
        return;
      }
      if (target.kind === 'hatch') {
        stateRef.current.onToggleManualMode();
        return;
      }
      if (target.kind === 'button' || target.kind === 'lid') {
        stateRef.current.onManualLidAction(target.bin);
        return;
      }

      const slot = slots.find((s) => s.sample.id === target.sample.id);
      if (!slot) return;

      activeDragSlot = slot;
      isDraggingNow = true;
      pointerDownClient = { x: event.clientX, y: event.clientY };

      if (sceneRefs.current) {
        sceneRefs.current.draggingId = slot.sample.id;
        if (sceneRefs.current.activeFlight?.sampleId === slot.sample.id) {
          sceneRefs.current.activeFlight = null;
        }
        if (sceneRefs.current.activePreSort?.sampleId === slot.sample.id) {
          sceneRefs.current.activePreSort = null;
          sceneRefs.current.flyingStraw.visible = false;
          sceneRefs.current.liquidStreamGroup.visible = false;
          sceneRefs.current.foodDumpParticles.visible = false;
          resetSampleSubparts(slot.mesh);
        }
      }

      hoverTargetRef.current = { kind: 'sample', sample: slot.sample };
      renderer.domElement.style.cursor = 'grabbing';

      const camForward = new THREE.Vector3();
      camera.getWorldDirection(camForward);
      const useCameraPlane = Math.abs(camForward.z) < 0.25;
      dragPlane.setFromNormalAndCoplanarPoint(
        useCameraPlane ? camForward.clone().negate() : dragSlopeNormal,
        scanWorldFocus
      );

      renderer.domElement.setPointerCapture(event.pointerId);
    };

    const onPointerMove = (event: PointerEvent) => {
      setRay(event.clientX, event.clientY);
      if (isDraggingNow && activeDragSlot) {
        if (raycaster.ray.intersectPlane(dragPlane, planeIntersect)) {
          activeDragSlot.mesh.position.set(
            THREE.MathUtils.clamp(planeIntersect.x, -1.05, 1.05),
            THREE.MathUtils.clamp(planeIntersect.y, 0.06, 2.02),
            THREE.MathUtils.clamp(planeIntersect.z, -0.3, 1.06)
          );
        }
        return;
      }

      const target = pickInteractiveTarget();
      hoverTargetRef.current = target;
      if (!target) {
        renderer.domElement.style.cursor = 'default';
      } else if (target.kind === 'sample') {
        renderer.domElement.style.cursor = 'grab';
      } else {
        renderer.domElement.style.cursor = 'pointer';
      }
    };

    const finishDrag = (event: PointerEvent) => {
      if (!isDraggingNow || !activeDragSlot) return;
      const releasedSlot = activeDragSlot;
      const moveDist = Math.hypot(event.clientX - pointerDownClient.x, event.clientY - pointerDownClient.y);
      const distToScanZone = releasedSlot.mesh.position.distanceTo(scanWorldFocus);
      const droppedOnBin = distToScanZone < 0.52 || releasedSlot.mesh.position.y > 0.72;
      const wasTap = moveDist < 10;

      isDraggingNow = false;
      activeDragSlot = null;
      renderer.domElement.style.cursor = 'default';
      if (sceneRefs.current) sceneRefs.current.draggingId = null;
      if (renderer.domElement.hasPointerCapture(event.pointerId)) {
        renderer.domElement.releasePointerCapture(event.pointerId);
      }

      if (event.type !== 'pointercancel' && (wasTap || droppedOnBin)) {
        stateRef.current.onTriggerSample(releasedSlot.sample);
      }
    };

    const onPointerLeave = () => {
      if (isDraggingNow) return;
      hoverTargetRef.current = null;
      renderer.domElement.style.cursor = 'default';
    };

    const onWheel = (event: WheelEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      const offset = camera.position.clone().sub(controls.target);
      offset.setLength(
        THREE.MathUtils.clamp(offset.length() * Math.exp(event.deltaY * 0.0015), MIN_DISTANCE, MAX_DISTANCE)
      );
      camera.position.copy(controls.target).add(offset);
    };

    let rafId = 0;
    const onContextLost = (event: Event) => {
      event.preventDefault();
      window.cancelAnimationFrame(rafId);
      setStageFault('context-lost');
    };
    const onContextRestored = () => {
      setStageFault(null);
      setRebuildKey((k) => k + 1);
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown, { capture: true });
    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('pointerup', finishDrag);
    domEl.addEventListener('pointercancel', finishDrag);
    domEl.addEventListener('pointerleave', onPointerLeave);
    domEl.addEventListener('wheel', onWheel, { passive: false });
    domEl.addEventListener('webglcontextlost', onContextLost);
    domEl.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(Math.floor(entry.contentRect.width), 280);
        const h = Math.max(Math.floor(entry.contentRect.height), 280);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    });
    resizeObserver.observe(container);

    let lastTime = performance.now();
    const tmpVec = new THREE.Vector3();

    const animateFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const tSec = now * 0.001;

      const cur = stateRef.current;
      const ctx = sceneRefs.current;
      if (!ctx) return;
      const rig = ctx.binRig;
      const hover = hoverTargetRef.current;
      const aiDown = cur.aiHealth !== 'online';
      const smoothFast = 1 - Math.exp(-12 * dt);
      const smoothMed = 1 - Math.exp(-8 * dt);
      const smoothSlow = 1 - Math.exp(-6 * dt);

      // 1. Front concealed header hatch, Left liquid module door, 3 Rear collection doors & Upper Rear electronics door
      const serviceOpen = cur.mode === 'user' && (cur.manualMode || aiDown);
      rig.serviceDoorPivot.rotation.y = THREE.MathUtils.lerp(
        rig.serviceDoorPivot.rotation.y,
        serviceOpen ? SERVICE_DOOR_OPEN_ANGLE : 0,
        smoothMed
      );

      rig.liquidDoorPivot.rotation.y = THREE.MathUtils.lerp(
        rig.liquidDoorPivot.rotation.y,
        cur.liquidDoorOpen || cur.collectorUnlocked ? LIQUID_DOOR_OPEN_ANGLE : 0,
        smoothMed
      );

      rig.rearBay.doorPivot.rotation.y = THREE.MathUtils.lerp(
        rig.rearBay.doorPivot.rotation.y,
        cur.rearBayOpen ? REAR_BAY_SPECS.doorOpenAngle : 0,
        smoothMed
      );

      // 2. Rear electronics live animations (cooling fan + board LEDs + 3-channel relay LEDs)
      const aiCoreFaulted = cur.aiHealth === 'fault' && cur.faultType !== 'servo-jam';
      const servoFaulted = cur.aiHealth === 'fault' && cur.faultType === 'servo-jam';
      const fanSpeed = cur.aiHealth === 'diagnosing' ? 22 : aiCoreFaulted ? 0 : 12;
      rig.rearBay.fanRotor.rotation.z -= dt * fanSpeed;

      const rearAiColor = aiCoreFaulted
        ? '#ef4444'
        : cur.aiHealth === 'diagnosing'
          ? '#f59e0b'
          : '#22c55e';
      rig.rearBay.aiBoardLedMat.color.set(rearAiColor);
      rig.rearBay.aiBoardLedMat.emissive.set(rearAiColor);
      rig.rearBay.aiBoardLedMat.emissiveIntensity = aiCoreFaulted
        ? 0.5 + Math.abs(Math.sin(tSec * 7)) * 1.4
        : 1.3;

      rig.rearBay.espActivityLedMat.emissiveIntensity =
        cur.isScanning || cur.aiHealth === 'diagnosing'
          ? 0.5 + Math.abs(Math.sin(tSec * 14)) * 1.4
          : 0.4 + Math.abs(Math.sin(tSec * 3.2)) * 0.8;

      const rearDoorLedHex =
        cur.aiHealth === 'fault'
          ? '#ef4444'
          : cur.aiHealth === 'diagnosing' || cur.rearBayOpen
            ? '#f59e0b'
            : '#22c55e';
      rig.rearBay.doorStatusLedMat.color.set(rearDoorLedHex);
      rig.rearBay.doorStatusLedMat.emissive.set(rearDoorLedHex);
      rig.rearBay.doorStatusLedMat.emissiveIntensity =
        cur.aiHealth === 'fault' ? 0.5 + Math.abs(Math.sin(tSec * 6)) * 1.2 : 1.0;

      rig.rearBay.breakerLedMat.emissiveIntensity =
        cur.aiHealth === 'fault' ? 0.7 + Math.abs(Math.sin(tSec * 6)) * 0.9 : 0.75;

      // 3. Lids, handles, fill gauges, service bay buttons & rear relay LEDs
      BIN_IDS.forEach((binId, idx) => {
        let targetLidAngle = 0;

        if (cur.mode === 'collector') {
          targetLidAngle = cur.collectorUnlocked ? LID_OPEN_ANGLE : 0;
        } else if (cur.aiHealth === 'diagnosing' && cur.repairStep === 2) {
          const phase = Math.max(0, Math.sin(tSec * 5.2 - idx * 1.15));
          targetLidAngle = LID_OPEN_ANGLE * 0.42 * phase;
        } else if (cur.jammedLid === binId) {
          targetLidAngle = LID_JAM_ANGLE + Math.sin(tSec * 24) * 0.022;
        } else {
          const isPreSortOrganicOpen =
            cur.mode === 'user' &&
            !cur.isScanning &&
            cur.preSortPhase === 'dump-food' &&
            binId === 'organic';
          const shouldOpen =
            !cur.isScanning &&
            (cur.activeCategory === binId || cur.manualOpenLid === binId || isPreSortOrganicOpen);
          targetLidAngle = shouldOpen ? LID_OPEN_ANGLE : 0;
        }

        const hinge = rig.hinges[binId];
        hinge.rotation.x = THREE.MathUtils.lerp(hinge.rotation.x, targetLidAngle, smoothMed);

        // 3 Individual Rear Collection Doors swing open ~79° on unlock or direct click
        rig.rearCollectionDoorPivots[binId].rotation.y = THREE.MathUtils.lerp(
          rig.rearCollectionDoorPivots[binId].rotation.y,
          cur.rearCollectionOpen || cur.collectorUnlocked ? REAR_COLLECTION_DOOR_OPEN_ANGLE : 0,
          smoothMed
        );

        // 3 Header Horizontal LED Light Bars glow dynamically per bin state
        const barMat = rig.binLedMaterials[binId];
        const isLitBin = Math.abs(targetLidAngle) > 0.1;
        let targetBarIntensity = 0.92;
        if (cur.aiHealth === 'diagnosing') {
          targetBarIntensity = 0.65 + Math.max(0, Math.sin(tSec * 7 - idx * 1.4)) * 1.5;
        } else if (cur.jammedLid === binId || (servoFaulted && !cur.jammedLid)) {
          targetBarIntensity = 0.4 + Math.abs(Math.sin(tSec * 9)) * 1.8;
        } else if (cur.isScanning) {
          targetBarIntensity = 0.85 + Math.abs(Math.sin(tSec * 10 - idx * 0.8)) * 0.95;
        } else if (isLitBin) {
          targetBarIntensity = 2.35;
        }
        barMat.emissiveIntensity = THREE.MathUtils.lerp(barMat.emissiveIntensity, targetBarIntensity, smoothFast);

        // Throat IR drop-confirmation optical beam brightens on active drop confirmation or open lid
        const irFlashActive =
          irDropFlashRef.current !== null &&
          irDropFlashRef.current.bin === binId &&
          now < irDropFlashRef.current.until;
        const irMat = rig.irBeamMaterials[binId];
        irMat.opacity = irFlashActive ? 0.98 : isLitBin ? 0.72 : 0.42;
        irMat.color.set(irFlashActive ? '#fb923c' : '#ff4d1a');

        // Rear 3-channel relay LED mirrors each lid's actuator status
        const relayLed = rig.rearBay.relayLedMats[binId];
        if (cur.jammedLid === binId || (servoFaulted && !cur.jammedLid)) {
          relayLed.color.set('#ef4444');
          relayLed.emissive.set('#ef4444');
          relayLed.emissiveIntensity = 0.6 + Math.abs(Math.sin(tSec * 8)) * 1.3;
        } else if (cur.aiHealth === 'diagnosing' && cur.repairStep === 2) {
          relayLed.color.set('#f59e0b');
          relayLed.emissive.set('#f59e0b');
          relayLed.emissiveIntensity = 1.4;
        } else if (Math.abs(targetLidAngle) > 0.1) {
          relayLed.color.set('#38bdf8');
          relayLed.emissive.set('#38bdf8');
          relayLed.emissiveIntensity = 1.6;
        } else {
          relayLed.color.set('#22c55e');
          relayLed.emissive.set('#22c55e');
          relayLed.emissiveIntensity = 0.55;
        }

        const handleMat = rig.lidHandleMaterials[binId];
        const isLidHovered = hover?.kind === 'lid' && hover.bin === binId;
        const canManuallyPull =
          cur.mode === 'user' &&
          cur.aiHealth !== 'diagnosing' &&
          (cur.manualMode || cur.aiHealth === 'fault' || cur.jammedLid === binId);
        const targetHandleEmissive = isLidHovered
          ? 0.65
          : canManuallyPull
            ? cur.awaitingManual || cur.jammedLid === binId
              ? 0.28 + Math.sin(tSec * 5) * 0.16
              : 0.14
            : 0;
        handleMat.emissiveIntensity = THREE.MathUtils.lerp(
          handleMat.emissiveIntensity,
          targetHandleEmissive,
          smoothFast
        );

        const targetFill = Math.max(0.03, cur.fillLevels[binId] / 100);
        rig.fillMeshes[binId].scale.y = THREE.MathUtils.lerp(
          rig.fillMeshes[binId].scale.y,
          targetFill,
          smoothSlow
        );

        const btn = rig.manualButtons[binId];
        const isBtnHovered = hover?.kind === 'button' && hover.bin === binId;
        const isBinManuallyActive =
          cur.mode === 'user' &&
          (cur.manualOpenLid === binId || (cur.activeCategory === binId && cur.manualMode));
        btn.material.emissiveIntensity = isBtnHovered
          ? 0.95
          : serviceOpen && cur.aiHealth !== 'diagnosing'
            ? cur.awaitingManual || cur.jammedLid === binId
              ? 0.52 + Math.sin(tSec * 6) * 0.3
              : 0.32
            : 0.08;
        btn.mesh.position.z = THREE.MathUtils.lerp(
          btn.mesh.position.z,
          MANUAL_BUTTON_Z - (isBinManuallyActive ? 0.004 : 0),
          smoothFast
        );
      });

      const isRepairHovered = hover?.kind === 'repair';
      rig.repairButton.material.color.set(
        cur.aiHealth === 'fault' ? '#ef4444' : cur.aiHealth === 'diagnosing' ? '#f59e0b' : '#10b981'
      );
      rig.repairButton.material.emissive.set(
        cur.aiHealth === 'fault' ? '#ef4444' : cur.aiHealth === 'diagnosing' ? '#f59e0b' : '#10b981'
      );
      rig.repairButton.material.emissiveIntensity = isRepairHovered
        ? 1.15
        : cur.aiHealth === 'fault'
          ? 0.65 + Math.abs(Math.sin(tSec * 6)) * 0.55
          : cur.aiHealth === 'diagnosing'
            ? 0.85
            : 0.2;
      rig.repairButton.mesh.position.z = THREE.MathUtils.lerp(
        rig.repairButton.mesh.position.z,
        MANUAL_BUTTON_Z - (cur.aiHealth === 'diagnosing' ? 0.0035 : 0),
        smoothFast
      );

      // 4. Front service bay diagnostic LEDs
      if (cur.collectorUnlocked) {
        rig.collectorLedMaterial.color.set('#22c55e');
        rig.collectorLedMaterial.emissive.set('#22c55e');
        rig.collectorLedMaterial.emissiveIntensity = 1.1;
      } else {
        rig.collectorLedMaterial.color.set('#64748b');
        rig.collectorLedMaterial.emissive.set('#334155');
        rig.collectorLedMaterial.emissiveIntensity = 0.45;
      }

      const aiLedHex = aiCoreFaulted ? '#ef4444' : cur.aiHealth === 'diagnosing' ? '#f59e0b' : '#22c55e';
      rig.aiStatusLedMaterial.color.set(aiLedHex);
      rig.aiStatusLedMaterial.emissive.set(aiLedHex);
      rig.aiStatusLedMaterial.emissiveIntensity =
        cur.aiHealth === 'online' ? 0.95 : 0.6 + Math.abs(Math.sin(tSec * (aiCoreFaulted ? 6 : 9)));

      const servoLedHex = servoFaulted
        ? '#ef4444'
        : cur.aiHealth === 'diagnosing' && cur.repairStep === 2
          ? '#f59e0b'
          : '#22c55e';
      rig.servoStatusLedMaterial.color.set(servoLedHex);
      rig.servoStatusLedMaterial.emissive.set(servoLedHex);
      rig.servoStatusLedMaterial.emissiveIntensity = servoFaulted
        ? 0.7 + Math.abs(Math.sin(tSec * 7)) * 0.9
        : 0.95;

      const pinHex =
        cur.aiHealth === 'fault'
          ? '#ef4444'
          : cur.aiHealth === 'diagnosing' || cur.manualMode
            ? '#f59e0b'
            : '#22c55e';
      rig.hatchPinLedMaterial.color.set(pinHex);
      rig.hatchPinLedMaterial.emissive.set(pinHex);
      rig.hatchPinLedMaterial.emissiveIntensity =
        cur.aiHealth === 'fault' ? 0.6 + Math.abs(Math.sin(tSec * 6)) * 1.1 : 0.85;

      // 5. Webcam LED & scan focus ring
      let ledHex = '#38bdf8';
      let ledIntensity = 0.9;
      let ringHex = '#38bdf8';
      let ringOpacity = 0.22;
      let ringScale = 1;
      if (cur.mode === 'user' && aiDown) {
        ledHex = cur.aiHealth === 'fault' ? '#ef4444' : '#f59e0b';
        ledIntensity = 0.85 + Math.abs(Math.sin(tSec * 6)) * 1.25;
        ringHex = cur.awaitingManual ? '#f59e0b' : ledHex;
        ringOpacity = cur.awaitingManual ? 0.58 : 0.25;
      } else if (cur.isScanning) {
        ledIntensity = 1.6 + Math.sin(tSec * 14) * 0.6;
        ringOpacity = 0.65 + Math.sin(tSec * 12) * 0.2;
        ringScale = 1 + Math.sin(tSec * 10) * 0.06;
      } else if (cur.preSortPhase !== null) {
        ledHex = '#f59e0b';
        ledIntensity = 1.55 + Math.sin(tSec * 8) * 0.35;
        ringHex = '#f59e0b';
        ringOpacity = 0.48;
      } else if (ctx.draggingId) {
        ringHex = '#4ade80';
        ringOpacity = 0.72;
        ringScale = 1.08 + Math.sin(tSec * 8) * 0.04;
      } else if (cur.awaitingManual) {
        ringHex = '#f59e0b';
        ringOpacity = 0.58;
      } else if (cur.activeCategory === 'reject') {
        ledHex = cur.selectedItem.rejectTone === 'warning' ? '#f59e0b' : '#ef4444';
        ledIntensity = 1.5;
        ringHex = ledHex;
        ringOpacity = 0.35;
      } else if (cur.activeCategory !== null) {
        ledHex = '#22c55e';
        ledIntensity = 1.3;
        ringHex = '#22c55e';
        ringOpacity = 0.3;
      }
      rig.ledMaterial.color.set(ledHex);
      rig.ledMaterial.emissive.set(ledHex);
      rig.ledMaterial.emissiveIntensity = ledIntensity;
      rig.scanZoneMaterial.color.set(ringHex);
      rig.scanZoneMaterial.opacity = ringOpacity;
      rig.scanZoneRing.scale.setScalar(ringScale);

      // 6. Waste samples & two-step pre-sort animations
      if (ctx.activePreSort && cur.preSortPhase === null && !ctx.activeFlight) {
        // Pre-sort interrupted before Phase 2 drop -> immediately clean up props & restore subparts
        const abortedSlot = ctx.slots.find((s) => s.sample.id === ctx.activePreSort?.sampleId);
        if (abortedSlot) resetSampleSubparts(abortedSlot.mesh);
        ctx.activePreSort = null;
        ctx.flyingStraw.visible = false;
        ctx.liquidStreamGroup.visible = false;
        ctx.foodDumpParticles.visible = false;
      }

      for (const slot of ctx.slots) {
        const isBeingDragged = ctx.draggingId === slot.sample.id;
        const isCurrentSelected = cur.selectedItem.id === slot.sample.id;
        slot.padMat.opacity = isCurrentSelected ? 0.85 : 0.28;

        if (isBeingDragged) {
          slot.mesh.rotation.y += dt * 1.4;
          continue;
        }

        const flight = ctx.activeFlight;
        if (flight && flight.sampleId === slot.sample.id) {
          flight.progress = Math.min(1, flight.progress + dt * 1.65);
          const p = flight.progress;
          const eased = 1 - Math.pow(1 - p, 2);
          tmpVec.lerpVectors(flight.startPos, flight.targetPos, eased);

          if (flight.kind === 'drop') {
            tmpVec.y += Math.sin(p * Math.PI) * 0.24;
            slot.mesh.position.copy(tmpVec);
            slot.mesh.rotation.x += dt * 4.5;
            slot.mesh.scale.setScalar(THREE.MathUtils.lerp(flight.startScale, 0.34, eased));
          } else {
            tmpVec.x += Math.sin(p * Math.PI * 5) * (1 - p) * 0.04;
            slot.mesh.position.copy(tmpVec);
            slot.mesh.rotation.set(0, 0, Math.sin(p * Math.PI * 4) * (1 - p) * 0.25);
            slot.mesh.scale.setScalar(THREE.MathUtils.lerp(flight.startScale, 1, eased));
          }

          if (p >= 1) {
            ctx.activeFlight = null;
            resetSampleSubparts(slot.mesh);
            slot.mesh.position.copy(slot.homePos);
            slot.mesh.rotation.set(0, 0, 0);
            slot.mesh.scale.setScalar(flight.kind === 'drop' ? 0.05 : 1);
          }
          continue;
        }

        const pre = ctx.activePreSort;
        if (pre && pre.sampleId === slot.sample.id && cur.preSortPhase === pre.kind) {
          pre.progress = Math.min(1, pre.progress + dt / pre.durationSec);
          const p = pre.progress;

          if (pre.kind === 'drain-liquid') {
            const hoverGratePos = worldLiquidGrate;
            const readyPos = new THREE.Vector3(-0.46, 1.02, -0.22);

            if (p < 0.24) {
              const t = 1 - Math.pow(1 - p / 0.24, 2);
              slot.mesh.position.lerpVectors(pre.startPos, hoverGratePos, t);
              slot.mesh.position.y += Math.sin((p / 0.24) * Math.PI) * 0.14;
              slot.mesh.rotation.set(0, 0, 0);
              slot.mesh.scale.setScalar(THREE.MathUtils.lerp(pre.startScale, 1.08, t));
            } else if (p < 0.84) {
              slot.mesh.position.copy(hoverGratePos);
              slot.mesh.scale.setScalar(1.08);
            } else {
              const t = (p - 0.84) / 0.16;
              slot.mesh.position.lerpVectors(hoverGratePos, readyPos, t);
              slot.mesh.scale.setScalar(1.05);
            }

            // Straw detaches & drops cleanly into the circular chute (0.22 -> 0.56)
            const cupStraw = slot.mesh.getObjectByName('milk-tea-straw');
            if (p >= 0.22 && p < 0.56) {
              if (cupStraw) cupStraw.visible = false;
              ctx.flyingStraw.visible = true;
              const ts = (p - 0.22) / 0.34;
              const strawStart = new THREE.Vector3(hoverGratePos.x + 0.01, hoverGratePos.y + 0.14, hoverGratePos.z);
              const strawApex = new THREE.Vector3(worldStrawChute.x, worldStrawChute.y + 0.26, (hoverGratePos.z + worldStrawChute.z) / 2);
              const strawHoleTop = new THREE.Vector3(worldStrawChute.x, worldStrawChute.y + 0.08, worldStrawChute.z);
              const strawHoleBot = new THREE.Vector3(worldStrawChute.x, worldStrawChute.y - 0.07, worldStrawChute.z);
              if (ts < 0.38) {
                const u = ts / 0.38;
                ctx.flyingStraw.position.lerpVectors(strawStart, strawApex, u);
                ctx.flyingStraw.rotation.set(0, 0, THREE.MathUtils.lerp(-0.14, 0, u));
              } else if (ts < 0.72) {
                const u = (ts - 0.38) / 0.34;
                ctx.flyingStraw.position.lerpVectors(strawApex, strawHoleTop, u);
                ctx.flyingStraw.rotation.set(0, 0, 0);
              } else {
                const u = (ts - 0.72) / 0.28;
                ctx.flyingStraw.position.lerpVectors(strawHoleTop, strawHoleBot, u);
                ctx.flyingStraw.visible = u < 0.9;
              }
            } else if (p >= 0.56) {
              if (cupStraw) cupStraw.visible = false;
              ctx.flyingStraw.visible = false;
            }

            // Cup tilts and pours caramel milk tea onto the stainless grate (0.48 -> 0.84)
            const cupLiquid = slot.mesh.getObjectByName('milk-tea-liquid');
            if (p >= 0.48 && p < 0.84) {
              const tp = (p - 0.48) / 0.36;
              const tiltEnvelope = tp < 0.18 ? tp / 0.18 : tp > 0.84 ? (1 - tp) / 0.16 : 1;
              slot.mesh.rotation.set(0, 0, tiltEnvelope * 1.92);
              slot.mesh.position.y = hoverGratePos.y + 0.015;

              const draining = tp > 0.12 && tp < 0.9;
              ctx.liquidStreamGroup.visible = draining;
              ctx.liquidStreamGroup.position.set(
                hoverGratePos.x - 0.045,
                hoverGratePos.y + 0.005,
                hoverGratePos.z
              );
              ctx.liquidStreamGroup.children.forEach((ch, ci) => {
                if (ci > 0) {
                  ch.position.y = -0.02 - ((tp * 6 + ci * 0.33) % 1) * 0.12;
                }
              });

              if (cupLiquid) {
                const remaining = Math.max(0.02, 1 - tp * 1.06);
                cupLiquid.scale.set(1, remaining, 1);
                cupLiquid.visible = remaining > 0.05;
              }
            } else {
              slot.mesh.rotation.set(0, 0, 0);
              ctx.liquidStreamGroup.visible = false;
              if (p >= 0.84 && cupLiquid) cupLiquid.visible = false;
            }
          } else {
            // 'dump-food': hop-com-thua flies over HỮU CƠ, opens clam-shell lid, dumps leftover rice/meat, closes greasy empty box
            const readyPos = new THREE.Vector3(-0.24, 1.04, -0.26);
            const boxLid = slot.mesh.getObjectByName('food-box-lid');
            const boxFood = slot.mesh.getObjectByName('food-leftover');

            if (p < 0.28) {
              const t = 1 - Math.pow(1 - p / 0.28, 2);
              slot.mesh.position.lerpVectors(pre.startPos, worldOrganicHover, t);
              slot.mesh.position.y += Math.sin((p / 0.28) * Math.PI) * 0.12;
              slot.mesh.rotation.set(0, 0, 0);
              slot.mesh.scale.setScalar(THREE.MathUtils.lerp(pre.startScale, 1.12, t));
              if (boxLid) {
                boxLid.rotation.x = THREE.MathUtils.lerp(-0.24, -1.55, t);
              }
            } else if (p < 0.8) {
              const td = (p - 0.28) / 0.52;
              const tiltEnv = td < 0.22 ? td / 0.22 : td > 0.78 ? (1 - td) / 0.22 : 1;
              slot.mesh.position.copy(worldOrganicHover);
              slot.mesh.rotation.set(tiltEnv * 1.95, 0, tiltEnv * 0.22);
              slot.mesh.scale.setScalar(1.12);
              if (boxLid) boxLid.rotation.x = -1.55;

              if (td > 0.24 && td < 0.82) {
                if (boxFood) boxFood.visible = false;
                ctx.foodDumpParticles.visible = true;
                const fallT = (td - 0.24) / 0.58;
                ctx.foodDumpParticles.position.set(
                  worldOrganicHover.x,
                  worldOrganicHover.y - 0.04 - fallT * 0.34,
                  worldOrganicHover.z + 0.02
                );
                ctx.foodDumpParticles.children.forEach((bit, bi) => {
                  const spread = (bi - 3) * 0.015;
                  bit.position.set(
                    spread * (0.6 + fallT),
                    Math.sin(bi * 2.1) * 0.018 - fallT * (bi % 2) * 0.04,
                    Math.cos(bi * 1.7) * 0.015
                  );
                });
                if (!pre.irFlashed && fallT > 0.32) {
                  pre.irFlashed = true;
                  irDropFlashRef.current = { bin: 'organic', until: now + 850 };
                }
              } else {
                ctx.foodDumpParticles.visible = false;
                if (td >= 0.82 && boxFood) boxFood.visible = false;
              }
            } else {
              const tr = (p - 0.8) / 0.2;
              ctx.foodDumpParticles.visible = false;
              if (boxFood) boxFood.visible = false;
              slot.mesh.position.lerpVectors(worldOrganicHover, readyPos, tr);
              slot.mesh.rotation.set(0, 0, 0);
              slot.mesh.scale.setScalar(1.06);
              if (boxLid) {
                boxLid.rotation.x = THREE.MathUtils.lerp(-1.55, -0.06, tr);
              }
            }
          }
          continue;
        }

        if ((cur.isScanning || cur.awaitingManual) && isCurrentSelected && cur.mode === 'user') {
          tmpVec.copy(scanWorldFocus);
          if (cur.awaitingManual) tmpVec.y += Math.sin(tSec * 2.4) * 0.015;
          slot.mesh.position.lerp(tmpVec, smoothFast);
          slot.mesh.rotation.y += dt * (cur.isScanning ? 2.2 : 0.8);
          slot.mesh.scale.setScalar(THREE.MathUtils.lerp(slot.mesh.scale.x, 1.14, smoothFast));
          continue;
        }

        slot.mesh.position.lerp(slot.homePos, smoothFast);
        slot.mesh.rotation.x = THREE.MathUtils.lerp(slot.mesh.rotation.x, 0, smoothFast);
        slot.mesh.rotation.z = THREE.MathUtils.lerp(slot.mesh.rotation.z, 0, smoothFast);
        slot.mesh.rotation.y = isCurrentSelected
          ? Math.sin(tSec * 2) * 0.16
          : THREE.MathUtils.lerp(slot.mesh.rotation.y, 0, smoothMed);
        slot.mesh.scale.setScalar(
          THREE.MathUtils.lerp(slot.mesh.scale.x, isCurrentSelected ? 1.07 : 1, smoothMed)
        );
      }

      controls.update();
      renderer.render(scene, camera);
    };

    const loop = (now: number) => {
      try {
        animateFrame(now);
        rafId = window.requestAnimationFrame(loop);
      } catch (err) {
        console.error('[SmartBin3DStage] render loop failed', err);
        setStageFault('render-error');
      }
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      domEl.removeEventListener('pointerdown', onPointerDown, { capture: true });
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerup', finishDrag);
      domEl.removeEventListener('pointercancel', finishDrag);
      domEl.removeEventListener('pointerleave', onPointerLeave);
      domEl.removeEventListener('wheel', onWheel);
      domEl.removeEventListener('webglcontextlost', onContextLost);
      domEl.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      binRig.oledController.dispose();
      sunOrbMat.map?.dispose();
      sunOrbMat.dispose();
      disposeObject3D(scene);
      envRenderTarget.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      if (domEl.parentElement === container) {
        container.removeChild(domEl);
      }
      sceneRefs.current = null;
      hoverTargetRef.current = null;
    };
  }, [rebuildKey, applyCameraPreset]);

  // Sync theme, Sunlight angle/color/shadows, and courtyard floor tiles in real time
  useEffect(() => {
    const ctx = sceneRefs.current;
    if (!ctx) return;
    const isDark = theme === 'dark';

    // Update tiled floor texture when theme or sunlight mode changes
    const nextFloorTex = createCourtyardFloorTexture(isDark, sunEnabled);
    ctx.floorMat.map = nextFloorTex;
    ctx.floorMat.needsUpdate = true;
    ctx.floorTex.dispose();
    ctx.floorTex = nextFloorTex;

    ctx.trayMat.color.set(isDark ? (sunEnabled ? '#202e28' : '#192720') : '#f7f9f7');

    if (sunEnabled) {
      // Realistic solar arc calculation from time of day (06:00 -> 18:00) and azimuth
      const u = THREE.MathUtils.clamp((sunHour - 6) / 12, 0.03, 0.97);
      const solarSin = Math.sin(u * Math.PI);
      const elevation = THREE.MathUtils.lerp(0.18, 1.24, solarSin);
      const azRad = THREE.MathUtils.degToRad(sunAzimuth);

      const dirX = Math.sin(azRad) * Math.cos(elevation);
      const dirY = Math.sin(elevation);
      const dirZ = Math.cos(azRad) * Math.cos(elevation);

      const dist = 7.8;
      ctx.keyLight.position.set(dirX * dist, dirY * dist, BIN_Z_OFFSET + dirZ * dist);
      ctx.keyLight.target.position.set(0, 0.65, BIN_Z_OFFSET);
      ctx.keyLight.target.updateMatrixWorld();

      // Solar color temperature: warm amber near sunrise/sunset -> crisp warm white at midday
      const sunWarm = new THREE.Color('#ff9a44');
      const sunNoon = new THREE.Color('#fff9ec');
      const sunCol = sunWarm.clone().lerp(sunNoon, Math.pow(solarSin, 0.62));
      ctx.keyLight.color.copy(sunCol);
      ctx.keyLight.intensity = isDark
        ? THREE.MathUtils.lerp(2.05, 2.85, solarSin)
        : THREE.MathUtils.lerp(2.35, 3.25, solarSin);

      // Balanced sky hemisphere fill so sunlit cast shadows stay deep, sharp, and unmistakable
      const skyLow = new THREE.Color(isDark ? '#4a3d35' : '#fcd9b0');
      const skyHigh = new THREE.Color(isDark ? '#385772' : '#c5e2ff');
      ctx.hemiLight.color.copy(skyLow.clone().lerp(skyHigh, solarSin));
      ctx.hemiLight.groundColor.set(isDark ? '#1a231f' : '#737d75');
      ctx.hemiLight.intensity = isDark ? 0.42 : 0.48;

      // Subtle cool sky bounce on the shadow side opposite the sun
      ctx.fillLight.position.set(-dirX * 4, 2.2, BIN_Z_OFFSET - dirZ * 4);
      ctx.fillLight.color.set(isDark ? '#7dd3fc' : '#bae6fd');
      ctx.fillLight.intensity = isDark ? 0.24 : 0.22;
      ctx.rimLight.intensity = 0.18;

      // Atmospheric background & horizon fog tinted subtly by solar elevation
      const bgLow = new THREE.Color(isDark ? '#15191c' : '#efe3d4');
      const bgHigh = new THREE.Color(isDark ? '#0e1b18' : '#d7e8f3');
      const bgCol = bgLow.clone().lerp(bgHigh, Math.pow(solarSin, 0.7));
      ctx.scene.background = bgCol;
      ctx.scene.fog = new THREE.Fog(bgCol, 7.5, 16.5);
      ctx.scene.environmentIntensity = isDark ? 0.4 : 0.5;

      // Visible glowing sun orb along the solar vector
      ctx.sunOrb.visible = true;
      ctx.sunOrb.position.set(dirX * 11.2, Math.max(1.2, dirY * 11.2), BIN_Z_OFFSET + dirZ * 11.2);
      ctx.sunOrb.material.color.copy(sunCol);
      const orbSize = THREE.MathUtils.lerp(2.1, 1.35, solarSin);
      ctx.sunOrb.scale.set(orbSize, orbSize, 1);
    } else {
      // Neutral Studio Workshop Lighting
      ctx.keyLight.position.set(2.4, 4.6, 3.1);
      ctx.keyLight.target.position.set(0, 0.65, BIN_Z_OFFSET);
      ctx.keyLight.target.updateMatrixWorld();
      ctx.keyLight.color.set('#fffdf9');
      ctx.keyLight.intensity = 1.48;

      ctx.hemiLight.color.set('#ffffff');
      ctx.hemiLight.groundColor.set('#475569');
      ctx.hemiLight.intensity = 0.95;

      ctx.fillLight.position.set(-2.6, 2.3, 1.4);
      ctx.fillLight.color.set('#dbeafe');
      ctx.fillLight.intensity = 0.52;
      ctx.rimLight.intensity = 0.35;

      const bgHex = isDark ? '#0d1712' : '#e4ebe7';
      ctx.scene.background = new THREE.Color(bgHex);
      ctx.scene.fog = new THREE.Fog(bgHex, 6.5, 14);
      ctx.scene.environmentIntensity = isDark ? 0.52 : 0.78;
      ctx.sunOrb.visible = false;
    }
  }, [theme, sunEnabled, sunHour, sunAzimuth, rebuildKey]);

  // Sync the 3D LCD texture with simulator state
  useEffect(() => {
    const ctx = sceneRefs.current;
    if (!ctx) return;
    ctx.binRig.oledController.update({
      mode,
      isScanning,
      preSortPhase,
      activeCategory,
      itemName: selectedItem.name,
      binLabel: selectedItem.binLabel,
      confidence: selectedItem.confidence,
      points: selectedItem.points,
      qrCountdown,
      qrClaimed,
      scanId,
      rejectTone: selectedItem.rejectTone,
      collectorUnlocked,
      aiHealth,
      faultType,
      repairStep,
      manualMode,
      awaitingManual,
      decisionSource,
      manualBinName,
      manualOpenLid,
    });
  }, [
    mode,
    isScanning,
    preSortPhase,
    activeCategory,
    selectedItem,
    qrCountdown,
    qrClaimed,
    scanId,
    collectorUnlocked,
    aiHealth,
    faultType,
    repairStep,
    manualMode,
    awaitingManual,
    decisionSource,
    manualBinName,
    manualOpenLid,
    rebuildKey,
  ]);

  // Start two-step pre-sort 3D animation (liquid drain + straw removal, or food dump into Organic)
  useEffect(() => {
    const ctx = sceneRefs.current;
    if (!ctx || !preSortEvent) return;
    const slot = ctx.slots.find((s) => s.sample.id === preSortEvent.sampleId);
    if (!slot) return;

    const itemCfg = WASTE_SAMPLES.find((w) => w.id === preSortEvent.sampleId);
    const durationSec = Math.max(1.5, ((itemCfg?.preSort?.step1DurationMs ?? 2300) - 120) / 1000);
    resetSampleSubparts(slot.mesh);
    ctx.flyingStraw.visible = false;
    ctx.liquidStreamGroup.visible = false;
    ctx.foodDumpParticles.visible = false;
    ctx.activePreSort = {
      sampleId: slot.sample.id,
      kind: preSortEvent.kind,
      startPos: slot.mesh.position.clone(),
      startScale: slot.mesh.scale.x,
      progress: 0,
      durationSec,
      irFlashed: false,
    };
  }, [preSortEvent]);

  // Start the drop / reject flight animation for each new sorting decision
  useEffect(() => {
    const ctx = sceneRefs.current;
    if (!ctx || !dropEvent) return;
    const slot = ctx.slots.find((s) => s.sample.id === dropEvent.sampleId);
    if (!slot) return;

    ctx.activePreSort = null;
    ctx.flyingStraw.visible = false;
    ctx.liquidStreamGroup.visible = false;
    ctx.foodDumpParticles.visible = false;

    const startPos = slot.mesh.position.clone();
    const startScale = slot.mesh.scale.x;
    if (dropEvent.target === 'reject') {
      ctx.activeFlight = {
        sampleId: slot.sample.id,
        kind: 'reject',
        startPos,
        startScale,
        targetPos: slot.homePos.clone(),
        progress: 0,
      };
    } else {
      irDropFlashRef.current = {
        bin: dropEvent.target as BinId,
        until: performance.now() + 950,
      };
      ctx.activeFlight = {
        sampleId: slot.sample.id,
        kind: 'drop',
        startPos,
        startScale,
        targetPos: ctx.binRig.binDropTargets[dropEvent.target]
          .clone()
          .add(new THREE.Vector3(0, 0, BIN_Z_OFFSET)),
        progress: 0,
      };
    }
  }, [dropEvent]);

  if (webglUnavailable) {
    return (
      <div className="ui-panel p-6 text-center flex flex-col items-center justify-center gap-2 min-h-[240px]">
        <p className="text-[1rem] font-bold text-[var(--ink)]">
          Trình duyệt hiện chưa bật tăng tốc đồ họa WebGL
        </p>
        <p className="text-[0.875rem] text-[var(--muted)]">
          Bạn vẫn có thể thao tác đầy đủ toàn bộ {WASTE_SAMPLES.length} mẫu rác, điều khiển mở nắp thủ công và chế độ Thu gom 3667 ở bảng điều khiển bên dưới.
        </p>
      </div>
    );
  }

  const toolbarBtn =
    'ui-control px-2.5 py-1 text-[0.75rem] font-semibold bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--surface-alt)] cursor-pointer';

  return (
    <div className="ui-panel overflow-hidden">
      {/* Top Camera & Maintenance Toolbar */}
      <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 bg-[var(--surface)]">
        <div className="flex flex-wrap items-center gap-1.5">
          {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => (
            <button key={key} type="button" onClick={() => applyCameraPreset(key)} className={toolbarBtn}>
              {CAMERA_PRESETS[key].label}
            </button>
          ))}
          <button
            type="button"
            onClick={handleRearBayToolbarToggle}
            aria-pressed={rearBayOpen}
            className={`ui-control px-2.5 py-1 text-[0.75rem] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              rearBayOpen
                ? 'bg-[var(--ink)] text-[var(--paper)]'
                : 'bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--surface-alt)]'
            }`}
          >
            <Cpu size={13} />
            <span>{rearBayOpen ? 'Đóng khoang mạch' : 'Mở khoang mạch sau'}</span>
          </button>
          <button
            type="button"
            onClick={() => zoomBy(0.85)}
            aria-label="Phóng to"
            title="Phóng to"
            className={`${toolbarBtn} px-2 inline-flex items-center`}
          >
            <Plus size={13} />
          </button>
          <button
            type="button"
            onClick={() => zoomBy(1.18)}
            aria-label="Thu nhỏ"
            title="Thu nhỏ"
            className={`${toolbarBtn} px-2 inline-flex items-center`}
          >
            <Minus size={13} />
          </button>
          <button
            type="button"
            onClick={() => applyCameraPreset('default')}
            aria-label="Đặt lại góc nhìn 3D"
            title="Đặt lại góc nhìn 3D"
            className={`${toolbarBtn} px-2 inline-flex items-center`}
          >
            <RotateCcw size={13} />
          </button>
          <button
            type="button"
            onClick={rebuildStage}
            aria-label="Dựng lại mô hình 3D"
            title="Dựng lại khung 3D (khi hiển thị đồ họa bị lỗi)"
            className={`${toolbarBtn} px-2 inline-flex items-center`}
          >
            <Wrench size={13} />
          </button>
        </div>
      </div>

      {/* Sunlight & Real-time Shadow Controls Bar */}
      <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[var(--ui-border)] bg-[var(--bg)] text-[0.75rem]">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSunEnabled((v) => !v)}
            aria-pressed={sunEnabled}
            className={`ui-control px-2.5 py-1 font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              sunEnabled
                ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)]'
                : 'bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--surface-alt)]'
            }`}
          >
            <Sun size={13} />
            <span>{sunEnabled ? 'Ánh nắng & Đổ bóng: Bật' : 'Ánh sáng Studio'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSunEnabled(true);
              setSunHour(8.5);
              setSunAzimuth(56);
            }}
            className={`${toolbarBtn} inline-flex items-center gap-1`}
          >
            <Sunrise size={13} />
            <span>Nắng sáng</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSunEnabled(true);
              setSunHour(12.25);
              setSunAzimuth(24);
            }}
            className={`${toolbarBtn} inline-flex items-center gap-1`}
          >
            <Sun size={13} />
            <span>Nắng trưa</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSunEnabled(true);
              setSunHour(16.5);
              setSunAzimuth(306);
            }}
            className={`${toolbarBtn} inline-flex items-center gap-1`}
          >
            <Sunset size={13} />
            <span>Nắng chiều</span>
          </button>
        </div>

        {sunEnabled && (
          <div className="flex flex-wrap items-center gap-4 text-[var(--ink)]">
            <label className="inline-flex items-center gap-2 font-semibold">
              <span className="text-[var(--muted)]">Giờ nắng</span>
              <input
                type="range"
                min={6.5}
                max={17.5}
                step={0.25}
                value={sunHour}
                onChange={(e) => setSunHour(Number(e.target.value))}
                aria-label="Điều chỉnh giờ ánh nắng mặt trời"
                className="w-24 sm:w-28 accent-[var(--accent)] cursor-pointer"
              />
              <span className="tabular w-11 text-right">{formatSolarTime(sunHour)}</span>
            </label>

            <label className="inline-flex items-center gap-2 font-semibold">
              <span className="text-[var(--muted)]">Hướng chiếu</span>
              <input
                type="range"
                min={0}
                max={360}
                step={5}
                value={sunAzimuth}
                onChange={(e) => setSunAzimuth(Number(e.target.value))}
                aria-label="Điều chỉnh hướng chiếu mặt trời"
                className="w-24 sm:w-28 accent-[var(--accent)] cursor-pointer"
              />
              <span className="tabular w-9 text-right">{sunAzimuth}°</span>
            </label>
          </div>
        )}
      </div>

      {/* 3D WebGL Canvas */}
      <div className="relative">
        <div
          ref={mountRef}
          className="w-full h-[380px] sm:h-[440px] lg:h-[510px] relative select-none"
          aria-label="Mô hình 3D tương tác Thùng Rác AI 3 ngăn"
        />
        {stageFault && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center bg-[var(--surface)]/95">
            <p className="text-[1rem] font-bold text-[var(--ink)]">
              {stageFault === 'context-lost'
                ? 'Mô hình 3D bị gián đoạn (mất ngữ cảnh đồ họa WebGL)'
                : 'Mô hình 3D gặp lỗi khi hiển thị'}
            </p>
            <p className="text-[0.875rem] text-[var(--muted)] max-w-[46ch]">
              Mô phỏng vẫn chạy bình thường ở bảng điều khiển bên dưới. Bấm nút để dựng lại mô hình 3D.
            </p>
            <button
              type="button"
              onClick={rebuildStage}
              className="ui-control px-4 py-2 bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] text-[0.875rem] font-semibold cursor-pointer inline-flex items-center gap-2"
            >
              <Wrench size={15} />
              <span>Khôi phục mô hình 3D</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
