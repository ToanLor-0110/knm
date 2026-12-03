import * as THREE from 'three';
import type { BinCategory, WasteSampleItem } from '../../data/projectData';

export interface SmartBinRig {
  root: THREE.Group;
  hinges: Record<'organic' | 'recycle' | 'residual', THREE.Group>;
  fillMeshes: Record<'organic' | 'recycle' | 'residual', THREE.Mesh>;
  ledMaterial: THREE.MeshStandardMaterial;
  scanZoneRing: THREE.Mesh;
  scanZoneMaterial: THREE.MeshBasicMaterial;
  collectorLedMaterial: THREE.MeshStandardMaterial;
  oledController: OledDisplayController;
  binDropTargets: Record<'organic' | 'recycle' | 'residual', THREE.Vector3>;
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
}

export interface OledDisplayController {
  texture: THREE.CanvasTexture;
  update: (state: OledDisplayState) => void;
  dispose: () => void;
}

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

function createBinFrontTexture(
  titleLines: string[],
  iconKind: 'organic' | 'recycle' | 'residual',
  bgHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Solid compartment color panel with crisp top trim strip matching prototype design
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 768);

    ctx.fillStyle = '#f4f7f5';
    ctx.fillRect(0, 0, 512, 54);

    // Vietnamese compartment title
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 62px "Bricolage Grotesque", Arial, sans-serif';
    if (titleLines.length === 1) {
      ctx.fillText(titleLines[0], 256, 200);
    } else {
      ctx.font = '700 54px "Bricolage Grotesque", Arial, sans-serif';
      ctx.fillText(titleLines[0], 256, 178);
      ctx.fillText(titleLines[1], 256, 240);
    }

    // Center pictogram
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ffffff';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (iconKind === 'organic') {
      // Apple core pictogram
      ctx.beginPath();
      ctx.moveTo(195, 360);
      ctx.quadraticCurveTo(256, 338, 317, 360);
      ctx.quadraticCurveTo(324, 388, 286, 405);
      ctx.quadraticCurveTo(268, 435, 276, 495);
      ctx.quadraticCurveTo(320, 512, 318, 548);
      ctx.quadraticCurveTo(256, 574, 194, 548);
      ctx.quadraticCurveTo(192, 512, 236, 495);
      ctx.quadraticCurveTo(244, 435, 226, 405);
      ctx.quadraticCurveTo(188, 388, 195, 360);
      ctx.fill();

      // Stem & leaf
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(256, 344);
      ctx.quadraticCurveTo(260, 312, 276, 300);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(234, 316, 24, 12, -0.45, 0, Math.PI * 2);
      ctx.fill();
    } else if (iconKind === 'recycle') {
      // Recycle loop symbol + PET bottle outline
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.arc(204, 466, 62, 0.25, Math.PI * 2 - 0.35);
      ctx.stroke();

      // Arrow tips
      ctx.beginPath();
      ctx.moveTo(264, 444);
      ctx.lineTo(270, 476);
      ctx.lineTo(238, 468);
      ctx.fill();

      // PET bottle outline beside symbol
      ctx.lineWidth = 10;
      drawRoundedRect(ctx, 306, 386, 68, 150, 14);
      ctx.stroke();
      ctx.fillRect(326, 358, 28, 24);
      ctx.beginPath();
      ctx.moveTo(312, 438);
      ctx.lineTo(368, 438);
      ctx.moveTo(312, 478);
      ctx.lineTo(368, 478);
      ctx.stroke();
    } else {
      // Tied waste bag pictogram
      ctx.beginPath();
      ctx.moveTo(212, 396);
      ctx.lineTo(198, 360);
      ctx.lineTo(236, 372);
      ctx.lineTo(256, 348);
      ctx.lineTo(276, 372);
      ctx.lineTo(314, 360);
      ctx.lineTo(300, 396);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(214, 404);
      ctx.bezierCurveTo(150, 446, 152, 560, 256, 566);
      ctx.bezierCurveTo(360, 560, 362, 446, 298, 404);
      ctx.closePath();
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createSpeakerGrilleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = '#1e293b';
    const cx = 128;
    const cy = 128;
    const rings = [0, 22, 44, 66, 88];
    rings.forEach((radius, rIdx) => {
      if (radius === 0) {
        ctx.beginPath();
        ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        return;
      }
      const count = rIdx * 8;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const x = cx + Math.cos(angle) * radius;
        const y = cy + Math.sin(angle) * radius;
        ctx.beginPath();
        ctx.arc(x, y, 4.4, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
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
  ctx.fillStyle = '#ffffff';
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

  ctx.fillStyle = '#17232e';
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

function createOledCanvasController(): OledDisplayController {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 300;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const update = (state: OledDisplayState) => {
    if (!ctx) return;

    // Deep OLED screen slate background
    ctx.fillStyle = '#0d1721';
    ctx.fillRect(0, 0, 640, 300);

    // Subtle bezel line
    ctx.strokeStyle = '#33485c';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 634, 294);

    // Top status header
    ctx.fillStyle = '#9fb4c8';
    ctx.font = '600 22px "Bricolage Grotesque", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('NHÓM 06 · OLED AI', 28, 38);

    ctx.textAlign = 'right';
    if (state.mode === 'collector') {
      ctx.fillStyle = state.collectorUnlocked ? '#4ade80' : '#cbd5e1';
      ctx.fillText(state.collectorUnlocked ? 'ĐÃ MỞ KHÓA 3667' : 'CHẾ ĐỘ THU GOM', 612, 38);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 34px "Bricolage Grotesque", Arial, sans-serif';
      ctx.fillText(
        state.collectorUnlocked ? 'Cả 3 khoang đã mở nắp' : 'Nhập mật mã 3667 để mở khóa',
        320,
        155
      );
      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 22px "Bricolage Grotesque", Arial, sans-serif';
      ctx.fillText('Kiểm tra cảm biến mức đầy và thu gom tách luồng', 320, 206);
      texture.needsUpdate = true;
      return;
    }

    if (state.isScanning) {
      ctx.fillStyle = '#60a5fa';
      ctx.fillText('ĐANG QUÉT...', 612, 38);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 36px "Bricolage Grotesque", Arial, sans-serif';
      ctx.fillText('Camera AI đang nhận diện...', 320, 146);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 24px "Bricolage Grotesque", Arial, sans-serif';
      ctx.fillText(state.itemName, 320, 198);
      texture.needsUpdate = true;
      return;
    }

    if (state.activeCategory === null) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('SẴN SÀNG', 612, 38);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 32px "Bricolage Grotesque", Arial, sans-serif';
      ctx.fillText('Đưa mẫu rác vào vùng Camera AI', 320, 152);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 22px "Bricolage Grotesque", Arial, sans-serif';
      ctx.fillText('Kéo mẩu rác 3D hoặc chọn mẫu thử ở danh sách', 320, 202);
      texture.needsUpdate = true;
      return;
    }

    if (state.activeCategory === 'reject') {
      const isWarn = state.rejectTone === 'warning';
      ctx.fillStyle = isWarn ? '#fbbf24' : '#f87171';
      ctx.fillText(isWarn ? 'CẢNH BÁO' : 'NGUY HẠI', 612, 38);

      ctx.textAlign = 'center';
      ctx.fillStyle = isWarn ? '#fde68a' : '#fecaca';
      ctx.font = '700 36px "Bricolage Grotesque", Arial, sans-serif';
      ctx.fillText(
        isWarn ? 'Chưa xác định vật thể' : 'Không mở nắp tự động',
        320,
        136
      );
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '500 23px "Bricolage Grotesque", Arial, sans-serif';
      ctx.fillText(`${state.itemName} · Tin cậy ${state.confidence}%`, 320, 186);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 20px "Bricolage Grotesque", Arial, sans-serif';
      ctx.fillText(
        isWarn ? 'Vui lòng mở túi và đưa từng món rác nhỏ' : 'Đưa tới hộp thu hồi pin chuyên dụng',
        320,
        228
      );
      texture.needsUpdate = true;
      return;
    }

    // Accepted compartment -> live QR & countdown on OLED
    ctx.fillStyle = state.qrClaimed
      ? '#4ade80'
      : state.qrCountdown === 0
        ? '#94a3b8'
        : '#38bdf8';
    ctx.fillText(
      state.qrClaimed
        ? 'ĐÃ CỘNG ĐIỂM'
        : state.qrCountdown === 0
          ? 'HẾT GIỜ 10S'
          : `CÒN ${state.qrCountdown}S`,
      612,
      38
    );

    drawDeterministicQr(ctx, state.scanId, 28, 74, 194);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 30px "Bricolage Grotesque", Arial, sans-serif';
    ctx.fillText('QUÉT MÃ NHẬN THƯỞNG', 246, 108);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 24px "Bricolage Grotesque", Arial, sans-serif';
    ctx.fillText(`+${state.points} điểm · ${state.itemName}`, 246, 152);

    ctx.fillStyle = '#86efac';
    ctx.font = '600 22px "Bricolage Grotesque", Arial, sans-serif';
    ctx.fillText(`${state.binLabel} (${state.confidence}%)`, 246, 194);

    ctx.fillStyle = state.qrClaimed
      ? '#166534'
      : state.qrCountdown === 0
        ? '#334155'
        : '#1d4ed8';
    drawRoundedRect(ctx, 246, 222, 260, 44, 8);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 21px "Bricolage Grotesque", Arial, sans-serif';
    ctx.fillText(
      state.qrClaimed
        ? 'Đã cộng điểm thành công'
        : state.qrCountdown === 0
          ? 'Hết thời gian 10s'
          : 'Bấm Quét nhận điểm ở bảng',
      262,
      244
    );

    texture.needsUpdate = true;
  };

  return {
    texture,
    update,
    dispose: () => {
      texture.dispose();
    },
  };
}

export function buildSmartBinCabinet(): SmartBinRig {
  const root = new THREE.Group();

  const frameMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    metalness: 0.72,
    roughness: 0.3,
  });
  const whitePanelMat = new THREE.MeshStandardMaterial({
    color: '#f1f5f9',
    roughness: 0.55,
    metalness: 0.08,
  });
  const innerDarkMat = new THREE.MeshStandardMaterial({
    color: '#17232e',
    roughness: 0.85,
  });

  // Main 3-compartment cabinet base dimensions
  const totalWidth = 1.62;
  const totalDepth = 0.62;
  const cabinetHeight = 0.96;

  // Inner dark cavity box
  const bodyCore = new THREE.Mesh(
    new THREE.BoxGeometry(totalWidth - 0.04, cabinetHeight - 0.04, totalDepth - 0.04),
    innerDarkMat
  );
  bodyCore.position.set(0, cabinetHeight / 2, 0);
  bodyCore.castShadow = true;
  bodyCore.receiveShadow = true;
  root.add(bodyCore);

  // Side white sheets
  const sideGeo = new THREE.BoxGeometry(0.03, cabinetHeight, totalDepth - 0.04);
  const leftSide = new THREE.Mesh(sideGeo, whitePanelMat);
  leftSide.position.set(-totalWidth / 2 + 0.015, cabinetHeight / 2, 0);
  leftSide.castShadow = true;
  leftSide.receiveShadow = true;
  root.add(leftSide);

  const rightSide = new THREE.Mesh(sideGeo, whitePanelMat);
  rightSide.position.set(totalWidth / 2 - 0.015, cabinetHeight / 2, 0);
  rightSide.castShadow = true;
  rightSide.receiveShadow = true;
  root.add(rightSide);

  const backPanel = new THREE.Mesh(
    new THREE.BoxGeometry(totalWidth - 0.04, cabinetHeight, 0.03),
    whitePanelMat
  );
  backPanel.position.set(0, cabinetHeight / 2, -totalDepth / 2 + 0.015);
  backPanel.castShadow = true;
  backPanel.receiveShadow = true;
  root.add(backPanel);

  // Aluminum vertical & horizontal frame rails
  const postGeo = new THREE.BoxGeometry(0.04, cabinetHeight + 0.06, 0.04);
  const xPosts = [-totalWidth / 2 + 0.02, -0.27, 0.27, totalWidth / 2 - 0.02];
  const zPosts = [totalDepth / 2 - 0.02, -totalDepth / 2 + 0.02];
  for (const x of xPosts) {
    for (const z of zPosts) {
      const post = new THREE.Mesh(postGeo, frameMat);
      post.position.set(x, cabinetHeight / 2 + 0.01, z);
      post.castShadow = true;
      root.add(post);
    }
  }

  // Bottom aluminum trim bar
  const bottomRail = new THREE.Mesh(
    new THREE.BoxGeometry(totalWidth + 0.01, 0.045, totalDepth + 0.01),
    frameMat
  );
  bottomRail.position.set(0, 0.022, 0);
  bottomRail.receiveShadow = true;
  root.add(bottomRail);

  // 3 Compartments (Organic, Recycle, Residual)
  const binSpecs: Array<{
    id: 'organic' | 'recycle' | 'residual';
    x: number;
    color: string;
    title: string[];
  }> = [
    { id: 'organic', x: -0.52, color: '#19874c', title: ['HỮU CƠ'] },
    { id: 'recycle', x: 0, color: '#257ad4', title: ['TÁI CHẾ'] },
    { id: 'residual', x: 0.52, color: '#4b5867', title: ['RÁC', 'CÒN LẠI'] },
  ];

  const hinges = {} as Record<'organic' | 'recycle' | 'residual', THREE.Group>;
  const fillMeshes = {} as Record<'organic' | 'recycle' | 'residual', THREE.Mesh>;
  const binDropTargets = {} as Record<'organic' | 'recycle' | 'residual', THREE.Vector3>;

  for (const spec of binSpecs) {
    // Front labeled graphic panel
    const frontTexture = createBinFrontTexture(spec.title, spec.id, spec.color);
    const frontMat = new THREE.MeshStandardMaterial({
      map: frontTexture,
      roughness: 0.45,
      metalness: 0.05,
    });
    const frontPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, cabinetHeight - 0.07),
      frontMat
    );
    frontPlate.position.set(spec.x, cabinetHeight / 2 + 0.01, totalDepth / 2 + 0.002);
    root.add(frontPlate);

    // Internal fill volume bar visible when lid opens
    const fillMat = new THREE.MeshStandardMaterial({
      color: spec.color,
      roughness: 0.65,
      transparent: true,
      opacity: 0.88,
    });
    const fillBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.78, 0.46),
      fillMat
    );
    fillBox.position.set(spec.x, 0.06, 0);
    // Anchor scale at bottom by offsetting geometry upwards
    fillBox.geometry.translate(0, 0.39, 0);
    fillBox.scale.y = 0.25;
    root.add(fillBox);
    fillMeshes[spec.id] = fillBox;

    // Hinged lid pivoted at rear top edge
    const hingeGroup = new THREE.Group();
    hingeGroup.position.set(spec.x, cabinetHeight + 0.02, -totalDepth / 2 + 0.07);

    const lidColorMat = new THREE.MeshStandardMaterial({
      color: spec.color,
      roughness: 0.38,
      metalness: 0.14,
    });

    const lidMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.47, 0.036, totalDepth - 0.09),
      lidColorMat
    );
    lidMesh.position.set(0, 0.018, (totalDepth - 0.09) / 2);
    lidMesh.castShadow = true;
    lidMesh.receiveShadow = true;
    hingeGroup.add(lidMesh);

    const handleMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.024, 0.036),
      innerDarkMat
    );
    handleMesh.position.set(0, 0.044, totalDepth - 0.16);
    hingeGroup.add(handleMesh);

    root.add(hingeGroup);
    hinges[spec.id] = hingeGroup;
    binDropTargets[spec.id] = new THREE.Vector3(spec.x, cabinetHeight + 0.06, 0.04);
  }

  // Top Header Board (Camera + OLED + Speaker)
  const headerGroup = new THREE.Group();
  headerGroup.position.set(0, cabinetHeight + 0.25, -totalDepth / 2 + 0.06);

  const headerBoard = new THREE.Mesh(
    new THREE.BoxGeometry(totalWidth - 0.08, 0.42, 0.09),
    whitePanelMat
  );
  headerBoard.castShadow = true;
  headerGroup.add(headerBoard);

  const headerTopRail = new THREE.Mesh(
    new THREE.BoxGeometry(totalWidth - 0.06, 0.03, 0.105),
    frameMat
  );
  headerTopRail.position.set(0, 0.21, 0);
  headerGroup.add(headerTopRail);

  // Speaker grille on right side
  const speakerTexture = createSpeakerGrilleTexture();
  const speakerMesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.11, 32),
    new THREE.MeshBasicMaterial({ map: speakerTexture })
  );
  speakerMesh.position.set(0.52, 0, 0.047);
  headerGroup.add(speakerMesh);

  // Live OLED screen at center-left of header
  const oledController = createOledCanvasController();
  const oledBezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.31, 0.025),
    innerDarkMat
  );
  oledBezel.position.set(-0.04, 0, 0.046);
  headerGroup.add(oledBezel);

  const oledScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.63, 0.275),
    new THREE.MeshBasicMaterial({ map: oledController.texture })
  );
  oledScreen.position.set(-0.04, 0, 0.06);
  headerGroup.add(oledScreen);

  // Webcam housing on top center
  const camBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.072, 0.095),
    innerDarkMat
  );
  camBody.position.set(-0.02, 0.255, 0.02);
  camBody.castShadow = true;
  headerGroup.add(camBody);

  const camLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.025, 24),
    new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.9, roughness: 0.15 })
  );
  camLens.rotation.x = Math.PI / 2;
  camLens.position.set(-0.02, 0.255, 0.068);
  headerGroup.add(camLens);

  const ledMaterial = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#38bdf8',
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const camLed = new THREE.Mesh(new THREE.SphereGeometry(0.011, 14, 14), ledMaterial);
  camLed.position.set(0.032, 0.262, 0.068);
  headerGroup.add(camLed);

  // Collector keypad indicator on right edge of header
  const keypadHousing = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.15, 0.022),
    innerDarkMat
  );
  keypadHousing.position.set(-0.56, 0, 0.046);
  headerGroup.add(keypadHousing);

  const collectorLedMaterial = new THREE.MeshStandardMaterial({
    color: '#64748b',
    emissive: '#334155',
    emissiveIntensity: 0.6,
  });
  const keypadLed = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 12), collectorLedMaterial);
  keypadLed.position.set(-0.56, 0.048, 0.058);
  headerGroup.add(keypadLed);

  root.add(headerGroup);

  // Interactive AI Camera Scan Zone ring directly in front of the webcam
  const scanFocusPoint = new THREE.Vector3(-0.02, cabinetHeight + 0.39, 0.26);
  const scanZoneMaterial = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
  });
  const scanZoneRing = new THREE.Mesh(
    new THREE.RingGeometry(0.18, 0.22, 40),
    scanZoneMaterial
  );
  scanZoneRing.position.copy(scanFocusPoint);
  scanZoneRing.rotation.x = Math.PI / 2.4;
  root.add(scanZoneRing);

  return {
    root,
    hinges,
    fillMeshes,
    ledMaterial,
    scanZoneRing,
    scanZoneMaterial,
    collectorLedMaterial,
    oledController,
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

  // Enable shadow casting across all sample parts and store sampleId on every child mesh for raycasting
  group.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      child.userData = { sampleId: sample.id };
    }
  });

  return group;
}

export function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of materials) {
        for (const value of Object.values(mat)) {
          if (value instanceof THREE.Texture) {
            value.dispose();
          }
        }
        mat.dispose();
      }
    }
  });
}
