import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { BinCategory, PreSortKind, WasteSampleItem } from '../../data/projectData';
import {
  REAR_BAY_SPECS,
  buildRearElectronicsBay,
  type RearElectronicsBayRig,
  type RearRepairModuleKind,
} from './rearElectronicsBay';

export { REAR_BAY_SPECS, type RearElectronicsBayRig, type RearRepairModuleKind };

export type BinId = 'organic' | 'recycle' | 'residual';
export const BIN_IDS: readonly BinId[] = ['organic', 'recycle', 'residual'];

export type AiHealth = 'online' | 'fault' | 'diagnosing';
export type AiFaultType = 'camera-offline' | 'model-mismatch' | 'servo-jam';

export interface SmartBinRig {
  root: THREE.Group;
  hinges: Record<BinId, THREE.Group>;
  lidHitMeshes: THREE.Object3D[];
  lidHandleMaterials: Record<BinId, THREE.MeshStandardMaterial>;
  fillMeshes: Record<BinId, THREE.Mesh>;
  binLedMaterials: Record<BinId, THREE.MeshStandardMaterial>;
  irBeamMaterials: Record<BinId, THREE.MeshBasicMaterial>;
  ledMaterial: THREE.MeshStandardMaterial;
  scanZoneRing: THREE.Mesh;
  scanZoneMaterial: THREE.MeshBasicMaterial;
  collectorLedMaterial: THREE.MeshStandardMaterial;
  aiStatusLedMaterial: THREE.MeshStandardMaterial;
  servoStatusLedMaterial: THREE.MeshStandardMaterial;
  hatchPinLedMaterial: THREE.MeshStandardMaterial;
  serviceDoorPivot: THREE.Group;
  serviceDoorMesh: THREE.Mesh;
  liquidDoorPivot: THREE.Group;
  liquidDoorHitMeshes: THREE.Object3D[];
  rearCollectionDoorPivots: Record<BinId, THREE.Group>;
  rearCollectionDoorHitMeshes: THREE.Object3D[];
  manualButtons: Record<BinId, { mesh: THREE.Mesh; material: THREE.MeshStandardMaterial }>;
  repairButton: { mesh: THREE.Mesh; material: THREE.MeshStandardMaterial };
  cameraHitMesh: THREE.Mesh;
  rearBay: RearElectronicsBayRig;
  oledController: OledDisplayController;
  redrawLabels: () => void;
  binDropTargets: Record<BinId, THREE.Vector3>;
  liquidGrateTarget: THREE.Vector3;
  scanFocusPoint: THREE.Vector3;
}

export interface OledDisplayState {
  mode: 'user' | 'collector';
  isScanning: boolean;
  preSortPhase?: PreSortKind | null;
  activeCategory: BinCategory | null;
  itemName: string;
  binLabel: string;
  confidence: number;
  points: number;
  qrCountdown: number;
  qrClaimed: boolean;
  scanId: string;
  rejectTone?: 'negative' | 'warning';
  collectorUnlocked: boolean;
  aiHealth: AiHealth;
  faultType: AiFaultType | null;
  repairStep: number;
  manualMode: boolean;
  awaitingManual: boolean;
  decisionSource: 'ai' | 'manual';
  manualBinName: string;
  manualOpenLid: BinId | null;
}

export interface OledDisplayController {
  texture: THREE.CanvasTexture;
  update: (state: OledDisplayState) => void;
  redraw: () => void;
  dispose: () => void;
}

// Physical proportions measured directly across the 4-angle industrial renders (metres)
const FLOOR_Y = 0.022;
export const CAB = {
  width: 1.32,
  depth: 0.56,
  frontHeight: 0.98,
  backHeight: 1.28,
  headerHeight: 0.32,
  headerDepth: 0.11,
  headerWidth: 1.22,
};

// Left liquid drain module ("ĐỔ NƯỚC THỪA") specs (Images 1, 2, 3, 4)
const LIQ = {
  width: 0.35,
  depth: 0.48,
  height: 0.72,
  centerX: -0.865,
  centerZ: 0.025,
};

// Right detached QR & NFC reward kiosk pillar specs (Images 1, 3, 4)
const KIOSK = {
  width: 0.31,
  depth: 0.44,
  centerX: 0.855,
  centerZ: 0.02,
  frontHeight: 0.79,
  topHeight: 1.15,
  slopeStartZ: 0.24,
  slopeEndZ: -0.09,
};

const FRAME_T = 0.03;
const HEADER_FRONT_Z = -CAB.depth / 2 + CAB.headerDepth;
const HINGE_Z = HEADER_FRONT_Z + 0.015;
const LID_FRONT_Z = CAB.depth / 2 - 0.014;
const LID_RUN = LID_FRONT_Z - HINGE_Z;
const LID_RISE = CAB.backHeight - CAB.frontHeight;
const LID_SLOPE = Math.atan2(LID_RISE, LID_RUN);
const LID_LENGTH = Math.hypot(LID_RUN, LID_RISE);
const LID_THICKNESS = 0.022;
const REAR_SPLIT_Y = 1.03;

/**
 * Hinge rotation applied on top of resting slope (~66° total opening swing, ~31° above horizontal).
 * Keeps the highest open lid tip (~1.54m) cleanly underneath the elevated AI webcam hood (>= 1.60m, Image 4).
 */
export const LID_OPEN_ANGLE = -(LID_SLOPE + 0.58);
/** Small stall angle when simulating a jammed servo actuator. */
export const LID_JAM_ANGLE = -0.14;
/** Resting Z of tactile push buttons inside the recessed service bay (bay-local). */
export const MANUAL_BUTTON_Z = 0.0065;
/** Opening angle (radians) for the concealed left-header maintenance door. */
export const SERVICE_DOOR_OPEN_ANGLE = -2.35;
/** Opening angle (radians) for the hinged left liquid service door (Image 2). */
export const LIQUID_DOOR_OPEN_ANGLE = -1.68;
/** Opening angle (radians) for the 3 rear collection doors (~102°, exposing all 3 bags cleanly as in Image 3). */
export const REAR_COLLECTION_DOOR_OPEN_ANGLE = 1.78;

const BIN_COLORS: Record<
  BinId,
  { front: string; lid: string; handle: string; led: string; bag: string }
> = {
  organic: {
    front: '#1e8e48',
    lid: '#21904b',
    handle: '#10542b',
    led: '#22c55e',
    bag: '#15803d',
  },
  recycle: {
    front: '#1062cf',
    lid: '#1a6de0',
    handle: '#0a3d8a',
    led: '#3b82f6',
    bag: '#1368ba',
  },
  residual: {
    front: '#545960',
    lid: '#4e535b',
    handle: '#24282e',
    led: '#e2e8f0',
    bag: '#374151',
  },
};

const LABEL_FONT = '"Bricolage Grotesque", "Segoe UI", Arial, sans-serif';

function drawRoundedRect(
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

function drawRecyclingTriangle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#ffffff';

  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate((i * 2 * Math.PI) / 3);
    ctx.beginPath();
    ctx.moveTo(42, 6);
    ctx.lineTo(54, 28);
    ctx.quadraticCurveTo(59, 37, 48, 44);
    ctx.lineTo(36, 44);
    ctx.lineTo(-10, 44);
    ctx.lineTo(-10, 55);
    ctx.lineTo(-37, 34);
    ctx.lineTo(-10, 13);
    ctx.lineTo(-10, 24);
    ctx.lineTo(28, 24);
    ctx.lineTo(23, 15);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawPetBottleOutline(ctx: CanvasRenderingContext2D, cx: number, topY: number) {
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  drawRoundedRect(ctx, cx - 17, topY, 34, 22, 4);
  ctx.fill();

  ctx.lineWidth = 5;
  drawRoundedRect(ctx, cx - 21, topY + 25, 42, 9, 3);
  ctx.fill();

  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(cx - 16, topY + 34);
  ctx.bezierCurveTo(cx - 22, topY + 52, cx - 44, topY + 62, cx - 44, topY + 90);
  ctx.lineTo(cx - 44, topY + 132);
  ctx.quadraticCurveTo(cx - 38, topY + 150, cx - 44, topY + 168);
  ctx.lineTo(cx - 44, topY + 244);
  ctx.quadraticCurveTo(cx - 44, topY + 262, cx - 26, topY + 264);
  ctx.quadraticCurveTo(cx - 12, topY + 264, cx, topY + 258);
  ctx.quadraticCurveTo(cx + 12, topY + 264, cx + 26, topY + 264);
  ctx.quadraticCurveTo(cx + 44, topY + 262, cx + 44, topY + 244);
  ctx.lineTo(cx + 44, topY + 168);
  ctx.quadraticCurveTo(cx + 38, topY + 150, cx + 44, topY + 132);
  ctx.lineTo(cx + 44, topY + 90);
  ctx.bezierCurveTo(cx + 44, topY + 62, cx + 22, topY + 52, cx + 16, topY + 34);
  ctx.closePath();
  ctx.stroke();

  ctx.lineWidth = 5;
  const ribYs = [topY + 110, topY + 138, topY + 166, topY + 194, topY + 220];
  for (const ry of ribYs) {
    ctx.beginPath();
    ctx.moveTo(cx - 41, ry);
    ctx.lineTo(cx + 41, ry);
    ctx.stroke();
  }

  ctx.restore();
}

function createBinFrontTexture(
  titleLines: string[],
  iconKind: BinId,
  bgHex: string
): { texture: THREE.CanvasTexture; redraw: () => void } {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const redraw = () => {
    if (!ctx) return;

    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 1024);

    // Clean matte white top band directly beneath the front aluminum rail
    ctx.fillStyle = '#f2f4f5';
    ctx.fillRect(0, 0, 512, 112);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
    ctx.fillRect(0, 112, 512, 3);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (titleLines.length === 1) {
      ctx.font = `700 72px ${LABEL_FONT}`;
      ctx.fillText(titleLines[0], 256, 336);
    } else {
      ctx.font = `700 62px ${LABEL_FONT}`;
      ctx.fillText(titleLines[0], 256, 304);
      ctx.fillText(titleLines[1], 256, 376);
    }

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ffffff';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (iconKind === 'organic') {
      ctx.beginPath();
      ctx.moveTo(166, 514);
      ctx.bezierCurveTo(188, 488, 232, 488, 256, 504);
      ctx.bezierCurveTo(280, 488, 324, 488, 346, 514);
      ctx.bezierCurveTo(352, 536, 332, 548, 308, 558);
      ctx.bezierCurveTo(278, 574, 276, 650, 308, 668);
      ctx.bezierCurveTo(334, 680, 352, 694, 344, 718);
      ctx.bezierCurveTo(322, 744, 278, 744, 256, 728);
      ctx.bezierCurveTo(234, 744, 190, 744, 168, 718);
      ctx.bezierCurveTo(160, 694, 178, 680, 204, 668);
      ctx.bezierCurveTo(236, 650, 234, 574, 204, 558);
      ctx.bezierCurveTo(180, 548, 160, 536, 166, 514);
      ctx.closePath();
      ctx.fill();

      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(256, 502);
      ctx.quadraticCurveTo(252, 468, 238, 444);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(258, 486);
      ctx.quadraticCurveTo(276, 440, 324, 434);
      ctx.quadraticCurveTo(314, 482, 258, 486);
      ctx.closePath();
      ctx.fill();
    } else if (iconKind === 'recycle') {
      drawRecyclingTriangle(ctx, 176, 622, 1.38);
      drawPetBottleOutline(ctx, 376, 466);
    } else {
      ctx.beginPath();
      ctx.moveTo(214, 526);
      ctx.bezierCurveTo(192, 506, 196, 484, 224, 492);
      ctx.bezierCurveTo(234, 470, 278, 470, 288, 492);
      ctx.bezierCurveTo(316, 484, 320, 506, 298, 526);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(214, 538);
      ctx.bezierCurveTo(148, 580, 128, 672, 164, 718);
      ctx.bezierCurveTo(188, 748, 324, 748, 348, 718);
      ctx.bezierCurveTo(384, 672, 364, 580, 298, 538);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = bgHex;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(206, 534);
      ctx.quadraticCurveTo(256, 542, 306, 534);
      ctx.stroke();
    }

    texture.needsUpdate = true;
  };

  redraw();
  return { texture, redraw };
}

/** High-contrast emerald-green & deep slate-navy Vietnamese notice plaque mounted on the front header. */
function createNoticePlaqueTexture(): { texture: THREE.CanvasTexture; redraw: () => void } {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 304;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const redraw = () => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;
    const headerH = 74;

    ctx.clearRect(0, 0, W, H);

    // Emerald-green top header bar
    ctx.fillStyle = '#147b43';
    ctx.fillRect(0, 0, W, headerH);

    // Deep slate-navy body matching finalized 4-angle concept renders
    ctx.fillStyle = '#152230';
    ctx.fillRect(0, headerH, W, H - headerH);

    // Subtle divider hairline between green header and navy body
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(0, headerH - 2, W, 2);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Header title
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 40px ${LABEL_FONT}`;
    ctx.fillText('LƯU Ý', W / 2, headerH / 2 + 2);

    // 3 crisp lines of finalized Vietnamese guidance
    ctx.fillStyle = '#f8fafc';
    ctx.font = `600 35px ${LABEL_FONT}`;
    ctx.fillText('Để nhận được điểm tối đa', W / 2, headerH + 54);
    ctx.fillText('vui lòng đổ chất lỏng dư tại khay bên trái,', W / 2, headerH + 114);
    ctx.fillText('trút thức ăn (nếu có) vào ngăn Hữu cơ.', W / 2, headerH + 174);

    texture.needsUpdate = true;
  };

  redraw();
  return { texture, redraw };
}

/** Concentric perforated speaker grille texture rendered seamlessly over the matte-white header. */
function createSpeakerGrilleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);
    const cx = 256;
    const cy = 256;
    const rings: Array<{ r: number; count: number; dot: number }> = [
      { r: 0, count: 1, dot: 7.5 },
      { r: 30, count: 8, dot: 7.2 },
      { r: 62, count: 14, dot: 7.0 },
      { r: 94, count: 20, dot: 6.8 },
      { r: 126, count: 26, dot: 6.5 },
      { r: 158, count: 32, dot: 6.2 },
      { r: 190, count: 36, dot: 5.6 },
      { r: 220, count: 40, dot: 4.8 },
    ];

    for (const ring of rings) {
      for (let i = 0; i < ring.count; i++) {
        const angle = (i / ring.count) * Math.PI * 2;
        const x = cx + Math.cos(angle) * ring.r;
        const y = cy + Math.sin(angle) * ring.r;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
        ctx.beginPath();
        ctx.arc(x, y + 1.2, ring.dot + 1.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1b222c';
        ctx.beginPath();
        ctx.arc(x, y, ring.dot, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Perforated brushed stainless steel grate texture for the top of the left liquid drain bay. */
function createDripGrateTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#c8d1da');
    grad.addColorStop(0.5, '#b8c3ce');
    grad.addColorStop(1, '#cfd7df');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 10;
    drawRoundedRect(ctx, 10, 10, 492, 492, 16);
    ctx.stroke();

    // Central cup base support + clean square grid of circular drain perforations
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        const x = 64 + col * 48;
        const y = 64 + row * 48;
        const inCenterDisc = Math.hypot(x - 256, y - 256) < 42;
        if (inCenterDisc && (row !== 4 || col !== 4)) continue;
        const r = row === 4 && col === 4 ? 19 : 11;

        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.arc(x, y + 2, r + 1.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1b232c';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Brushed stainless nameplate reading "ĐỔ NƯỚC THỪA" matching Images 1, 2 & 4. */
function createLiquidNameplateTexture(): { texture: THREE.CanvasTexture; redraw: () => void } {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const redraw = () => {
    if (!ctx) return;
    const grad = ctx.createLinearGradient(0, 0, 512, 128);
    grad.addColorStop(0, '#cfd6de');
    grad.addColorStop(0.5, '#dde3ea');
    grad.addColorStop(1, '#c6ced7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 128);

    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 508, 124);

    ctx.fillStyle = '#1e293b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 44px ${LABEL_FONT}`;
    ctx.fillText('ĐỔ NƯỚC THỪA', 256, 65);

    texture.needsUpdate = true;
  };

  redraw();
  return { texture, redraw };
}

/** Contactless NFC card tap emblem rendered seamlessly onto the sloped white kiosk fascia (Images 1 & 4). */
function createNfcPadTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 384, 256);
    const cx = 192;
    const cy = 128;

    ctx.strokeStyle = '#252f3a';
    ctx.fillStyle = '#252f3a';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Bold contactless radio wave arcs on left (matches Images 1 & 4 scale)
    ctx.lineWidth = 13;
    for (let i = 0; i < 4; i++) {
      const r = 24 + i * 24;
      ctx.beginPath();
      ctx.arc(cx - 80, cy, r, -0.58, 0.58);
      ctx.stroke();
    }

    // Bold tilted contactless card + tapping hand silhouette on right
    ctx.save();
    ctx.translate(cx + 58, cy - 4);
    ctx.rotate(-0.2);
    ctx.lineWidth = 9;
    drawRoundedRect(ctx, -48, -34, 92, 62, 10);
    ctx.stroke();

    ctx.lineWidth = 6.5;
    drawRoundedRect(ctx, -34, -18, 22, 18, 4);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(8, 6);
    ctx.quadraticCurveTo(42, 22, 60, 50);
    ctx.quadraticCurveTo(42, 62, 18, 44);
    ctx.lineTo(-4, 24);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Internal dark recessed service bay faceplate (revealed when concealed left header hatch opens). */
function createServiceBayTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 480;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#18222d';
    ctx.fillRect(0, 0, 512, 480);

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 8;
    drawRoundedRect(ctx, 10, 10, 492, 460, 16);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, 22, 22, 468, 52, 8);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 22px ${LABEL_FONT}`;
    ctx.fillText('BẢNG BẢO TRÌ & THỦ CÔNG', 256, 49);

    ctx.fillStyle = '#94a3b8';
    ctx.font = `700 18px ${LABEL_FONT}`;
    ctx.fillText('AI', 102, 138);
    ctx.fillText('SERVO', 256, 138);
    ctx.fillText('KHÓA', 410, 138);

    ctx.fillStyle = 'rgba(148,163,184,0.22)';
    ctx.fillRect(30, 162, 452, 2);

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    for (const bx of [102, 256, 410]) {
      ctx.beginPath();
      ctx.arc(bx, 240, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#cbd5e1';
    ctx.font = `700 17px ${LABEL_FONT}`;
    ctx.fillText('HỮU CƠ', 102, 308);
    ctx.fillText('TÁI CHẾ', 256, 308);
    ctx.fillText('CÒN LẠI', 410, 308);

    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, 56, 336, 400, 110, 14);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 56, 336, 400, 110, 14);
    ctx.stroke();

    ctx.fillStyle = '#fef3c7';
    ctx.font = `700 22px ${LABEL_FONT}`;
    ctx.fillText('RESET / SỬA CHỮA AI', 256, 426);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function drawDeterministicQr(
  ctx: CanvasRenderingContext2D,
  seed: string,
  originX: number,
  originY: number,
  boxSize: number
) {
  const gridSize = 15;
  const pad = 12;
  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, originX, originY, boxSize, boxSize, 10);
  ctx.fill();

  const cellSize = (boxSize - pad * 2) / gridSize;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinder = (r: number, c: number) => {
    const tl = r < 5 && c < 5;
    const tr = r < 5 && c >= gridSize - 5;
    const bl = r >= gridSize - 5 && c < 5;
    if (!tl && !tr && !bl) return null;
    const lr = r >= gridSize - 5 ? r - (gridSize - 5) : r;
    const lc = c >= gridSize - 5 ? c - (gridSize - 5) : c;
    if (lr === 0 || lr === 4 || lc === 0 || lc === 4) return true;
    return lr === 2 && lc === 2;
  };

  ctx.fillStyle = '#111827';
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      const finder = isFinder(r, c);
      let filled: boolean;
      if (finder !== null) {
        filled = finder;
      } else {
        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        filled = ((hash >>> 4) & 1) === 1;
      }
      if (filled) {
        ctx.fillRect(
          originX + pad + c * cellSize,
          originY + pad + r * cellSize,
          Math.ceil(cellSize),
          Math.ceil(cellSize)
        );
      }
    }
  }
}

// Portrait/square screen mounted on the sloped right QR & NFC Kiosk pillar (Images 1 & 4)
const OLED_W = 512;
const OLED_H = 540;
const OLED_INK = '#132338';
const OLED_SUB = '#334155';

function getFaultCode(faultType: AiFaultType | null): { code: string; headline: string; detail: string } {
  switch (faultType) {
    case 'model-mismatch':
      return {
        code: 'LỖI AI · E-MOD',
        headline: 'Mô hình AI không ổn định',
        detail: 'Dùng nút ngăn thủ công hoặc kéo tay cầm nắp',
      };
    case 'servo-jam':
      return {
        code: 'LỖI CƠ · E-SRV',
        headline: 'Kẹt động cơ mở nắp',
        detail: 'Kéo tay cầm nắp hoặc bấm nút bảo trì để mở',
      };
    default:
      return {
        code: 'LỖI AI · E-CAM',
        headline: 'Camera AI mất tín hiệu',
        detail: 'Mở khoang bảo trì trái hoặc kéo tay cầm nắp',
      };
  }
}

const REPAIR_STEP_LABELS = [
  'Khởi tạo quy trình tự kiểm tra...',
  '1/3 · Kiểm tra nguồn & Camera AI',
  '2/3 · Hiệu chuẩn 3 động cơ nắp',
  '3/3 · Nạp lại mô hình & đồng bộ',
];

function createOledCanvasController(): OledDisplayController {
  const canvas = document.createElement('canvas');
  canvas.width = OLED_W;
  canvas.height = OLED_H;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  let lastState: OledDisplayState | null = null;

  const text = (
    value: string,
    x: number,
    y: number,
    size: number,
    color: string,
    weight = 700,
    align: CanvasTextAlign = 'center'
  ) => {
    if (!ctx) return;
    ctx.textAlign = align;
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${LABEL_FONT}`;
    const maxWidth = align === 'center' ? OLED_W - 44 : OLED_W - x - 24;
    ctx.fillText(value, x, y, maxWidth);
  };

  const update = (s: OledDisplayState) => {
    lastState = s;
    if (!ctx) return;

    const isFaultBg = s.mode === 'user' && s.aiHealth === 'fault' && !s.isScanning;
    const isWarnBg =
      s.mode === 'user' &&
      (s.aiHealth === 'diagnosing' ||
        Boolean(s.preSortPhase) ||
        (s.manualMode && s.aiHealth === 'online' && s.activeCategory === null));
    const isRejectWarn = s.activeCategory === 'reject' && s.rejectTone === 'warning';
    const isRejectNeg = s.activeCategory === 'reject' && s.rejectTone !== 'warning';

    const grad = ctx.createLinearGradient(0, 0, 0, OLED_H);
    if (isFaultBg || isRejectNeg) {
      grad.addColorStop(0, '#fee2e2');
      grad.addColorStop(1, '#fca5a5');
    } else if (isWarnBg || isRejectWarn) {
      grad.addColorStop(0, '#fef3c7');
      grad.addColorStop(1, '#fcd34d');
    } else {
      // Crisp bright paper-white display matching the QR/NFC pillar screen in Images 1 & 4
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(1, '#eff4f9');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, OLED_W, OLED_H);

    ctx.strokeStyle = 'rgba(15,23,42,0.12)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, OLED_W - 4, OLED_H - 4);
    ctx.textBaseline = 'middle';

    const status = (label: string, color: string) => {
      text('NHÓM 06 · 3667', 24, 28, 18, OLED_SUB, 700, 'left');
      ctx.textAlign = 'right';
      ctx.fillStyle = color;
      ctx.font = `700 18px ${LABEL_FONT}`;
      ctx.fillText(label, OLED_W - 24, 28);
      ctx.fillStyle = 'rgba(15,23,42,0.12)';
      ctx.fillRect(20, 50, OLED_W - 40, 2);
    };

    const finish = () => {
      texture.needsUpdate = true;
    };

    if (s.mode === 'collector') {
      status(s.collectorUnlocked ? 'ĐÃ MỞ KHÓA' : 'CHẾ ĐỘ THU GOM', s.collectorUnlocked ? '#047857' : OLED_INK);
      text(s.collectorUnlocked ? '3 cửa thu gom đã mở' : 'Nhập mật mã 3667', 256, 210, 38, OLED_INK);
      text(
        s.collectorUnlocked
          ? 'Kéo ray lấy 3 túi rác & xả can nước thải'
          : 'Mở khóa 3 cửa sau & khay nước bên trái',
        256,
        278,
        22,
        OLED_SUB,
        600
      );
      text('KIỂM TRA ĐẦY THÙNG', 256, 360, 20, '#0f766e', 700);
      return finish();
    }

    if (s.aiHealth === 'diagnosing') {
      status('ĐANG SỬA CHỮA', '#92400e');
      text('Tự kiểm tra hệ thống', 256, 172, 36, '#78350f');
      text(REPAIR_STEP_LABELS[Math.min(3, Math.max(0, s.repairStep))], 256, 240, 23, '#92400e', 700);
      const barX = 48;
      const barW = 416;
      const pct = Math.min(1, Math.max(0.15, s.repairStep / 3));
      ctx.fillStyle = 'rgba(120,53,15,0.2)';
      drawRoundedRect(ctx, barX, 304, barW, 24, 12);
      ctx.fill();
      ctx.fillStyle = '#0f766e';
      drawRoundedRect(ctx, barX, 304, barW * pct, 24, 12);
      ctx.fill();
      text(`${Math.round(pct * 100)}%`, 256, 366, 24, '#78350f', 700);
      return finish();
    }

    if (s.isScanning) {
      status('ĐANG QUÉT AI...', '#1d4ed8');
      text('Camera AI đang', 256, 198, 36, OLED_INK);
      text('nhận diện rác...', 256, 248, 36, OLED_INK);
      text(s.itemName, 256, 330, 26, '#1e40af', 700);
      text('Vui lòng giữ vật thể trước ống kính', 256, 412, 20, OLED_SUB, 600);
      return finish();
    }

    if (s.preSortPhase) {
      if (s.preSortPhase === 'drain-liquid') {
        status('TIỀN XỬ LÝ · BƯỚC 1/2', '#92400e');
        text('Đổ sạch nước thừa', 256, 178, 34, '#78350f');
        text(s.itemName, 256, 246, 24, OLED_INK, 700);
        text('Đổ chất lỏng tại khay ĐỔ NƯỚC THỪA', 256, 336, 22, '#92400e', 700);
        text('Bước 2: Ly bẩn + ống hút → Rác còn lại', 256, 384, 19, OLED_SUB, 600);
        return finish();
      }
      status('TIỀN XỬ LÝ · BƯỚC 1/2', '#92400e');
      text('Đổ thức ăn thừa', 256, 178, 34, '#78350f');
      text(s.itemName, 256, 246, 24, OLED_INK, 700);
      text('Mở tạm Ngăn Hữu cơ (Xanh lá)', 256, 336, 22, '#92400e', 700);
      text('Bước 2 mặc định vỏ hộp bẩn → Rác còn lại', 256, 384, 19, OLED_SUB, 600);
      return finish();
    }

    if (s.decisionSource === 'manual' && s.activeCategory && s.activeCategory !== 'reject') {
      status('MỞ THỦ CÔNG', '#9a3412');
      text(`Ngăn ${s.manualBinName}`, 256, 186, 40, OLED_INK);
      text(s.itemName, 256, 256, 25, OLED_SUB, 600);
      text('Phân loại thủ công', 256, 336, 24, '#9a3412', 700);
      text('Không cấp mã QR tích điểm', 256, 384, 20, OLED_SUB, 600);
      return finish();
    }

    if (s.awaitingManual) {
      const fault = getFaultCode(s.faultType);
      status(s.aiHealth === 'fault' ? fault.code : 'GHI ĐÈ THỦ CÔNG', '#991b1b');
      text(s.aiHealth === 'fault' ? fault.headline : 'Ghi đè thủ công', 256, 178, 33, '#7f1d1d');
      text(s.itemName, 256, 250, 26, '#450a0a', 700);
      text('Bấm nút màu bên trái', 256, 334, 22, '#7f1d1d', 600);
      text('hoặc kéo tay cầm nắp 3D', 256, 372, 22, '#7f1d1d', 600);
      return finish();
    }

    if (s.manualOpenLid) {
      const lidName =
        s.manualOpenLid === 'organic'
          ? 'Hữu cơ'
          : s.manualOpenLid === 'recycle'
            ? 'Tái chế'
            : 'Rác còn lại';
      status('NẮP MỞ TAY', '#9a3412');
      text(`Ngăn ${lidName}`, 256, 200, 40, OLED_INK);
      text('Đang mở thủ công', 256, 264, 26, '#9a3412', 700);
      text('Bấm lại tay cầm nắp để đóng', 256, 344, 21, OLED_SUB, 600);
      return finish();
    }

    if (s.aiHealth === 'fault') {
      const fault = getFaultCode(s.faultType);
      status(fault.code, '#991b1b');
      text(fault.headline, 256, 186, 34, '#7f1d1d');
      text(fault.detail, 256, 260, 22, '#450a0a', 600);
      text('Mở khoang mạch sau trên cao', 256, 350, 22, '#991b1b', 700);
      text('hoặc bấm RESET để sửa chữa', 256, 386, 20, '#7f1d1d', 600);
      return finish();
    }

    if (s.activeCategory === null) {
      if (s.manualMode) {
        status('CHẾ ĐỘ THỦ CÔNG', '#92400e');
        text('Mở nắp thủ công', 256, 198, 36, '#78350f');
        text('đang sẵn sàng', 256, 246, 36, '#78350f');
        text('Kéo tay cầm nắp hoặc chọn mẫu rác', 256, 344, 21, '#92400e', 600);
        return finish();
      }

      // Standby screen matching Images 1 & 4 ("QUÉT QR · CHẠM NFC" centered cleanly below crisp large QR)
      drawDeterministicQr(ctx, '3667-STANDBY', 96, 48, 320);
      text('QUÉT QR · CHẠM NFC', 256, 406, 31, OLED_INK, 700, 'center');
      text('NHẬN THƯỞNG - 30s', 256, 452, 24, '#0f766e', 700, 'center');
      text('Đưa mẫu rác vào trước Camera AI', 256, 496, 19, OLED_SUB, 600, 'center');
      return finish();
    }

    if (s.activeCategory === 'reject') {
      const isWarn = s.rejectTone === 'warning';
      status(isWarn ? 'CẢNH BÁO' : 'NGUY HẠI', isWarn ? '#92400e' : '#991b1b');
      text(isWarn ? 'Chưa xác định rác' : 'Rác nguy hại / Pin', 256, 180, 36, isWarn ? '#78350f' : '#7f1d1d');
      text(`${s.itemName} · ${s.confidence}%`, 256, 248, 25, OLED_INK, 700);
      text(isWarn ? 'Mở túi và quét lại từng món' : 'Đưa vào hộp thu hồi pin chuyên dụng', 256, 340, 22, OLED_SUB, 600);
      text('Không mở nắp tự động', 256, 404, 22, isWarn ? '#92400e' : '#991b1b', 700);
      return finish();
    }

    // Single-use QR token destroyed immediately upon scan claim or 30s expiration
    if (s.qrClaimed) {
      status('ĐÃ CỘNG ĐIỂM', '#047857');
      ctx.fillStyle = '#dcfce7';
      ctx.beginPath();
      ctx.arc(256, 204, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#147b43';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(226, 206);
      ctx.lineTo(248, 228);
      ctx.lineTo(288, 182);
      ctx.stroke();
      text(`+${s.points} ĐIỂM XANH!`, 256, 306, 36, '#047857', 700, 'center');
      text('MÃ QR ĐÃ TỰ HỦY NGAY LẬP TỨC', 256, 356, 21, '#0f766e', 700, 'center');
      text('Single-use Token · Chống quét lặp', 256, 392, 18, OLED_SUB, 600, 'center');
      text(s.itemName, 256, 446, 20, OLED_INK, 700, 'center');
      text(s.binLabel, 256, 480, 15, '#0f766e', 600, 'center');
      return finish();
    }

    if (s.qrCountdown === 0) {
      status('HẾT THỜI GIAN 30s', '#475569');
      text('MÃ QR ĐÃ HẾT HẠN', 256, 208, 34, '#334155', 700, 'center');
      text('Mã dùng một lần đã tự hủy', 256, 266, 24, OLED_SUB, 600, 'center');
      text(`${s.itemName}`, 256, 356, 22, OLED_INK, 700, 'center');
      text('Chọn mẫu rác mới để nhận mã QR tiếp theo', 256, 412, 19, OLED_SUB, 600, 'center');
      return finish();
    }

    // Active 30s countdown -> Large QR centered above QUÉT QR · CHẠM NFC
    drawDeterministicQr(ctx, s.scanId, 114, 64, 284);
    text('QUÉT QR · CHẠM NFC', 256, 378, 28, OLED_INK, 700, 'center');
    text(`NHẬN THƯỞNG - ${s.qrCountdown}s`, 256, 422, 27, '#147b43', 700, 'center');
    text(`+${s.points} điểm · ${s.itemName}`, 256, 468, 21, OLED_SUB, 700, 'center');
    text(`${s.binLabel} (${s.confidence}%)`, 256, 504, 18, '#0f766e', 700, 'center');

    finish();
  };

  return {
    texture,
    update,
    redraw: () => {
      if (lastState) update(lastState);
    },
    dispose: () => {
      lastState = null;
      texture.dispose();
    },
  };
}

/**
 * Side & divider trapezoid profile starting cleanly at FLOOR_Y.
 * Supports an optional clear cutaway window hole on the left exterior organic wall (Image 2).
 */
function sideProfileGeometry(
  thickness: number,
  insetFront = 0,
  insetBack = 0,
  withSensorWindowHole = false
): THREE.ExtrudeGeometry {
  const { depth, frontHeight, backHeight } = CAB;
  const zBack = -depth / 2 + insetBack;
  const zFront = depth / 2 - insetFront;

  const shape = new THREE.Shape();
  shape.moveTo(-zFront, FLOOR_Y);
  shape.lineTo(-zBack, FLOOR_Y);
  shape.lineTo(-zBack, backHeight - 0.008);
  shape.lineTo(-HINGE_Z, backHeight - 0.008);
  shape.lineTo(-zFront, frontHeight - 0.008);
  shape.closePath();

  if (withSensorWindowHole) {
    // Rounded trapezoid inspection window in the upper-left Organic bay (strictly above LIQ height 0.72m)
    const hole = new THREE.Path();
    const uF = -0.21; // z = +0.21
    const uB = 0.14; // z = -0.14
    const yBot = 0.755;
    const yTopF = 0.945;
    const yTopB = 1.185;
    const r = 0.022;

    hole.moveTo(uF + r, yBot);
    hole.lineTo(uB - r, yBot);
    hole.quadraticCurveTo(uB, yBot, uB, yBot + r);
    hole.lineTo(uB, yTopB - r);
    hole.quadraticCurveTo(uB, yTopB, uB - r, yTopB - 0.015);
    hole.lineTo(uF + r, yTopF + 0.015);
    hole.quadraticCurveTo(uF, yTopF, uF, yTopF - r);
    hole.lineTo(uF, yBot + r);
    hole.quadraticCurveTo(uF, yBot, uF + r, yBot);
    shape.holes.push(hole);
  }

  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  geo.translate(0, 0, -thickness / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}

/** Side wall trapezoid for the detached right QR & NFC Kiosk pillar (Images 1, 3, 4). */
function kioskSideProfileGeometry(thickness: number, insetFront = 0, insetBack = 0): THREE.ExtrudeGeometry {
  const { depth, frontHeight, topHeight, slopeStartZ, slopeEndZ } = KIOSK;
  const zBack = -depth / 2 + insetBack;
  const zFront = depth / 2 - insetFront;

  const shape = new THREE.Shape();
  shape.moveTo(-zFront, FLOOR_Y);
  shape.lineTo(-zBack, FLOOR_Y);
  shape.lineTo(-zBack, topHeight);
  shape.lineTo(-slopeEndZ, topHeight);
  shape.lineTo(-(slopeStartZ - insetFront), frontHeight);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  geo.translate(0, 0, -thickness / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}

function addBox(
  parent: THREE.Object3D,
  size: [number, number, number],
  pos: [number, number, number],
  material: THREE.Material | THREE.Material[],
  shadows = true
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...pos);
  mesh.castShadow = shadows;
  mesh.receiveShadow = shadows;
  parent.add(mesh);
  return mesh;
}

function addFeetToModule(
  root: THREE.Object3D,
  xs: number[],
  zs: number[],
  rubberMat: THREE.Material,
  frameMat: THREE.Material
) {
  const padGeo = new THREE.CylinderGeometry(0.015, 0.018, 0.011, 14);
  const stemGeo = new THREE.CylinderGeometry(0.01, 0.012, FLOOR_Y - 0.008, 12);
  for (const x of xs) {
    for (const z of zs) {
      const pad = new THREE.Mesh(padGeo, rubberMat);
      pad.position.set(x, 0.0055, z);
      pad.castShadow = true;
      pad.receiveShadow = true;
      root.add(pad);

      const stem = new THREE.Mesh(stemGeo, frameMat);
      stem.position.set(x, 0.01 + (FLOOR_Y - 0.008) / 2, z);
      stem.castShadow = true;
      root.add(stem);
    }
  }
}

export function buildSmartBinCabinet(): SmartBinRig {
  const root = new THREE.Group();
  const { width: W, depth: D, frontHeight: HF, backHeight: HB } = CAB;
  const redrawCallbacks: Array<() => void> = [];

  // Shared industrial PBR materials
  const frameMat = new THREE.MeshStandardMaterial({
    color: '#d4dce3',
    metalness: 0.78,
    roughness: 0.27,
  });
  const stainlessMat = new THREE.MeshStandardMaterial({
    color: '#c7d0d8',
    metalness: 0.84,
    roughness: 0.24,
  });
  const rivetMat = new THREE.MeshStandardMaterial({
    color: '#e8edf2',
    metalness: 0.88,
    roughness: 0.18,
  });
  const whitePanelMat = new THREE.MeshStandardMaterial({
    color: '#f2f4f5',
    roughness: 0.52,
    metalness: 0.04,
  });
  const bezelMat = new THREE.MeshStandardMaterial({
    color: '#161b22',
    roughness: 0.36,
    metalness: 0.15,
  });
  const linerMat = new THREE.MeshStandardMaterial({
    color: '#252f3a',
    roughness: 0.88,
    side: THREE.DoubleSide,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: '#252930',
    roughness: 0.85,
    metalness: 0.15,
  });
  const railSteelMat = new THREE.MeshStandardMaterial({
    color: '#bcc6d0',
    metalness: 0.85,
    roughness: 0.26,
  });

  // =========================================================================================
  // 1. MAIN 3-BAY SHELL: Outer trapezoid walls (left has inspection cutaway!), inner dividers,
  //    open lower rear bays with 3 individual doors & top fascia band (Image 1, 2, 3, 4)
  // =========================================================================================
  const leftSideMesh = new THREE.Mesh(
    sideProfileGeometry(0.015, 0.008, 0.008, true),
    whitePanelMat
  );
  leftSideMesh.position.x = -W / 2 + 0.011;
  leftSideMesh.castShadow = true;
  leftSideMesh.receiveShadow = true;
  root.add(leftSideMesh);

  const rightSideMesh = new THREE.Mesh(
    sideProfileGeometry(0.015, 0.008, 0.008, false),
    whitePanelMat
  );
  rightSideMesh.position.x = W / 2 - 0.011;
  rightSideMesh.castShadow = true;
  rightSideMesh.receiveShadow = true;
  root.add(rightSideMesh);

  // Matte-black gasket trim & transparent acrylic inspection window on upper-left Organic wall (Image 2)
  const acrylicGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#dbeafe',
    transparent: true,
    opacity: 0.2,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    depthWrite: false,
  });
  const winShape = new THREE.Shape();
  winShape.moveTo(-0.21, 0.755);
  winShape.lineTo(0.14, 0.755);
  winShape.lineTo(0.14, 1.185);
  winShape.lineTo(-0.21, 0.945);
  winShape.closePath();
  const winPaneGeo = new THREE.ShapeGeometry(winShape);
  winPaneGeo.rotateY(Math.PI / 2);
  const winPane = new THREE.Mesh(winPaneGeo, acrylicGlassMat);
  winPane.position.x = -W / 2 + 0.011;
  winPane.castShadow = false;
  root.add(winPane);

  // Gasket frame strips edging the cutaway opening
  addBox(root, [0.018, 0.012, 0.355], [-W / 2 + 0.011, 0.755, 0.035], rubberMat);
  addBox(root, [0.018, 0.19, 0.012], [-W / 2 + 0.011, 0.85, 0.21], rubberMat);
  addBox(root, [0.018, 0.43, 0.012], [-W / 2 + 0.011, 0.97, -0.14], rubberMat);
  const topGasket = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.012, 0.425), rubberMat);
  topGasket.position.set(-W / 2 + 0.011, 1.065, 0.035);
  topGasket.rotation.x = Math.atan2(1.185 - 0.945, 0.35);
  root.add(topGasket);

  // Inner vertical compartment dividers run cleanly full depth between the 3 bays
  const dividerGeo = sideProfileGeometry(0.012, 0.022, 0.022, false);
  for (const x of [-W / 6, W / 6]) {
    const divider = new THREE.Mesh(dividerGeo, whitePanelMat);
    divider.position.x = x;
    divider.castShadow = true;
    divider.receiveShadow = true;
    root.add(divider);
  }

  // Upper solid white rear fascia above the 3 rear doors (y from REAR_SPLIT_Y 1.03 up to HB 1.28)
  const upperRearBandH = HB - REAR_SPLIT_Y - 0.01;
  addBox(
    root,
    [W - 0.02, upperRearBandH, 0.014],
    [0, REAR_SPLIT_Y + upperRearBandH / 2, -D / 2 + 0.01],
    whitePanelMat
  );

  // Main bottom cabinet deck & flat top deck under header behind hinges
  addBox(root, [W - 0.028, 0.018, D - 0.028], [0, FLOOR_Y + 0.014, 0], whitePanelMat);
  const topDeckDepth = HINGE_Z - -D / 2;
  addBox(root, [W - 0.012, 0.018, topDeckDepth], [0, HB - 0.012, -D / 2 + topDeckDepth / 2], whitePanelMat);

  // ---------- 2. Brushed-silver aluminum perimeter, rear mullions & sloped deck rails ----------
  const frontPostXs = [-W / 2, -W / 6, W / 6, W / 2];
  const frontPostH = HF - FLOOR_Y;
  for (const x of frontPostXs) {
    addBox(root, [FRAME_T, frontPostH, FRAME_T], [x, FLOOR_Y + frontPostH / 2, D / 2], frameMat);
  }
  const backPostH = HB - FLOOR_Y;
  // All 4 vertical rear frame mullions cleanly divide the 3 rear collection doors (Image 3)
  for (const x of frontPostXs) {
    const postH = x === -W / 2 || x === W / 2 ? backPostH : REAR_SPLIT_Y - FLOOR_Y + 0.012;
    addBox(root, [FRAME_T, postH, FRAME_T], [x, FLOOR_Y + postH / 2, -D / 2], frameMat);
  }
  for (const x of [-W / 2, W / 2]) {
    addBox(root, [FRAME_T, FRAME_T, D + FRAME_T], [x, FLOOR_Y + FRAME_T / 2, 0], frameMat);
    addBox(
      root,
      [FRAME_T, FRAME_T, topDeckDepth + 0.02],
      [x, HB - FRAME_T / 2, -D / 2 + topDeckDepth / 2],
      frameMat
    );
  }

  // Horizontal front/back bottom, top & rear-door-crossbar rails
  addBox(root, [W + FRAME_T, FRAME_T, FRAME_T], [0, FLOOR_Y + FRAME_T / 2, D / 2], frameMat);
  addBox(root, [W + FRAME_T, FRAME_T, FRAME_T], [0, FLOOR_Y + FRAME_T / 2, -D / 2], frameMat);
  addBox(root, [W + FRAME_T, FRAME_T, FRAME_T], [0, HF - FRAME_T / 2, D / 2], frameMat);
  addBox(root, [W + FRAME_T, FRAME_T, FRAME_T], [0, HB - FRAME_T / 2, -D / 2], frameMat);
  // Horizontal crossbar above the 3 rear collection doors (Image 3)
  addBox(root, [W + FRAME_T, FRAME_T * 0.9, FRAME_T], [0, REAR_SPLIT_Y, -D / 2], frameMat);
  // Cross rail right along the lid hinge line
  addBox(root, [W + FRAME_T, FRAME_T * 0.85, FRAME_T * 0.85], [0, HB - FRAME_T / 2, HINGE_Z - 0.014], frameMat);

  // 4 Sloped aluminum rails running cleanly from hinge line down to front top rail
  for (const x of frontPostXs) {
    const railMount = new THREE.Group();
    railMount.position.set(x, HB - FRAME_T / 2, HINGE_Z - 0.008);
    railMount.rotation.x = LID_SLOPE;
    addBox(railMount, [FRAME_T, FRAME_T * 0.9, LID_LENGTH + 0.032], [0, 0, (LID_LENGTH + 0.016) / 2], frameMat);
    root.add(railMount);
  }

  addFeetToModule(
    root,
    [-W / 2 + 0.006, W / 2 - 0.006],
    [-D / 2 + 0.006, D / 2 - 0.006],
    rubberMat,
    frameMat
  );

  // =========================================================================================
  // 3. THREE BAYS: Front plates, color-coded bags on rear slide rails, fill gauges,
  //    internal IR drop-beam & ultrasonic sensors, sloped lids, and 3 rear collection doors!
  // =========================================================================================
  const binSpecs: Array<{ id: BinId; x: number; title: string[] }> = [
    { id: 'organic', x: -W / 3, title: ['HỮU CƠ'] },
    { id: 'recycle', x: 0, title: ['TÁI CHẾ'] },
    { id: 'residual', x: W / 3, title: ['RÁC', 'CÒN LẠI'] },
  ];

  const hinges = {} as Record<BinId, THREE.Group>;
  const fillMeshes = {} as Record<BinId, THREE.Mesh>;
  const binDropTargets = {} as Record<BinId, THREE.Vector3>;
  const lidHandleMaterials = {} as Record<BinId, THREE.MeshStandardMaterial>;
  const irBeamMaterials = {} as Record<BinId, THREE.MeshBasicMaterial>;
  const rearCollectionDoorPivots = {} as Record<BinId, THREE.Group>;
  const lidHitMeshes: THREE.Object3D[] = [];
  const rearCollectionDoorHitMeshes: THREE.Object3D[] = [];

  const bayWidth = W / 3;
  const innerBayW = bayWidth - FRAME_T;
  const lockBarrelGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.012, 16);
  const doorHingeGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.044, 12);

  for (const spec of binSpecs) {
    const colors = BIN_COLORS[spec.id];

    // A. Front graphic plate nested cleanly inside the aluminum bay (strictly non-overlapping with rails)
    const { texture: frontTexture, redraw } = createBinFrontTexture(spec.title, spec.id, colors.front);
    redrawCallbacks.push(redraw);
    const frontMat = new THREE.MeshStandardMaterial({
      map: frontTexture,
      roughness: 0.44,
      metalness: 0.04,
    });
    const plateH = HF - FLOOR_Y - FRAME_T * 2 - 0.002;
    const plateY = FLOOR_Y + FRAME_T + plateH / 2 + 0.001;
    addBox(
      root,
      [innerBayW - 0.002, plateH, 0.01],
      [spec.x, plateY, D / 2 - 0.005],
      [whitePanelMat, whitePanelMat, whitePanelMat, whitePanelMat, frontMat, whitePanelMat]
    );

    // B. Brushed-steel pull-out slide rails & color-coded heavy-duty trash bag (open cleanly at rear - Image 3!)
    const railY = FLOOR_Y + 0.048;
    const midRailY = FLOOR_Y + 0.62;
    for (const side of [-1, 1]) {
      addBox(
        root,
        [0.012, 0.022, D - 0.09],
        [spec.x + side * (innerBayW / 2 - 0.016), railY, 0.01],
        railSteelMat,
        false
      );
      addBox(
        root,
        [0.01, 0.018, D - 0.12],
        [spec.x + side * (innerBayW / 2 - 0.015), midRailY, 0.01],
        railSteelMat,
        false
      );
    }

    // Hollow open-top/open-rear compartment floor & throat collar + color-coded bag
    const bagW = innerBayW - 0.056;
    const bagD = D - 0.13;
    const bagH = 0.745;
    const bagZ = 0.006;
    const bagY = FLOOR_Y + 0.042;
    const bagMat = new THREE.MeshStandardMaterial({
      color: colors.bag,
      roughness: 0.44,
      metalness: 0.06,
      side: THREE.DoubleSide,
    });
    const bagWallT = 0.008;

    const bagGroup = new THREE.Group();
    bagGroup.position.set(spec.x, bagY, bagZ);
    // Bag walls & folded rim cuff (matches emerald/cobalt/charcoal bags in Image 3 & green rim in Image 2)
    addBox(bagGroup, [bagW, bagWallT, bagD], [0, bagWallT / 2, 0], bagMat, false);
    addBox(bagGroup, [bagW, bagH, bagWallT], [0, bagH / 2, bagD / 2 - bagWallT / 2], bagMat, false);
    addBox(bagGroup, [bagW, bagH, bagWallT], [0, bagH / 2, -bagD / 2 + bagWallT / 2], bagMat, false);
    addBox(bagGroup, [bagWallT, bagH, bagD], [-bagW / 2 + bagWallT / 2, bagH / 2, 0], bagMat, false);
    addBox(bagGroup, [bagWallT, bagH, bagD], [bagW / 2 - bagWallT / 2, bagH / 2, 0], bagMat, false);

    // Folded bag top cuff collar (+0.012m outward fold visible cleanly through rear & left cutaway!)
    const cuffH = 0.055;
    addBox(bagGroup, [bagW + 0.02, cuffH, 0.012], [0, bagH - cuffH / 2 + 0.012, -bagD / 2 - 0.004], bagMat, false);
    addBox(bagGroup, [bagW + 0.02, cuffH, 0.012], [0, bagH - cuffH / 2 + 0.012, bagD / 2 + 0.004], bagMat, false);
    addBox(bagGroup, [0.012, cuffH, bagD + 0.016], [-bagW / 2 - 0.004, bagH - cuffH / 2 + 0.012, 0], bagMat, false);
    addBox(bagGroup, [0.012, cuffH, bagD + 0.016], [bagW / 2 + 0.004, bagH - cuffH / 2 + 0.012, 0], bagMat, false);

    // Rigid inner wire/plastic hoop rim holding bag mouth open
    addBox(bagGroup, [bagW + 0.028, 0.014, bagD + 0.024], [0, bagH + 0.016, 0], linerMat, false);
    // Keep inner interior hollow?Wait: fill box inside center! So make rim a hollow 4-bar ring instead of solid slab:
    bagGroup.remove(bagGroup.children[bagGroup.children.length - 1]);
    addBox(bagGroup, [bagW + 0.028, 0.014, 0.014], [0, bagH + 0.016, -bagD / 2 - 0.006], linerMat, false);
    addBox(bagGroup, [bagW + 0.028, 0.014, 0.014], [0, bagH + 0.016, bagD / 2 + 0.006], linerMat, false);
    addBox(bagGroup, [0.014, 0.014, bagD + 0.024], [-bagW / 2 - 0.006, bagH + 0.016, 0], linerMat, false);
    addBox(bagGroup, [0.014, 0.014, bagD + 0.024], [bagW / 2 + 0.006, bagH + 0.016, 0], linerMat, false);
    root.add(bagGroup);

    // Fill gauge volume inside bag (scaled along Y cleanly from 0..1)
    const fillMat = new THREE.MeshStandardMaterial({
      color: colors.front,
      roughness: 0.65,
      transparent: true,
      opacity: 0.85,
    });
    const fillHMax = bagH - 0.05;
    const fillGeo = new THREE.BoxGeometry(bagW - 0.036, fillHMax, bagD - 0.036);
    fillGeo.translate(0, fillHMax / 2, 0);
    const fillBox = new THREE.Mesh(fillGeo, fillMat);
    fillBox.position.set(spec.x, bagY + 0.012, bagZ);
    fillBox.scale.y = 0.25;
    root.add(fillBox);
    fillMeshes[spec.id] = fillBox;

    // C. Upper Throat Internal Sensors (Wall-anchored & HORIZONTAL Left-to-Right IR Drop Beam + Rear-Anchored Ultrasonic Sensor)
    const sensorY = 0.935;
    const sensorZ = 0.03;
    const wallLeftX = spec.id === 'organic' ? -W / 2 + 0.022 : spec.x - W / 6 + 0.006;
    const wallRightX = spec.id === 'residual' ? W / 2 - 0.022 : spec.x + W / 6 - 0.006;
    const irHousingW = 0.026;
    const irLeftCenterX = wallLeftX + irHousingW / 2;
    const irRightCenterX = wallRightX - irHousingW / 2;

    // Opposing black IR Drop-Confirmation Sensor Pods anchored cleanly on Left & Right inner walls
    addBox(root, [irHousingW, 0.028, 0.042], [irLeftCenterX, sensorY, sensorZ], bezelMat, false);
    addBox(root, [irHousingW, 0.028, 0.042], [irRightCenterX, sensorY, sensorZ], bezelMat, false);

    // For HỮU CƠ (open acrylic window wall), bolt left IR pod down onto solid window sill (y = 0.755) via vertical bracket strut
    if (spec.id === 'organic') {
      const dropH = sensorY - 0.755;
      addBox(
        root,
        [0.014, dropH, 0.018],
        [wallLeftX - 0.001, 0.755 + dropH / 2, sensorZ],
        rubberMat,
        false
      );
    }

    // Emitter/receiver amber eyes facing horizontally toward each other across X ("chiều ngang")
    const emitterEyeMat = new THREE.MeshBasicMaterial({ color: '#f97316' });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.0052, 8, 8), emitterEyeMat);
    eyeL.position.set(irLeftCenterX + irHousingW / 2 + 0.001, sensorY, sensorZ);
    root.add(eyeL);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.0052, 8, 8), emitterEyeMat);
    eyeR.position.set(irRightCenterX - irHousingW / 2 - 0.001, sensorY, sensorZ);
    root.add(eyeR);

    // Horizontal amber-red IR drop-confirmation optical beam spanning Left-to-Right across X
    const irBeamMat = new THREE.MeshBasicMaterial({
      color: '#ff4d1a',
      transparent: true,
      opacity: 0.78,
    });
    irBeamMaterials[spec.id] = irBeamMat;
    const beamSpanX = irRightCenterX - irLeftCenterX - irHousingW;
    const beamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0028, 0.0028, beamSpanX, 8),
      irBeamMat
    );
    beamMesh.rotation.z = Math.PI / 2;
    beamMesh.position.set((irLeftCenterX + irRightCenterX) / 2, sensorY, sensorZ);
    root.add(beamMesh);

    // Compact twin-barrel silver Ultrasonic fill sensor rigidly bolted under upper-rear header bulkhead (ZERO mid-air float!)
    const ultraX = spec.x + (spec.id === 'organic' ? -0.055 : 0);
    const ultraGroup = new THREE.Group();
    ultraGroup.position.set(ultraX, 1.236, -0.145);
    // Rigid dark aluminum L-bracket anchored directly into HEADER_FRONT_Z (-0.17) and top deck
    addBox(ultraGroup, [0.074, 0.036, 0.008], [0, 0.014, -0.024], rubberMat, false);
    addBox(ultraGroup, [0.074, 0.008, 0.038], [0, 0.011, -0.005], stainlessMat, false);
    addBox(
      ultraGroup,
      [0.064, 0.012, 0.03],
      [0, 0, 0],
      new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.45 }),
      false
    );
    for (const tx of [-0.016, 0.016]) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.018, 16), stainlessMat);
      barrel.position.set(tx, -0.013, 0);
      ultraGroup.add(barrel);
      const meshDark = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.002, 12), rubberMat);
      meshDark.position.set(tx, -0.0225, 0);
      ultraGroup.add(meshDark);
    }
    root.add(ultraGroup);

    // D. Slanted hinged top lid with clearance below top webcam hood
    const lidMount = new THREE.Group();
    lidMount.position.set(spec.x, HB - 0.004, HINGE_Z);
    lidMount.rotation.x = LID_SLOPE;
    const hinge = new THREE.Group();
    lidMount.add(hinge);

    const lidMat = new THREE.MeshStandardMaterial({
      color: colors.lid,
      roughness: 0.36,
      metalness: 0.08,
    });
    const lidGeo = new RoundedBoxGeometry(innerBayW - 0.012, LID_THICKNESS, LID_LENGTH - 0.006, 2, 0.004);
    const lidMesh = new THREE.Mesh(lidGeo, lidMat);
    lidMesh.position.set(0, -LID_THICKNESS / 2 + 0.004, LID_LENGTH / 2);
    lidMesh.castShadow = true;
    lidMesh.receiveShadow = true;
    lidMesh.userData = { manualLid: spec.id };
    lidMesh.name = `lid-${spec.id}`;
    hinge.add(lidMesh);
    lidHitMeshes.push(lidMesh);

    const handleMat = new THREE.MeshStandardMaterial({
      color: colors.handle,
      emissive: colors.lid,
      emissiveIntensity: 0,
      roughness: 0.42,
      metalness: 0.12,
    });
    lidHandleMaterials[spec.id] = handleMat;

    const handleGeo = new RoundedBoxGeometry(0.104, 0.015, 0.024, 2, 0.003);
    const handleMesh = new THREE.Mesh(handleGeo, handleMat);
    handleMesh.position.set(0, 0.004 + 0.007, LID_LENGTH - 0.044);
    handleMesh.castShadow = true;
    handleMesh.receiveShadow = true;
    handleMesh.userData = { manualLid: spec.id };
    handleMesh.name = `lid-handle-${spec.id}`;
    hinge.add(handleMesh);
    lidHitMeshes.push(handleMesh);

    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.007, 0.007, innerBayW - 0.07, 12),
      frameMat
    );
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(0, -0.005, 0.004);
    lidMount.add(barrel);

    root.add(lidMount);
    hinges[spec.id] = hinge;
    binDropTargets[spec.id] = new THREE.Vector3(spec.x, 0.58, 0.04);

    // E. Individual Rear Collection Door (Image 3: Hinged on -X edge, swings outward +1.38 rad!)
    const rearDoorW = innerBayW - 0.004;
    const rearDoorH = REAR_SPLIT_Y - FLOOR_Y - FRAME_T * 1.45;
    const rearDoorCenterY = FLOOR_Y + FRAME_T * 0.95 + rearDoorH / 2;
    const rearDoorPivot = new THREE.Group();
    rearDoorPivot.position.set(spec.x - rearDoorW / 2, rearDoorCenterY, -D / 2 - 0.004);
    root.add(rearDoorPivot);

    // White composite door panel strictly inset inside non-overlapping brushed aluminum perimeter trim bars (zero z-fighting!)
    const barT = 0.014;
    const doorSheet = addBox(
      rearDoorPivot,
      [rearDoorW - barT * 2 - 0.002, rearDoorH - barT * 2 - 0.002, 0.012],
      [rearDoorW / 2, 0, 0],
      whitePanelMat,
      true
    );
    doorSheet.userData = { toggleRearCollectionDoor: true, binId: spec.id };
    rearCollectionDoorHitMeshes.push(doorSheet);

    const doorFrames = [
      addBox(rearDoorPivot, [rearDoorW, barT, 0.018], [rearDoorW / 2, rearDoorH / 2 - barT / 2, 0], frameMat, true),
      addBox(rearDoorPivot, [rearDoorW, barT, 0.018], [rearDoorW / 2, -rearDoorH / 2 + barT / 2, 0], frameMat, true),
      addBox(rearDoorPivot, [barT, rearDoorH - barT * 2, 0.018], [barT / 2, 0, 0], frameMat, true),
      addBox(rearDoorPivot, [barT, rearDoorH - barT * 2, 0.018], [rearDoorW - barT / 2, 0, 0], frameMat, true),
    ];
    for (const df of doorFrames) {
      df.userData = { toggleRearCollectionDoor: true, binId: spec.id };
      rearCollectionDoorHitMeshes.push(df);
    }

    // 2 Brushed silver barrel hinges on the -X hinge edge (x_local ≈ 0)
    for (const hy of [-rearDoorH * 0.34, rearDoorH * 0.34]) {
      const h = new THREE.Mesh(doorHingeGeo, rivetMat);
      h.position.set(0.002, hy, -0.008);
      rearDoorPivot.add(h);
    }

    // Chrome cam key-lock + dangling metal key on the exterior free edge facing rear (Image 3)
    const camLock = new THREE.Mesh(lockBarrelGeo, rivetMat);
    camLock.rotation.x = Math.PI / 2;
    camLock.position.set(rearDoorW - 0.042, 0.04, -0.011);
    camLock.userData = { toggleRearCollectionDoor: true, binId: spec.id };
    rearDoorPivot.add(camLock);
    rearCollectionDoorHitMeshes.push(camLock);

    const keyRing = new THREE.Mesh(new THREE.TorusGeometry(0.006, 0.0014, 8, 16), rivetMat);
    keyRing.position.set(rearDoorW - 0.042, 0.026, -0.016);
    rearDoorPivot.add(keyRing);

    const keyBlade = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.026, 0.002), rivetMat);
    keyBlade.position.set(rearDoorW - 0.042, 0.008, -0.017);
    rearDoorPivot.add(keyBlade);

    rearCollectionDoorPivots[spec.id] = rearDoorPivot;
  }

  // =========================================================================================
  // 4. TOP HEADER CONTROL BACKBOARD: Clean matte-white front, 3 glowing horizontal LED strips,
  //    right speaker, AI webcam inside aluminum U-hood, flush concealed manual bay, & rear wall
  //    split cleanly around the relocated elevated Rear Electronics Bay (Images 1, 3, 4)
  // =========================================================================================
  const HH = CAB.headerHeight;
  const HD = CAB.headerDepth;
  const HW = CAB.headerWidth;
  const headerGroup = new THREE.Group();
  headerGroup.position.set(0, HB, -D / 2 + HD / 2);
  const faceZ = HD / 2;

  // Concealed far-left header maintenance bay (positioned cleanly clear of the centered "LƯU Ý" notice plaque)
  const bayX = -0.475;
  const bayY = 0.185;
  const bayW = 0.18;
  const bayH = 0.175;
  const frontSheetThick = 0.024;

  // Center + Right matte-white header front fascia (recessed rear keeps space for REAR_BAY_SPECS)
  const rightStartX = bayX + bayW / 2;
  const rightWidth = HW / 2 - 0.01 - rightStartX;
  addBox(
    headerGroup,
    [rightWidth, HH - 0.012, frontSheetThick],
    [rightStartX + rightWidth / 2, HH / 2, faceZ - frontSheetThick / 2],
    whitePanelMat
  );
  // Far-left strip beside concealed service bay
  const leftEndX = bayX - bayW / 2;
  const leftWidth = leftEndX - (-HW / 2 + 0.01);
  addBox(
    headerGroup,
    [leftWidth, HH - 0.012, frontSheetThick],
    [-HW / 2 + 0.01 + leftWidth / 2, HH / 2, faceZ - frontSheetThick / 2],
    whitePanelMat
  );
  // Top & bottom bands above/below concealed service bay
  const topBandH = HH - 0.006 - (bayY + bayH / 2);
  const botBandH = bayY - bayH / 2 - 0.006;
  addBox(
    headerGroup,
    [bayW, topBandH, frontSheetThick],
    [bayX, bayY + bayH / 2 + topBandH / 2, faceZ - frontSheetThick / 2],
    whitePanelMat
  );
  addBox(
    headerGroup,
    [bayW, botBandH, frontSheetThick],
    [bayX, 0.006 + botBandH / 2, faceZ - frontSheetThick / 2],
    whitePanelMat
  );

  // Rear header shell flanking the centered upper-rear electronics bay (REAR_BAY_SPECS: 0.48 x 0.22 at y = HH/2)
  const rearCutHalfW = REAR_BAY_SPECS.width / 2;
  const rearCutHalfH = REAR_BAY_SPECS.height / 2;
  const rearSkinThick = 0.016;
  const rearSkinZ = -HD / 2 + rearSkinThick / 2;
  const sideHeaderW = HW / 2 - 0.01 - rearCutHalfW;
  addBox(
    headerGroup,
    [sideHeaderW, HH - 0.012, rearSkinThick],
    [-rearCutHalfW - sideHeaderW / 2, HH / 2, rearSkinZ],
    whitePanelMat
  );
  addBox(
    headerGroup,
    [sideHeaderW, HH - 0.012, rearSkinThick],
    [rearCutHalfW + sideHeaderW / 2, HH / 2, rearSkinZ],
    whitePanelMat
  );
  const rearTopH = HH / 2 - rearCutHalfH - 0.006;
  addBox(
    headerGroup,
    [REAR_BAY_SPECS.width, rearTopH, rearSkinThick],
    [0, HH / 2 + rearCutHalfH + rearTopH / 2, rearSkinZ],
    whitePanelMat
  );
  addBox(
    headerGroup,
    [REAR_BAY_SPECS.width, rearTopH, rearSkinThick],
    [0, HH / 2 - rearCutHalfH - rearTopH / 2, rearSkinZ],
    whitePanelMat
  );

  // Brushed aluminum header side channels & top/bottom lips (Images 1 & 3)
  for (const x of [-HW / 2 + 0.004, HW / 2 - 0.004]) {
    addBox(headerGroup, [0.022, HH + 0.004, HD + 0.006], [x, HH / 2, 0], frameMat);
  }
  addBox(headerGroup, [HW + 0.014, 0.012, HD + 0.004], [0, HH - 0.003, -0.002], frameMat);
  addBox(headerGroup, [HW + 0.014, 0.012, HD + 0.004], [0, 0.004, -0.002], frameMat);

  // 3 Horizontal Frosted Status LED Light Bars above each compartment (Images 1, 2 & 4)
  const binLedMaterials = {} as Record<BinId, THREE.MeshStandardMaterial>;
  for (const spec of binSpecs) {
    const ledCol = BIN_COLORS[spec.id].led;
    const barSeat = new THREE.Mesh(
      new RoundedBoxGeometry(0.295, 0.025, 0.008, 2, 0.003),
      frameMat
    );
    barSeat.position.set(spec.x, 0.028, faceZ + 0.003);
    headerGroup.add(barSeat);

    const barMat = new THREE.MeshStandardMaterial({
      color: ledCol,
      emissive: ledCol,
      emissiveIntensity: 0.95,
      roughness: 0.24,
      metalness: 0.05,
    });
    binLedMaterials[spec.id] = barMat;

    const ledBar = new THREE.Mesh(
      new RoundedBoxGeometry(0.28, 0.018, 0.015, 3, 0.006),
      barMat
    );
    ledBar.position.set(spec.x, 0.028, faceZ + 0.008);
    headerGroup.add(ledBar);
  }

  // Finalized Emerald-Green & Slate-Navy "LƯU Ý" Notice Plaque mounted flush on front header (Images 1 & 4)
  const noticePlaque = createNoticePlaqueTexture();
  redrawCallbacks.push(noticePlaque.redraw);
  const plaqueW = 0.65;
  const plaqueH = 0.192;
  const plaqueX = -0.02;
  const plaqueY = 0.186;
  const plaqueFrame = new THREE.Mesh(
    new RoundedBoxGeometry(plaqueW, plaqueH, 0.008, 2, 0.003),
    frameMat
  );
  plaqueFrame.position.set(plaqueX, plaqueY, faceZ + 0.004);
  plaqueFrame.castShadow = true;
  plaqueFrame.receiveShadow = true;
  headerGroup.add(plaqueFrame);

  const plaqueFace = new THREE.Mesh(
    new THREE.PlaneGeometry(plaqueW - 0.02, plaqueH - 0.018),
    new THREE.MeshStandardMaterial({
      map: noticePlaque.texture,
      roughness: 0.42,
      metalness: 0.04,
    })
  );
  plaqueFace.position.set(plaqueX, plaqueY, faceZ + 0.0092);
  headerGroup.add(plaqueFace);

  // Right-side concentric perforated speaker grille (transparent alpha cleanly over matte-white panel)
  const speakerMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.175, 0.175),
    new THREE.MeshStandardMaterial({
      map: createSpeakerGrilleTexture(),
      transparent: true,
      alphaTest: 0.04,
      roughness: 0.72,
      metalness: 0.05,
    })
  );
  speakerMesh.position.set(0.43, HH * 0.56, faceZ + 0.0022);
  headerGroup.add(speakerMesh);

  // ---------- 5. Concealed Left-Header Service & Manual Override Bay ----------
  const bayGroup = new THREE.Group();
  bayGroup.position.set(bayX, bayY, faceZ - 0.023);
  headerGroup.add(bayGroup);

  const serviceBacking = new THREE.Mesh(
    new THREE.PlaneGeometry(bayW - 0.006, bayH - 0.006),
    new THREE.MeshStandardMaterial({ map: createServiceBayTexture(), roughness: 0.55, metalness: 0.2 })
  );
  serviceBacking.position.z = 0.001;
  bayGroup.add(serviceBacking);

  const aiStatusLedMaterial = new THREE.MeshStandardMaterial({
    color: '#22c55e',
    emissive: '#22c55e',
    emissiveIntensity: 1,
  });
  const servoStatusLedMaterial = new THREE.MeshStandardMaterial({
    color: '#22c55e',
    emissive: '#22c55e',
    emissiveIntensity: 1,
  });
  const collectorLedMaterial = new THREE.MeshStandardMaterial({
    color: '#64748b',
    emissive: '#334155',
    emissiveIntensity: 0.5,
  });

  const ledGeo = new THREE.SphereGeometry(0.0065, 12, 12);
  const ledRowY = 0.046;
  const aiLed = new THREE.Mesh(ledGeo, aiStatusLedMaterial);
  aiLed.position.set(-0.052, ledRowY, 0.005);
  bayGroup.add(aiLed);

  const servoLed = new THREE.Mesh(ledGeo, servoStatusLedMaterial);
  servoLed.position.set(0, ledRowY, 0.005);
  bayGroup.add(servoLed);

  const lockLed = new THREE.Mesh(ledGeo, collectorLedMaterial);
  lockLed.position.set(0.052, ledRowY, 0.005);
  bayGroup.add(lockLed);

  const manualButtons = {} as SmartBinRig['manualButtons'];
  const buttonGeo = new THREE.CylinderGeometry(0.015, 0.0165, 0.012, 24);
  binSpecs.forEach((spec, idx) => {
    const material = new THREE.MeshStandardMaterial({
      color: BIN_COLORS[spec.id].lid,
      emissive: BIN_COLORS[spec.id].lid,
      emissiveIntensity: 0.12,
      roughness: 0.32,
      metalness: 0.1,
    });
    const button = new THREE.Mesh(buttonGeo, material);
    button.rotation.x = Math.PI / 2;
    button.position.set(-0.052 + idx * 0.052, -0.002, MANUAL_BUTTON_Z);
    button.userData = { manualBin: spec.id };
    button.name = `manual-button-${spec.id}`;
    bayGroup.add(button);
    manualButtons[spec.id] = { mesh: button, material };
  });

  const repairMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#f59e0b',
    emissiveIntensity: 0.25,
    roughness: 0.35,
    metalness: 0.15,
  });
  const repairMesh = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.022, 0.012, 2, 0.004), repairMat);
  repairMesh.position.set(0, -0.048, MANUAL_BUTTON_Z);
  repairMesh.userData = { repairAi: true };
  repairMesh.name = 'repair-ai-button';
  bayGroup.add(repairMesh);

  const serviceDoorPivot = new THREE.Group();
  serviceDoorPivot.position.set(bayX - bayW / 2, bayY, faceZ);
  headerGroup.add(serviceDoorPivot);

  const serviceDoorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(bayW - 0.003, bayH - 0.003, 0.006),
    whitePanelMat
  );
  serviceDoorMesh.position.set(bayW / 2, 0, -0.003);
  serviceDoorMesh.castShadow = true;
  serviceDoorMesh.receiveShadow = true;
  serviceDoorMesh.userData = { toggleServiceHatch: true };
  serviceDoorMesh.name = 'service-hatch-door';
  serviceDoorPivot.add(serviceDoorMesh);

  // Discreet flush hairline seam & tiny pinhole LED (virtually seamless when closed so header stays pure white)
  const seamMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.65 });
  addBox(headerGroup, [bayW + 0.001, 0.0018, 0.0015], [bayX, bayY + bayH / 2, faceZ + 0.0004], seamMat, false);
  addBox(headerGroup, [bayW + 0.001, 0.0018, 0.0015], [bayX, bayY - bayH / 2, faceZ + 0.0004], seamMat, false);
  addBox(headerGroup, [0.0018, bayH + 0.001, 0.0015], [bayX - bayW / 2, bayY, faceZ + 0.0004], seamMat, false);
  addBox(headerGroup, [0.0018, bayH + 0.001, 0.0015], [bayX + bayW / 2, bayY, faceZ + 0.0004], seamMat, false);

  const hatchPinLedMaterial = new THREE.MeshStandardMaterial({
    color: '#22c55e',
    emissive: '#22c55e',
    emissiveIntensity: 0.75,
  });
  const pinLed = new THREE.Mesh(new THREE.SphereGeometry(0.003, 10, 10), hatchPinLedMaterial);
  pinLed.position.set(bayW - 0.012, 0.025, 0.001);
  serviceDoorPivot.add(pinLed);

  // ---------- 6. Top-Center AI Webcam inside Brushed Aluminum Protective U-Hood (Images 1, 2, 3, 4) ----------
  const camGroup = new THREE.Group();
  camGroup.position.set(0, HH, 0.012);
  headerGroup.add(camGroup);

  const camBodyMat = new THREE.MeshStandardMaterial({
    color: '#1e2228',
    roughness: 0.36,
    metalness: 0.16,
  });
  const camDarkMat = new THREE.MeshStandardMaterial({
    color: '#10141a',
    roughness: 0.28,
    metalness: 0.25,
  });
  const camGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#070f1d',
    metalness: 0.25,
    roughness: 0.06,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });

  // Outer inverted-U protective brushed aluminum hood/visor matching Image 1, 3 & 4
  const hoodW = 0.174;
  const hoodH = 0.058;
  const hoodD = 0.098;
  const wallT = 0.009;
  addBox(camGroup, [hoodW, wallT, hoodD], [0, hoodH - wallT / 2, 0], frameMat, true);
  addBox(camGroup, [wallT, hoodH - wallT, hoodD], [-hoodW / 2 + wallT / 2, (hoodH - wallT) / 2, 0], frameMat, true);
  addBox(camGroup, [wallT, hoodH - wallT, hoodD], [hoodW / 2 - wallT / 2, (hoodH - wallT) / 2, 0], frameMat, true);
  addBox(camGroup, [hoodW, hoodH - wallT, wallT], [0, (hoodH - wallT) / 2, -hoodD / 2 + wallT / 2], frameMat, true);

  // Matte-black AI camera pill tucked inside the hood opening
  const camPill = new THREE.Mesh(
    new RoundedBoxGeometry(0.146, 0.04, 0.072, 4, 0.015),
    camBodyMat
  );
  camPill.position.set(0, 0.025, 0.006);
  camPill.castShadow = true;
  camPill.receiveShadow = true;
  camPill.userData = { repairCamera: true };
  camPill.name = 'ai-webcam';
  camGroup.add(camPill);

  const lensBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.0165, 0.008, 28), camDarkMat);
  lensBezel.rotation.x = Math.PI / 2;
  lensBezel.position.set(0, 0.025, 0.041);
  lensBezel.userData = { repairCamera: true };
  camGroup.add(lensBezel);

  const lensRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.0115, 0.0016, 12, 28),
    new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.85, roughness: 0.22 })
  );
  lensRing.position.set(0, 0.025, 0.0445);
  camGroup.add(lensRing);

  const camGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.004, 24), camGlassMat);
  camGlass.rotation.x = Math.PI / 2;
  camGlass.position.set(0, 0.025, 0.0435);
  camGlass.userData = { repairCamera: true };
  camGroup.add(camGlass);

  // Auxiliary IR sensor lens on left + status LED on right
  const auxEye = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.004, 16), camDarkMat);
  auxEye.rotation.x = Math.PI / 2;
  auxEye.position.set(-0.042, 0.025, 0.042);
  camGroup.add(auxEye);

  const ledMaterial = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#38bdf8',
    emissiveIntensity: 1.3,
    roughness: 0.2,
  });
  const camLed = new THREE.Mesh(new THREE.SphereGeometry(0.004, 12, 12), ledMaterial);
  camLed.position.set(0.044, 0.025, 0.042);
  camGroup.add(camLed);

  root.add(headerGroup);

  // Elevated Upper-Rear Electronics Bay (mounted cleanly centered on back of top header - Image 3)
  const rearBay = buildRearElectronicsBay(D, frameMat, rivetMat, whitePanelMat);
  root.add(rearBay.group);

  // =========================================================================================
  // 7. LEFT LIQUID DRAIN MODULE ("ĐỔ NƯỚC THỪA" - Option B: liquid drain only, no round chute)
  // =========================================================================================
  const liqGroup = new THREE.Group();
  liqGroup.position.set(LIQ.centerX, 0, LIQ.centerZ);
  root.add(liqGroup);

  const lW = LIQ.width;
  const lD = LIQ.depth;
  const lH = LIQ.height;
  const lft = 0.022;

  // Frame posts & strictly non-overlapping perimeter aluminum bars
  for (const lx of [-lW / 2 + lft / 2, lW / 2 - lft / 2]) {
    for (const lz of [-lD / 2 + lft / 2, lD / 2 - lft / 2]) {
      addBox(liqGroup, [lft, lH - FLOOR_Y, lft], [lx, FLOOR_Y + (lH - FLOOR_Y) / 2, lz], frameMat, true);
    }
  }
  for (const lz of [-lD / 2 + lft / 2, lD / 2 - lft / 2]) {
    addBox(liqGroup, [lW - lft * 2, lft, lft], [0, FLOOR_Y + lft / 2, lz], frameMat, true);
    addBox(liqGroup, [lW - lft * 2, lft, lft], [0, lH - lft / 2, lz], frameMat, true);
  }
  for (const lx of [-lW / 2 + lft / 2, lW / 2 - lft / 2]) {
    addBox(liqGroup, [lft, lft, lD - lft * 2], [lx, FLOOR_Y + lft / 2, 0], frameMat, true);
    addBox(liqGroup, [lft, lft, lD - lft * 2], [lx, lH - lft / 2, 0], frameMat, true);
  }
  addFeetToModule(
    liqGroup,
    [-lW / 2 + 0.024, lW / 2 - 0.024],
    [-lD / 2 + 0.024, lD / 2 - 0.024],
    rubberMat,
    frameMat
  );

  // Solid bottom catch floor, back wall, right wall, & front lower white wall + top nameplate (cleanly inset inside rails!)
  const liqInnerW = lW - lft * 2 - 0.002;
  const liqInnerD = lD - lft * 2 - 0.002;
  const liqInnerH = lH - FLOOR_Y - lft * 2 - 0.002;
  addBox(liqGroup, [liqInnerW, 0.016, liqInnerD], [0, FLOOR_Y + lft + 0.008, 0], stainlessMat, true);
  addBox(
    liqGroup,
    [liqInnerW, liqInnerH, 0.014],
    [0, FLOOR_Y + lft + liqInnerH / 2 + 0.001, -lD / 2 + lft / 2],
    whitePanelMat,
    true
  );
  addBox(
    liqGroup,
    [0.014, liqInnerH, liqInnerD],
    [lW / 2 - lft / 2, FLOOR_Y + lft + liqInnerH / 2 + 0.001, 0],
    whitePanelMat,
    true
  );

  // Front white panel strictly below brushed stainless "ĐỔ NƯỚC THỪA" nameplate (zero coplanar edge overlap!)
  const nameplateH = 0.066;
  const frontPanelH = liqInnerH - nameplateH - 0.002;
  addBox(
    liqGroup,
    [liqInnerW, frontPanelH, 0.014],
    [0, FLOOR_Y + lft + frontPanelH / 2 + 0.001, lD / 2 - lft / 2],
    whitePanelMat,
    true
  );

  const { texture: liqLabelTex, redraw: redrawLiqLabel } = createLiquidNameplateTexture();
  redrawCallbacks.push(redrawLiqLabel);
  addBox(
    liqGroup,
    [liqInnerW, nameplateH, 0.016],
    [0, lH - lft - nameplateH / 2 - 0.001, lD / 2 - lft / 2],
    [
      stainlessMat,
      stainlessMat,
      stainlessMat,
      stainlessMat,
      new THREE.MeshStandardMaterial({ map: liqLabelTex, roughness: 0.38, metalness: 0.4 }),
      stainlessMat,
    ],
    true
  );

  // Top Brushed Stainless Deck: Dark sump recess + Front perforated drain grate + Solid rear stainless plate (no circular chute)
  const deckY = lH - 0.026;
  addBox(liqGroup, [lW - 0.024, 0.008, lD - 0.024], [0, deckY - 0.024, 0], rubberMat, false);
  // Surrounding stainless surround deck (continuous flat brushed stainless rear deck, front trim & side ledges)
  addBox(liqGroup, [lW - 0.024, 0.01, 0.036], [0, deckY, lD / 2 - 0.03], stainlessMat, true);
  addBox(liqGroup, [lW - 0.024, 0.01, 0.218], [0, deckY, -lD / 2 + 0.121], stainlessMat, true);
  for (const sx of [-(lW / 2 - 0.0185), lW / 2 - 0.0185]) {
    addBox(liqGroup, [0.014, 0.01, 0.215], [sx, deckY, 0.095], stainlessMat, true);
  }

  // Perforated square drip grate (Front-center matching updated 4-angle renders)
  const grateMesh = new THREE.Mesh(
    new THREE.BoxGeometry(lW - 0.05, 0.008, 0.215),
    [
      stainlessMat,
      stainlessMat,
      new THREE.MeshStandardMaterial({ map: createDripGrateTexture(), roughness: 0.3, metalness: 0.75 }),
      stainlessMat,
      stainlessMat,
      stainlessMat,
    ]
  );
  grateMesh.position.set(0, deckY + 0.002, 0.095);
  grateMesh.castShadow = true;
  grateMesh.receiveShadow = true;
  liqGroup.add(grateMesh);

  // Internal Funnel + White Corrugated Pipe + Translucent HDPE Wastewater Jerrycan (revealed when left door opens - Image 2!)
  const funnelCone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.022, 0.11, 20),
    stainlessMat
  );
  funnelCone.position.set(0, 0.56, 0.075);
  funnelCone.castShadow = true;
  liqGroup.add(funnelCone);

  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.505, 0.075),
    new THREE.Vector3(0.015, 0.455, 0.045),
    new THREE.Vector3(0.005, 0.405, 0.015),
    new THREE.Vector3(0, 0.355, 0.01),
  ]);
  const drainHose = new THREE.Mesh(
    new THREE.TubeGeometry(hoseCurve, 18, 0.014, 10, false),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.55 })
  );
  drainHose.castShadow = true;
  liqGroup.add(drainHose);

  // Translucent HDPE jerrycan + visible wastewater inside + blue screw cap (Image 2)
  const jugMat = new THREE.MeshPhysicalMaterial({
    color: '#eef4f8',
    transparent: true,
    opacity: 0.55,
    roughness: 0.32,
    metalness: 0.02,
    clearcoat: 0.35,
  });
  const jugGroup = new THREE.Group();
  jugGroup.position.set(0.01, FLOOR_Y + 0.034, -0.02);
  const jugBody = new THREE.Mesh(new RoundedBoxGeometry(0.19, 0.27, 0.25, 3, 0.024), jugMat);
  jugBody.position.set(0, 0.135, 0);
  jugBody.castShadow = true;
  jugBody.receiveShadow = true;
  jugGroup.add(jugBody);

  // Visible pale blue-grey liquid inside jerrycan
  const liquidLevelMesh = new THREE.Mesh(
    new RoundedBoxGeometry(0.172, 0.145, 0.232, 2, 0.014),
    new THREE.MeshStandardMaterial({
      color: '#6e94aa',
      transparent: true,
      opacity: 0.72,
      roughness: 0.18,
    })
  );
  liquidLevelMesh.position.set(0, 0.08, 0);
  jugGroup.add(liquidLevelMesh);

  // Molded top carry handle bridge + blue screw cap connecting hose
  const jugHandle = new THREE.Mesh(new RoundedBoxGeometry(0.044, 0.036, 0.13, 2, 0.012), jugMat);
  jugHandle.position.set(0, 0.275, -0.045);
  jugGroup.add(jugHandle);
  const jugCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.024, 0.028, 16),
    new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.35 })
  );
  jugCap.position.set(-0.01, 0.28, 0.03);
  jugGroup.add(jugCap);
  liqGroup.add(jugGroup);

  // Interactive Hinged Left Service Door (flush inside opening, zero white-vs-grey edge z-fighting!)
  const liqDoorW = lD - lft * 2 - 0.004;
  const liqDoorH = lH - FLOOR_Y - lft * 2 - 0.004;
  const liqDoorMidY = FLOOR_Y + lft + liqDoorH / 2 + 0.002;
  const dBar = 0.013;
  const liquidDoorPivot = new THREE.Group();
  liquidDoorPivot.position.set(-lW / 2 + lft / 2, liqDoorMidY, -lD / 2 + lft + 0.002);
  liqGroup.add(liquidDoorPivot);

  const liquidDoorHitMeshes: THREE.Object3D[] = [];
  // Matte-white center sheet strictly inset inside the 4 non-overlapping brushed-silver door stiles & rails
  const liqDoorMesh = addBox(
    liquidDoorPivot,
    [0.011, liqDoorH - dBar * 2 - 0.002, liqDoorW - dBar * 2 - 0.002],
    [0, 0, liqDoorW / 2],
    whitePanelMat,
    true
  );
  liqDoorMesh.userData = { toggleLiquidDoor: true };
  liquidDoorHitMeshes.push(liqDoorMesh);

  // 4 non-overlapping aluminum perimeter bars wrapping all 4 edges cleanly
  const liqTrimBars = [
    addBox(liquidDoorPivot, [0.016, dBar, liqDoorW], [0, liqDoorH / 2 - dBar / 2, liqDoorW / 2], frameMat, true),
    addBox(liquidDoorPivot, [0.016, dBar, liqDoorW], [0, -liqDoorH / 2 + dBar / 2, liqDoorW / 2], frameMat, true),
    addBox(liquidDoorPivot, [0.016, liqDoorH - dBar * 2, dBar], [0, 0, dBar / 2], frameMat, true),
    addBox(liquidDoorPivot, [0.016, liqDoorH - dBar * 2, dBar], [0, 0, liqDoorW - dBar / 2], frameMat, true),
  ];
  for (const bar of liqTrimBars) {
    bar.userData = { toggleLiquidDoor: true };
    liquidDoorHitMeshes.push(bar);
  }
  for (const hy of [-liqDoorH * 0.34, liqDoorH * 0.34]) {
    const h = new THREE.Mesh(doorHingeGeo, rivetMat);
    h.position.set(0.01, hy, dBar + 0.004);
    liquidDoorPivot.add(h);
  }
  const liqLatch = new THREE.Mesh(new RoundedBoxGeometry(0.022, 0.036, 0.016, 2, 0.003), rivetMat);
  liqLatch.position.set(-0.004, 0.01, liqDoorW - dBar - 0.012);
  liqLatch.userData = { toggleLiquidDoor: true };
  liquidDoorPivot.add(liqLatch);
  liquidDoorHitMeshes.push(liqLatch);

  // =========================================================================================
  // 8. RIGHT DETACHED QR & NFC KIOSK PILLAR (Images 1, 3, 4)
  // =========================================================================================
  const kioskGroup = new THREE.Group();
  kioskGroup.position.set(KIOSK.centerX, 0, KIOSK.centerZ);
  root.add(kioskGroup);

  const kW = KIOSK.width;
  const kD = KIOSK.depth;
  const kft = 0.022;

  // Left & Right trapezoid side walls + Front lower white wall + Back full white wall + Flat rear top cap
  for (const kx of [-kW / 2 + 0.012, kW / 2 - 0.012]) {
    const kSide = new THREE.Mesh(kioskSideProfileGeometry(0.014, 0.006, 0.006), whitePanelMat);
    kSide.position.x = kx;
    kSide.castShadow = true;
    kSide.receiveShadow = true;
    kioskGroup.add(kSide);
  }
  const kFrontLowerH = KIOSK.frontHeight - FLOOR_Y - kft * 2;
  const kioskInnerW = kW - kft * 2 - 0.002;
  addBox(kioskGroup, [kioskInnerW, kFrontLowerH, 0.014], [0, FLOOR_Y + kft + kFrontLowerH / 2, kD / 2 - 0.01], whitePanelMat, true);
  const kBackH = KIOSK.topHeight - FLOOR_Y - kft * 2;
  addBox(kioskGroup, [kioskInnerW, kBackH, 0.014], [0, FLOOR_Y + kft + kBackH / 2, -kD / 2 + 0.01], whitePanelMat, true);
  addBox(kioskGroup, [kioskInnerW, 0.018, kD - kft * 2 - 0.004], [0, FLOOR_Y + 0.014, 0], whitePanelMat, true);
  const topCapD = KIOSK.slopeEndZ - (-kD / 2);
  addBox(kioskGroup, [kioskInnerW, 0.016, topCapD - kft], [0, KIOSK.topHeight - 0.008, -kD / 2 + (topCapD + kft) / 2], whitePanelMat, true);

  // Brushed aluminum vertical posts & top sloped rails
  const slopeRun = KIOSK.slopeStartZ - KIOSK.slopeEndZ;
  const slopeRise = KIOSK.topHeight - KIOSK.frontHeight;
  const kSlopeAngle = Math.atan2(slopeRise, slopeRun);
  const kSlopeLen = Math.hypot(slopeRun, slopeRise);

  for (const kx of [-kW / 2 + kft / 2 - 0.002, kW / 2 - kft / 2 + 0.002]) {
    addBox(kioskGroup, [kft, KIOSK.frontHeight - FLOOR_Y, kft], [kx, FLOOR_Y + (KIOSK.frontHeight - FLOOR_Y) / 2, kD / 2 - 0.006], frameMat, true);
    addBox(kioskGroup, [kft, KIOSK.topHeight - FLOOR_Y, kft], [kx, FLOOR_Y + (KIOSK.topHeight - FLOOR_Y) / 2, -kD / 2 + 0.006], frameMat, true);
    addBox(kioskGroup, [kft, kft, kD - kft * 1.6], [kx, FLOOR_Y + kft / 2, 0], frameMat, true);
    addBox(kioskGroup, [kft, kft, topCapD - kft * 0.4], [kx, KIOSK.topHeight - kft / 2 + 0.004, -kD / 2 + topCapD / 2 + kft * 0.4], frameMat, true);

    const kSlopeRail = new THREE.Group();
    kSlopeRail.position.set(kx, KIOSK.topHeight - 0.006, KIOSK.slopeEndZ);
    kSlopeRail.rotation.x = kSlopeAngle;
    addBox(kSlopeRail, [kft, kft * 0.9, kSlopeLen + 0.024], [0, 0, kSlopeLen / 2], frameMat, true);
    kioskGroup.add(kSlopeRail);
  }
  // Front & back horizontal bottom rails + middle bend bar + top rear crest bar (cleanly fit between corner posts)
  addBox(kioskGroup, [kioskInnerW + 0.002, kft, kft], [0, FLOOR_Y + kft / 2, kD / 2 - 0.006], frameMat, true);
  addBox(kioskGroup, [kioskInnerW + 0.002, kft, kft], [0, FLOOR_Y + kft / 2, -kD / 2 + 0.006], frameMat, true);
  addBox(kioskGroup, [kioskInnerW + 0.002, kft * 0.85, kft * 0.85], [0, KIOSK.frontHeight - 0.006, kD / 2 - 0.006], frameMat, true);
  addBox(kioskGroup, [kioskInnerW + 0.002, kft * 0.85, kft * 0.85], [0, KIOSK.topHeight - kft / 2 + 0.004, -kD / 2 + 0.006], frameMat, true);
  addFeetToModule(
    kioskGroup,
    [-kW / 2 + 0.024, kW / 2 - 0.024],
    [-kD / 2 + 0.024, kD / 2 - 0.024],
    rubberMat,
    frameMat
  );

  // Sloped Upper Fascia Group (anchors at crest [0, topHeight, slopeEndZ], sloping forward toward frontHeight!)
  const kioskSlopeGroup = new THREE.Group();
  kioskSlopeGroup.position.set(0, KIOSK.topHeight, KIOSK.slopeEndZ);
  kioskSlopeGroup.rotation.x = kSlopeAngle;
  kioskGroup.add(kioskSlopeGroup);

  // Solid matte-white sloped face backing strictly inset inside aluminum side rails
  addBox(kioskSlopeGroup, [kioskInnerW, 0.018, kSlopeLen - 0.008], [0, -0.012, kSlopeLen / 2], whitePanelMat, true);

  // Upper Half: Matte-black rounded bezel + Relocated Portrait/Square QR OLED Screen (512 x 540)
  const oledController = createOledCanvasController();
  const bezelMesh = new THREE.Mesh(
    new RoundedBoxGeometry(0.242, 0.018, 0.256, 2, 0.008),
    bezelMat
  );
  bezelMesh.position.set(0, -0.002, kSlopeLen * 0.34);
  bezelMesh.castShadow = true;
  bezelMesh.receiveShadow = true;
  kioskSlopeGroup.add(bezelMesh);

  const oledScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.208, 0.22),
    new THREE.MeshBasicMaterial({ map: oledController.texture, toneMapped: false })
  );
  oledScreen.rotation.x = -Math.PI / 2;
  oledScreen.position.set(0, 0.0082, kSlopeLen * 0.34);
  kioskSlopeGroup.add(oledScreen);

  // Lower Half: Crisp contactless NFC tap emblem directly below the QR display (Images 1 & 4)
  const nfcPad = new THREE.Mesh(
    new THREE.PlaneGeometry(0.19, 0.128),
    new THREE.MeshStandardMaterial({
      map: createNfcPadTexture(),
      transparent: true,
      alphaTest: 0.05,
      roughness: 0.65,
    })
  );
  nfcPad.rotation.x = -Math.PI / 2;
  nfcPad.position.set(0, -0.001, kSlopeLen * 0.8);
  kioskSlopeGroup.add(nfcPad);

  // Flexible corrugated grey electrical conduit linking lower-rear kiosk to main bin cabinet (clearly visible from rear in Image 3!)
  const conduitMat = new THREE.MeshStandardMaterial({
    color: '#88929e',
    roughness: 0.58,
    metalness: 0.16,
  });
  const conduitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(KIOSK.centerX - kW / 2 + 0.015, 0.14, KIOSK.centerZ - kD / 2 + 0.03),
    new THREE.Vector3(0.695, 0.125, -0.185),
    new THREE.Vector3(W / 2 - 0.008, 0.135, -0.195),
  ]);
  const conduitMesh = new THREE.Mesh(new THREE.TubeGeometry(conduitCurve, 16, 0.019, 12, false), conduitMat);
  conduitMesh.castShadow = true;
  conduitMesh.receiveShadow = true;
  root.add(conduitMesh);

  // =========================================================================================
  // 9. INSTANCED STAINLESS RIVET FASTENERS ACROSS MAIN CABINET, LIQUID MODULE & KIOSK PILLAR
  // =========================================================================================
  const rivetPositions: Array<{ pos: [number, number, number]; rot: [number, number, number] }> = [];
  for (const x of frontPostXs) {
    for (const y of [FLOOR_Y + 0.028, FLOOR_Y + 0.48, HF - 0.028]) {
      rivetPositions.push({ pos: [x, y, D / 2 + FRAME_T / 2 + 0.001], rot: [Math.PI / 2, 0, 0] });
    }
  }
  const headerFrontWorldZ = -D / 2 + HD + 0.001;
  for (const hx of [-HW / 2 + 0.032, HW / 2 - 0.032]) {
    for (const hy of [HB + 0.024, HB + HH - 0.024]) {
      rivetPositions.push({ pos: [hx, hy, headerFrontWorldZ], rot: [Math.PI / 2, 0, 0] });
    }
  }
  // Right outer wall rivets on main cabinet
  for (const [ry, rzPos] of [
    [FLOOR_Y + 0.04, D / 2 - 0.04],
    [FLOOR_Y + 0.04, -D / 2 + 0.04],
    [FLOOR_Y + 0.48, D / 2 - 0.04],
    [FLOOR_Y + 0.48, -D / 2 + 0.04],
    [HF - 0.045, D / 2 - 0.04],
    [HB - 0.045, -D / 2 + 0.04],
  ]) {
    rivetPositions.push({ pos: [W / 2 - 0.002, ry, rzPos], rot: [0, 0, -Math.PI / 2] });
  }

  const rivetGeo = new THREE.CylinderGeometry(0.0036, 0.0036, 0.0025, 10);
  const rivetInst = new THREE.InstancedMesh(rivetGeo, rivetMat, rivetPositions.length);
  const dummy = new THREE.Object3D();
  rivetPositions.forEach((item, i) => {
    dummy.position.set(...item.pos);
    dummy.rotation.set(...item.rot);
    dummy.updateMatrix();
    rivetInst.setMatrixAt(i, dummy.matrix);
  });
  rivetInst.instanceMatrix.needsUpdate = true;
  root.add(rivetInst);

  // =========================================================================================
  // 10. CAMERA AI SCAN FOCUS RING (FLOATING CLEANLY IN FRONT OF WEBCAM ABOVE CLOSED LIDS)
  // =========================================================================================
  const scanFocusPoint = new THREE.Vector3(0, HB + 0.08, 0.16);
  const scanZoneMaterial = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const scanZoneRing = new THREE.Mesh(new THREE.RingGeometry(0.135, 0.16, 48), scanZoneMaterial);
  scanZoneRing.position.copy(scanFocusPoint).add(new THREE.Vector3(0, -0.01, 0));
  scanZoneRing.rotation.x = -Math.PI / 2;
  root.add(scanZoneRing);

  const redrawLabels = () => {
    for (const fn of redrawCallbacks) fn();
    rearBay.redraw();
    oledController.redraw();
  };

  const liquidGrateTarget = new THREE.Vector3(LIQ.centerX, LIQ.height + 0.14, LIQ.centerZ + 0.095);

  return {
    root,
    hinges,
    lidHitMeshes,
    lidHandleMaterials,
    fillMeshes,
    binLedMaterials,
    irBeamMaterials,
    ledMaterial,
    scanZoneRing,
    scanZoneMaterial,
    collectorLedMaterial,
    aiStatusLedMaterial,
    servoStatusLedMaterial,
    hatchPinLedMaterial,
    serviceDoorPivot,
    serviceDoorMesh,
    liquidDoorPivot,
    liquidDoorHitMeshes,
    rearCollectionDoorPivots,
    rearCollectionDoorHitMeshes,
    manualButtons,
    repairButton: { mesh: repairMesh, material: repairMat },
    cameraHitMesh: camPill,
    rearBay,
    oledController,
    redrawLabels,
    binDropTargets,
    liquidGrateTarget,
    scanFocusPoint,
  };
}

export function buildTrashSampleMesh(sample: WasteSampleItem): THREE.Group {
  const group = new THREE.Group();
  group.name = `trash-${sample.id}`;
  group.userData = { sampleId: sample.id };

  switch (sample.id) {
    case 'chai-pet': {
      const petMat = new THREE.MeshPhysicalMaterial({
        color: '#bae6fd',
        transparent: true,
        opacity: 0.72,
        roughness: 0.12,
        metalness: 0.05,
        clearcoat: 1,
      });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.145, 20), petMat);
      body.position.y = 0.072;
      group.add(body);

      const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.042, 0.036, 20), petMat);
      shoulder.position.y = 0.162;
      group.add(shoulder);

      const label = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0435, 0.0435, 0.052, 20),
        new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.4 })
      );
      label.position.y = 0.078;
      group.add(label);

      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.022, 16),
        new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.35 })
      );
      cap.position.y = 0.19;
      group.add(cap);
      break;
    }

    case 'vo-chuoi': {
      const yellowMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.52 });
      const brownMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.7 });

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.036, 12), brownMat);
      stem.position.y = 0.11;
      group.add(stem);

      for (let i = 0; i < 3; i++) {
        const angle = (i / 3) * Math.PI * 2;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.095, 0),
          new THREE.Vector3(Math.cos(angle) * 0.045, 0.068, Math.sin(angle) * 0.045),
          new THREE.Vector3(Math.cos(angle) * 0.088, 0.012, Math.sin(angle) * 0.088),
        ]);
        const petal = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.014, 8, false), yellowMat);
        group.add(petal);
      }
      break;
    }

    case 'hop-xop': {
      const foamMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.72 });
      const stainMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.6 });

      const base = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.048, 0.115), foamMat);
      base.position.y = 0.024;
      group.add(base);

      const topLid = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.018, 0.115), foamMat);
      topLid.position.set(0, 0.062, -0.025);
      topLid.rotation.x = -0.35;
      group.add(topLid);

      const stain = new THREE.Mesh(new THREE.CircleGeometry(0.026, 14), stainMat);
      stain.rotation.x = -Math.PI / 2;
      stain.position.set(0.015, 0.049, 0.01);
      group.add(stain);
      break;
    }

    case 'lon-nhom': {
      const redMat = new THREE.MeshStandardMaterial({
        color: '#dc2626',
        metalness: 0.8,
        roughness: 0.24,
      });
      const aluMat = new THREE.MeshStandardMaterial({
        color: '#e2e8f0',
        metalness: 0.9,
        roughness: 0.18,
      });

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.125, 22), redMat);
      body.position.y = 0.062;
      group.add(body);

      const topRim = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.014, 22), aluMat);
      topRim.position.y = 0.13;
      group.add(topRim);

      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.022, 22), aluMat);
      stripe.position.y = 0.085;
      group.add(stripe);
      break;
    }

    case 'goi-snack': {
      const foilMat = new THREE.MeshStandardMaterial({
        color: '#f97316',
        metalness: 0.55,
        roughness: 0.3,
      });
      const silverMat = new THREE.MeshStandardMaterial({
        color: '#e2e8f0',
        metalness: 0.82,
        roughness: 0.25,
      });

      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.14, 0.042), foilMat);
      pouch.position.y = 0.07;
      pouch.rotation.z = 0.08;
      group.add(pouch);

      const band = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.034, 0.045), silverMat);
      band.position.y = 0.085;
      band.rotation.z = 0.08;
      group.add(band);
      break;
    }

    case 'giay-carton': {
      const kraftMat = new THREE.MeshStandardMaterial({ color: '#c29568', roughness: 0.85 });
      const tapeMat = new THREE.MeshStandardMaterial({ color: '#e7d5be', roughness: 0.65 });

      const carton = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.045, 0.12), kraftMat);
      carton.position.y = 0.022;
      group.add(carton);

      const topFlap = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.014, 0.058), kraftMat);
      topFlap.position.set(0, 0.052, -0.02);
      topFlap.rotation.x = 0.15;
      group.add(topFlap);

      const tape = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.048, 0.123), tapeMat);
      tape.position.y = 0.023;
      group.add(tape);
      break;
    }

    case 'pin-cu': {
      const copperMat = new THREE.MeshStandardMaterial({
        color: '#d97706',
        metalness: 0.72,
        roughness: 0.28,
      });
      const darkBodyMat = new THREE.MeshStandardMaterial({
        color: '#1e293b',
        metalness: 0.35,
        roughness: 0.45,
      });
      const tipMat = new THREE.MeshStandardMaterial({
        color: '#e2e8f0',
        metalness: 0.9,
        roughness: 0.2,
      });

      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.082, 20), darkBodyMat);
      lower.position.y = 0.041;
      group.add(lower);

      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.042, 20), copperMat);
      upper.position.y = 0.103;
      group.add(upper);

      const nub = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.014, 14), tipMat);
      nub.position.y = 0.131;
      group.add(nub);
      break;
    }

    case 'ly-tra-sua': {
      // Translucent frosted PP boba cup with caramel milk tea, pearls & removable straw
      const cupMat = new THREE.MeshPhysicalMaterial({
        color: '#e0f2fe',
        transparent: true,
        opacity: 0.44,
        roughness: 0.14,
        metalness: 0.04,
        clearcoat: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const lidCupMat = new THREE.MeshPhysicalMaterial({
        color: '#f0f9ff',
        transparent: true,
        opacity: 0.56,
        roughness: 0.12,
        clearcoat: 1,
        depthWrite: false,
      });

      const cupShell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.044, 0.031, 0.135, 22, 1, true),
        cupMat
      );
      cupShell.position.y = 0.068;
      group.add(cupShell);

      const cupBase = new THREE.Mesh(new THREE.CircleGeometry(0.031, 20), cupMat);
      cupBase.rotation.x = -Math.PI / 2;
      cupBase.position.y = 0.002;
      group.add(cupBase);

      // Matte cream paper collar sleeve around mid cup
      const sleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.041, 0.0365, 0.038, 22, 1, true),
        new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.72, side: THREE.DoubleSide })
      );
      sleeve.position.y = 0.068;
      group.add(sleeve);

      const cupRim = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.0032, 10, 24), lidCupMat);
      cupRim.rotation.x = Math.PI / 2;
      cupRim.position.y = 0.135;
      group.add(cupRim);

      // Low dome snap lid
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.044, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42),
        lidCupMat
      );
      dome.scale.set(1, 0.42, 1);
      dome.position.y = 0.134;
      group.add(dome);

      // Draining milk tea column + boba pearls (anchored at y = 0.006 so scale.y drains cleanly!)
      const liquidGroup = new THREE.Group();
      liquidGroup.name = 'milk-tea-liquid';
      liquidGroup.position.set(0, 0.006, 0);

      const teaBodyGeo = new THREE.CylinderGeometry(0.039, 0.0285, 0.102, 20);
      teaBodyGeo.translate(0, 0.051, 0);
      const teaMat = new THREE.MeshStandardMaterial({
        color: '#c6905c',
        roughness: 0.28,
        metalness: 0.04,
      });
      const teaMesh = new THREE.Mesh(teaBodyGeo, teaMat);
      liquidGroup.add(teaMesh);

      const foamTop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0392, 0.039, 0.006, 20),
        new THREE.MeshStandardMaterial({ color: '#f5ebe0', roughness: 0.45 })
      );
      foamTop.position.y = 0.103;
      liquidGroup.add(foamTop);

      // Dark brown tapioca pearls near the cup base
      const bobaMat = new THREE.MeshStandardMaterial({ color: '#23170f', roughness: 0.25 });
      const bobaGeo = new THREE.SphereGeometry(0.0058, 10, 10);
      const bobaPositions: Array<[number, number, number]> = [
        [0, 0.009, 0],
        [0.014, 0.009, 0.008],
        [-0.015, 0.009, 0.006],
        [0.008, 0.009, -0.014],
        [-0.011, 0.009, -0.012],
        [0.018, 0.018, -0.004],
        [-0.004, 0.018, 0.016],
      ];
      for (const [bx, by, bz] of bobaPositions) {
        const pearl = new THREE.Mesh(bobaGeo, bobaMat);
        pearl.position.set(bx, by, bz);
        liquidGroup.add(pearl);
      }
      group.add(liquidGroup);

      // Inner sticky milk-tea residue streaks (revealed after draining to show why cup goes to Residual)
      const residueGroup = new THREE.Group();
      residueGroup.name = 'milk-tea-residue';
      residueGroup.visible = false;
      const residueMat = new THREE.MeshStandardMaterial({
        color: '#a8713f',
        transparent: true,
        opacity: 0.52,
        roughness: 0.35,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const residueBase = new THREE.Mesh(new THREE.CircleGeometry(0.0295, 18), residueMat);
      residueBase.rotation.x = -Math.PI / 2;
      residueBase.position.y = 0.0045;
      residueGroup.add(residueBase);
      const residueRing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0365, 0.0305, 0.042, 20, 1, true),
        residueMat
      );
      residueRing.position.y = 0.026;
      residueGroup.add(residueRing);
      group.add(residueGroup);

      // Thick boba straw piercing through the dome lid (stays with dirty cup into Residual bin)
      const strawGroup = new THREE.Group();
      strawGroup.name = 'milk-tea-straw';
      strawGroup.position.set(0.01, 0.138, 0);
      strawGroup.rotation.z = -0.14;

      const strawShaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0048, 0.0048, 0.19, 14),
        new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.36 })
      );
      strawShaft.position.y = -0.028;
      strawGroup.add(strawShaft);

      const strawStripe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0051, 0.0051, 0.018, 14),
        new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45 })
      );
      strawStripe.position.y = 0.042;
      strawGroup.add(strawStripe);
      group.add(strawGroup);
      break;
    }

    case 'hop-com-thua': {
      // Clam-shell takeaway food box with oil stain inside, articulated hinged lid & dumpable rice/toppings
      const trayMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.68 });
      const greaseMat = new THREE.MeshStandardMaterial({
        color: '#ea8c2c',
        roughness: 0.35,
        transparent: true,
        opacity: 0.78,
      });

      const bW = 0.142;
      const bH = 0.036;
      const bD = 0.112;
      const bT = 0.006;

      // Recessed hollow bottom container so leftover food & grease sit inside
      const floor = new THREE.Mesh(new THREE.BoxGeometry(bW, bT, bD), trayMat);
      floor.position.y = bT / 2;
      group.add(floor);

      const frontWall = new THREE.Mesh(new THREE.BoxGeometry(bW, bH, bT), trayMat);
      frontWall.position.set(0, bH / 2, bD / 2 - bT / 2);
      group.add(frontWall);

      const backWall = new THREE.Mesh(new THREE.BoxGeometry(bW, bH, bT), trayMat);
      backWall.position.set(0, bH / 2, -bD / 2 + bT / 2);
      group.add(backWall);

      for (const sx of [-bW / 2 + bT / 2, bW / 2 - bT / 2]) {
        const sideWall = new THREE.Mesh(new THREE.BoxGeometry(bT, bH, bD - bT * 2), trayMat);
        sideWall.position.set(sx, bH / 2, 0);
        group.add(sideWall);
      }

      // Oil/grease stains printed on inside floor (remain visible after dumping leftover rice!)
      for (const [gx, gz, gr] of [
        [-0.02, 0.01, 0.024],
        [0.025, -0.012, 0.02],
        [0.005, 0.022, 0.016],
      ]) {
        const grease = new THREE.Mesh(new THREE.CircleGeometry(gr, 14), greaseMat);
        grease.rotation.x = -Math.PI / 2;
        grease.position.set(gx, bT + 0.001, gz);
        group.add(grease);
      }

      // Articulated hinged clam-shell lid (slightly ajar at rest so leftover rice is visible!)
      const lidPivot = new THREE.Group();
      lidPivot.name = 'food-box-lid';
      lidPivot.position.set(0, bH, -bD / 2);
      lidPivot.rotation.x = -0.24;

      const lidSlab = new THREE.Mesh(new THREE.BoxGeometry(bW, 0.012, bD), trayMat);
      lidSlab.position.set(0, 0.006, bD / 2);
      lidPivot.add(lidSlab);
      group.add(lidPivot);

      // Leftover cooked rice mound + meat/veg bits inside tray (hidden once dumped into Organic!)
      const leftoverGroup = new THREE.Group();
      leftoverGroup.name = 'food-leftover';
      leftoverGroup.position.set(0, bT + 0.002, 0);

      const riceMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.78 });
      const meatMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.52 });
      const vegMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.6 });
      const eggMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.55 });

      for (const [rx, ry, rz, rad] of [
        [-0.018, 0.011, 0.004, 0.022],
        [0.016, 0.01, 0.008, 0.021],
        [-0.002, 0.014, -0.012, 0.02],
        [-0.032, 0.008, -0.008, 0.015],
        [0.034, 0.008, -0.006, 0.015],
      ]) {
        const rice = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), riceMat);
        rice.scale.set(1.15, 0.72, 1.05);
        rice.position.set(rx, ry, rz);
        leftoverGroup.add(rice);
      }

      const meat1 = new THREE.Mesh(new RoundedBoxGeometry(0.024, 0.012, 0.018, 2, 0.003), meatMat);
      meat1.position.set(0.014, 0.022, -0.006);
      meat1.rotation.y = 0.4;
      leftoverGroup.add(meat1);

      const egg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.007, 12), eggMat);
      egg.position.set(-0.022, 0.021, 0.012);
      leftoverGroup.add(egg);

      for (const [vx, vz] of [
        [-0.004, 0.018],
        [0.028, 0.016],
        [-0.015, -0.02],
      ]) {
        const veg = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.006, 0.009), vegMat);
        veg.position.set(vx, 0.022, vz);
        veg.rotation.y = vx * 20;
        leftoverGroup.add(veg);
      }
      group.add(leftoverGroup);
      break;
    }

    default: {
      const bagMat = new THREE.MeshStandardMaterial({
        color: '#1e293b',
        roughness: 0.42,
        metalness: 0.08,
      });
      const tieMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.5 });

      const sack = new THREE.Mesh(new THREE.DodecahedronGeometry(0.082, 1), bagMat);
      sack.scale.set(1.05, 0.92, 0.98);
      sack.position.y = 0.074;
      group.add(sack);

      const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.018, 12), tieMat);
      tie.position.y = 0.148;
      group.add(tie);

      const knot = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.042, 7), bagMat);
      knot.rotation.x = Math.PI;
      knot.position.y = 0.172;
      group.add(knot);
      break;
    }
  }

  group.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      child.userData = { sampleId: sample.id };
    }
  });

  return group;
}

/** Deduplicated resource disposal so shared geometries, materials and textures are cleanly freed once. */
export function disposeObject3D(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      geometries.add(obj.geometry);
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        materials.add(mat);
        for (const value of Object.values(mat)) {
          if (value instanceof THREE.Texture) {
            textures.add(value);
          }
        }
      }
    }
  });

  textures.forEach((tex) => tex.dispose());
  materials.forEach((mat) => mat.dispose());
  geometries.forEach((geo) => geo.dispose());
}
