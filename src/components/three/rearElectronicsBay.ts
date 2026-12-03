import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { BinId } from './smartBinMeshes';

export type RearRepairModuleKind = 'ai' | 'esp32' | 'servo' | 'breaker';

export const REAR_BAY_SPECS = {
  width: 0.88,
  height: 0.68,
  centerY: 0.72,
  depth: 0.088,
  doorOpenAngle: -2.18,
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

/** Backplate technical diagram & zone labels inside the recessed electronics cabinet. */
function createBackplateTexture(): { texture: THREE.CanvasTexture; redraw: () => void } {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 792;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const redraw = () => {
    if (!ctx) return;
    // Matte dark powder-coated steel electronics chassis
    ctx.fillStyle = '#1b232d';
    ctx.fillRect(0, 0, 1024, 792);

    // Subtle mounting perforation grid
    ctx.fillStyle = 'rgba(148, 163, 184, 0.1)';
    for (let x = 32; x < 1000; x += 28) {
      for (let y = 32; y < 770; y += 28) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Header banner inside cabinet
    ctx.fillStyle = '#0f172a';
    roundedRect(ctx, 20, 18, 984, 54, 8);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 22px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('KHOANG KỸ THUẬT & MẠCH ĐIỆN · NHÓM 06 (3667)', 40, 45);
    ctx.fillStyle = '#f59e0b';
    ctx.textAlign = 'right';
    ctx.font = `700 18px ${FONT}`;
    ctx.fillText('BẢO TRÌ · SỬA CHỮA HỆ THỐNG AI', 984, 45);

    // Subtle silkscreen zone outlines & captions
    const zones: Array<{ x: number; y: number; w: number; h: number; label: string; accent: string }> = [
      { x: 30, y: 92, w: 430, h: 318, label: 'MÔ-ĐUN AI THỊ GIÁC (CAMERA VISION)', accent: '#38bdf8' },
      { x: 486, y: 92, w: 508, h: 318, label: 'BO MẠCH ĐIỀU KHIỂN CHÍNH (ESP32-S3)', accent: '#22c55e' },
      { x: 30, y: 434, w: 430, h: 330, label: 'NGUỒN 12V DC & PIN DỰ PHÒNG 3S', accent: '#eab308' },
      { x: 486, y: 434, w: 300, h: 330, label: 'RƠ-LE & DRIVER 3 NẮP', accent: '#60a5fa' },
      { x: 808, y: 434, w: 186, h: 330, label: 'CẦU DAO / RESET', accent: '#f87171' },
    ];

    for (const z of zones) {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 2;
      roundedRect(ctx, z.x, z.y, z.w, z.h, 8);
      ctx.stroke();

      ctx.fillStyle = z.accent;
      ctx.font = `700 16px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(z.label, z.x + 14, z.y + 22);
    }

    texture.needsUpdate = true;
  };

  redraw();
  return { texture, redraw };
}

/** Detailed copper-trace PCB texture for ESP32 / AI / Relay boards. */
function createPcbTexture(
  baseHex: string,
  traceHex: string,
  title: string,
  subtitle: string
): { texture: THREE.CanvasTexture; redraw: () => void } {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 340;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const redraw = () => {
    if (!ctx) return;
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 340);

    // Copper routing bus traces
    ctx.strokeStyle = traceHex;
    ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const y = 36 + i * 20;
      ctx.beginPath();
      ctx.moveTo(22, y);
      ctx.lineTo(130 + (i % 4) * 26, y);
      ctx.lineTo(165 + (i % 4) * 26, y + (i % 2 === 0 ? 14 : -14));
      ctx.lineTo(486, y + (i % 2 === 0 ? 14 : -14));
      ctx.stroke();
    }

    // Gold plated vias & corner mounting holes
    for (const [mx, my] of [
      [22, 22],
      [490, 22],
      [22, 318],
      [490, 318],
    ]) {
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(mx, my, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(mx, my, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gold pin pad rows along top & bottom
    ctx.fillStyle = '#facc15';
    for (let px = 64; px <= 448; px += 18) {
      ctx.beginPath();
      ctx.arc(px, 28, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, 312, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // White silkscreen border & board title
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 2.5;
    roundedRect(ctx, 10, 10, 492, 320, 8);
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 24px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 34, 62);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.font = `600 16px ${FONT}`;
    ctx.fillText(subtitle, 34, 88);

    texture.needsUpdate = true;
  };

  redraw();
  return { texture, redraw };
}

/** Perforated brushed-aluminum switching power supply cover texture. */
function createPsuCageTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 256, 256);

    // Metallic honeycomb vent holes
    ctx.fillStyle = '#1e293b';
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 10; col++) {
        const cx = 26 + col * 22 + (row % 2) * 8;
        const cy = 26 + row * 17;
        if (cx < 236 && cy < 190) {
          ctx.beginPath();
          ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Yellow safety badge on PSU
    ctx.fillStyle = '#facc15';
    roundedRect(ctx, 20, 198, 216, 42, 6);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = `700 19px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PSU 12V-5A / 5V', 128, 219);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Crisp outer rear service door texture (vent louvers + maintenance badge). */
function createRearDoorOuterTexture(): { texture: THREE.CanvasTexture; redraw: () => void } {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 792;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const redraw = () => {
    if (!ctx) return;
    // Matches the matte white PVC composite cabinet panels
    ctx.fillStyle = '#f2f4f5';
    ctx.fillRect(0, 0, 1024, 792);

    // Subtle inset panel bevel border
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 6;
    roundedRect(ctx, 18, 18, 988, 756, 10);
    ctx.stroke();

    // Top & bottom horizontal cooling louver vents
    const drawLouvers = (startY: number) => {
      for (let i = 0; i < 6; i++) {
        const y = startY + i * 20;
        ctx.fillStyle = '#334155';
        roundedRect(ctx, 160, y, 704, 8, 4);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.fillRect(162, y + 8, 700, 2);
      }
    };
    drawLouvers(76);
    drawLouvers(600);

    // Central industrial technical service plate
    ctx.fillStyle = '#18222d';
    roundedRect(ctx, 216, 266, 592, 248, 14);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Amber safety accent bar at top of badge
    ctx.fillStyle = '#f59e0b';
    roundedRect(ctx, 232, 282, 560, 12, 6);
    ctx.fill();

    // Technical lightning / circuit emblem
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(298, 326);
    ctx.lineTo(270, 386);
    ctx.lineTo(296, 386);
    ctx.lineTo(282, 438);
    ctx.lineTo(324, 372);
    ctx.lineTo(298, 372);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `700 28px ${FONT}`;
    ctx.fillText('KHOANG KỸ THUẬT & MẠCH ĐIỆN', 348, 344);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = `600 21px ${FONT}`;
    ctx.fillText('ESP32-S3 · AI Vision · Driver 3 nắp · 12V DC', 348, 388);

    ctx.fillStyle = '#38bdf8';
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText('▸ Bấm trực tiếp vào cửa để mở kiểm tra & sửa chữa', 348, 434);

    ctx.fillStyle = '#94a3b8';
    ctx.font = `600 17px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('NHÓM 06 · 3667 · KHOANG KHÓA BẢO VỆ BO MẠCH', 512, 484);

    texture.needsUpdate = true;
  };

  redraw();
  return { texture, redraw };
}

function addWire(
  parent: THREE.Object3D,
  points: Array<[number, number, number]>,
  color: string,
  radius = 0.0042
) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, 18, radius, 8, false);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.48, metalness: 0.08 });
  const mesh = new THREE.Mesh(geo, mat);
  parent.add(mesh);
  return mesh;
}

/**
 * Builds the rear lockable maintenance frame and detailed 3D electronics cabinet
 * (AI Vision module with finned heatsink & fan, ESP32-S3 controller, 3-channel relay/servo board,
 * 12V PSU cage, Li-ion backup battery, physical reset breaker, and 3D wiring harnesses).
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

  // Mounted at the rear face (z = -cabinetDepth / 2), rotated 180° around Y so local +Z faces rear viewer
  const group = new THREE.Group();
  group.position.set(0, BY, -cabinetDepth / 2);
  group.rotation.y = Math.PI;

  const darkChassisMat = new THREE.MeshStandardMaterial({
    color: '#1e2630',
    roughness: 0.65,
    metalness: 0.45,
  });
  const heatsinkMat = new THREE.MeshStandardMaterial({
    color: '#14181f',
    roughness: 0.35,
    metalness: 0.78,
  });
  const metalCanMat = new THREE.MeshStandardMaterial({
    color: '#d8e0e8',
    roughness: 0.25,
    metalness: 0.88,
  });
  const chipMat = new THREE.MeshStandardMaterial({
    color: '#11161d',
    roughness: 0.42,
    metalness: 0.2,
  });
  const greenTerminalMat = new THREE.MeshStandardMaterial({
    color: '#16a34a',
    roughness: 0.48,
  });
  const blueRelayMat = new THREE.MeshStandardMaterial({
    color: '#1d6ce0',
    roughness: 0.38,
    metalness: 0.08,
  });

  // 1. Brushed aluminum outer maintenance frame (1 khung cửa bảo trì)
  const ft = 0.026;
  const addFrameBar = (size: [number, number, number], pos: [number, number, number]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...size), frameMat);
    m.position.set(...pos);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  };
  addFrameBar([BW + ft * 2, ft, 0.022], [0, BH / 2 + ft / 2, 0.002]);
  addFrameBar([BW + ft * 2, ft, 0.022], [0, -BH / 2 - ft / 2, 0.002]);
  addFrameBar([ft, BH, 0.022], [-BW / 2 - ft / 2, 0, 0.002]);
  addFrameBar([ft, BH, 0.022], [BW / 2 + ft / 2, 0, 0.002]);

  // 8 stainless corner rivets on the rear service frame
  const rivetGeo = new THREE.CylinderGeometry(0.0038, 0.0038, 0.003, 10);
  for (const rx of [-BW / 2 - ft / 2, BW / 2 + ft / 2]) {
    for (const ry of [-BH / 2 - ft / 2, -BH / 4, BH / 4, BH / 2 + ft / 2]) {
      const rv = new THREE.Mesh(rivetGeo, rivetMat);
      rv.rotation.x = Math.PI / 2;
      rv.position.set(rx, ry, 0.014);
      group.add(rv);
    }
  }

  // 2. Sealed recessed dark steel chassis enclosure (isolated from the 3 waste bins!)
  const { texture: backTex, redraw: redrawBack } = createBackplateTexture();
  redrawFns.push(redrawBack);
  const backplate = new THREE.Mesh(
    new THREE.PlaneGeometry(BW - 0.008, BH - 0.008),
    new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.65, metalness: 0.25 })
  );
  backplate.position.set(0, 0, -BD + 0.006);
  backplate.receiveShadow = true;
  group.add(backplate);

  // Solid rear bulkhead behind backplate + 4 inner side walls
  const addWall = (size: [number, number, number], pos: [number, number, number]) => {
    const w = new THREE.Mesh(new THREE.BoxGeometry(...size), darkChassisMat);
    w.position.set(...pos);
    w.receiveShadow = true;
    group.add(w);
  };
  addWall([BW, BH, 0.008], [0, 0, -BD]);
  addWall([BW, 0.01, BD], [0, BH / 2 - 0.005, -BD / 2]);
  addWall([BW, 0.01, BD], [0, -BH / 2 + 0.005, -BD / 2]);
  addWall([0.01, BH, BD], [-BW / 2 + 0.005, 0, -BD / 2]);
  addWall([0.01, BH, BD], [BW / 2 - 0.005, 0, -BD / 2]);

  // Horizontal silver DIN mounting rails
  for (const railY of [0.145, -0.155]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(BW - 0.04, 0.022, 0.007), frameMat);
    rail.position.set(0, railY, -BD + 0.01);
    group.add(rail);
  }

  // 3. Top-Left: Edge AI Vision Compute Module (dark navy PCB + finned black heatsink + spinning fan)
  const aiGroup = new THREE.Group();
  aiGroup.position.set(-0.215, 0.145, -BD + 0.019);
  group.add(aiGroup);

  const { texture: aiPcbTex, redraw: redrawAiPcb } = createPcbTexture(
    '#123763',
    '#2563a6',
    'AI VISION CORE',
    'CV-NPU · USB CAM'
  );
  redrawFns.push(redrawAiPcb);

  const aiPcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.295, 0.185, 0.006),
    [
      darkChassisMat,
      darkChassisMat,
      darkChassisMat,
      darkChassisMat,
      new THREE.MeshStandardMaterial({ map: aiPcbTex, roughness: 0.45, metalness: 0.2 }),
      darkChassisMat,
    ]
  );
  aiPcb.userData = { rearRepairModule: 'ai' as RearRepairModuleKind };
  aiGroup.add(aiPcb);
  moduleHitMeshes.push(aiPcb);

  // Finned black anodized aluminum heatsink (7 crisp fins)
  const hsBase = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.095, 0.008), heatsinkMat);
  hsBase.position.set(0.032, -0.015, 0.007);
  hsBase.userData = { rearRepairModule: 'ai' as RearRepairModuleKind };
  aiGroup.add(hsBase);
  moduleHitMeshes.push(hsBase);

  for (let i = -3; i <= 3; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.0045, 0.016), heatsinkMat);
    fin.position.set(0.032, -0.015 + i * 0.013, 0.017);
    aiGroup.add(fin);
  }

  // Miniature cooling fan mounted atop the heatsink
  const fanHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.01, 24), chipMat);
  fanHousing.rotation.x = Math.PI / 2;
  fanHousing.position.set(0.032, -0.015, 0.027);
  fanHousing.userData = { rearRepairModule: 'ai' as RearRepairModuleKind };
  aiGroup.add(fanHousing);
  moduleHitMeshes.push(fanHousing);

  const fanRotor = new THREE.Group();
  fanRotor.position.set(0.032, -0.015, 0.033);
  const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.006, 14), metalCanMat);
  fanHub.rotation.x = Math.PI / 2;
  fanRotor.add(fanHub);
  for (let b = 0; b < 5; b++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.007, 0.002), frameMat);
    const ang = (b / 5) * Math.PI * 2;
    blade.position.set(Math.cos(ang) * 0.017, Math.sin(ang) * 0.017, 0);
    blade.rotation.z = ang + 0.35;
    fanRotor.add(blade);
  }
  aiGroup.add(fanRotor);

  // Side USB/Ethernet ports + AI Vision status LED
  const usbPort = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.032, 0.018), metalCanMat);
  usbPort.position.set(-0.11, -0.045, 0.012);
  aiGroup.add(usbPort);

  const aiBoardLedMat = new THREE.MeshStandardMaterial({
    color: '#22c55e',
    emissive: '#22c55e',
    emissiveIntensity: 1.3,
  });
  const aiBoardLed = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 10, 10), aiBoardLedMat);
  aiBoardLed.position.set(-0.11, 0.042, 0.009);
  aiGroup.add(aiBoardLed);

  // 4. Top-Right: ESP32-S3 Main Controller PCB (classic emerald green PCB + RF shield can + caps)
  const espGroup = new THREE.Group();
  espGroup.position.set(0.205, 0.145, -BD + 0.019);
  group.add(espGroup);

  const { texture: espPcbTex, redraw: redrawEspPcb } = createPcbTexture(
    '#0e6a3a',
    '#209a58',
    'ESP32-S3 MAIN',
    'WIFI · IO · SERVO BUS'
  );
  redrawFns.push(redrawEspPcb);

  const espPcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.295, 0.185, 0.006),
    [
      darkChassisMat,
      darkChassisMat,
      darkChassisMat,
      darkChassisMat,
      new THREE.MeshStandardMaterial({ map: espPcbTex, roughness: 0.44, metalness: 0.18 }),
      darkChassisMat,
    ]
  );
  espPcb.userData = { rearRepairModule: 'esp32' as RearRepairModuleKind };
  espGroup.add(espPcb);
  moduleHitMeshes.push(espPcb);

  // Metallic ESP32 RF shield module + black PCB antenna tab
  const rfCan = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.068, 0.011), metalCanMat);
  rfCan.position.set(-0.045, -0.015, 0.009);
  rfCan.userData = { rearRepairModule: 'esp32' as RearRepairModuleKind };
  espGroup.add(rfCan);
  moduleHitMeshes.push(rfCan);

  const antStrip = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.066, 0.006), chipMat);
  antStrip.position.set(-0.092, -0.015, 0.007);
  espGroup.add(antStrip);

  // Secondary IC chip + electrolytic capacitors + header strip
  const icChip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.008), chipMat);
  icChip.position.set(0.058, -0.015, 0.007);
  espGroup.add(icChip);

  const capGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.02, 14);
  for (let c = 0; c < 3; c++) {
    const cap = new THREE.Mesh(capGeo, chipMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(0.112, 0.03 - c * 0.028, 0.013);
    espGroup.add(cap);
    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.002, 14), metalCanMat);
    capTop.rotation.x = Math.PI / 2;
    capTop.position.set(0.112, 0.03 - c * 0.028, 0.0235);
    espGroup.add(capTop);
  }

  // Dual black GPIO pin header bars
  for (const hy of [-0.072, 0.072]) {
    const hdr = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.012, 0.012), chipMat);
    hdr.position.set(0, hy, 0.009);
    espGroup.add(hdr);
  }

  const espPowerLedMat = new THREE.MeshStandardMaterial({
    color: '#22c55e',
    emissive: '#22c55e',
    emissiveIntensity: 1.3,
  });
  const espPowerLed = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 10, 10), espPowerLedMat);
  espPowerLed.position.set(0.055, 0.038, 0.009);
  espGroup.add(espPowerLed);

  const espActivityLedMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#38bdf8',
    emissiveIntensity: 1.2,
  });
  const espActLed = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 10, 10), espActivityLedMat);
  espActLed.position.set(0.078, 0.038, 0.009);
  espGroup.add(espActLed);

  // 5. Bottom-Left: 12V Switching PSU Cage + 3S Li-ion Backup Battery Pack
  const psuTex = createPsuCageTexture();
  const psuCage = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.17, 0.044),
    [
      metalCanMat,
      metalCanMat,
      metalCanMat,
      metalCanMat,
      new THREE.MeshStandardMaterial({ map: psuTex, roughness: 0.4, metalness: 0.5 }),
      metalCanMat,
    ]
  );
  psuCage.position.set(-0.29, -0.155, -BD + 0.03);
  group.add(psuCage);

  // Screw terminal rail beneath PSU
  const psuTerms = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.022, 0.024), chipMat);
  psuTerms.position.set(-0.29, -0.252, -BD + 0.022);
  group.add(psuTerms);

  // Blue shrink-wrapped 3-cell 18650 Backup Battery Pack
  const battMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.35, metalness: 0.1 });
  const battGroup = new THREE.Group();
  battGroup.position.set(-0.115, -0.165, -BD + 0.026);
  for (let i = -1; i <= 1; i++) {
    const cell = new THREE.Mesh(new THREE.CylinderGeometry(0.0155, 0.0155, 0.142, 16), battMat);
    cell.position.set(i * 0.032, 0, 0);
    battGroup.add(cell);
  }
  const battStrap = new THREE.Mesh(new THREE.BoxGeometry(0.104, 0.024, 0.035), chipMat);
  battGroup.add(battStrap);
  group.add(battGroup);

  // 6. Bottom Mid-Right: 3-Channel Relay & Servo Driver Board (Hữu cơ · Tái chế · Rác còn lại)
  const relayGroup = new THREE.Group();
  relayGroup.position.set(0.115, -0.155, -BD + 0.019);
  group.add(relayGroup);

  const { texture: relayPcbTex, redraw: redrawRelayPcb } = createPcbTexture(
    '#173357',
    '#2f5b96',
    'SERVO / RELAY 3CH',
    'M1 HỮU CƠ · M2 TÁI CHẾ · M3 CÒN LẠI'
  );
  redrawFns.push(redrawRelayPcb);

  const relayPcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.225, 0.165, 0.006),
    [
      darkChassisMat,
      darkChassisMat,
      darkChassisMat,
      darkChassisMat,
      new THREE.MeshStandardMaterial({ map: relayPcbTex, roughness: 0.46, metalness: 0.18 }),
      darkChassisMat,
    ]
  );
  relayPcb.userData = { rearRepairModule: 'servo' as RearRepairModuleKind };
  relayGroup.add(relayPcb);
  moduleHitMeshes.push(relayPcb);

  const relayLedMats = {} as Record<BinId, THREE.MeshStandardMaterial>;
  const relayOrder: BinId[] = ['organic', 'recycle', 'residual'];
  relayOrder.forEach((binId, idx) => {
    const rx = -0.064 + idx * 0.064;
    const cube = new THREE.Mesh(new RoundedBoxGeometry(0.042, 0.048, 0.024, 2, 0.003), blueRelayMat);
    cube.position.set(rx, -0.012, 0.015);
    cube.userData = { rearRepairModule: 'servo' as RearRepairModuleKind };
    relayGroup.add(cube);
    moduleHitMeshes.push(cube);

    const ledMat = new THREE.MeshStandardMaterial({
      color: '#22c55e',
      emissive: '#22c55e',
      emissiveIntensity: 0.6,
    });
    relayLedMats[binId] = ledMat;
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.0052, 10, 10), ledMat);
    led.position.set(rx, 0.026, 0.009);
    relayGroup.add(led);
  });

  // Green screw terminal block along bottom edge of relay PCB
  const termBlock = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.022, 0.018), greenTerminalMat);
  termBlock.position.set(0, -0.066, 0.012);
  relayGroup.add(termBlock);

  // 7. Bottom-Right: Physical DIN Maintenance Breaker & Emergency Repair Switch
  const breakerGroup = new THREE.Group();
  breakerGroup.position.set(0.325, -0.155, -BD + 0.028);
  group.add(breakerGroup);

  const breakerHousing = new THREE.Mesh(
    new RoundedBoxGeometry(0.118, 0.175, 0.038, 2, 0.005),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5, metalness: 0.25 })
  );
  breakerHousing.userData = { rearRepairModule: 'breaker' as RearRepairModuleKind };
  breakerGroup.add(breakerHousing);
  moduleHitMeshes.push(breakerHousing);

  // Red illuminated rocker breaker switch
  const breakerLedMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#ef4444',
    emissiveIntensity: 0.85,
    roughness: 0.3,
  });
  const rocker = new THREE.Mesh(new RoundedBoxGeometry(0.068, 0.042, 0.016, 2, 0.003), breakerLedMat);
  rocker.position.set(0, 0.034, 0.024);
  rocker.rotation.x = -0.18;
  rocker.userData = { rearRepairModule: 'breaker' as RearRepairModuleKind };
  breakerGroup.add(rocker);
  moduleHitMeshes.push(rocker);

  // Tactile amber/emerald hardware RESET / REPAIR button below rocker
  const resetCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.022, 0.016, 20),
    new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#f59e0b',
      emissiveIntensity: 0.45,
      roughness: 0.32,
    })
  );
  resetCap.rotation.x = Math.PI / 2;
  resetCap.position.set(0, -0.036, 0.024);
  resetCap.userData = { rearRepairModule: 'breaker' as RearRepairModuleKind };
  breakerGroup.add(resetCap);
  moduleHitMeshes.push(resetCap);

  // 8. Realistic 3D Color-Coded Wiring Harnesses connecting all modules
  const wz = -BD + 0.016;
  // Red +12V bus from PSU -> Breaker -> ESP32 & Relay
  addWire(
    group,
    [
      [-0.25, -0.25, wz + 0.004],
      [-0.22, -0.295, wz + 0.006],
      [0.325, -0.295, wz + 0.006],
      [0.325, -0.24, wz + 0.008],
    ],
    '#dc2626',
    0.0048
  );
  // Black GND bus from PSU -> Battery -> Relay -> ESP32
  addWire(
    group,
    [
      [-0.32, -0.25, wz + 0.004],
      [-0.32, -0.305, wz + 0.005],
      [0.115, -0.305, wz + 0.005],
      [0.115, -0.235, wz + 0.006],
    ],
    '#111827',
    0.0048
  );
  // Yellow 5V regulated feed from Breaker -> ESP32 -> AI Core
  addWire(
    group,
    [
      [0.325, -0.068, wz + 0.006],
      [0.34, 0.02, wz + 0.008],
      [0.24, 0.055, wz + 0.008],
      [-0.06, 0.055, wz + 0.008],
      [-0.14, 0.06, wz + 0.008],
    ],
    '#facc15',
    0.0042
  );
  // UART / USB data bus between AI Vision Core & ESP32-S3
  addWire(
    group,
    [
      [-0.068, 0.16, wz + 0.009],
      [-0.005, 0.19, wz + 0.014],
      [0.058, 0.16, wz + 0.009],
    ],
    '#38bdf8',
    0.004
  );
  addWire(
    group,
    [
      [-0.068, 0.13, wz + 0.009],
      [-0.005, 0.11, wz + 0.013],
      [0.058, 0.13, wz + 0.009],
    ],
    '#f97316',
    0.0038
  );
  // Color-coded 3-lid servo harness (Green, Blue, Gray) routing from Relay up to lid actuators
  addWire(
    group,
    [
      [0.051, -0.22, wz + 0.009],
      [0.02, -0.04, wz + 0.011],
      [-0.02, 0.25, wz + 0.011],
      [-0.04, 0.325, wz + 0.006],
    ],
    '#22c55e',
    0.0038
  );
  addWire(
    group,
    [
      [0.115, -0.22, wz + 0.009],
      [0.04, -0.04, wz + 0.012],
      [0.0, 0.25, wz + 0.012],
      [0.0, 0.325, wz + 0.006],
    ],
    '#3b82f6',
    0.0038
  );
  addWire(
    group,
    [
      [0.179, -0.22, wz + 0.009],
      [0.06, -0.04, wz + 0.011],
      [0.02, 0.25, wz + 0.011],
      [0.04, 0.325, wz + 0.006],
    ],
    '#94a3b8',
    0.0038
  );
  // Upward camera & LCD ribbon cable from AI Vision board into top header grommet
  addWire(
    group,
    [
      [-0.215, 0.238, wz + 0.009],
      [-0.215, 0.295, wz + 0.013],
      [-0.16, 0.325, wz + 0.006],
    ],
    '#e2e8f0',
    0.0055
  );

  // 9. Hinged Rear Maintenance Access Door (swings smoothly open to the left!)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-BW / 2, 0, 0.006);
  group.add(doorPivot);

  const { texture: doorOuterTex, redraw: redrawDoor } = createRearDoorOuterTexture();
  redrawFns.push(redrawDoor);
  const doorOuterMat = new THREE.MeshStandardMaterial({
    map: doorOuterTex,
    roughness: 0.48,
    metalness: 0.05,
  });
  const doorInnerMat = new THREE.MeshStandardMaterial({
    color: '#25313e',
    roughness: 0.62,
    metalness: 0.25,
  });

  // Compact printed wiring legend / schematic card mounted on the inside of the rear maintenance door
  const innerCardCanvas = document.createElement('canvas');
  innerCardCanvas.width = 512;
  innerCardCanvas.height = 384;
  const ictx = innerCardCanvas.getContext('2d');
  if (ictx) {
    ictx.fillStyle = '#f8fafc';
    roundedRect(ictx, 0, 0, 512, 384, 14);
    ictx.fill();
    ictx.strokeStyle = '#1e293b';
    ictx.lineWidth = 6;
    roundedRect(ictx, 8, 8, 496, 368, 10);
    ictx.stroke();

    ictx.fillStyle = '#0f172a';
    ictx.fillRect(16, 16, 480, 54);
    ictx.fillStyle = '#ffffff';
    ictx.font = `700 21px ${FONT}`;
    ictx.textAlign = 'center';
    ictx.textBaseline = 'middle';
    ictx.fillText('SƠ ĐỒ DÂY & HƯỚNG DẪN SỬA CHỮA', 256, 44);

    const legend: Array<[string, string]> = [
      ['#dc2626', 'Dây Đỏ: Nguồn chính +12V DC (PSU → Cầu dao)'],
      ['#111827', 'Dây Đen: Mass chung GND (0V)'],
      ['#eab308', 'Dây Vàng: Nguồn 5V ổn áp (ESP32 & AI Core)'],
      ['#0284c7', 'Dây Xanh dương / Cam: Bus UART · Camera AI'],
      ['#16a34a', 'Cáp Xanh lá / Dương / Xám: Tín hiệu 3 nắp ngăn'],
    ];
    ictx.textAlign = 'left';
    legend.forEach(([hex, text], i) => {
      const ly = 108 + i * 44;
      ictx.fillStyle = hex;
      roundedRect(ictx, 28, ly - 10, 34, 20, 4);
      ictx.fill();
      ictx.fillStyle = '#1e293b';
      ictx.font = `600 17px ${FONT}`;
      ictx.fillText(text, 74, ly);
    });

    ictx.fillStyle = '#fef3c7';
    roundedRect(ictx, 24, 322, 464, 42, 6);
    ictx.fill();
    ictx.fillStyle = '#92400e';
    ictx.font = `700 16px ${FONT}`;
    ictx.textAlign = 'center';
    ictx.fillText('Bấm bo mạch hoặc Cầu dao vàng để tự kiểm tra & Reset', 256, 343);
  }
  const innerCardTex = new THREE.CanvasTexture(innerCardCanvas);
  innerCardTex.colorSpace = THREE.SRGBColorSpace;
  innerCardTex.anisotropy = 4;

  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(BW - 0.004, BH - 0.004, 0.012), [
    frameMat,
    frameMat,
    frameMat,
    frameMat,
    doorOuterMat,
    doorInnerMat,
  ]);
  doorPanel.position.set(BW / 2, 0, 0);
  doorPanel.castShadow = true;
  doorPanel.receiveShadow = true;
  doorPanel.userData = { toggleRearDoor: true };
  doorPanel.name = 'rear-service-door';
  doorPivot.add(doorPanel);
  doorHitMeshes.push(doorPanel);

  // Wiring schematic pocket mounted cleanly on the interior surface of the rear door
  const innerCard = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.345),
    new THREE.MeshStandardMaterial({ map: innerCardTex, roughness: 0.55 })
  );
  innerCard.rotation.y = Math.PI;
  innerCard.position.set(BW / 2, 0.02, -0.0075);
  innerCard.userData = { toggleRearDoor: true };
  doorPivot.add(innerCard);
  doorHitMeshes.push(innerCard);

  // 2 brushed-silver barrel hinges on the left vertical edge
  const hingeGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.052, 14);
  for (const hy of [-0.21, 0.21]) {
    const h = new THREE.Mesh(hingeGeo, metalCanMat);
    h.position.set(0.004, hy, 0.009);
    doorPivot.add(h);
  }

  // Brushed chrome vertical pull handle & cam key-lock on the right edge
  const handleBar = new THREE.Mesh(new RoundedBoxGeometry(0.016, 0.13, 0.022, 2, 0.004), metalCanMat);
  handleBar.position.set(BW - 0.042, 0, 0.014);
  handleBar.castShadow = true;
  handleBar.userData = { toggleRearDoor: true };
  doorPivot.add(handleBar);
  doorHitMeshes.push(handleBar);

  const lockCylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.01, 18), metalCanMat);
  lockCylinder.rotation.x = Math.PI / 2;
  lockCylinder.position.set(BW - 0.042, 0.105, 0.009);
  lockCylinder.userData = { toggleRearDoor: true };
  doorPivot.add(lockCylinder);
  doorHitMeshes.push(lockCylinder);

  const keyhole = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.011, 0.004), chipMat);
  keyhole.position.set(BW - 0.042, 0.105, 0.014);
  doorPivot.add(keyhole);

  // Exterior status LED right above lock on the rear door
  const doorStatusLedMat = new THREE.MeshStandardMaterial({
    color: '#22c55e',
    emissive: '#22c55e',
    emissiveIntensity: 1.0,
  });
  const doorLed = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 10, 10), doorStatusLedMat);
  doorLed.position.set(BW - 0.042, 0.145, 0.009);
  doorPivot.add(doorLed);

  // Inner magnetic catch latch & rubber gasket frame strip on inside of door
  const innerRim = new THREE.Mesh(new THREE.BoxGeometry(BW - 0.04, 0.012, 0.004), whitePanelMat);
  innerRim.position.set(BW / 2, BH / 2 - 0.02, -0.008);
  doorPivot.add(innerRim);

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
