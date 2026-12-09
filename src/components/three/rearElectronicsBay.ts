import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { BinId } from './smartBinMeshes';

export type RearRepairModuleKind = 'ai' | 'esp32' | 'servo' | 'breaker';

/**
 * Elevated upper-rear electronics bay mounted on the back of the top header backboard
 * (isolated cleanly above the 3 moisture-exposed waste compartments, matching Image 3).
 */
export const REAR_BAY_SPECS = {
  width: 0.48,
  height: 0.22,
  centerY: 1.44,
  depth: 0.068,
  /** Positive Y rotation in bay-local space swings the free left edge outward and right (+134°). */
  doorOpenAngle: 2.34,
};

export interface RearElectronicsBayRig {
  group: THREE.Group;
  doorPivot: THREE.Group;
  doorHitMeshes: THREE.Object3D[];
  moduleHitMeshes: THREE.Object3D[];
  aiBoardLedMat: THREE.MeshStandardMaterial;
  espPowerLedMat: THREE.MeshStandardMaterial;
  espActivityLedMat: THREE.MeshStandardMaterial;
  relayLedMats: Record<BinId, THREE.MeshStandardMaterial>;
  breakerLedMat: THREE.MeshStandardMaterial;
  doorStatusLedMat: THREE.MeshStandardMaterial;
  fanRotor: THREE.Group;
  redraw: () => void;
}

const FONT = '"Bricolage Grotesque", "Segoe UI", Arial, sans-serif';

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Dark powder-coated chassis backplate inside the compact elevated electronics hatch. */
function createBackplateTexture(): { texture: THREE.CanvasTexture; redraw: () => void } {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 352;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const redraw = () => {
    if (!ctx) return;
    ctx.fillStyle = '#182028';
    ctx.fillRect(0, 0, 768, 352);

    // Subtle brushed/perforated inner chassis mounting plate
    ctx.fillStyle = 'rgba(148, 163, 184, 0.1)';
    for (let x = 28; x < 746; x += 26) {
      for (let y = 26; y < 332; y += 26) {
        ctx.beginPath();
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Subdued industrial stencil outlines for realistic recessed hardware depth
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1.5;
    roundedRect(ctx, 22, 22, 342, 308, 6);
    ctx.stroke();
    roundedRect(ctx, 384, 22, 228, 308, 6);
    ctx.stroke();
    roundedRect(ctx, 628, 22, 118, 308, 6);
    ctx.stroke();

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = `700 12px ${FONT}`;
    ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
    ctx.fillText('ESP32-S3 · AI CORE', 34, 38);
    ctx.fillText('12V PSU', 396, 38);
    ctx.fillText('RƠ-LE', 640, 38);

    texture.needsUpdate = true;
  };

  redraw();
  return { texture, redraw };
}

/** Detailed copper-trace PCB texture for compact controller & relay boards. */
function createPcbTexture(
  baseHex: string,
  traceHex: string,
  title: string,
  subtitle: string
): { texture: THREE.CanvasTexture; redraw: () => void } {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const redraw = () => {
    if (!ctx) return;
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 384, 256);

    ctx.strokeStyle = traceHex;
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 10; i++) {
      const y = 32 + i * 20;
      ctx.beginPath();
      ctx.moveTo(18, y);
      ctx.lineTo(100 + (i % 3) * 24, y);
      ctx.lineTo(126 + (i % 3) * 24, y + (i % 2 === 0 ? 10 : -10));
      ctx.lineTo(366, y + (i % 2 === 0 ? 10 : -10));
      ctx.stroke();
    }

    ctx.fillStyle = '#eab308';
    for (const [mx, my] of [
      [18, 18],
      [366, 18],
      [18, 238],
      [366, 238],
    ]) {
      ctx.beginPath();
      ctx.arc(mx, my, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#eab308';
    }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 2;
    roundedRect(ctx, 8, 8, 368, 240, 6);
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 20px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 26, 48);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
    ctx.font = `600 14px ${FONT}`;
    ctx.fillText(subtitle, 26, 72);

    texture.needsUpdate = true;
  };

  redraw();
  return { texture, redraw };
}

/** Perforated brushed-aluminum switching power supply cover matching Image 3. */
function createPsuCageTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#cfd6de';
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = '#1b2430';
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 8; col++) {
        const cx = 32 + col * 26 + (row % 2) * 8;
        const cy = 28 + row * 19;
        if (cx < 228 && cy < 194) {
          ctx.beginPath();
          ctx.arc(cx, cy, 6.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.fillStyle = '#eab308';
    roundedRect(ctx, 22, 200, 212, 38, 5);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = `700 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('12V · 5V PSU', 128, 219);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Outer surface texture for the compact upper-rear service hatch door.
 * Clean industrial matte-white panel with recessed perimeter seam and neat service badge
 * so when closed the rear header remains clean white like Image 3.
 */
function createRearDoorOuterTexture(): { texture: THREE.CanvasTexture; redraw: () => void } {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 352;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const redraw = () => {
    if (!ctx) return;
    ctx.fillStyle = '#f2f4f5';
    ctx.fillRect(0, 0, 768, 352);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 6;
    roundedRect(ctx, 10, 10, 748, 332, 8);
    ctx.stroke();

    // Subtle upper ventilation louver strip
    for (let i = 0; i < 4; i++) {
      const y = 38 + i * 16;
      ctx.fillStyle = '#475569';
      roundedRect(ctx, 130, y, 508, 6, 3);
      ctx.fill();
    }

    // Compact dark technical nameplate at center
    ctx.fillStyle = '#18222d';
    roundedRect(ctx, 168, 128, 432, 132, 10);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#22c55e';
    roundedRect(ctx, 184, 140, 400, 8, 4);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText('KHOANG MẠCH ĐIỀU KHIỂN', 384, 178);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = `600 16px ${FONT}`;
    ctx.fillText('ESP32-S3 · AI Vision · PSU 12V (Tách ẩm trên cao)', 384, 210);

    ctx.fillStyle = '#38bdf8';
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText('▸ Bấm để mở kiểm tra & sửa chữa', 384, 238);

    texture.needsUpdate = true;
  };

  redraw();
  return { texture, redraw };
}

function addWire(
  parent: THREE.Object3D,
  points: Array<[number, number, number]>,
  color: string,
  radius = 0.0028
) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, 16, radius, 8, false);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.48, metalness: 0.08 });
  const mesh = new THREE.Mesh(geo, mat);
  parent.add(mesh);
  return mesh;
}

/**
 * Builds the elevated compact upper-rear electronics bay mounted on the back of the top header
 * (Image 3): transparent polycarbonate controller box (ESP32-S3 + AI core + heatsink/fan),
 * perforated 12V PSU cage, compact 3-channel relay & reset breaker, right-hinged door with
 * green-and-silver quarter-turn latch, and sealed rear bulkhead isolating moisture from bins.
 */
export function buildRearElectronicsBay(
  cabinetDepth: number,
  frameMat: THREE.Material,
  rivetMat: THREE.Material,
  whitePanelMat: THREE.Material
): RearElectronicsBayRig {
  const { width: BW, height: BH, centerY: BY, depth: BD } = REAR_BAY_SPECS;
  const redrawFns: Array<() => void> = [];
  const doorHitMeshes: THREE.Object3D[] = [];
  const moduleHitMeshes: THREE.Object3D[] = [];

  // Mounted at the rear face of the top header (z = -cabinetDepth / 2), rotated 180° around Y so local +Z faces rear viewer
  const group = new THREE.Group();
  group.position.set(0, BY, -cabinetDepth / 2);
  group.rotation.y = Math.PI;

  const darkChassisMat = new THREE.MeshStandardMaterial({
    color: '#1b222c',
    roughness: 0.65,
    metalness: 0.42,
  });
  const heatsinkMat = new THREE.MeshStandardMaterial({
    color: '#14181f',
    roughness: 0.35,
    metalness: 0.78,
  });
  const metalCanMat = new THREE.MeshStandardMaterial({
    color: '#d8e0e8',
    roughness: 0.24,
    metalness: 0.88,
  });
  const chipMat = new THREE.MeshStandardMaterial({
    color: '#11161d',
    roughness: 0.42,
    metalness: 0.2,
  });
  const latchGreenMat = new THREE.MeshStandardMaterial({
    color: '#16a34a',
    roughness: 0.38,
    metalness: 0.12,
  });
  const blueRelayMat = new THREE.MeshStandardMaterial({
    color: '#1d6ce0',
    roughness: 0.38,
    metalness: 0.08,
  });
  const polycarbonateMat = new THREE.MeshPhysicalMaterial({
    color: '#e2f1ff',
    transparent: true,
    opacity: 0.24,
    roughness: 0.1,
    metalness: 0.05,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
    depthWrite: false,
  });

  // 1. Brushed aluminum perimeter frame on rear of top header backboard
  const ft = 0.015;
  const addFrameBar = (size: [number, number, number], pos: [number, number, number]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...size), frameMat);
    m.position.set(...pos);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  };
  addFrameBar([BW + ft * 2, ft, 0.016], [0, BH / 2 + ft / 2, 0.002]);
  addFrameBar([BW + ft * 2, ft, 0.016], [0, -BH / 2 - ft / 2, 0.002]);
  addFrameBar([ft, BH, 0.016], [-BW / 2 - ft / 2, 0, 0.002]);
  addFrameBar([ft, BH, 0.016], [BW / 2 + ft / 2, 0, 0.002]);

  // 6 corner stainless rivets around frame
  const rivetGeo = new THREE.CylinderGeometry(0.0026, 0.0026, 0.0025, 10);
  for (const rx of [-BW / 2 - ft / 2, BW / 2 + ft / 2]) {
    for (const ry of [-BH / 2 - ft / 2, 0, BH / 2 + ft / 2]) {
      const rv = new THREE.Mesh(rivetGeo, rivetMat);
      rv.rotation.x = Math.PI / 2;
      rv.position.set(rx, ry, 0.011);
      group.add(rv);
    }
  }

  // 2. Sealed recessed dark steel enclosure
  const { texture: backTex, redraw: redrawBack } = createBackplateTexture();
  redrawFns.push(redrawBack);
  const backplate = new THREE.Mesh(
    new THREE.PlaneGeometry(BW - 0.006, BH - 0.006),
    new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.65, metalness: 0.25 })
  );
  backplate.position.set(0, 0, -BD + 0.005);
  backplate.receiveShadow = true;
  group.add(backplate);

  const addWall = (size: [number, number, number], pos: [number, number, number]) => {
    const w = new THREE.Mesh(new THREE.BoxGeometry(...size), darkChassisMat);
    w.position.set(...pos);
    w.receiveShadow = true;
    group.add(w);
  };
  addWall([BW, BH, 0.006], [0, 0, -BD]);
  addWall([BW, 0.008, BD], [0, BH / 2 - 0.004, -BD / 2]);
  addWall([BW, 0.008, BD], [0, -BH / 2 + 0.004, -BD / 2]);
  addWall([0.008, BH, BD], [-BW / 2 + 0.004, 0, -BD / 2]);
  addWall([0.008, BH, BD], [BW / 2 - 0.004, 0, -BD / 2]);

  // Bottom rubber wiring grommets routing signal & power down into main cabinet
  for (const gx of [-0.14, 0.02, 0.14]) {
    const grom = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.012, 12), chipMat);
    grom.position.set(gx, -BH / 2 + 0.008, -BD + 0.024);
    group.add(grom);
  }

  // 3. Left-Center Zone: Transparent Polycarbonate Box housing ESP32-S3 + AI Vision Core (Image 3)
  const ctrlBoxCenterX = -0.108;
  const encW = 0.215;
  const encH = 0.155;
  const encD = 0.036;
  const baseZ = -BD + 0.01;

  // Inner dark sub-chassis inside polycarbonate box
  const ctrlGroup = new THREE.Group();
  ctrlGroup.position.set(ctrlBoxCenterX, 0.004, baseZ);
  group.add(ctrlGroup);

  // ESP32-S3 vertical PCB (left half of polycarbonate box)
  const { texture: espPcbTex, redraw: redrawEspPcb } = createPcbTexture(
    '#0e6a3a',
    '#209a58',
    'ESP32-S3',
    'MAIN CTRL'
  );
  redrawFns.push(redrawEspPcb);
  const espPcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.095, 0.125, 0.005),
    [
      darkChassisMat,
      darkChassisMat,
      darkChassisMat,
      darkChassisMat,
      new THREE.MeshStandardMaterial({ map: espPcbTex, roughness: 0.44, metalness: 0.18 }),
      darkChassisMat,
    ]
  );
  espPcb.position.set(-0.048, 0, 0.004);
  espPcb.userData = { rearRepairModule: 'esp32' as RearRepairModuleKind };
  ctrlGroup.add(espPcb);
  moduleHitMeshes.push(espPcb);

  const rfCan = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.044, 0.008), metalCanMat);
  rfCan.position.set(-0.048, 0.012, 0.009);
  rfCan.userData = { rearRepairModule: 'esp32' as RearRepairModuleKind };
  ctrlGroup.add(rfCan);
  moduleHitMeshes.push(rfCan);

  const espPowerLedMat = new THREE.MeshStandardMaterial({
    color: '#22c55e',
    emissive: '#22c55e',
    emissiveIntensity: 1.4,
  });
  const espPowerLed = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 10, 10), espPowerLedMat);
  espPowerLed.position.set(-0.072, -0.032, 0.01);
  ctrlGroup.add(espPowerLed);

  const espActivityLedMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#ef4444',
    emissiveIntensity: 1.2,
  });
  const espActLed = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 10, 10), espActivityLedMat);
  espActLed.position.set(-0.025, -0.032, 0.01);
  ctrlGroup.add(espActLed);

  // AI Vision Core PCB + mini finned heatsink + spinning fan (right half of polycarbonate box)
  const { texture: aiPcbTex, redraw: redrawAiPcb } = createPcbTexture(
    '#123763',
    '#2563a6',
    'AI VISION',
    'USB · NPU'
  );
  redrawFns.push(redrawAiPcb);
  const aiPcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.095, 0.125, 0.005),
    [
      darkChassisMat,
      darkChassisMat,
      darkChassisMat,
      darkChassisMat,
      new THREE.MeshStandardMaterial({ map: aiPcbTex, roughness: 0.44, metalness: 0.2 }),
      darkChassisMat,
    ]
  );
  aiPcb.position.set(0.052, 0, 0.004);
  aiPcb.userData = { rearRepairModule: 'ai' as RearRepairModuleKind };
  ctrlGroup.add(aiPcb);
  moduleHitMeshes.push(aiPcb);

  const hsBase = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.054, 0.006), heatsinkMat);
  hsBase.position.set(0.052, 0.004, 0.008);
  hsBase.userData = { rearRepairModule: 'ai' as RearRepairModuleKind };
  ctrlGroup.add(hsBase);
  moduleHitMeshes.push(hsBase);

  for (let i = -2; i <= 2; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.003, 0.009), heatsinkMat);
    fin.position.set(0.052, 0.004 + i * 0.01, 0.014);
    ctrlGroup.add(fin);
  }

  const fanHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.006, 20), chipMat);
  fanHousing.rotation.x = Math.PI / 2;
  fanHousing.position.set(0.052, 0.004, 0.019);
  fanHousing.userData = { rearRepairModule: 'ai' as RearRepairModuleKind };
  ctrlGroup.add(fanHousing);
  moduleHitMeshes.push(fanHousing);

  const fanRotor = new THREE.Group();
  fanRotor.position.set(0.052, 0.004, 0.023);
  const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.004, 12), metalCanMat);
  fanHub.rotation.x = Math.PI / 2;
  fanRotor.add(fanHub);
  for (let b = 0; b < 5; b++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.0045, 0.0018), frameMat);
    const ang = (b / 5) * Math.PI * 2;
    blade.position.set(Math.cos(ang) * 0.01, Math.sin(ang) * 0.01, 0);
    blade.rotation.z = ang + 0.35;
    fanRotor.add(blade);
  }
  ctrlGroup.add(fanRotor);

  const aiBoardLedMat = new THREE.MeshStandardMaterial({
    color: '#22c55e',
    emissive: '#22c55e',
    emissiveIntensity: 1.5,
  });
  const aiBoardLed = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 10, 10), aiBoardLedMat);
  aiBoardLed.position.set(0.022, -0.036, 0.01);
  ctrlGroup.add(aiBoardLed);

  // Transparent polycarbonate cover shell & corner standoffs (click-transparent for repair)
  const polyLid = new THREE.Mesh(
    new RoundedBoxGeometry(encW, encH, encD, 2, 0.004),
    polycarbonateMat
  );
  polyLid.position.set(0.002, 0, encD / 2 - 0.002);
  polyLid.raycast = () => {};
  ctrlGroup.add(polyLid);

  const polyRim = new THREE.Mesh(
    new RoundedBoxGeometry(encW + 0.008, encH + 0.008, 0.005, 1, 0.002),
    darkChassisMat
  );
  polyRim.position.set(0.002, 0, 0.001);
  polyRim.raycast = () => {};
  ctrlGroup.add(polyRim);

  for (const sx of [-encW / 2 + 0.01, encW / 2 - 0.01]) {
    for (const sy of [-encH / 2 + 0.01, encH / 2 - 0.01]) {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, encD + 0.004, 10), metalCanMat);
      screw.rotation.x = Math.PI / 2;
      screw.position.set(0.002 + sx, sy, encD / 2 - 0.001);
      screw.raycast = () => {};
      ctrlGroup.add(screw);
    }
  }

  // 4. Center-Right Zone: Perforated 12V Switching PSU Cage (Image 3)
  const psuTex = createPsuCageTexture();
  const psuCage = new THREE.Mesh(
    new THREE.BoxGeometry(0.118, 0.132, 0.034),
    [
      metalCanMat,
      metalCanMat,
      metalCanMat,
      metalCanMat,
      new THREE.MeshStandardMaterial({ map: psuTex, roughness: 0.4, metalness: 0.52 }),
      metalCanMat,
    ]
  );
  psuCage.position.set(0.072, 0.004, -BD + 0.025);
  psuCage.castShadow = true;
  psuCage.receiveShadow = true;
  group.add(psuCage);

  const psuTerms = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.016, 0.02), chipMat);
  psuTerms.position.set(0.072, -0.07, -BD + 0.019);
  group.add(psuTerms);

  // 5. Far-Right Zone: Compact 3-Channel Relay & DIN Reset Breaker
  const relayGroup = new THREE.Group();
  relayGroup.position.set(0.184, 0.026, -BD + 0.014);
  group.add(relayGroup);

  const relayBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.074, 0.088, 0.005),
    new THREE.MeshStandardMaterial({ color: '#173357', roughness: 0.48, metalness: 0.18 })
  );
  relayBoard.userData = { rearRepairModule: 'servo' as RearRepairModuleKind };
  relayGroup.add(relayBoard);
  moduleHitMeshes.push(relayBoard);

  const relayLedMats = {} as Record<BinId, THREE.MeshStandardMaterial>;
  const relayOrder: BinId[] = ['organic', 'recycle', 'residual'];
  relayOrder.forEach((binId, idx) => {
    const rx = -0.02 + idx * 0.02;
    const cube = new THREE.Mesh(new RoundedBoxGeometry(0.016, 0.024, 0.016, 2, 0.002), blueRelayMat);
    cube.position.set(rx, -0.01, 0.01);
    cube.userData = { rearRepairModule: 'servo' as RearRepairModuleKind };
    relayGroup.add(cube);
    moduleHitMeshes.push(cube);

    const ledMat = new THREE.MeshStandardMaterial({
      color: '#22c55e',
      emissive: '#22c55e',
      emissiveIntensity: 0.6,
    });
    relayLedMats[binId] = ledMat;
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.0035, 10, 10), ledMat);
    led.position.set(rx, 0.016, 0.008);
    relayGroup.add(led);
  });

  // Breaker & amber reset switch beneath relay strip
  const breakerGroup = new THREE.Group();
  breakerGroup.position.set(0.184, -0.056, -BD + 0.018);
  group.add(breakerGroup);

  const breakerHousing = new THREE.Mesh(
    new RoundedBoxGeometry(0.072, 0.052, 0.022, 2, 0.003),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5, metalness: 0.25 })
  );
  breakerHousing.userData = { rearRepairModule: 'breaker' as RearRepairModuleKind };
  breakerGroup.add(breakerHousing);
  moduleHitMeshes.push(breakerHousing);

  const breakerLedMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#ef4444',
    emissiveIntensity: 0.85,
    roughness: 0.3,
  });
  const rocker = new THREE.Mesh(new RoundedBoxGeometry(0.026, 0.024, 0.012, 2, 0.002), breakerLedMat);
  rocker.position.set(-0.014, 0, 0.013);
  rocker.userData = { rearRepairModule: 'breaker' as RearRepairModuleKind };
  breakerGroup.add(rocker);
  moduleHitMeshes.push(rocker);

  const resetCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.012, 0.012, 16),
    new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#f59e0b',
      emissiveIntensity: 0.5,
      roughness: 0.3,
    })
  );
  resetCap.rotation.x = Math.PI / 2;
  resetCap.position.set(0.016, 0, 0.013);
  resetCap.userData = { rearRepairModule: 'breaker' as RearRepairModuleKind };
  breakerGroup.add(resetCap);
  moduleHitMeshes.push(resetCap);

  // 6. Clean Dark & Color-Coded Wiring Harnesses Inside Upper Hatch
  const wz = -BD + 0.011;
  addWire(
    group,
    [
      [0.072, -0.072, wz + 0.006],
      [0.072, -0.092, wz + 0.006],
      [0.14, -0.092, wz + 0.006],
      [0.14, -0.098, wz + 0.004],
    ],
    '#111827',
    0.0036
  );
  addWire(
    group,
    [
      [0.05, -0.072, wz + 0.005],
      [0.02, -0.088, wz + 0.006],
      [-0.08, -0.088, wz + 0.006],
      [-0.14, -0.096, wz + 0.004],
    ],
    '#1f2937',
    0.0038
  );
  addWire(
    group,
    [
      [-0.05, -0.068, wz + 0.008],
      [-0.02, -0.082, wz + 0.008],
      [0.02, -0.096, wz + 0.006],
    ],
    '#eab308',
    0.0026
  );
  addWire(
    group,
    [
      [0.11, -0.072, wz + 0.006],
      [0.14, -0.082, wz + 0.008],
      [0.184, -0.082, wz + 0.008],
      [0.184, -0.068, wz + 0.008],
    ],
    '#dc2626',
    0.0028
  );
  addWire(
    group,
    [
      [0.16, 0.065, wz + 0.008],
      [0.08, 0.082, wz + 0.01],
      [-0.05, 0.068, wz + 0.008],
    ],
    '#38bdf8',
    0.0024
  );

  // 7. Right-Hinged Maintenance Hatch Door (hinged at +BW/2 local = right side in rear view, opens right!)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(BW / 2, 0, 0.006);
  group.add(doorPivot);

  const { texture: doorOuterTex, redraw: redrawDoor } = createRearDoorOuterTexture();
  redrawFns.push(redrawDoor);
  const doorOuterMat = new THREE.MeshStandardMaterial({
    map: doorOuterTex,
    roughness: 0.48,
    metalness: 0.05,
  });

  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(BW - 0.004, BH - 0.004, 0.01), [
    frameMat,
    frameMat,
    frameMat,
    frameMat,
    doorOuterMat,
    whitePanelMat,
  ]);
  doorPanel.position.set(-BW / 2, 0, 0);
  doorPanel.castShadow = true;
  doorPanel.receiveShadow = true;
  doorPanel.userData = { toggleRearDoor: true };
  doorPanel.name = 'rear-service-door';
  doorPivot.add(doorPanel);
  doorHitMeshes.push(doorPanel);

  // 2 small brushed silver barrel hinges along the right vertical hinge edge (x_local ≈ -0.004)
  const hingeGeo = new THREE.CylinderGeometry(0.0065, 0.0065, 0.032, 12);
  for (const hy of [-0.062, 0.062]) {
    const h = new THREE.Mesh(hingeGeo, metalCanMat);
    h.position.set(-0.003, hy, 0.006);
    doorPivot.add(h);
  }

  // Green & silver quarter-turn latch + metal key assembly on the free edge (x_local = -BW + 0.022),
  // visible on BOTH exterior (chrome bezel) and interior (green toggle tongue + key, matching Image 3!)
  const latchGroup = new THREE.Group();
  latchGroup.position.set(-BW + 0.024, -0.004, 0);
  latchGroup.userData = { toggleRearDoor: true };
  doorPivot.add(latchGroup);

  const lockBody = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.016, 16), metalCanMat);
  lockBody.rotation.x = Math.PI / 2;
  lockBody.userData = { toggleRearDoor: true };
  latchGroup.add(lockBody);
  doorHitMeshes.push(lockBody);

  // Green wing lever on inside of free edge (matches Image 3!)
  const greenCam = new THREE.Mesh(new RoundedBoxGeometry(0.016, 0.034, 0.008, 2, 0.002), latchGreenMat);
  greenCam.position.set(0.002, -0.006, -0.011);
  greenCam.rotation.z = -0.22;
  greenCam.userData = { toggleRearDoor: true };
  latchGroup.add(greenCam);
  doorHitMeshes.push(greenCam);

  // Small dangling silver key beside latch
  const keyShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.024, 8), metalCanMat);
  keyShaft.position.set(-0.01, -0.018, -0.01);
  latchGroup.add(keyShaft);

  // Exterior status pinhole LED right above lock on the left free edge
  const doorStatusLedMat = new THREE.MeshStandardMaterial({
    color: '#22c55e',
    emissive: '#22c55e',
    emissiveIntensity: 1.0,
  });
  const doorLed = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 10, 10), doorStatusLedMat);
  doorLed.position.set(-BW + 0.024, 0.036, 0.007);
  doorPivot.add(doorLed);

  return {
    group,
    doorPivot,
    doorHitMeshes,
    moduleHitMeshes,
    aiBoardLedMat,
    espPowerLedMat,
    espActivityLedMat,
    relayLedMats,
    breakerLedMat,
    doorStatusLedMat,
    fanRotor,
    redraw: () => {
      for (const fn of redrawFns) fn();
    },
  };
}
