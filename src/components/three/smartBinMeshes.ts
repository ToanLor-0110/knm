import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { BinCategory, WasteSampleItem } from '../../data/projectData';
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
  ledMaterial: THREE.MeshStandardMaterial;
  scanZoneRing: THREE.Mesh;
  scanZoneMaterial: THREE.MeshBasicMaterial;
  collectorLedMaterial: THREE.MeshStandardMaterial;
  aiStatusLedMaterial: THREE.MeshStandardMaterial;
  servoStatusLedMaterial: THREE.MeshStandardMaterial;
  hatchPinLedMaterial: THREE.MeshStandardMaterial;
  serviceDoorPivot: THREE.Group;
  serviceDoorMesh: THREE.Mesh;
  manualButtons: Record<BinId, { mesh: THREE.Mesh; material: THREE.MeshStandardMaterial }>;
  repairButton: { mesh: THREE.Mesh; material: THREE.MeshStandardMaterial };
  cameraHitMesh: THREE.Mesh;
  rearBay: RearElectronicsBayRig;
  oledController: OledDisplayController;
  redrawLabels: () => void;
  binDropTargets: Record<BinId, THREE.Vector3>;
  scanFocusPoint: THREE.Vector3;
}

export interface OledDisplayState {
  mode: 'user' | 'collector';
  isScanning: boolean;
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

// Physical proportions measured directly from the prototype reference photo (metres)
// Tall, slender 3-bay aluminum-frame cabinet with ~34° sloped lids and slim rear header
const FLOOR_Y = 0.022;
export const CAB = {
  width: 1.32,
  depth: 0.56,
  frontHeight: 0.98,
  backHeight: 1.28,
  headerHeight: 0.31,
  headerDepth: 0.095,
  headerWidth: 1.22,
};

const FRAME_T = 0.03;
const HEADER_FRONT_Z = -CAB.depth / 2 + CAB.headerDepth;
// Lids hinge cleanly just in front of the header board with clearance at full open
const HINGE_Z = HEADER_FRONT_Z + 0.015;
const LID_FRONT_Z = CAB.depth / 2 - 0.014;
const LID_RUN = LID_FRONT_Z - HINGE_Z;
const LID_RISE = CAB.backHeight - CAB.frontHeight;
const LID_SLOPE = Math.atan2(LID_RISE, LID_RUN);
const LID_LENGTH = Math.hypot(LID_RUN, LID_RISE);
const LID_THICKNESS = 0.022;

/** Hinge rotation (radians) applied on top of resting slope when a lid opens cleanly without blocking LCD. */
export const LID_OPEN_ANGLE = -(LID_SLOPE + 0.22);
/** Small stall angle when simulating a jammed servo actuator. */
export const LID_JAM_ANGLE = -0.14;
/** Resting Z of tactile push buttons inside the recessed service bay (bay-local). */
export const MANUAL_BUTTON_Z = 0.0065;
/** Opening angle (radians) for the concealed left-header maintenance door (swings clear of left lid). */
export const SERVICE_DOOR_OPEN_ANGLE = -2.52;

const BIN_COLORS: Record<
  BinId,
  { front: string; lid: string; handle: string }
> = {
  organic: { front: '#1e8e48', lid: '#21904b', handle: '#10542b' },
  recycle: { front: '#1062cf', lid: '#1a6de0', handle: '#0a3d8a' },
  residual: { front: '#545960', lid: '#4e535b', handle: '#24282e' },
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

/** Draws the triangular 3-arrow recycling icon matching the blue bay in the prototype photo. */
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

  // Equilateral triangle pointing UP, 120° rotational symmetry with crisp non-overlapping gaps
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate((i * 2 * Math.PI) / 3);

    // Bottom chasing arrow pointing left + folded right corner tail wrapping up the right edge
    ctx.beginPath();
    // Folded tail coming down from right side into bottom-right corner
    ctx.moveTo(42, 6);
    ctx.lineTo(54, 28);
    ctx.quadraticCurveTo(59, 37, 48, 44);
    ctx.lineTo(36, 44);
    // Straight bottom ribbon shaft going left to arrowhead base
    ctx.lineTo(-10, 44);
    // Broad triangular arrowhead pointing left
    ctx.lineTo(-10, 55);
    ctx.lineTo(-37, 34);
    ctx.lineTo(-10, 13);
    ctx.lineTo(-10, 24);
    // Inner bottom ribbon returning to right corner fold
    ctx.lineTo(28, 24);
    ctx.lineTo(23, 15);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  ctx.restore();
}

/** Draws the tall white-outlined ribbed PET water bottle matching the blue bay in the photo. */
function drawPetBottleOutline(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number
) {
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Screw cap (solid white rectangle with rounded top corners)
  drawRoundedRect(ctx, cx - 17, topY, 34, 22, 4);
  ctx.fill();

  // Neck collar ring
  ctx.lineWidth = 5;
  drawRoundedRect(ctx, cx - 21, topY + 25, 42, 9, 3);
  ctx.fill();

  // Outer bottle contour (shoulders, contoured waist, base)
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(cx - 16, topY + 34);
  // Left shoulder curve
  ctx.bezierCurveTo(cx - 22, topY + 52, cx - 44, topY + 62, cx - 44, topY + 90);
  // Left upper body
  ctx.lineTo(cx - 44, topY + 132);
  // Subtle waist indentation
  ctx.quadraticCurveTo(cx - 38, topY + 150, cx - 44, topY + 168);
  // Left lower body down to rounded base
  ctx.lineTo(cx - 44, topY + 244);
  ctx.quadraticCurveTo(cx - 44, topY + 262, cx - 26, topY + 264);
  // Slightly scalloped PET bottle bottom
  ctx.quadraticCurveTo(cx - 12, topY + 264, cx, topY + 258);
  ctx.quadraticCurveTo(cx + 12, topY + 264, cx + 26, topY + 264);
  ctx.quadraticCurveTo(cx + 44, topY + 262, cx + 44, topY + 244);
  // Right lower body
  ctx.lineTo(cx + 44, topY + 168);
  ctx.quadraticCurveTo(cx + 38, topY + 150, cx + 44, topY + 132);
  // Right upper body & shoulder
  ctx.lineTo(cx + 44, topY + 90);
  ctx.bezierCurveTo(cx + 44, topY + 62, cx + 22, topY + 52, cx + 16, topY + 34);
  ctx.closePath();
  ctx.stroke();

  // Horizontal structural ribs across the bottle body (4 crisp bands as in the prototype)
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

    // Coloured lower bay panel
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 1024);

    // Clean matte white top band directly beneath the front aluminum rail (matches prototype)
    ctx.fillStyle = '#f2f4f5';
    ctx.fillRect(0, 0, 512, 112);

    // Subtle crisp seam between white band and colored panel
    ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
    ctx.fillRect(0, 112, 512, 3);

    // Vietnamese category title (pure white bold condensed sans)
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
      // Crisp bitten apple-core silhouette matching the green panel in the reference photo
      ctx.beginPath();
      // Top dimpled crown
      ctx.moveTo(166, 514);
      ctx.bezierCurveTo(188, 488, 232, 488, 256, 504);
      ctx.bezierCurveTo(280, 488, 324, 488, 346, 514);
      // Right deep circular bite
      ctx.bezierCurveTo(352, 536, 332, 548, 308, 558);
      ctx.bezierCurveTo(278, 574, 276, 650, 308, 668);
      ctx.bezierCurveTo(334, 680, 352, 694, 344, 718);
      // Bottom crown with subtle center notch
      ctx.bezierCurveTo(322, 744, 278, 744, 256, 728);
      ctx.bezierCurveTo(234, 744, 190, 744, 168, 718);
      // Left deep circular bite
      ctx.bezierCurveTo(160, 694, 178, 680, 204, 668);
      ctx.bezierCurveTo(236, 650, 234, 574, 204, 558);
      ctx.bezierCurveTo(180, 548, 160, 536, 166, 514);
      ctx.closePath();
      ctx.fill();

      // Slender curved stem
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(256, 502);
      ctx.quadraticCurveTo(252, 468, 238, 444);
      ctx.stroke();

      // Pointed leaf angling up-right from stem base
      ctx.beginPath();
      ctx.moveTo(258, 486);
      ctx.quadraticCurveTo(276, 440, 324, 434);
      ctx.quadraticCurveTo(314, 482, 258, 486);
      ctx.closePath();
      ctx.fill();
    } else if (iconKind === 'recycle') {
      // Left: Triangular 3-arrow recycling symbol
      drawRecyclingTriangle(ctx, 176, 622, 1.38);
      // Right: Tall white-outlined ribbed PET water bottle
      drawPetBottleOutline(ctx, 376, 466);
    } else {
      // Tied garbage sack silhouette matching the gray panel in the reference photo
      // Flared gathered 3-ear top ruffle
      ctx.beginPath();
      ctx.moveTo(214, 526);
      ctx.bezierCurveTo(192, 506, 196, 484, 224, 492);
      ctx.bezierCurveTo(234, 470, 278, 470, 288, 492);
      ctx.bezierCurveTo(316, 484, 320, 506, 298, 526);
      ctx.closePath();
      ctx.fill();

      // Plump rounded tear-drop bag body
      ctx.beginPath();
      ctx.moveTo(214, 538);
      ctx.bezierCurveTo(148, 580, 128, 672, 164, 718);
      ctx.bezierCurveTo(188, 748, 324, 748, 348, 718);
      ctx.bezierCurveTo(384, 672, 364, 580, 298, 538);
      ctx.closePath();
      ctx.fill();

      // Crisp tied waist crease + tiny side tie ribbon tails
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

/**
 * Transparent concentric dot-perforation speaker grille texture so the lit white
 * header faceplate shows seamlessly between every drilled hole (no sticker halo).
 */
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

        // Subtle inner chamfer shadow + crisp dark acoustic cavity hole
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

/** Internal dark recessed service bay faceplate (revealed only when hatch door opens). */
function createServiceBayTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 480;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Dark anodized aluminum control backing
    ctx.fillStyle = '#18222d';
    ctx.fillRect(0, 0, 512, 480);

    // Subtle brushed inner border
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 8;
    drawRoundedRect(ctx, 10, 10, 492, 460, 16);
    ctx.stroke();

    // Header band
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, 22, 22, 468, 52, 8);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 22px ${LABEL_FONT}`;
    ctx.fillText('BẢNG BẢO TRÌ & THỦ CÔNG', 256, 49);

    // LED captions (AI, SERVO, KHÓA)
    ctx.fillStyle = '#94a3b8';
    ctx.font = `700 18px ${LABEL_FONT}`;
    ctx.fillText('AI', 102, 138);
    ctx.fillText('SERVO', 256, 138);
    ctx.fillText('KHÓA', 410, 138);

    // Divider line
    ctx.fillStyle = 'rgba(148,163,184,0.22)';
    ctx.fillRect(30, 162, 452, 2);

    // Manual lid button sockets (3 circles)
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

    // Reset / Repair button socket at bottom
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
  const pad = 10;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  drawRoundedRect(ctx, originX, originY, boxSize, boxSize, 8);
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

  ctx.fillStyle = '#182b5c';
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

const OLED_W = 640;
const OLED_H = 258;
const OLED_INK = '#13264c';
const OLED_SUB = '#223f75';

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
    const maxWidth = align === 'center' ? OLED_W - 44 : OLED_W - x - 20;
    ctx.fillText(value, x, y, maxWidth);
  };

  const update = (s: OledDisplayState) => {
    lastState = s;
    if (!ctx) return;

    const isFaultBg = s.mode === 'user' && s.aiHealth === 'fault' && !s.isScanning;
    const isWarnBg =
      s.mode === 'user' &&
      (s.aiHealth === 'diagnosing' || (s.manualMode && s.aiHealth === 'online' && s.activeCategory === null));

    // Signature pale sky-blue backlit LCD screen matching the reference photo
    const grad = ctx.createLinearGradient(0, 0, 0, OLED_H);
    if (isFaultBg) {
      grad.addColorStop(0, '#fecaca');
      grad.addColorStop(1, '#f87171');
    } else if (isWarnBg) {
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(1, '#f59e0b');
    } else {
      grad.addColorStop(0, '#9ac4fb');
      grad.addColorStop(1, '#79abf2');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, OLED_W, OLED_H);

    // Subtle LCD glass sheen vignette
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, OLED_W - 4, OLED_H - 4);
    ctx.textBaseline = 'middle';

    const status = (label: string, color: string) => {
      text('NHÓM 06 · THÙNG RÁC AI', 24, 24, 17, OLED_SUB, 700, 'left');
      ctx.textAlign = 'right';
      ctx.fillStyle = color;
      ctx.font = `700 17px ${LABEL_FONT}`;
      ctx.fillText(label, OLED_W - 24, 24);
      ctx.fillStyle = 'rgba(19,38,76,0.18)';
      ctx.fillRect(20, 42, OLED_W - 40, 2);
    };

    const finish = () => {
      texture.needsUpdate = true;
    };

    if (s.mode === 'collector') {
      status(s.collectorUnlocked ? 'ĐÃ MỞ KHÓA' : 'CHẾ ĐỘ THU GOM', s.collectorUnlocked ? '#065f46' : OLED_INK);
      text(s.collectorUnlocked ? 'Cả 3 khoang đã mở khóa' : 'Nhập mật mã 3667 để mở khóa', 320, 126, 33, OLED_INK);
      text('Kiểm tra cảm biến mức đầy và thu gom tách luồng', 320, 180, 20, OLED_SUB, 600);
      return finish();
    }

    if (s.aiHealth === 'diagnosing') {
      status('ĐANG SỬA CHỮA', '#78350f');
      text('Tự kiểm tra & Khôi phục hệ thống', 320, 96, 30, '#451a03');
      text(REPAIR_STEP_LABELS[Math.min(3, Math.max(0, s.repairStep))], 320, 146, 22, '#78350f', 700);
      // Progress bar
      const barX = 76;
      const barW = 488;
      const pct = Math.min(1, Math.max(0.15, s.repairStep / 3));
      ctx.fillStyle = 'rgba(69,26,3,0.18)';
      drawRoundedRect(ctx, barX, 184, barW, 20, 10);
      ctx.fill();
      ctx.fillStyle = '#0f766e';
      drawRoundedRect(ctx, barX, 184, barW * pct, 20, 10);
      ctx.fill();
      return finish();
    }

    if (s.isScanning) {
      status('ĐANG QUÉT...', OLED_INK);
      text('Camera AI đang nhận diện...', 320, 122, 34, OLED_INK);
      text(s.itemName, 320, 176, 22, OLED_SUB, 600);
      return finish();
    }

    if (s.decisionSource === 'manual' && s.activeCategory && s.activeCategory !== 'reject') {
      status('MỞ THỦ CÔNG', '#7c2d12');
      text(`Đã mở ngăn ${s.manualBinName}`, 320, 108, 34, OLED_INK);
      text(s.itemName, 320, 158, 22, OLED_SUB, 600);
      text('Phân loại thủ công · Không cấp mã QR', 320, 204, 19, OLED_SUB, 600);
      return finish();
    }

    if (s.awaitingManual) {
      const fault = getFaultCode(s.faultType);
      status(s.aiHealth === 'fault' ? fault.code : 'GHI ĐÈ THỦ CÔNG', '#7f1d1d');
      text(
        s.aiHealth === 'fault' ? fault.headline : 'Đang ghi đè thủ công',
        320,
        100,
        31,
        '#450a0a'
      );
      text(`Vật thể: ${s.itemName}`, 320, 148, 22, '#5b1010', 700);
      text('Bấm nút màu bên trái hoặc kéo tay cầm nắp', 320, 196, 20, '#450a0a', 700);
      return finish();
    }

    if (s.manualOpenLid) {
      const lidName =
        s.manualOpenLid === 'organic'
          ? 'Hữu cơ'
          : s.manualOpenLid === 'recycle'
            ? 'Tái chế'
            : 'Rác còn lại';
      status('NẮP MỞ TAY', '#7c2d12');
      text(`Đang mở tay ngăn ${lidName}`, 320, 118, 33, OLED_INK);
      text('Bấm lại tay cầm nắp hoặc nút ngăn để đóng', 320, 174, 21, OLED_SUB, 600);
      return finish();
    }

    if (s.aiHealth === 'fault') {
      const fault = getFaultCode(s.faultType);
      status(fault.code, '#7f1d1d');
      text(fault.headline, 320, 112, 34, '#450a0a');
      text(fault.detail, 320, 166, 21, '#5b1010', 700);
      text('Bấm RESET / SỬA CHỮA AI trong khoang trái', 320, 208, 18, '#450a0a', 600);
      return finish();
    }

    if (s.activeCategory === null) {
      if (s.manualMode) {
        status('CHẾ ĐỘ THỦ CÔNG', '#78350f');
        text('Mở nắp thủ công đang sẵn sàng', 320, 118, 31, '#451a03');
        text('Kéo tay cầm nắp hoặc chọn rác rồi bấm nút màu', 320, 172, 20, '#78350f', 600);
        return finish();
      }

      // Clean prototype-inspired standby screen showing the iconic QR & 10s preview look
      drawDeterministicQr(ctx, '3667-STANDBY', 38, 42, 174);
      text('QUÉT MÃ', 426, 94, 38, OLED_INK, 700, 'center');
      text('NHẬN THƯỞNG - 10s', 426, 144, 32, OLED_INK, 700, 'center');
      text('Đưa mẫu rác vào trước Camera AI', 426, 198, 20, OLED_SUB, 600, 'center');
      return finish();
    }

    if (s.activeCategory === 'reject') {
      const isWarn = s.rejectTone === 'warning';
      status(isWarn ? 'CẢNH BÁO' : 'NGUY HẠI', isWarn ? '#7c2d12' : '#7f1d1d');
      text(isWarn ? 'Chưa xác định vật thể' : 'Không mở nắp tự động', 320, 102, 33, OLED_INK);
      text(`${s.itemName} · Tin cậy ${s.confidence}%`, 320, 150, 22, OLED_SUB, 600);
      text(
        isWarn ? 'Mở túi và đưa từng món rác nhỏ trước camera' : 'Đưa tới hộp thu hồi pin chuyên dụng',
        320,
        196,
        19,
        OLED_INK,
        600
      );
      return finish();
    }

    // Accepted compartment -> exact prototype layout: QR on left + "QUÉT MÃ / NHẬN THƯỞNG - 10s"
    drawDeterministicQr(ctx, s.scanId, 34, 42, 174);
    text('QUÉT MÃ', 422, 82, 36, OLED_INK, 700, 'center');
    text(
      s.qrClaimed
        ? 'ĐÃ CỘNG ĐIỂM!'
        : s.qrCountdown === 0
          ? 'HẾT THỜI GIAN 10s'
          : `NHẬN THƯỞNG - ${s.qrCountdown}s`,
      422,
      128,
      30,
      s.qrClaimed ? '#065f46' : OLED_INK,
      700,
      'center'
    );
    text(`+${s.points} điểm · ${s.itemName}`, 422, 174, 20, OLED_SUB, 600, 'center');
    text(`${s.binLabel} (${s.confidence}%)`, 422, 208, 18, '#064e3b', 700, 'center');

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

/** Side & divider trapezoid profile starting cleanly at FLOOR_Y so corner feet are visible. */
function sideProfileGeometry(thickness: number, insetFront = 0, insetBack = 0): THREE.ExtrudeGeometry {
  const { depth, frontHeight, backHeight } = CAB;
  const zBack = -depth / 2 + insetBack;
  const zFront = depth / 2 - insetFront;
  // Drawn in (u = -z, y); rotated by +90° around Y so u maps to -z and extrusion runs along X
  const shape = new THREE.Shape();
  shape.moveTo(-zFront, FLOOR_Y);
  shape.lineTo(-zBack, FLOOR_Y);
  shape.lineTo(-zBack, backHeight - 0.008);
  shape.lineTo(-HINGE_Z, backHeight - 0.008);
  shape.lineTo(-zFront, frontHeight - 0.008);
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

export function buildSmartBinCabinet(): SmartBinRig {
  const root = new THREE.Group();
  const { width: W, depth: D, frontHeight: HF, backHeight: HB } = CAB;
  const redrawCallbacks: Array<() => void> = [];

  // Brushed silver aluminum frame (looks metallic silver with RoomEnvironment)
  const frameMat = new THREE.MeshStandardMaterial({
    color: '#d4dce3',
    metalness: 0.78,
    roughness: 0.27,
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
    color: '#28323c',
    roughness: 0.88,
    side: THREE.DoubleSide,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: '#252930',
    roughness: 0.85,
    metalness: 0.15,
  });

  // ---------- 1. Shell: white trapezoid sides, inner dividers, back, floor ----------
  const sideGeo = sideProfileGeometry(0.016, 0.008, 0.008);
  for (const x of [-W / 2 + 0.011, W / 2 - 0.011]) {
    const side = new THREE.Mesh(sideGeo, whitePanelMat);
    side.position.x = x;
    side.castShadow = true;
    side.receiveShadow = true;
    root.add(side);
  }

  // Inner compartment dividers stop cleanly at the sealed rear electronics bulkhead wall
  const dividerGeo = sideProfileGeometry(0.012, 0.022, REAR_BAY_SPECS.depth + 0.012);
  for (const x of [-W / 6, W / 6]) {
    const divider = new THREE.Mesh(dividerGeo, whitePanelMat);
    divider.position.x = x;
    divider.receiveShadow = true;
    root.add(divider);
  }

  // Rear white outer skin split cleanly around the recessed Rear Electronics Maintenance Cabinet
  const rearTopY = HB - 0.01;
  const rearBotY = FLOOR_Y;
  const rearOuterHalfW = W / 2 - 0.014;
  const rearBayHalfW = REAR_BAY_SPECS.width / 2;
  const rearBayTopY = REAR_BAY_SPECS.centerY + REAR_BAY_SPECS.height / 2;
  const rearBayBotY = REAR_BAY_SPECS.centerY - REAR_BAY_SPECS.height / 2;
  const rearWallZ = -D / 2 + 0.011;
  const rearTotalH = rearTopY - rearBotY;
  const rearSideW = rearOuterHalfW - rearBayHalfW;

  // Left & Right vertical white surround sheets beside rear service frame
  addBox(
    root,
    [rearSideW, rearTotalH, 0.014],
    [-(rearBayHalfW + rearSideW / 2), rearBotY + rearTotalH / 2, rearWallZ],
    whitePanelMat
  );
  addBox(
    root,
    [rearSideW, rearTotalH, 0.014],
    [rearBayHalfW + rearSideW / 2, rearBotY + rearTotalH / 2, rearWallZ],
    whitePanelMat
  );
  // Top & Bottom horizontal white surround sheets above/below rear service frame
  const rearTopBandH = rearTopY - rearBayTopY;
  addBox(
    root,
    [REAR_BAY_SPECS.width, rearTopBandH, 0.014],
    [0, rearBayTopY + rearTopBandH / 2, rearWallZ],
    whitePanelMat
  );
  const rearBotBandH = rearBayBotY - rearBotY;
  addBox(
    root,
    [REAR_BAY_SPECS.width, rearBotBandH, 0.014],
    [0, rearBotY + rearBotBandH / 2, rearWallZ],
    whitePanelMat
  );

  // Rear lockable maintenance frame & internal 3D electronics cabinet (AI, ESP32, Relays, PSU, Wiring)
  const rearBay = buildRearElectronicsBay(D, frameMat, rivetMat, whitePanelMat);
  root.add(rearBay.group);

  addBox(root, [W - 0.028, 0.018, D - 0.028], [0, FLOOR_Y + 0.014, 0], whitePanelMat);
  // Flat rear top deck supporting the header box behind the lid hinges
  const topDeckDepth = HINGE_Z - -D / 2;
  addBox(root, [W - 0.012, 0.018, topDeckDepth], [0, HB - 0.012, -D / 2 + topDeckDepth / 2], whitePanelMat);

  // ---------- 2. Exposed brushed-silver aluminum perimeter & divider frame ----------
  const frontPostXs = [-W / 2, -W / 6, W / 6, W / 2];
  const frontPostH = HF - FLOOR_Y;
  for (const x of frontPostXs) {
    addBox(root, [FRAME_T, frontPostH, FRAME_T], [x, FLOOR_Y + frontPostH / 2, D / 2], frameMat);
  }
  const backPostH = HB - FLOOR_Y;
  for (const x of [-W / 2, W / 2]) {
    addBox(root, [FRAME_T, backPostH, FRAME_T], [x, FLOOR_Y + backPostH / 2, -D / 2], frameMat);
    // Lower side rails
    addBox(root, [FRAME_T, FRAME_T, D + FRAME_T], [x, FLOOR_Y + FRAME_T / 2, 0], frameMat);
    // Short flat upper-rear side rail behind lid hinge
    addBox(
      root,
      [FRAME_T, FRAME_T, topDeckDepth + 0.02],
      [x, HB - FRAME_T / 2, -D / 2 + topDeckDepth / 2],
      frameMat
    );
  }

  // Horizontal front/back bottom & upper rails
  addBox(root, [W + FRAME_T, FRAME_T, FRAME_T], [0, FLOOR_Y + FRAME_T / 2, D / 2], frameMat);
  addBox(root, [W + FRAME_T, FRAME_T, FRAME_T], [0, FLOOR_Y + FRAME_T / 2, -D / 2], frameMat);
  addBox(root, [W + FRAME_T, FRAME_T, FRAME_T], [0, HF - FRAME_T / 2, D / 2], frameMat);
  addBox(root, [W + FRAME_T, FRAME_T, FRAME_T], [0, HB - FRAME_T / 2, -D / 2], frameMat);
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

  // 4 Levelling corner feet (genuinely visible beneath the aluminum bottom frame)
  const footPadGeo = new THREE.CylinderGeometry(0.018, 0.021, 0.012, 16);
  const footStemGeo = new THREE.CylinderGeometry(0.012, 0.014, FLOOR_Y - 0.008, 12);
  for (const x of [-W / 2 + 0.006, W / 2 - 0.006]) {
    for (const z of [-D / 2 + 0.006, D / 2 - 0.006]) {
      const pad = new THREE.Mesh(footPadGeo, rubberMat);
      pad.position.set(x, 0.006, z);
      pad.castShadow = true;
      root.add(pad);

      const stem = new THREE.Mesh(footStemGeo, frameMat);
      stem.position.set(x, 0.01 + (FLOOR_Y - 0.008) / 2, z);
      root.add(stem);
    }
  }

  // ---------- 3. Three compartments (front artwork, inner liners, sloped hinged lids) ----------
  const binSpecs: Array<{ id: BinId; x: number; title: string[] }> = [
    { id: 'organic', x: -W / 3, title: ['HỮU CƠ'] },
    { id: 'recycle', x: 0, title: ['TÁI CHẾ'] },
    { id: 'residual', x: W / 3, title: ['RÁC', 'CÒN LẠI'] },
  ];

  const hinges = {} as Record<BinId, THREE.Group>;
  const fillMeshes = {} as Record<BinId, THREE.Mesh>;
  const binDropTargets = {} as Record<BinId, THREE.Vector3>;
  const lidHandleMaterials = {} as Record<BinId, THREE.MeshStandardMaterial>;
  const lidHitMeshes: THREE.Object3D[] = [];
  const bayWidth = W / 3;
  const innerBayW = bayWidth - FRAME_T;

  for (const spec of binSpecs) {
    const colors = BIN_COLORS[spec.id];

    // Front graphic plate nested cleanly inside the aluminum frame bay
    const { texture: frontTexture, redraw } = createBinFrontTexture(spec.title, spec.id, colors.front);
    redrawCallbacks.push(redraw);
    const frontMat = new THREE.MeshStandardMaterial({
      map: frontTexture,
      roughness: 0.44,
      metalness: 0.04,
    });
    const plateH = HF - FLOOR_Y - FRAME_T * 2 + 0.002;
    const plateY = FLOOR_Y + FRAME_T + plateH / 2 - 0.001;
    addBox(
      root,
      [innerBayW + 0.002, plateH, 0.01],
      [spec.x, plateY, D / 2 - 0.005],
      [whitePanelMat, whitePanelMat, whitePanelMat, whitePanelMat, frontMat, whitePanelMat]
    );

    // Hollow dark inner liner seated cleanly in front of the sealed rear electronics bulkhead
    const linerH = HF - FLOOR_Y - 0.09;
    const linerD = D - 0.14;
    const linerZ = 0.032;
    const lw = innerBayW - 0.016;
    const t = 0.008;
    const liner = new THREE.Group();
    liner.position.set(spec.x, FLOOR_Y + 0.028, linerZ);
    addBox(liner, [lw, t, linerD], [0, t / 2, 0], linerMat, false);
    addBox(liner, [lw, linerH, t], [0, linerH / 2, -linerD / 2], linerMat, false);
    addBox(liner, [lw, linerH, t], [0, linerH / 2, linerD / 2], linerMat, false);
    addBox(liner, [t, linerH, linerD], [-lw / 2, linerH / 2, 0], linerMat, false);
    addBox(liner, [t, linerH, linerD], [lw / 2, linerH / 2, 0], linerMat, false);
    root.add(liner);

    // Fill gauge volume anchored at bottom so scale.y = fill ratio
    const fillMat = new THREE.MeshStandardMaterial({
      color: colors.front,
      roughness: 0.68,
      transparent: true,
      opacity: 0.88,
    });
    const fillGeo = new THREE.BoxGeometry(lw - 0.028, linerH - 0.04, linerD - 0.036);
    fillGeo.translate(0, (linerH - 0.04) / 2, 0);
    const fillBox = new THREE.Mesh(fillGeo, fillMat);
    fillBox.position.set(spec.x, FLOOR_Y + 0.038, linerZ);
    fillBox.scale.y = 0.25;
    root.add(fillBox);
    fillMeshes[spec.id] = fillBox;

    // Slanted hinged lid nested neatly inside the sloped aluminum rails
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

    // Darker color-matched raised rectangular grab handle near the front-bottom lip (exact match to photo!)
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

    // Subtle dark hinge barrel along top rear edge
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.007, 0.007, innerBayW - 0.07, 12),
      frameMat
    );
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(0, -0.005, 0.004);
    lidMount.add(barrel);

    root.add(lidMount);
    hinges[spec.id] = hinge;
    binDropTargets[spec.id] = new THREE.Vector3(spec.x, 0.56, 0.04);
  }

  // ---------- 4. Top header control box (LCD, speaker, pill webcam, concealed service bay) ----------
  const HH = CAB.headerHeight;
  const HD = CAB.headerDepth;
  const HW = CAB.headerWidth;
  const headerGroup = new THREE.Group();
  headerGroup.position.set(0, HB, -D / 2 + HD / 2);
  const faceZ = HD / 2;

  // Main white enclosure behind the front faceplate (split around the left recessed service bay)
  // Right + Center + Rear bulk of the white header box
  addBox(headerGroup, [HW - 0.02, HH - 0.012, HD - 0.024], [0, HH / 2, -0.012], whitePanelMat);
  // Thin front white sheet around the center/right & around the recessed left service bay
  const bayX = -0.42;
  const bayY = HH / 2;
  const bayW = 0.215;
  const bayH = 0.205;
  const frontSheetThick = 0.024;
  // Center + Right portion of front sheet (from bay right edge to +HW/2)
  const rightStartX = bayX + bayW / 2;
  const rightWidth = HW / 2 - 0.01 - rightStartX;
  addBox(
    headerGroup,
    [rightWidth, HH - 0.012, frontSheetThick],
    [rightStartX + rightWidth / 2, HH / 2, faceZ - frontSheetThick / 2],
    whitePanelMat
  );
  // Far-left strip beside service bay
  const leftEndX = bayX - bayW / 2;
  const leftWidth = leftEndX - (-HW / 2 + 0.01);
  addBox(
    headerGroup,
    [leftWidth, HH - 0.012, frontSheetThick],
    [-HW / 2 + 0.01 + leftWidth / 2, HH / 2, faceZ - frontSheetThick / 2],
    whitePanelMat
  );
  // Top & bottom lintels above/below the recessed service bay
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

  // Slim silver aluminum side channels & subtle top/bottom rear frame lips (faithful to reference photo!)
  for (const x of [-HW / 2 + 0.004, HW / 2 - 0.004]) {
    addBox(headerGroup, [0.02, HH + 0.004, HD + 0.006], [x, HH / 2, 0], frameMat);
  }
  addBox(headerGroup, [HW + 0.014, 0.01, HD + 0.004], [0, HH - 0.003, -0.002], frameMat);
  addBox(headerGroup, [HW + 0.014, 0.012, HD + 0.004], [0, 0.004, -0.002], frameMat);

  // Right-side concentric perforated speaker grille (transparent alpha over white panel — zero halo!)
  const speakerMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.184, 0.184),
    new THREE.MeshStandardMaterial({
      map: createSpeakerGrilleTexture(),
      transparent: true,
      alphaTest: 0.04,
      roughness: 0.72,
      metalness: 0.05,
    })
  );
  speakerMesh.position.set(0.42, HH / 2, faceZ + 0.0018);
  headerGroup.add(speakerMesh);

  // Center landscape LCD display with slim rounded matte-black bezel
  const oledController = createOledCanvasController();
  const bezelMesh = new THREE.Mesh(new RoundedBoxGeometry(0.49, 0.214, 0.018, 2, 0.004), bezelMat);
  bezelMesh.position.set(0, HH / 2, faceZ + 0.005);
  bezelMesh.castShadow = true;
  bezelMesh.receiveShadow = true;
  headerGroup.add(bezelMesh);

  const oledScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.454, 0.182),
    new THREE.MeshBasicMaterial({ map: oledController.texture, toneMapped: false })
  );
  oledScreen.position.set(0, HH / 2, faceZ + 0.0146);
  headerGroup.add(oledScreen);

  // ---------- 5. Concealed left-header Service & Manual Override Bay ----------
  // Recessed interior panel (visible when the flush white maintenance hatch door swings open!)
  const bayGroup = new THREE.Group();
  bayGroup.position.set(bayX, bayY, faceZ - 0.023);
  headerGroup.add(bayGroup);

  const serviceBacking = new THREE.Mesh(
    new THREE.PlaneGeometry(bayW - 0.006, bayH - 0.006),
    new THREE.MeshStandardMaterial({ map: createServiceBayTexture(), roughness: 0.55, metalness: 0.2 })
  );
  serviceBacking.position.z = 0.001;
  bayGroup.add(serviceBacking);

  // 3 internal diagnostic status LEDs (AI, SERVO, LOCK)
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

  const ledGeo = new THREE.SphereGeometry(0.0075, 12, 12);
  const ledRowY = 0.056;
  const aiLed = new THREE.Mesh(ledGeo, aiStatusLedMaterial);
  aiLed.position.set(-0.062, ledRowY, 0.005);
  bayGroup.add(aiLed);

  const servoLed = new THREE.Mesh(ledGeo, servoStatusLedMaterial);
  servoLed.position.set(0, ledRowY, 0.005);
  bayGroup.add(servoLed);

  const lockLed = new THREE.Mesh(ledGeo, collectorLedMaterial);
  lockLed.position.set(0.062, ledRowY, 0.005);
  bayGroup.add(lockLed);

  // 3 tactile colored manual lid override buttons inside the service bay
  const manualButtons = {} as SmartBinRig['manualButtons'];
  const buttonGeo = new THREE.CylinderGeometry(0.0175, 0.019, 0.012, 24);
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
    button.position.set(-0.062 + idx * 0.062, 0.001, MANUAL_BUTTON_Z);
    button.userData = { manualBin: spec.id };
    button.name = `manual-button-${spec.id}`;
    bayGroup.add(button);
    manualButtons[spec.id] = { mesh: button, material };
  });

  // Physical tactile RESET / REPAIR AI switch at the bottom of the service bay
  const repairMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#f59e0b',
    emissiveIntensity: 0.25,
    roughness: 0.35,
    metalness: 0.15,
  });
  const repairMesh = new THREE.Mesh(new RoundedBoxGeometry(0.135, 0.025, 0.012, 2, 0.004), repairMat);
  repairMesh.position.set(0, -0.052, MANUAL_BUTTON_Z);
  repairMesh.userData = { repairAi: true };
  repairMesh.name = 'repair-ai-button';
  bayGroup.add(repairMesh);

  // Flush white hinged maintenance door — sits flush closed in normal operation so the
  // left side of the header looks clean white just like the original reference photo!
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

  // Subtle recessed flush hairline frame outline around the concealed hatch
  const seamMat = new THREE.MeshStandardMaterial({ color: '#cfd6dc', roughness: 0.65 });
  addBox(headerGroup, [bayW + 0.002, 0.0025, 0.002], [bayX, bayY + bayH / 2, faceZ + 0.0005], seamMat, false);
  addBox(headerGroup, [bayW + 0.002, 0.0025, 0.002], [bayX, bayY - bayH / 2, faceZ + 0.0005], seamMat, false);
  addBox(headerGroup, [0.0025, bayH + 0.002, 0.002], [bayX - bayW / 2, bayY, faceZ + 0.0005], seamMat, false);
  addBox(headerGroup, [0.0025, bayH + 0.002, 0.002], [bayX + bayW / 2, bayY, faceZ + 0.0005], seamMat, false);

  // Tiny discreet latch tab + 3.5mm status pinhole LED on the right edge of the flush door
  const latchMesh = new THREE.Mesh(new RoundedBoxGeometry(0.008, 0.032, 0.005, 1, 0.0015), frameMat);
  latchMesh.position.set(bayW - 0.014, 0, 0.002);
  latchMesh.userData = { toggleServiceHatch: true };
  serviceDoorPivot.add(latchMesh);

  const hatchPinLedMaterial = new THREE.MeshStandardMaterial({
    color: '#22c55e',
    emissive: '#22c55e',
    emissiveIntensity: 0.85,
  });
  const pinLed = new THREE.Mesh(new THREE.SphereGeometry(0.0038, 10, 10), hatchPinLedMaterial);
  pinLed.position.set(bayW - 0.014, 0.032, 0.0015);
  serviceDoorPivot.add(pinLed);

  // ---------- 6. Pill-shaped top-center USB Webcam on articulated clip stand ----------
  const camGroup = new THREE.Group();
  camGroup.position.set(0, HH, 0.004);
  headerGroup.add(camGroup);

  const camBodyMat = new THREE.MeshStandardMaterial({
    color: '#22262d',
    roughness: 0.4,
    metalness: 0.14,
  });
  const camDarkMat = new THREE.MeshStandardMaterial({
    color: '#11151b',
    roughness: 0.3,
    metalness: 0.25,
  });
  const camGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#070f1d',
    metalness: 0.25,
    roughness: 0.06,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });

  // Monitor clip base & slim neck raising the pill body cleanly above the header top edge
  addBox(camGroup, [0.064, 0.012, 0.056], [0, 0.006, 0], camDarkMat);
  addBox(camGroup, [0.034, 0.022, 0.026], [0, 0.021, 0.002], camDarkMat);

  // Smooth rounded horizontal pill/capsule webcam body (matches prototype webcam silhouette!)
  const camPill = new THREE.Mesh(new RoundedBoxGeometry(0.168, 0.044, 0.052, 4, 0.018), camBodyMat);
  camPill.position.set(0, 0.052, 0.008);
  camPill.castShadow = true;
  camPill.receiveShadow = true;
  camPill.userData = { repairCamera: true };
  camPill.name = 'ai-webcam';
  camGroup.add(camPill);

  // Recessed central glossy optic bezel + dark reflective glass lens
  const lensBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.0185, 0.009, 28), camDarkMat);
  lensBezel.rotation.x = Math.PI / 2;
  lensBezel.position.set(0, 0.052, 0.034);
  lensBezel.userData = { repairCamera: true };
  camGroup.add(lensBezel);

  const lensRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.0125, 0.0018, 12, 28),
    new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.85, roughness: 0.22 })
  );
  lensRing.position.set(0, 0.052, 0.0385);
  camGroup.add(lensRing);

  const camGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.004, 24), camGlassMat);
  camGlass.rotation.x = Math.PI / 2;
  camGlass.position.set(0, 0.052, 0.0375);
  camGlass.userData = { repairCamera: true };
  camGroup.add(camGlass);

  // Subtle webcam status LED
  const ledMaterial = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#38bdf8',
    emissiveIntensity: 1.3,
    roughness: 0.2,
  });
  const camLed = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 12, 12), ledMaterial);
  camLed.position.set(0.048, 0.054, 0.0345);
  camGroup.add(camLed);

  // Subtle rear header ventilation slots & webcam USB cable grommet on the back of header box
  const ventMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.7 });
  for (const vx of [-0.36, 0.36]) {
    for (let s = -2; s <= 2; s++) {
      addBox(headerGroup, [0.22, 0.009, 0.003], [vx, HH / 2 + s * 0.024, -faceZ - 0.001], ventMat, false);
    }
  }
  const camGrommet = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.006, 16), rubberMat);
  camGrommet.rotation.x = Math.PI / 2;
  camGrommet.position.set(0, HH - 0.055, -faceZ - 0.002);
  headerGroup.add(camGrommet);

  const camCableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, HH + 0.045, -0.014),
    new THREE.Vector3(0, HH + 0.02, -faceZ - 0.026),
    new THREE.Vector3(0, HH - 0.055, -faceZ - 0.004),
  ]);
  const camCable = new THREE.Mesh(new THREE.TubeGeometry(camCableCurve, 14, 0.0045, 8, false), rubberMat);
  headerGroup.add(camCable);

  root.add(headerGroup);

  // ---------- 7. Instanced stainless rivet fasteners across frame, sides & header ----------
  const rivetPositions: Array<{ pos: [number, number, number]; rot: [number, number, number] }> = [];
  // Front vertical posts rivets
  for (const x of frontPostXs) {
    for (const y of [FLOOR_Y + 0.028, FLOOR_Y + 0.48, HF - 0.028]) {
      rivetPositions.push({ pos: [x, y, D / 2 + FRAME_T / 2 + 0.001], rot: [Math.PI / 2, 0, 0] });
    }
  }
  // Left & Right side panel perimeter rivets (visible along the white trapezoid side panel in the photo!)
  for (const sideSign of [-1, 1]) {
    const sx = sideSign * (W / 2 - 0.002);
    const rz = sideSign > 0 ? -Math.PI / 2 : Math.PI / 2;
    const sidePts: Array<[number, number]> = [
      [FLOOR_Y + 0.04, D / 2 - 0.04],
      [FLOOR_Y + 0.04, -D / 2 + 0.04],
      [FLOOR_Y + 0.48, D / 2 - 0.04],
      [FLOOR_Y + 0.48, -D / 2 + 0.04],
      [HF - 0.045, D / 2 - 0.04],
      [HB - 0.045, -D / 2 + 0.04],
    ];
    for (const [ry, rzPos] of sidePts) {
      rivetPositions.push({ pos: [sx, ry, rzPos], rot: [0, 0, rz] });
    }
  }
  // Header faceplate corner rivets (visible on the prototype's white header board!)
  const headerFrontWorldZ = -D / 2 + HD + 0.001;
  for (const hx of [-HW / 2 + 0.032, HW / 2 - 0.032]) {
    for (const hy of [HB + 0.024, HB + HH - 0.024]) {
      rivetPositions.push({ pos: [hx, hy, headerFrontWorldZ], rot: [Math.PI / 2, 0, 0] });
    }
  }

  const rivetGeo = new THREE.CylinderGeometry(0.0038, 0.0038, 0.0025, 10);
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

  // ---------- 8. Camera AI scan focus ring (floating cleanly in webcam FOV) ----------
  const scanFocusPoint = new THREE.Vector3(0, HB + 0.05, 0.14);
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

  return {
    root,
    hinges,
    lidHitMeshes,
    lidHandleMaterials,
    fillMeshes,
    ledMaterial,
    scanZoneRing,
    scanZoneMaterial,
    collectorLedMaterial,
    aiStatusLedMaterial,
    servoStatusLedMaterial,
    hatchPinLedMaterial,
    serviceDoorPivot,
    serviceDoorMesh,
    manualButtons,
    repairButton: { mesh: repairMesh, material: repairMat },
    cameraHitMesh: camPill,
    rearBay,
    oledController,
    redrawLabels,
    binDropTargets,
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

    default: {
      // tui-den: dark knotted garbage bag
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

  // Enable shadow casting across all sample parts and tag sampleId on every child mesh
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
