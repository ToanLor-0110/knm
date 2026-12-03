import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RotateCcw } from 'lucide-react';
import {
  WASTE_SAMPLES,
  type BinCategory,
  type WasteSampleItem,
} from '../data/projectData';
import { useTheme } from '../context/ThemeContext';
import {
  buildSmartBinCabinet,
  buildTrashSampleMesh,
  disposeObject3D,
  type SmartBinRig,
} from './three/smartBinMeshes';

interface SmartBin3DStageProps {
  mode: 'user' | 'collector';
  selectedItem: WasteSampleItem;
  isScanning: boolean;
  activeCategory: BinCategory | null;
  qrCountdown: number;
  qrClaimed: boolean;
  scanId: string;
  scanSeqKey: number;
  fillLevels: { organic: number; recycle: number; residual: number };
  collectorUnlocked: boolean;
  onTriggerSample: (sample: WasteSampleItem) => void;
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
  targetPos: THREE.Vector3;
  progress: number;
}

type CameraPreset = 'default' | 'oled' | 'top';

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number]; label: string }
> = {
  default: { pos: [1.55, 1.82, 2.85], target: [0, 0.78, 0.12], label: 'Góc chuẩn' },
  oled: { pos: [0.05, 1.38, 1.25], target: [0, 1.2, -0.25], label: 'Cận OLED' },
  top: { pos: [0, 2.75, 1.45], target: [0, 0.65, 0], label: 'Nhìn từ trên' },
};

const BIN_Z_OFFSET = -0.35;

export function SmartBin3DStage({
  mode,
  selectedItem,
  isScanning,
  activeCategory,
  qrCountdown,
  qrClaimed,
  scanId,
  scanSeqKey,
  fillLevels,
  collectorUnlocked,
  onTriggerSample,
}: SmartBin3DStageProps) {
  const { theme } = useTheme();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [hoveredSample, setHoveredSample] = useState<WasteSampleItem | null>(null);
  const [draggingSample, setDraggingSample] = useState<WasteSampleItem | null>(null);
  const [inScanZone, setInScanZone] = useState(false);

  // Latest React props kept in ref so 60fps loop always sees current state without remounting WebGL
  const stateRef = useRef({
    mode,
    selectedItem,
    isScanning,
    activeCategory,
    qrCountdown,
    qrClaimed,
    scanId,
    fillLevels,
    collectorUnlocked,
    onTriggerSample,
  });
  stateRef.current = {
    mode,
    selectedItem,
    isScanning,
    activeCategory,
    qrCountdown,
    qrClaimed,
    scanId,
    fillLevels,
    collectorUnlocked,
    onTriggerSample,
  };

  const sceneRefs = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    floorMat: THREE.MeshStandardMaterial;
    trayMat: THREE.MeshStandardMaterial;
    binRig: SmartBinRig;
    slots: SampleSlot[];
    activeFlight: FlightAnimation | null;
    draggingId: string | null;
  } | null>(null);

  const applyCameraPreset = useCallback((presetKey: CameraPreset) => {
    const ctx = sceneRefs.current;
    if (!ctx) return;
    const preset = CAMERA_PRESETS[presetKey];
    ctx.camera.position.set(...preset.pos);
    ctx.controls.target.set(...preset.target);
    ctx.controls.update();
  }, []);

  // Initialize Three.js WebGL stage once on mount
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
    const initialBg = isInitialDark ? '#0d1712' : '#e6ede9';
    scene.background = new THREE.Color(initialBg);
    scene.fog = new THREE.Fog(initialBg, 5.5, 11.5);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 30);
    camera.position.set(...CAMERA_PRESETS.default.pos);
    renderer.setSize(width, height, false);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.default.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.85;
    controls.maxDistance = 5.4;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.update();

    // Studio 3-point lighting
    const hemiLight = new THREE.HemisphereLight('#ffffff', '#334155', 1.15);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#ffffff', 1.65);
    keyLight.position.set(2.6, 4.4, 3.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 12;
    keyLight.shadow.camera.left = -2.2;
    keyLight.shadow.camera.right = 2.2;
    keyLight.shadow.camera.top = 2.4;
    keyLight.shadow.camera.bottom = -1.2;
    keyLight.shadow.bias = -0.0006;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#93c5fd', 0.55);
    fillLight.position.set(-2.8, 2.2, -1.5);
    scene.add(fillLight);

    // Floor & Sample Tray Counter
    const floorMat = new THREE.MeshStandardMaterial({
      color: isInitialDark ? '#111d17' : '#dce5e0',
      roughness: 0.92,
      metalness: 0.02,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(4.5, 48), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const trayMat = new THREE.MeshStandardMaterial({
      color: isInitialDark ? '#192720' : '#f8faf9',
      roughness: 0.65,
      metalness: 0.08,
    });
    const tray = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.04, 0.68), trayMat);
    tray.position.set(0, 0.02, 0.74);
    tray.receiveShadow = true;
    tray.castShadow = true;
    scene.add(tray);

    // Build Smart Bin 3-Compartment Cabinet
    const binRig = buildSmartBinCabinet();
    binRig.root.position.set(0, 0, BIN_Z_OFFSET);
    scene.add(binRig.root);

    // Build all 8 interactive 3D waste samples on the tray
    const slots: SampleSlot[] = [];
    const cols = [-0.72, -0.24, 0.24, 0.72];
    const rows = [0.58, 0.9];

    WASTE_SAMPLES.forEach((sample, idx) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const x = cols[col];
      const z = rows[row];
      const homePos = new THREE.Vector3(x, 0.04, z);

      const padMat = new THREE.MeshBasicMaterial({
        color:
          sample.category === 'organic'
            ? '#19874c'
            : sample.category === 'recycle'
              ? '#257ad4'
              : sample.category === 'residual'
                ? '#64748b'
                : sample.rejectTone === 'warning'
                  ? '#f59e0b'
                  : '#ef4444',
        transparent: true,
        opacity: 0.3,
      });
      const padMesh = new THREE.Mesh(new THREE.RingGeometry(0.085, 0.108, 28), padMat);
      padMesh.rotation.x = -Math.PI / 2;
      padMesh.position.set(x, 0.042, z);
      scene.add(padMesh);

      const sampleMesh = buildTrashSampleMesh(sample);
      sampleMesh.position.copy(homePos);
      scene.add(sampleMesh);

      slots.push({
        sample,
        mesh: sampleMesh,
        padMesh,
        padMat,
        homePos,
      });
    });

    const scanWorldFocus = binRig.scanFocusPoint.clone().add(new THREE.Vector3(0, 0, BIN_Z_OFFSET));

    sceneRefs.current = {
      scene,
      camera,
      controls,
      floorMat,
      trayMat,
      binRig,
      slots,
      activeFlight: null,
      draggingId: null,
    };

    // Raycasting & Pointer Drag-and-Drop setup
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const dragPlane = new THREE.Plane();
    const planeIntersect = new THREE.Vector3();
    const dragSlopeNormal = new THREE.Vector3(0, 0.67, 1).normalize();
    let pointerDownClient = { x: 0, y: 0 };
    let isDraggingNow = false;
    let activeDragSlot: SampleSlot | null = null;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const pickSampleSlot = (clientX: number, clientY: number): SampleSlot | null => {
      updateNdc(clientX, clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const targets = slots.map((s) => s.mesh);
      const hits = raycaster.intersectObjects(targets, true);
      if (!hits.length) return null;
      const hitSampleId = hits[0].object.userData?.sampleId as string | undefined;
      if (!hitSampleId) return null;
      return slots.find((s) => s.sample.id === hitSampleId) ?? null;
    };

    const onPointerDown = (event: PointerEvent) => {
      if (stateRef.current.mode !== 'user') return;
      const slot = pickSampleSlot(event.clientX, event.clientY);
      if (!slot) return;

      activeDragSlot = slot;
      isDraggingNow = true;
      pointerDownClient = { x: event.clientX, y: event.clientY };
      controls.enabled = false;

      if (sceneRefs.current) {
        sceneRefs.current.draggingId = slot.sample.id;
        sceneRefs.current.activeFlight = null;
      }

      setDraggingSample(slot.sample);
      setHoveredSample(slot.sample);

      // Build intuitive drag plane sloping smoothly from the tray up to the AI Camera Scan Zone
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
      if (isDraggingNow && activeDragSlot) {
        updateNdc(event.clientX, event.clientY);
        raycaster.setFromCamera(pointerNdc, camera);
        if (raycaster.ray.intersectPlane(dragPlane, planeIntersect)) {
          activeDragSlot.mesh.position.set(
            THREE.MathUtils.clamp(planeIntersect.x, -1.05, 1.05),
            THREE.MathUtils.clamp(planeIntersect.y, 0.08, 1.85),
            THREE.MathUtils.clamp(planeIntersect.z, -0.25, 1.08)
          );
          const distToCam = activeDragSlot.mesh.position.distanceTo(scanWorldFocus);
          setInScanZone(distToCam < 0.56);
        }
        return;
      }

      if (stateRef.current.mode === 'user') {
        const hover = pickSampleSlot(event.clientX, event.clientY);
        setHoveredSample(hover ? hover.sample : null);
        renderer.domElement.style.cursor = hover ? 'grab' : 'default';
      } else {
        setHoveredSample(null);
        renderer.domElement.style.cursor = 'default';
      }
    };

    const finishDrag = (event: PointerEvent) => {
      if (!isDraggingNow || !activeDragSlot) return;
      const releasedSlot = activeDragSlot;
      const moveDist = Math.hypot(
        event.clientX - pointerDownClient.x,
        event.clientY - pointerDownClient.y
      );
      const distToScanZone = releasedSlot.mesh.position.distanceTo(scanWorldFocus);
      const droppedOnBin = distToScanZone < 0.62 || releasedSlot.mesh.position.y > 0.68;
      const wasTap = moveDist < 10;

      isDraggingNow = false;
      activeDragSlot = null;
      controls.enabled = true;
      setDraggingSample(null);
      setInScanZone(false);

      if (sceneRefs.current) {
        sceneRefs.current.draggingId = null;
      }

      if (renderer.domElement.hasPointerCapture(event.pointerId)) {
        renderer.domElement.releasePointerCapture(event.pointerId);
      }

      if (wasTap || droppedOnBin) {
        stateRef.current.onTriggerSample(releasedSlot.sample);
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('pointerup', finishDrag);
    domEl.addEventListener('pointercancel', finishDrag);

    // Responsive container ResizeObserver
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

    // Animation loop
    let rafId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const tSec = now * 0.001;

      const cur = stateRef.current;
      const ctx = sceneRefs.current;
      if (!ctx) return;

      // 1. Animate 3 hinged lids cleanly around rear pivot (no layout shift)
      (['organic', 'recycle', 'residual'] as const).forEach((binId) => {
        const shouldOpen =
          cur.mode === 'collector'
            ? cur.collectorUnlocked
            : !cur.isScanning && cur.activeCategory === binId;
        const targetAngle = shouldOpen ? -1.16 : 0;
        ctx.binRig.hinges[binId].rotation.x = THREE.MathUtils.lerp(
          ctx.binRig.hinges[binId].rotation.x,
          targetAngle,
          1 - Math.exp(-10 * dt)
        );

        // Sync internal 3D fill gauge scale
        const targetFill = Math.max(0.03, cur.fillLevels[binId] / 100);
        ctx.binRig.fillMeshes[binId].scale.y = THREE.MathUtils.lerp(
          ctx.binRig.fillMeshes[binId].scale.y,
          targetFill,
          1 - Math.exp(-6 * dt)
        );
      });

      // 2. Collector LED indicator
      if (cur.collectorUnlocked) {
        ctx.binRig.collectorLedMaterial.color.set('#22c55e');
        ctx.binRig.collectorLedMaterial.emissive.set('#22c55e');
      } else {
        ctx.binRig.collectorLedMaterial.color.set('#64748b');
        ctx.binRig.collectorLedMaterial.emissive.set('#334155');
      }

      // 3. Camera AI LED & Scan Zone ring glow
      if (cur.isScanning) {
        ctx.binRig.ledMaterial.color.set('#38bdf8');
        ctx.binRig.ledMaterial.emissive.set('#38bdf8');
        ctx.binRig.ledMaterial.emissiveIntensity = 1.6 + Math.sin(tSec * 14) * 0.6;
        ctx.binRig.scanZoneMaterial.color.set('#38bdf8');
        ctx.binRig.scanZoneMaterial.opacity = 0.65 + Math.sin(tSec * 12) * 0.2;
        ctx.binRig.scanZoneRing.scale.setScalar(1 + Math.sin(tSec * 10) * 0.06);
      } else if (ctx.draggingId) {
        ctx.binRig.scanZoneMaterial.color.set('#4ade80');
        ctx.binRig.scanZoneMaterial.opacity = 0.72;
        ctx.binRig.scanZoneRing.scale.setScalar(1.08 + Math.sin(tSec * 8) * 0.04);
      } else if (cur.activeCategory === 'reject') {
        const rejectHex =
          cur.selectedItem.rejectTone === 'warning' ? '#f59e0b' : '#ef4444';
        ctx.binRig.ledMaterial.color.set(rejectHex);
        ctx.binRig.ledMaterial.emissive.set(rejectHex);
        ctx.binRig.ledMaterial.emissiveIntensity = 1.5;
        ctx.binRig.scanZoneMaterial.color.set(rejectHex);
        ctx.binRig.scanZoneMaterial.opacity = 0.35;
        ctx.binRig.scanZoneRing.scale.setScalar(1);
      } else if (cur.activeCategory !== null) {
        ctx.binRig.ledMaterial.color.set('#22c55e');
        ctx.binRig.ledMaterial.emissive.set('#22c55e');
        ctx.binRig.ledMaterial.emissiveIntensity = 1.3;
        ctx.binRig.scanZoneMaterial.color.set('#22c55e');
        ctx.binRig.scanZoneMaterial.opacity = 0.3;
        ctx.binRig.scanZoneRing.scale.setScalar(1);
      } else {
        ctx.binRig.ledMaterial.color.set('#38bdf8');
        ctx.binRig.ledMaterial.emissive.set('#38bdf8');
        ctx.binRig.ledMaterial.emissiveIntensity = 0.9;
        ctx.binRig.scanZoneMaterial.color.set('#38bdf8');
        ctx.binRig.scanZoneMaterial.opacity = 0.22;
        ctx.binRig.scanZoneRing.scale.setScalar(1);
      }

      // 4. Animate 8 trash sample meshes (idle / scanning hover / parabolic drop / spring home)
      for (const slot of ctx.slots) {
        const isBeingDragged = ctx.draggingId === slot.sample.id;
        const isCurrentSelected = cur.selectedItem.id === slot.sample.id;
        slot.padMat.opacity = isCurrentSelected ? 0.85 : 0.28;

        if (isBeingDragged) {
          slot.mesh.rotation.y += dt * 1.4;
          continue;
        }

        if (cur.isScanning && isCurrentSelected) {
          // Move smoothly into the AI Camera Scan Zone and spin slowly for inspection
          slot.mesh.position.lerp(scanWorldFocus, 1 - Math.exp(-12 * dt));
          slot.mesh.rotation.y += dt * 2.2;
          slot.mesh.scale.setScalar(THREE.MathUtils.lerp(slot.mesh.scale.x, 1.15, 0.2));
          continue;
        }

        if (ctx.activeFlight && ctx.activeFlight.sampleId === slot.sample.id) {
          ctx.activeFlight.progress = Math.min(1, ctx.activeFlight.progress + dt * 1.85);
          const p = ctx.activeFlight.progress;
          const eased = 1 - Math.pow(1 - p, 2);

          if (ctx.activeFlight.kind === 'drop') {
            // Parabolic arc from Camera Scan Zone down into the open compartment
            const pos = new THREE.Vector3().lerpVectors(
              ctx.activeFlight.startPos,
              ctx.activeFlight.targetPos,
              eased
            );
            pos.y += Math.sin(p * Math.PI) * 0.28;
            slot.mesh.position.copy(pos);
            slot.mesh.rotation.x += dt * 4.5;
            slot.mesh.scale.setScalar(THREE.MathUtils.lerp(1.15, 0.35, eased));

            if (p >= 1) {
              ctx.activeFlight = null;
              slot.mesh.position.copy(slot.homePos);
              slot.mesh.rotation.set(0, 0, 0);
              slot.mesh.scale.setScalar(1);
            }
          } else {
            // Rejected item shakes slightly and returns cleanly onto its tray pad
            const pos = new THREE.Vector3().lerpVectors(
              ctx.activeFlight.startPos,
              slot.homePos,
              eased
            );
            pos.x += Math.sin(p * Math.PI * 5) * (1 - p) * 0.04;
            slot.mesh.position.copy(pos);
            slot.mesh.rotation.set(0, 0, Math.sin(p * Math.PI * 4) * (1 - p) * 0.25);
            slot.mesh.scale.setScalar(THREE.MathUtils.lerp(1.15, 1, eased));

            if (p >= 1) {
              ctx.activeFlight = null;
              slot.mesh.position.copy(slot.homePos);
              slot.mesh.rotation.set(0, 0, 0);
              slot.mesh.scale.setScalar(1);
            }
          }
          continue;
        }

        // Default rest on tray
        slot.mesh.position.lerp(slot.homePos, 1 - Math.exp(-10 * dt));
        slot.mesh.rotation.x = THREE.MathUtils.lerp(slot.mesh.rotation.x, 0, 0.2);
        slot.mesh.rotation.z = THREE.MathUtils.lerp(slot.mesh.rotation.z, 0, 0.2);
        slot.mesh.rotation.y = isCurrentSelected
          ? Math.sin(tSec * 2) * 0.16
          : THREE.MathUtils.lerp(slot.mesh.rotation.y, 0, 0.15);
        slot.mesh.scale.setScalar(
          THREE.MathUtils.lerp(slot.mesh.scale.x, isCurrentSelected ? 1.08 : 1, 0.18)
        );
      }

      controls.update();
      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerup', finishDrag);
      domEl.removeEventListener('pointercancel', finishDrag);
      controls.dispose();
      binRig.oledController.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      if (domEl.parentElement === container) {
        container.removeChild(domEl);
      }
      sceneRefs.current = null;
    };
  }, []);

  // Sync theme changes dynamically without recreating WebGL context
  useEffect(() => {
    const ctx = sceneRefs.current;
    if (!ctx) return;
    const isDark = theme === 'dark';
    const bgHex = isDark ? '#0d1712' : '#e6ede9';
    ctx.scene.background = new THREE.Color(bgHex);
    ctx.scene.fog = new THREE.Fog(bgHex, 5.5, 11.5);
    ctx.floorMat.color.set(isDark ? '#111d17' : '#dce5e0');
    ctx.trayMat.color.set(isDark ? '#192720' : '#f8faf9');
  }, [theme]);

  // Sync live 3D OLED screen texture with simulator state
  useEffect(() => {
    const ctx = sceneRefs.current;
    if (!ctx) return;
    ctx.binRig.oledController.update({
      mode,
      isScanning,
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
    });
  }, [
    mode,
    isScanning,
    activeCategory,
    selectedItem,
    qrCountdown,
    qrClaimed,
    scanId,
    collectorUnlocked,
  ]);

  // Trigger 3D parabolic drop or reject return animation right when AI scan concludes
  const prevScanningRef = useRef(false);
  useEffect(() => {
    const ctx = sceneRefs.current;
    if (!ctx) return;
    const justFinishedScan = prevScanningRef.current && !isScanning;
    prevScanningRef.current = isScanning;

    if (!justFinishedScan || activeCategory === null || scanSeqKey === 0) return;
    const slot = ctx.slots.find((s) => s.sample.id === selectedItem.id);
    if (!slot) return;

    const scanStart = ctx.binRig.scanFocusPoint
      .clone()
      .add(new THREE.Vector3(0, 0, BIN_Z_OFFSET));

    if (activeCategory === 'reject') {
      ctx.activeFlight = {
        sampleId: slot.sample.id,
        kind: 'reject',
        startPos: scanStart,
        targetPos: slot.homePos.clone(),
        progress: 0,
      };
    } else {
      const binWorld = ctx.binRig.binDropTargets[activeCategory]
        .clone()
        .add(new THREE.Vector3(0, -0.32, BIN_Z_OFFSET));
      ctx.activeFlight = {
        sampleId: slot.sample.id,
        kind: 'drop',
        startPos: scanStart,
        targetPos: binWorld,
        progress: 0,
      };
    }
  }, [isScanning, activeCategory, selectedItem, scanSeqKey]);

  if (webglUnavailable) {
    return (
      <div className="ui-panel p-6 text-center flex flex-col items-center justify-center gap-2 min-h-[240px]">
        <p className="text-[1rem] font-bold text-[var(--ink)]">
          Trình duyệt hiện chưa bật tăng tốc đồ họa WebGL
        </p>
        <p className="text-[0.875rem] text-[var(--muted)]">
          Bạn vẫn có thể thao tác đầy đủ toàn bộ 8 mẫu rác và chế độ Thu gom 3667 ở bảng điều khiển bên dưới.
        </p>
      </div>
    );
  }

  const activePromptLabel = draggingSample
    ? inScanZone
      ? `Thả tay ngay để Camera AI quét: ${draggingSample.name}`
      : `Đang cầm "${draggingSample.name}" — Kéo lên vòng tròn Camera AI trên đỉnh thùng`
    : hoveredSample
      ? `Mẫu trên khay: ${hoveredSample.name} (Kéo lên Camera AI hoặc bấm để thử)`
      : 'Xoay 360° quanh mô hình · Kéo mẩu rác trên khay đưa lên trước Camera AI';

  return (
    <div className="ui-panel overflow-hidden">
      <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 bg-[var(--surface)]">
        <p className="text-[0.8125rem] font-semibold text-[var(--ink)]">
          {activePromptLabel}
        </p>

        <div className="flex flex-wrap items-center gap-1.5">
          {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => applyCameraPreset(key)}
              className="ui-control px-2.5 py-1 text-[0.75rem] font-semibold bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--surface-alt)] cursor-pointer"
            >
              {CAMERA_PRESETS[key].label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => applyCameraPreset('default')}
            aria-label="Đặt lại góc nhìn 3D"
            title="Đặt lại góc nhìn 3D"
            className="ui-control px-2 py-1 text-[0.75rem] font-semibold bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--surface-alt)] inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      <div
        ref={mountRef}
        className="w-full h-[340px] sm:h-[400px] lg:h-[430px] relative select-none"
        aria-label="Mô hình 3D tương tác Thùng Rác AI 3 ngăn"
      />
    </div>
  );
}
