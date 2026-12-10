import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Box,
  Camera,
  CheckCircle2,
  Cpu,
  Hand,
  KeyRound,
  QrCode,
  RotateCcw,
  ShieldAlert,
  Volume2,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  BIN_COMPARTMENTS,
  type BinCategory,
  type PreSortKind,
  WASTE_SAMPLES,
  type WasteSampleItem,
} from '../data/projectData';
import { SmartBin3DStage, type DropEvent, type PreSortEvent } from './SmartBin3DStage';
import type { AiFaultType, AiHealth, BinId } from './three/smartBinMeshes';

type SampleTone = 'organic' | 'recycle' | 'residual' | 'negative' | 'warning';

interface ScanEvent {
  id: string;
  itemName: string;
  binLabel: string;
  category: BinCategory;
  tone: SampleTone;
  confidence: number;
  pointsAwarded: number;
  qrClaimed: boolean;
  timestamp: string;
  source: 'ai' | 'manual';
}

const AI_SCAN_MS = 450;
const AI_FAULT_TIMEOUT_MS = 900;
const QR_WINDOW_SEC = 30;

const FAULT_OPTIONS: Array<{
  type: AiFaultType;
  label: string;
  shortTag: string;
  description: string;
}> = [
  {
    type: 'camera-offline',
    label: 'Mất Camera AI',
    shortTag: 'E-CAM',
    description: 'Camera AI mất tín hiệu, tự mở khoang bảo trì và chuyển sang nút/tay cầm thủ công.',
  },
  {
    type: 'model-mismatch',
    label: 'AI treo / sai nhãn',
    shortTag: 'E-MOD',
    description: 'Mô hình nhận diện không ổn định, giữ mẫu rác để người dùng ghi đè chọn đúng ngăn.',
  },
  {
    type: 'servo-jam',
    label: 'Kẹt nắp tự động',
    shortTag: 'E-SRV',
    description: 'Động cơ mở nắp bị kẹt, cần kéo tay cầm nắp 3D trực tiếp hoặc chạy hiệu chuẩn lại.',
  },
];

const REPAIR_STEPS = [
  { step: 1, label: 'Kiểm tra nguồn & Camera AI' },
  { step: 2, label: 'Hiệu chuẩn 3 động cơ nắp' },
  { step: 3, label: 'Nạp lại mô hình & đồng bộ' },
];

function nowTimeString(): string {
  const now = new Date();
  return [now.getHours(), now.getMinutes(), now.getSeconds()]
    .map((v) => String(v).padStart(2, '0'))
    .join(':');
}

interface SessionStats {
  totalAttempts: number;
  validAcceptedCount: number;
  totalPoints: number;
}

const MAX_RECENT_LOGS = 7;

const INITIAL_LOGS: ScanEvent[] = [
  {
    id: '3667-102',
    itemName: 'Chai nhựa PET rỗng',
    binLabel: 'Ngăn Tái chế',
    category: 'recycle',
    tone: 'recycle',
    confidence: 96.4,
    pointsAwarded: 10,
    qrClaimed: true,
    timestamp: 'Khởi tạo mẫu',
    source: 'ai',
  },
  {
    id: '3667-101',
    itemName: 'Vỏ chuối & thực phẩm thừa',
    binLabel: 'Ngăn Hữu cơ',
    category: 'organic',
    tone: 'organic',
    confidence: 94.8,
    pointsAwarded: 10,
    qrClaimed: true,
    timestamp: 'Khởi tạo mẫu',
    source: 'ai',
  },
];

function getSampleTone(sample: Pick<WasteSampleItem, 'category' | 'rejectTone'>): SampleTone {
  if (sample.category === 'reject') {
    return sample.rejectTone === 'warning' ? 'warning' : 'negative';
  }
  return sample.category;
}

function getToneAccentColor(tone: SampleTone): string {
  switch (tone) {
    case 'organic':
      return 'var(--bin-organic)';
    case 'recycle':
      return 'var(--bin-recycle)';
    case 'residual':
      return 'var(--bin-residual)';
    case 'warning':
      return 'var(--warning)';
    case 'negative':
      return 'var(--negative)';
  }
}

function getToneSelectedStyle(tone: SampleTone): { backgroundColor: string; borderColor: string } {
  switch (tone) {
    case 'organic':
      return { backgroundColor: 'var(--bin-organic-soft)', borderColor: 'var(--bin-organic)' };
    case 'recycle':
      return { backgroundColor: 'var(--bin-recycle-soft)', borderColor: 'var(--bin-recycle)' };
    case 'residual':
      return { backgroundColor: 'var(--bin-residual-soft)', borderColor: 'var(--bin-residual)' };
    case 'warning':
      return { backgroundColor: 'var(--ui-pill-warn-bg)', borderColor: 'var(--warning)' };
    case 'negative':
      return { backgroundColor: 'var(--ui-pill-neg-bg)', borderColor: 'var(--negative)' };
  }
}

function getTonePillStyle(tone: SampleTone): { backgroundColor: string; color: string } {
  switch (tone) {
    case 'organic':
      return { backgroundColor: 'var(--bin-organic-soft)', color: 'var(--bin-organic-deep)' };
    case 'recycle':
      return { backgroundColor: 'var(--bin-recycle-soft)', color: 'var(--bin-recycle-deep)' };
    case 'residual':
      return { backgroundColor: 'var(--bin-residual-soft)', color: 'var(--bin-residual-deep)' };
    case 'warning':
      return { backgroundColor: 'var(--ui-pill-warn-bg)', color: 'var(--ui-pill-warn-ink)' };
    case 'negative':
      return { backgroundColor: 'var(--ui-pill-neg-bg)', color: 'var(--ui-pill-neg-ink)' };
  }
}

function BinLidFlap({
  isOpen,
  isJammed = false,
  colorVar,
  softVar,
}: {
  isOpen: boolean;
  isJammed?: boolean;
  colorVar: string;
  softVar: string;
}) {
  return (
    <div className="flex flex-col gap-1" aria-hidden="true">
      <div className="h-3.5 flex items-end">
        <div
          className={`ui-bin-lid h-2 w-full rounded-[3px] ${isOpen ? 'is-open' : ''}`}
          style={{
            backgroundColor: isJammed ? 'var(--negative)' : colorVar,
            transform: isJammed && !isOpen ? 'perspective(420px) rotateX(-12deg) translateY(-1px)' : undefined,
          }}
        />
      </div>
      <div
        className="h-[3px] w-full rounded-[2px] transition-colors duration-200"
        style={{
          backgroundColor: isJammed
            ? 'var(--ui-pill-neg-bg)'
            : isOpen
              ? softVar
              : 'var(--surface-alt)',
        }}
      />
    </div>
  );
}

/**
 * Renders a deterministic 17x17 QR-like matrix SVG from a string seed
 * so every simulated scan generates a unique, scannable-looking QR graphic
 * without relying on external image requests.
 */
function DeterministicQrSvg({ seed }: { seed: string }) {
  const size = 17;
  const cells = useMemo(() => {
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    const isFinder = (r: number, c: number) => {
      const inTopLeft = r < 5 && c < 5;
      const inTopRight = r < 5 && c >= size - 5;
      const inBottomLeft = r >= size - 5 && c < 5;
      if (!inTopLeft && !inTopRight && !inBottomLeft) return null;
      const lr = r >= size - 5 ? r - (size - 5) : r;
      const lc = c >= size - 5 ? c - (size - 5) : c;
      if (lr === 0 || lr === 4 || lc === 0 || lc === 4) return true;
      if (lr >= 1 && lr <= 3 && lc >= 1 && lc <= 3) {
        return lr === 2 && lc === 2;
      }
      return false;
    };

    const grid: boolean[] = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const finder = isFinder(r, c);
        if (finder !== null) {
          grid.push(finder);
        } else {
          hash ^= (r * 31 + c * 17) & 0xff;
          hash = Math.imul(hash, 16777619);
          grid.push(((hash >>> 4) & 1) === 1);
        }
      }
    }
    return grid;
  }, [seed]);

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width={108}
      height={108}
      className="bg-white p-1.5"
      role="img"
      aria-label={`Mã QR tích điểm cho lượt ${seed}`}
    >
      {cells.map((filled, idx) => {
        if (!filled) return null;
        const x = idx % size;
        const y = Math.floor(idx / size);
        return <rect key={idx} x={x} y={y} width={1} height={1} fill="#17232e" />;
      })}
    </svg>
  );
}

export function SmartBinSimulator() {
  const [mode, setMode] = useState<'user' | 'collector'>('user');
  const [show3D, setShow3D] = useState(true);
  const [selectedItem, setSelectedItem] = useState<WasteSampleItem>(WASTE_SAMPLES[0]);
  const [isScanning, setIsScanning] = useState(false);
  const [activeCategory, setActiveCategory] = useState<BinCategory | null>(null);
  const [qrCountdown, setQrCountdown] = useState(0);
  const [qrClaimed, setQrClaimed] = useState(false);
  const [scanId, setScanId] = useState('3667-INIT');
  const [dropEvent, setDropEvent] = useState<DropEvent | null>(null);
  const [preSortPhase, setPreSortPhase] = useState<PreSortKind | null>(null);
  const [preSortEvent, setPreSortEvent] = useState<PreSortEvent | null>(null);

  // Manual override, fault simulation & hardware repair system
  const [aiHealth, setAiHealth] = useState<AiHealth>('online');
  const [faultType, setFaultType] = useState<AiFaultType | null>(null);
  const [repairStep, setRepairStep] = useState(0);
  const [manualMode, setManualMode] = useState(false);
  const [awaitingManual, setAwaitingManual] = useState(false);
  const [decisionSource, setDecisionSource] = useState<'ai' | 'manual'>('ai');
  const [manualBin, setManualBin] = useState<BinId | null>(null);
  const [manualOpenLid, setManualOpenLid] = useState<BinId | null>(null);
  const [jammedLid, setJammedLid] = useState<BinId | null>(null);
  const [rearBayOpen, setRearBayOpen] = useState(false);
  const [overrideNotice, setOverrideNotice] = useState(
    'Hệ thống AI đang hoạt động bình thường. Có thể bấm cửa bảo trì ẩn bên trái thùng 3D hoặc nút bên dưới để mở điều khiển thủ công.'
  );

  const [fillLevels, setFillLevels] = useState({
    organic: 24,
    recycle: 38,
    residual: 19,
  });
  const [recentLogs, setRecentLogs] = useState<ScanEvent[]>(INITIAL_LOGS);
  const [sessionStats, setSessionStats] = useState<SessionStats>(() => ({
    totalAttempts: INITIAL_LOGS.length,
    validAcceptedCount: INITIAL_LOGS.filter((item) => item.category !== 'reject').length,
    totalPoints: INITIAL_LOGS.reduce((sum, item) => sum + item.pointsAwarded, 0),
  }));

  // Collector PIN pad state (passcode 3667)
  const [pinInput, setPinInput] = useState('');
  const [collectorUnlocked, setCollectorUnlocked] = useState(false);
  const [pinFeedback, setPinFeedback] = useState('Nhập mật mã nhóm (3667) để mở nắp bảo trì.');

  // Timer & stale-callback guards across AI scans, QR countdown, and multi-step hardware repair
  const scanTimeoutRef = useRef<number | null>(null);
  const preSortTimeoutRef = useRef<number | null>(null);
  const qrIntervalRef = useRef<number | null>(null);
  const repairTimersRef = useRef<number[]>([]);
  const runIdRef = useRef(0);
  const repairRunIdRef = useRef(0);
  const scanSeqRef = useRef(102);
  const dropSeqRef = useRef(0);
  const preSortSeqRef = useRef(0);
  const claimedScanIdRef = useRef<string | null>(null);

  const aiHealthRef = useRef<AiHealth>(aiHealth);
  aiHealthRef.current = aiHealth;
  const faultTypeRef = useRef<AiFaultType | null>(faultType);
  faultTypeRef.current = faultType;

  const emitDrop = useCallback((sampleId: string, target: BinCategory) => {
    dropSeqRef.current += 1;
    setDropEvent({ seq: dropSeqRef.current, sampleId, target });
  }, []);

  const clearScanAndQrTimers = useCallback(() => {
    if (scanTimeoutRef.current !== null) {
      window.clearTimeout(scanTimeoutRef.current);
      scanTimeoutRef.current = null;
    }
    if (preSortTimeoutRef.current !== null) {
      window.clearTimeout(preSortTimeoutRef.current);
      preSortTimeoutRef.current = null;
    }
    if (qrIntervalRef.current !== null) {
      window.clearInterval(qrIntervalRef.current);
      qrIntervalRef.current = null;
    }
  }, []);

  const clearRepairTimers = useCallback(() => {
    for (const id of repairTimersRef.current) {
      window.clearTimeout(id);
    }
    repairTimersRef.current = [];
  }, []);

  const cancelSpeech = useCallback(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  useEffect(() => {
    return () => {
      clearScanAndQrTimers();
      clearRepairTimers();
      runIdRef.current += 1;
      repairRunIdRef.current += 1;
      cancelSpeech();
    };
  }, [clearScanAndQrTimers, clearRepairTimers, cancelSpeech]);

  const hasCountdownRemaining = qrCountdown > 0;

  useEffect(() => {
    if (qrIntervalRef.current !== null) {
      window.clearInterval(qrIntervalRef.current);
      qrIntervalRef.current = null;
    }

    if (
      mode !== 'user' ||
      isScanning ||
      preSortPhase !== null ||
      decisionSource === 'manual' ||
      activeCategory === null ||
      activeCategory === 'reject' ||
      qrClaimed ||
      !hasCountdownRemaining
    ) {
      return;
    }

    const activeRunId = runIdRef.current;
    qrIntervalRef.current = window.setInterval(() => {
      if (runIdRef.current !== activeRunId) {
        if (qrIntervalRef.current !== null) {
          window.clearInterval(qrIntervalRef.current);
          qrIntervalRef.current = null;
        }
        return;
      }

      setQrCountdown((prev) => {
        if (prev <= 1) {
          if (qrIntervalRef.current !== null) {
            window.clearInterval(qrIntervalRef.current);
            qrIntervalRef.current = null;
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (qrIntervalRef.current !== null) {
        window.clearInterval(qrIntervalRef.current);
        qrIntervalRef.current = null;
      }
    };
  }, [mode, isScanning, preSortPhase, decisionSource, activeCategory, qrClaimed, hasCountdownRemaining]);

  const handleSelectSample = (item: WasteSampleItem) => {
    if (aiHealthRef.current === 'diagnosing') {
      setOverrideNotice('Đang chạy tự kiểm tra & hiệu chuẩn phần cứng. Vui lòng đợi hoàn tất trong giây lát.');
      return;
    }

    clearScanAndQrTimers();
    const currentRunId = ++runIdRef.current;
    cancelSpeech();

    scanSeqRef.current += 1;
    const nextId = `3667-${scanSeqRef.current}`;

    setMode('user');
    setSelectedItem(item);
    setPreSortPhase(null);
    setActiveCategory(null);
    setManualOpenLid(null);
    setJammedLid(null);
    setDecisionSource('ai');
    setManualBin(null);
    setQrClaimed(false);
    setQrCountdown(0);
    setScanId(nextId);
    claimedScanIdRef.current = null;

    // Servo-jam fault: AI scans, identifies the bin, tries to lift it, and stalls -> hand over to manual lid handle!
    if (aiHealthRef.current === 'fault' && faultTypeRef.current === 'servo-jam') {
      setAwaitingManual(false);
      setIsScanning(true);
      scanTimeoutRef.current = window.setTimeout(() => {
        if (runIdRef.current !== currentRunId) return;
        scanTimeoutRef.current = null;
        setIsScanning(false);

        if (item.category === 'reject') {
          setActiveCategory('reject');
          emitDrop(item.id, 'reject');
          setOverrideNotice(
            `AI vẫn phát hiện "${item.name}" cần từ chối, tuy nhiên động cơ nắp đang báo kẹt — hãy chạy Khắc phục & Sửa chữa AI.`
          );
          return;
        }

        const stuckBin = item.category as BinId;
        setJammedLid(stuckBin);
        setAwaitingManual(true);
        setManualMode(true);
        const binName = BIN_COMPARTMENTS.find((b) => b.id === stuckBin)?.name ?? stuckBin;
        setOverrideNotice(
          `Động cơ nắp ngăn ${binName} bị kẹt khi mở cho "${item.name}". Hãy bấm trực tiếp tay cầm nắp 3D hoặc nút thủ công để mở tay.`
        );
      }, AI_SCAN_MS);
      return;
    }

    // Manual override armed while camera is offline or operator manually overrides AI
    if (manualMode && faultTypeRef.current !== 'model-mismatch') {
      setIsScanning(false);
      setAwaitingManual(true);
      setOverrideNotice(
        aiHealthRef.current === 'online'
          ? `Đang ghi đè thủ công: kéo tay cầm nắp 3D hoặc bấm nút ngăn cho "${item.name}".`
          : `Camera AI mất tín hiệu: bấm tay cầm nắp 3D hoặc nút ngăn bên trái để bỏ "${item.name}".`
      );
      return;
    }

    setAwaitingManual(false);
    setIsScanning(true);

    const isFaultAtStart = aiHealthRef.current !== 'online';
    scanTimeoutRef.current = window.setTimeout(
      () => {
        if (runIdRef.current !== currentRunId) return;
        scanTimeoutRef.current = null;

        if (aiHealthRef.current !== 'online') {
          setIsScanning(false);
          setAwaitingManual(true);
          setManualMode(true);
          setOverrideNotice(
            faultTypeRef.current === 'model-mismatch'
              ? `Mô hình AI dự đoán không ổn định khi quét "${item.name}" (độ tin cậy thấp). Đã chuyển sang ghi đè thủ công.`
              : `Camera AI không phản hồi khi quét "${item.name}". Đã mở khoang bảo trì và chuyển sang mở nắp thủ công.`
          );
          return;
        }

        if (item.preSort) {
          const pre = item.preSort;
          setIsScanning(false);
          setPreSortPhase(pre.kind);
          preSortSeqRef.current += 1;
          setPreSortEvent({ seq: preSortSeqRef.current, sampleId: item.id, kind: pre.kind });

          const finalizePreSort = () => {
            if (runIdRef.current !== currentRunId) return;
            preSortTimeoutRef.current = null;

            if (pre.kind === 'dump-food' && pre.organicFillIncrement) {
              const inc = pre.organicFillIncrement;
              setFillLevels((prev) => ({
                ...prev,
                organic: Math.min(100, prev.organic + inc),
              }));
            }

            setPreSortPhase(null);
            setActiveCategory(item.category);
            setQrCountdown(QR_WINDOW_SEC);
            emitDrop(item.id, item.category);

            const targetBin = item.category as BinId;
            setFillLevels((prev) => ({
              ...prev,
              [targetBin]: Math.min(100, prev[targetBin] + item.fillIncrement),
            }));

            setRecentLogs((prev) =>
              [
                {
                  id: nextId,
                  itemName: item.name,
                  binLabel: item.binLabel,
                  category: item.category,
                  tone: getSampleTone(item),
                  confidence: item.confidence,
                  pointsAwarded: 0,
                  qrClaimed: false,
                  timestamp: nowTimeString(),
                  source: 'ai' as const,
                },
                ...prev,
              ].slice(0, MAX_RECENT_LOGS)
            );

            setSessionStats((prev) => ({
              ...prev,
              totalAttempts: prev.totalAttempts + 1,
              validAcceptedCount: prev.validAcceptedCount + 1,
            }));
          };

          preSortTimeoutRef.current = window.setTimeout(finalizePreSort, pre.step1DurationMs);
          return;
        }

        const isAccepted = item.category !== 'reject';
        setIsScanning(false);
        setActiveCategory(item.category);
        setQrCountdown(isAccepted ? QR_WINDOW_SEC : 0);
        emitDrop(item.id, item.category);

        if (isAccepted) {
          const targetBin = item.category as BinId;
          setFillLevels((prev) => ({
            ...prev,
            [targetBin]: Math.min(100, prev[targetBin] + item.fillIncrement),
          }));
        }

        setRecentLogs((prev) =>
          [
            {
              id: nextId,
              itemName: item.name,
              binLabel: item.binLabel,
              category: item.category,
              tone: getSampleTone(item),
              confidence: item.confidence,
              pointsAwarded: 0,
              qrClaimed: false,
              timestamp: nowTimeString(),
              source: 'ai' as const,
            },
            ...prev,
          ].slice(0, MAX_RECENT_LOGS)
        );

        setSessionStats((prev) => ({
          ...prev,
          totalAttempts: prev.totalAttempts + 1,
          validAcceptedCount: prev.validAcceptedCount + (isAccepted ? 1 : 0),
        }));
      },
      isFaultAtStart ? AI_FAULT_TIMEOUT_MS : AI_SCAN_MS
    );
  };

  /**
   * Unified manual lid action triggered by:
   * - Clicking any 3D slanted lid or front pull handle directly on the bin
   * - Pressing any of the 3 colored push buttons inside the open 3D service bay
   * - Pressing any of the 3 manual compartment buttons in the UI fallback panel
   */
  const handleManualLidAction = (bin: BinId) => {
    if (mode !== 'user' || isScanning || aiHealth === 'diagnosing') return;
    if (!manualMode && aiHealth === 'online' && jammedLid === null) return;

    clearScanAndQrTimers();
    runIdRef.current += 1;
    cancelSpeech();
    setPreSortPhase(null);

    const binInfo = BIN_COMPARTMENTS.find((b) => b.id === bin);
    const binName = binInfo?.name ?? bin;

    // Case 1: A sample is waiting at the scan zone -> drop it into the manually chosen bin
    if (awaitingManual) {
      const item = selectedItem;
      const matchesGuide = item.category === bin;
      scanSeqRef.current += 1;
      const manualLogId = `3667-${scanSeqRef.current}`;

      setAwaitingManual(false);
      setJammedLid(null);
      setManualOpenLid(null);
      setActiveCategory(bin);
      setDecisionSource('manual');
      setManualBin(bin);
      setScanId(manualLogId);
      setQrClaimed(false);
      setQrCountdown(0);
      emitDrop(item.id, bin);

      setFillLevels((prev) => ({
        ...prev,
        [bin]: Math.min(100, prev[bin] + Math.max(item.fillIncrement, 4)),
      }));

      setRecentLogs((prev) =>
        [
          {
            id: manualLogId,
            itemName: item.name,
            binLabel: `Thủ công · Ngăn ${binName}`,
            category: bin,
            tone: bin,
            confidence: 0,
            pointsAwarded: 0,
            qrClaimed: false,
            timestamp: nowTimeString(),
            source: 'manual' as const,
          },
          ...prev,
        ].slice(0, MAX_RECENT_LOGS)
      );

      setSessionStats((prev) => ({
        ...prev,
        totalAttempts: prev.totalAttempts + 1,
        validAcceptedCount: prev.validAcceptedCount + (matchesGuide ? 1 : 0),
      }));

      setOverrideNotice(
        matchesGuide
          ? `Đã mở thủ công ngăn ${binName} cho "${item.name}" (khớp nhãn hướng dẫn).`
          : `Đã mở thủ công ngăn ${binName}. Lưu ý: theo nhãn phân loại, "${item.name}" thuộc ${item.binLabel}.`
      );
      return;
    }

    // Case 2: Direct physical lid open/close override (no item currently held)
    setQrClaimed(false);
    setQrCountdown(0);
    setDecisionSource('manual');
    setManualBin(bin);

    const isCurrentlyOpen = manualOpenLid === bin || (activeCategory === bin && jammedLid !== bin);
    if (isCurrentlyOpen) {
      setManualOpenLid(null);
      setActiveCategory(null);
      setOverrideNotice(`Đã đóng nắp ngăn ${binName} thủ công.`);
    } else {
      if (jammedLid === bin) {
        setJammedLid(null);
      }
      setActiveCategory(null);
      setManualOpenLid(bin);
      setOverrideNotice(
        `Đã kéo mở tay ngăn ${binName} (thùng hoạt động như thùng thường). Bấm lại tay cầm nắp hoặc nút ngăn để đóng.`
      );
    }
  };

  const handleCloseAllManualLids = () => {
    setManualOpenLid(null);
    if (decisionSource === 'manual') {
      setActiveCategory(null);
    }
    setOverrideNotice('Đã đóng toàn bộ các nắp mở thủ công.');
  };

  const handleToggleRearBay = () => {
    setRearBayOpen((prev) => {
      const next = !prev;
      setOverrideNotice(
        next
          ? 'Đã mở khung bảo trì phía sau: hiển thị bo mạch ESP32-S3, Mô-đun AI Thị giác, Rơ-le 3 nắp, Nguồn 12V & Cầu dao Reset. Bấm vào bo mạch hoặc cầu dao để chạy sửa chữa.'
          : 'Đã đóng cửa khoang kỹ thuật & mạch điện phía sau.'
      );
      return next;
    });
  };

  const handleToggleManualMode = () => {
    if (aiHealth === 'diagnosing') return;

    if (manualMode) {
      if (aiHealth !== 'online') {
        setOverrideNotice(
          'Không thể đóng khoang thủ công khi hệ thống AI đang gặp sự cố. Hãy bấm "Khắc phục & Sửa chữa AI" trước.'
        );
        return;
      }
      setManualMode(false);
      setAwaitingManual(false);
      setManualOpenLid(null);
      setOverrideNotice('Đã đóng khoang bảo trì và tắt chế độ thủ công. Camera AI tiếp tục tự động phân loại.');
    } else {
      clearScanAndQrTimers();
      setIsScanning(false);
      setPreSortPhase(null);
      setQrCountdown(0);
      setManualMode(true);
      setOverrideNotice(
        'Đã mở khoang bảo trì 3D bên trái: bạn có thể bấm trực tiếp tay cầm nắp 3D, nút màu trong khoang hoặc chọn mẫu rác để phân loại thủ công.'
      );
    }
  };

  const handleSimulateAiFault = (type: AiFaultType) => {
    if (aiHealth === 'diagnosing') return;
    clearScanAndQrTimers();
    clearRepairTimers();
    runIdRef.current += 1;
    cancelSpeech();

    const wasScanning = isScanning;
    setMode('user');
    setIsScanning(false);
    setPreSortPhase(null);
    setQrCountdown(0);
    setQrClaimed(false);
    setAiHealth('fault');
    setFaultType(type);
    setRepairStep(0);
    setManualMode(true);
    setManualOpenLid(null);

    if (type === 'servo-jam') {
      const targetJammed: BinId =
        activeCategory && activeCategory !== 'reject' ? (activeCategory as BinId) : 'recycle';
      setActiveCategory(null);
      setJammedLid(targetJammed);
      setAwaitingManual(wasScanning);
      const binName = BIN_COMPARTMENTS.find((b) => b.id === targetJammed)?.name ?? targetJammed;
      setOverrideNotice(
        `Giả lập sự cố (E-SRV): Động cơ nắp ngăn ${binName} bị kẹt! Bấm trực tiếp tay cầm nắp 3D để mở tay hoặc bấm RESET / SỬA CHỮA AI để hiệu chuẩn lại.`
      );
    } else if (type === 'model-mismatch') {
      setActiveCategory(null);
      setJammedLid(null);
      setAwaitingManual(wasScanning);
      setOverrideNotice(
        'Giả lập sự cố (E-MOD): Mô hình AI treo / nhận diện sai. Khoang bảo trì 3D đã mở — hãy chọn mẫu rác và ghi đè thủ công hoặc chạy sửa chữa.'
      );
    } else {
      setActiveCategory(null);
      setJammedLid(null);
      setAwaitingManual(wasScanning);
      setOverrideNotice(
        'Giả lập sự cố (E-CAM): Camera AI mất tín hiệu. Khoang bảo trì 3D đã tự động mở — có thể kéo tay cầm nắp 3D hoặc bấm nút thủ công để tiếp tục dùng thùng.'
      );
    }
  };

  const handleRepairAi = () => {
    if (aiHealth === 'diagnosing') return;
    clearScanAndQrTimers();
    clearRepairTimers();
    runIdRef.current += 1;
    const repairId = ++repairRunIdRef.current;
    cancelSpeech();

    setMode('user');
    setIsScanning(false);
    setPreSortPhase(null);
    setAwaitingManual(false);
    setActiveCategory(null);
    setManualOpenLid(null);
    setJammedLid(null);
    setQrCountdown(0);
    setQrClaimed(false);
    setAiHealth('diagnosing');
    setRepairStep(1);
    setOverrideNotice('Bước 1/3: Đang kiểm tra nguồn điện ESP32 và khởi động lại kết nối Camera AI...');

    const t1 = window.setTimeout(() => {
      if (repairRunIdRef.current !== repairId) return;
      setRepairStep(2);
      setOverrideNotice('Bước 2/3: Đang chạy sóng hiệu chuẩn kiểm tra 3 động cơ mở nắp trên mô hình 3D...');
    }, 900);

    const t2 = window.setTimeout(() => {
      if (repairRunIdRef.current !== repairId) return;
      setRepairStep(3);
      setOverrideNotice('Bước 3/3: Đang nạp lại mô hình nhận diện thị giác và đồng bộ cảm biến mức đầy...');
    }, 2150);

    const t3 = window.setTimeout(() => {
      if (repairRunIdRef.current !== repairId) return;
      repairTimersRef.current = [];
      setAiHealth('online');
      setFaultType(null);
      setRepairStep(0);
      setManualMode(false);
      setAwaitingManual(false);
      setDecisionSource('ai');
      setManualBin(null);
      setOverrideNotice(
        'Khắc phục hoàn tất: Camera AI, mô hình nhận diện và 3 động cơ nắp hoạt động ổn định. Khoang bảo trì 3D đã tự động đóng lại.'
      );
    }, 2950);

    repairTimersRef.current = [t1, t2, t3];
  };

  const handleSwitchMode = (nextMode: 'user' | 'collector') => {
    if (nextMode === mode) return;
    clearScanAndQrTimers();
    runIdRef.current += 1;
    cancelSpeech();
    setPreSortPhase(null);

    if (nextMode === 'collector') {
      setIsScanning(false);
      setPreSortPhase(null);
      setActiveCategory(null);
      setAwaitingManual(false);
      setManualOpenLid(null);
      setJammedLid(null);
      setDecisionSource('ai');
      setQrClaimed(false);
      setQrCountdown(0);
      claimedScanIdRef.current = null;
    } else {
      // Auto-lock collector maintenance door when exiting collector mode
      setCollectorUnlocked(false);
      setPinInput('');
      setPinFeedback('Nhập mật mã nhóm (3667) để mở nắp bảo trì.');
    }

    setMode(nextMode);
  };

  const handleClaimQr = () => {
    if (
      isScanning ||
      decisionSource === 'manual' ||
      activeCategory === null ||
      activeCategory === 'reject' ||
      qrClaimed ||
      qrCountdown <= 0
    ) {
      return;
    }

    const activeScanId = scanId;
    if (claimedScanIdRef.current === activeScanId) return;
    claimedScanIdRef.current = activeScanId;

    if (qrIntervalRef.current !== null) {
      window.clearInterval(qrIntervalRef.current);
      qrIntervalRef.current = null;
    }

    const earnedPoints = selectedItem.points;
    setQrClaimed(true);

    setSessionStats((prev) => ({
      ...prev,
      totalPoints: prev.totalPoints + earnedPoints,
    }));

    setRecentLogs((prev) =>
      prev.map((ev) =>
        ev.id === activeScanId ? { ...ev, pointsAwarded: earnedPoints, qrClaimed: true } : ev
      )
    );
  };

  const handleKeypadPress = (digit: string) => {
    if (collectorUnlocked) return;
    // Allow immediate re-entry after a failed 4-digit PIN attempt without forcing "Xóa nhập lại"
    const base = pinInput.length >= 4 ? '' : pinInput;
    const next = base + digit;
    setPinInput(next);
    if (next.length === 4) {
      if (next === '3667') {
        setCollectorUnlocked(true);
        setPinFeedback('Mật mã hợp lệ. Các nắp ngăn đã mở khóa để nhân viên thu gom lấy túi rác.');
      } else {
        setPinFeedback('Sai mật mã (mẫu thử: 3667). Nhập lại 4 chữ số mới để thử lại.');
      }
    }
  };

  const handleEmptyAllBins = () => {
    setFillLevels({ organic: 0, recycle: 0, residual: 0 });
    setPinFeedback('Đã thu gom sạch 3 ngăn chứa và đặt lại mức đầy về 0%.');
  };

  const handleLockCollector = () => {
    setCollectorUnlocked(false);
    setPinInput('');
    setPinFeedback('Đã khóa nắp bảo trì. Nhập 3667 để mở lại khi thu gom.');
  };

  const accuracyRate =
    sessionStats.totalAttempts > 0
      ? Math.round((sessionStats.validAcceptedCount / sessionStats.totalAttempts) * 100)
      : 100;

  const activeTone = getSampleTone(selectedItem);
  const manualBinInfo = manualBin ? BIN_COMPARTMENTS.find((b) => b.id === manualBin) : undefined;
  const manualOpenBinInfo = manualOpenLid
    ? BIN_COMPARTMENTS.find((b) => b.id === manualOpenLid)
    : undefined;
  const jammedBinInfo = jammedLid ? BIN_COMPARTMENTS.find((b) => b.id === jammedLid) : undefined;
  const isManualResult =
    decisionSource === 'manual' && manualBinInfo !== undefined && !isScanning && activeCategory !== null;
  const guideBinInfo = BIN_COMPARTMENTS.find((b) => b.id === selectedItem.category);

  const readout: {
    pill: string;
    pillStyle: { backgroundColor: string; color: string };
    title: string;
    detail: string;
    confidenceLabel: string;
    barWidth: string;
    barColor: string;
    speaker: string;
    spokenText: string;
    note: string;
  } =
    aiHealth === 'diagnosing'
      ? {
          pill: `Đang tự kiểm tra (${repairStep}/3)`,
          pillStyle: { backgroundColor: 'var(--ui-pill-warn-bg)', color: 'var(--ui-pill-warn-ink)' },
          title: 'Khôi phục hệ thống Camera AI & Động cơ nắp',
          detail:
            REPAIR_STEPS.find((s) => s.step === repairStep)?.label ??
            'Đang kiểm tra trạng thái phần cứng...',
          confidenceLabel: `${Math.round((repairStep / 3) * 100)}%`,
          barWidth: `${Math.round((repairStep / 3) * 100)}%`,
          barColor: 'var(--warning)',
          speaker: 'Loa thông báo: “Hệ thống đang tự kiểm tra phần cứng và hiệu chuẩn các nắp ngăn.”',
          spokenText: 'Hệ thống đang tự kiểm tra phần cứng và hiệu chuẩn các nắp ngăn.',
          note: 'Quan sát mô hình 3D: đèn LED chuyển vàng và 3 nắp ngăn lần lượt kiểm tra đóng mở.',
        }
      : isScanning
        ? {
            pill: aiHealth === 'online' ? 'Đang phân tích ảnh...' : 'Chờ phản hồi Camera AI...',
            pillStyle: { backgroundColor: 'var(--ui-pill-info-bg)', color: 'var(--ui-pill-info-ink)' },
            title: `Đang quét: ${selectedItem.name}`,
            detail: 'Trích xuất đặc trưng hình dạng và đối chiếu danh mục tiếp nhận địa phương.',
            confidenceLabel: '---',
            barWidth: '35%',
            barColor: 'var(--accent)',
            speaker: 'Loa thông báo sẽ phát hướng dẫn ngay sau khi mắt đọc AI chốt kết quả.',
            spokenText: '',
            note: 'Đang đối chiếu danh mục tiếp nhận và ngưỡng an toàn đầu vào.',
          }
        : preSortPhase !== null && selectedItem.preSort
          ? {
              pill:
                preSortPhase === 'drain-liquid'
                  ? 'Đổ nước · Bước 1/2'
                  : 'Tách thức ăn · Bước 1/2',
              pillStyle: { backgroundColor: 'var(--ui-pill-warn-bg)', color: 'var(--ui-pill-warn-ink)' },
              title: selectedItem.preSort.step1Title,
              detail: selectedItem.preSort.step1Detail,
              confidenceLabel: `${selectedItem.confidence}%`,
              barWidth: '50%',
              barColor: 'var(--warning)',
              speaker: `Loa thông báo: “${selectedItem.preSort.step1Detail}”`,
              spokenText: selectedItem.preSort.step1Detail,
              note:
                preSortPhase === 'drain-liquid'
                  ? 'Bước 2 sẽ tự động mở Ngăn Rác còn lại (Xám) cho vỏ ly dính đường sữa & ống hút để bảo vệ mẻ nhựa sạch.'
                  : 'Bước 2 sẽ tự động đóng Ngăn Hữu cơ và chuyển vỏ hộp dính dầu mỡ sang Ngăn Rác còn lại.',
            }
          : awaitingManual
          ? {
              pill:
                faultType === 'servo-jam'
                  ? 'Kẹt động cơ nắp · Cần mở tay'
                  : aiHealth === 'online'
                    ? 'Ghi đè thủ công'
                    : 'AI lỗi · Chờ thủ công',
              pillStyle: { backgroundColor: 'var(--ui-pill-warn-bg)', color: 'var(--ui-pill-warn-ink)' },
              title: `Chọn ngăn cho: ${selectedItem.name}`,
              detail:
                faultType === 'servo-jam' && jammedBinInfo
                  ? `Động cơ nắp ngăn ${jammedBinInfo.name} bị kẹt. Bấm trực tiếp tay cầm nắp 3D hoặc nút bên dưới để mở thủ công.`
                  : aiHealth === 'online'
                    ? 'Đang ghi đè kết quả AI. Bấm tay cầm nắp 3D, nút trong khoang trái hoặc nút ngăn bên dưới.'
                    : 'Hệ thống AI đang lỗi. Bấm tay cầm nắp 3D, nút trong khoang bảo trì trái hoặc nút ngăn bên dưới.',
              confidenceLabel: 'Thủ công',
              barWidth: '0%',
              barColor: 'var(--warning)',
              speaker: 'Loa thông báo: “Hệ thống đang ở chế độ thủ công, vui lòng chọn đúng ngăn theo nhãn.”',
              spokenText: 'Hệ thống đang ở chế độ thủ công, vui lòng chọn đúng ngăn theo nhãn.',
              note: `Gợi ý theo nhãn hướng dẫn: ${selectedItem.binLabel}.`,
            }
          : isManualResult && manualBinInfo
            ? {
                pill: 'Phân loại thủ công',
                pillStyle: getTonePillStyle(manualBinInfo.id),
                title: selectedItem.name,
                detail: `Ngăn ${manualBinInfo.name} (mở bằng hệ thống dự phòng thủ công)`,
                confidenceLabel: 'Thủ công',
                barWidth: '100%',
                barColor: manualBinInfo.colorVar,
                speaker: `Loa thông báo: “Đã mở thủ công ngăn ${manualBinInfo.name}.”`,
                spokenText: `Đã mở thủ công ngăn ${manualBinInfo.name}.`,
                note: 'Không cấp mã QR tích điểm cho lượt phân loại thủ công.',
              }
            : manualOpenBinInfo
              ? {
                  pill: 'Đang mở nắp bằng tay',
                  pillStyle: getTonePillStyle(manualOpenBinInfo.id),
                  title: `Ngăn ${manualOpenBinInfo.name} đang mở thủ công`,
                  detail: 'Thùng đang hoạt động như thùng phân loại thường bằng tay cầm vật lý / nút dự phòng.',
                  confidenceLabel: 'Thủ công',
                  barWidth: '100%',
                  barColor: manualOpenBinInfo.colorVar,
                  speaker: `Loa thông báo: “Ngăn ${manualOpenBinInfo.name} đang mở thủ công.”`,
                  spokenText: `Ngăn ${manualOpenBinInfo.name} đang mở thủ công.`,
                  note: 'Bấm lại tay cầm nắp 3D hoặc nút ngăn để đóng nắp sau khi bỏ rác.',
                }
              : activeCategory === null
                ? {
                    pill:
                      aiHealth === 'online'
                        ? manualMode
                          ? 'Thủ công sẵn sàng'
                          : 'Sẵn sàng nhận diện'
                        : faultType === 'servo-jam'
                          ? 'Lỗi cơ khí · E-SRV'
                          : faultType === 'model-mismatch'
                            ? 'Lỗi mô hình · E-MOD'
                            : 'Lỗi Camera · E-CAM',
                    pillStyle:
                      aiHealth === 'online'
                        ? manualMode
                          ? { backgroundColor: 'var(--ui-pill-warn-bg)', color: 'var(--ui-pill-warn-ink)' }
                          : { backgroundColor: 'var(--ui-pill-info-bg)', color: 'var(--ui-pill-info-ink)' }
                        : { backgroundColor: 'var(--ui-pill-neg-bg)', color: 'var(--ui-pill-neg-ink)' },
                    title:
                      aiHealth === 'fault'
                        ? 'Hệ thống AI đang gặp sự cố — Chế độ thủ công đã sẵn sàng'
                        : 'Chọn một mẫu rác để bắt đầu',
                    detail:
                      aiHealth === 'fault'
                        ? 'Kéo tay cầm nắp 3D, bấm nút trong khoang bảo trì trái hoặc bấm RESET / SỬA CHỮA AI.'
                        : manualMode
                          ? 'Bạn có thể mở từng nắp trực tiếp bằng tay hoặc chọn mẫu rác để bỏ thủ công.'
                          : 'Camera AI đang ở trạng thái chờ vật thể tiếp theo.',
                    confidenceLabel: '---',
                    barWidth: '0%',
                    barColor: aiHealth === 'fault' ? 'var(--negative)' : 'var(--accent)',
                    speaker: 'Loa thông báo sẽ phát hướng dẫn ngay sau khi mắt đọc AI chốt kết quả.',
                    spokenText: '',
                    note: 'Đang đối chiếu danh mục tiếp nhận và ngưỡng an toàn đầu vào.',
                  }
                : {
                    pill:
                      activeTone === 'warning'
                        ? 'Chưa xác định · Tin cậy thấp'
                        : activeTone === 'negative'
                          ? 'Từ chối · Rác nguy hại'
                          : 'Đã xác định ngăn',
                    pillStyle: getTonePillStyle(activeTone),
                    title: selectedItem.name,
                    detail: selectedItem.binLabel,
                    confidenceLabel: `${selectedItem.confidence}%`,
                    barWidth: `${selectedItem.confidence}%`,
                    barColor: getToneAccentColor(activeTone),
                    speaker: `Loa thông báo: “${selectedItem.voiceGuidance}”`,
                    spokenText: selectedItem.voiceGuidance,
                    note: selectedItem.reminder,
                  };

  const canSpeak = !isScanning && readout.spokenText.length > 0;
  const handleSpeakGuidance = () => {
    if (!canSpeak) return;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(readout.spokenText);
      utterance.lang = 'vi-VN';
      utterance.rate = 1;
      window.speechSynthesis.speak(utterance);
    }
  };

  const manualControlsEnabled =
    mode === 'user' &&
    !isScanning &&
    aiHealth !== 'diagnosing' &&
    (manualMode || aiHealth === 'fault' || jammedLid !== null);

  return (
    <div data-ui className="p-4 sm:p-6 md:p-7 text-[var(--ink)]">
      {/* Header & KPI Row */}
      <div className="ui-head-band flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-5">
        <div>
          <h3 className="text-[1.25rem] md:text-[1.5rem] font-bold tracking-[-0.02em]">
            Mô phỏng Thùng Rác AI 3 ngăn
          </h3>
          <p className="text-[0.9375rem] text-[var(--muted)] mt-1">
            Chọn hoặc kéo mẫu rác vào trước Camera AI để nhận diện tự động, hoặc mở khoang bảo trì bên trái mô hình 3D để vận hành &amp; sửa chữa thủ công khi AI lỗi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 md:gap-8">
          <div>
            <p className="text-[0.8125rem] text-[var(--muted)]">Điểm tích lũy</p>
            <p className="text-[1.625rem] font-bold tabular text-[var(--accent-text)]">
              {sessionStats.totalPoints} điểm
            </p>
          </div>
          <div>
            <p className="text-[0.8125rem] text-[var(--muted)]">Lượt quét phiên</p>
            <p className="text-[1.625rem] font-bold tabular">{sessionStats.totalAttempts} lượt</p>
          </div>
          <div>
            <p className="text-[0.8125rem] text-[var(--muted)]">Hợp lệ vào ngăn</p>
            <p className="text-[1.625rem] font-bold tabular">{accuracyRate}%</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShow3D((prev) => !prev)}
              aria-pressed={show3D}
              className="ui-control px-3 py-1.5 text-[0.875rem] font-semibold bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-alt)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Box size={16} />
              <span>{show3D ? 'Ẩn mô hình 3D' : 'Hiện mô hình 3D'}</span>
            </button>

            <div className="ui-tab-bar flex items-center gap-1.5 p-1">
              <button
                type="button"
                onClick={() => handleSwitchMode('user')}
                className={`px-3 py-1.5 text-[0.875rem] font-semibold rounded-[4px] cursor-pointer transition-colors ${
                  mode === 'user'
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'bg-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                Người dùng bỏ rác
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode('collector')}
                className={`px-3 py-1.5 text-[0.875rem] font-semibold rounded-[4px] cursor-pointer transition-colors ${
                  mode === 'collector'
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'bg-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                Thu gom (Mật mã)
              </button>
            </div>
          </div>
        </div>
      </div>

      {show3D && (
        <div className="mt-5">
          <SmartBin3DStage
            mode={mode}
            selectedItem={selectedItem}
            isScanning={isScanning}
            preSortPhase={preSortPhase}
            preSortEvent={preSortEvent}
            activeCategory={activeCategory}
            qrCountdown={qrCountdown}
            qrClaimed={qrClaimed}
            scanId={scanId}
            dropEvent={dropEvent}
            fillLevels={fillLevels}
            collectorUnlocked={collectorUnlocked}
            aiHealth={aiHealth}
            faultType={faultType}
            repairStep={repairStep}
            manualMode={manualMode}
            awaitingManual={awaitingManual}
            decisionSource={decisionSource}
            manualBinName={manualBinInfo?.name ?? ''}
            manualOpenLid={manualOpenLid}
            jammedLid={jammedLid}
            rearBayOpen={rearBayOpen}
            onToggleRearBay={handleToggleRearBay}
            onTriggerSample={handleSelectSample}
            onManualLidAction={handleManualLidAction}
            onToggleManualMode={handleToggleManualMode}
            onRepairAi={handleRepairAi}
          />
        </div>
      )}

      {mode === 'user' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-5">
          {/* Column 1: Step 1 Sample Selector */}
          <div className="lg:col-span-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <p className="text-[0.9375rem] font-semibold">Bước chọn mẫu rác đưa vào mắt đọc</p>
              <span className="text-[0.8125rem] text-[var(--muted)] tabular">
                {WASTE_SAMPLES.length} mẫu thử
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
              {WASTE_SAMPLES.map((sample) => {
                const isSelected = selectedItem.id === sample.id;
                const sampleTone = getSampleTone(sample);
                const dotColor = getToneAccentColor(sampleTone);
                return (
                  <button
                    key={sample.id}
                    type="button"
                    disabled={aiHealth === 'diagnosing'}
                    onClick={() => handleSelectSample(sample)}
                    style={isSelected ? getToneSelectedStyle(sampleTone) : undefined}
                    className={`ui-control text-left px-3.5 py-2.5 cursor-pointer flex items-start justify-between gap-3 disabled:opacity-55 disabled:cursor-not-allowed ${
                      isSelected ? 'is-selected' : 'bg-[var(--paper)] hover:bg-[var(--surface-alt)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[0.9375rem] font-semibold text-[var(--ink)] truncate">
                        {sample.name}
                      </p>
                      <p className="text-[0.8125rem] text-[var(--muted)] truncate">
                        {sample.materialNote}
                      </p>
                    </div>
                    <span
                      className="mt-1.5 h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: dotColor }}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Column 2 & 3: AI Camera Analysis + OLED QR + 3-Bin Rig + Manual Repair & Override */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            {/* Step 2: Camera AI Recognition + OLED QR Screen */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-7 ui-panel p-4 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[0.875rem] font-semibold">
                    <Camera size={17} />
                    <span>Mắt đọc Thị giác máy tính</span>
                  </span>
                  <span
                    className="px-2.5 py-0.5 text-[0.8125rem] font-semibold rounded-[4px]"
                    style={readout.pillStyle}
                  >
                    {readout.pill}
                  </span>
                </div>

                <div>
                  <p className="text-[1.25rem] font-bold leading-snug">{readout.title}</p>
                  <p className="text-[0.9375rem] text-[var(--muted)] mt-1">{readout.detail}</p>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[0.8125rem] mb-1.5">
                    <span className="text-[var(--muted)]">
                      {aiHealth === 'diagnosing' ? 'Tiến độ tự kiểm tra' : 'Độ tin cậy mô hình'}
                    </span>
                    <span className="font-bold tabular">{readout.confidenceLabel}</span>
                  </div>
                  <div className="h-2.5 w-full bg-[var(--surface-alt)] rounded-[4px] overflow-hidden">
                    <div
                      className="h-full ui-fill-bar"
                      style={{ width: readout.barWidth, backgroundColor: readout.barColor }}
                    />
                  </div>
                </div>

                <div className="ui-surface p-3 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[0.875rem] font-medium text-[var(--body)]">{readout.speaker}</p>
                    <button
                      type="button"
                      disabled={!canSpeak}
                      onClick={handleSpeakGuidance}
                      className="ui-control px-2.5 py-1 text-[0.8125rem] font-semibold bg-[var(--bg)] text-[var(--ink)] shrink-0 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      aria-label="Phát giọng nói hướng dẫn"
                    >
                      <Volume2 size={15} />
                      <span>Nghe</span>
                    </button>
                  </div>
                  <p className="text-[0.8125rem] text-[var(--muted)]">{readout.note}</p>
                </div>
              </div>

              {/* OLED QR Screen */}
              <div className="md:col-span-5 bg-[var(--oled-bg)] text-[#f1f5f9] border border-[var(--oled-border)] rounded-[6px] p-4 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between text-[0.8125rem] text-[#cbd5e1]">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <QrCode size={15} />
                    <span>Màn hình LCD / QR</span>
                  </span>
                  <span
                    className={`tabular font-semibold ${
                      preSortPhase !== null ||
                      awaitingManual ||
                      isManualResult ||
                      manualOpenLid ||
                      aiHealth === 'diagnosing'
                        ? 'text-[#fbbf24]'
                        : !isScanning && activeCategory === 'reject'
                          ? activeTone === 'warning'
                            ? 'text-[#fbbf24]'
                            : 'text-[#f87171]'
                          : aiHealth === 'fault'
                            ? 'text-[#f87171]'
                            : ''
                    }`}
                  >
                    {aiHealth === 'diagnosing'
                      ? `Sửa chữa ${repairStep}/3`
                      : isScanning
                        ? 'Đang quét...'
                        : preSortPhase !== null
                          ? 'Bước 1/2'
                          : awaitingManual || isManualResult || manualOpenLid
                          ? 'Thủ công'
                          : activeCategory === null
                            ? aiHealth === 'fault'
                              ? 'Hệ thống lỗi'
                              : 'Chế độ chờ'
                            : activeCategory === 'reject'
                              ? activeTone === 'warning'
                                ? 'Cảnh báo'
                                : 'Nguy hại'
                              : qrClaimed
                                ? 'Đã nhận điểm'
                                : qrCountdown === 0
                                  ? 'Hết giờ QR'
                                  : `Còn ${qrCountdown}s`}
                  </span>
                </div>

                {aiHealth === 'diagnosing' ? (
                  <div className="flex flex-col items-center justify-center text-center py-4 gap-2">
                    <Wrench size={34} className="text-[#fbbf24]" />
                    <p className="text-[1rem] font-bold">Đang tự kiểm tra &amp; sửa chữa</p>
                    <p className="text-[0.8125rem] text-[#cbd6df]">
                      {REPAIR_STEPS.find((s) => s.step === repairStep)?.label}
                    </p>
                  </div>
                ) : isScanning ? (
                  <div className="flex flex-col items-center justify-center text-center py-4 gap-2">
                    <QrCode size={34} className="text-[#93c5fd]" />
                    <p className="text-[1rem] font-bold">Đang nhận diện vật thể...</p>
                    <p className="text-[0.8125rem] text-[#cbd6df]">
                      Tạm khóa phát mã QR cho tới khi phân loại hoàn tất.
                    </p>
                  </div>
                ) : preSortPhase !== null ? (
                  <div className="flex flex-col items-center justify-center text-center py-4 gap-2">
                    <AlertTriangle size={34} className="text-[#fbbf24]" />
                    <p className="text-[1rem] font-bold">
                      {preSortPhase === 'drain-liquid'
                        ? 'Bước 1/2: Đổ sạch nước thừa'
                        : 'Bước 1/2: Đổ thức ăn thừa (Hữu cơ)'}
                    </p>
                    <p className="text-[0.8125rem] text-[#cbd6df]">
                      {preSortPhase === 'drain-liquid'
                        ? 'Đang đổ nước tại khay trái trước khi mở Ngăn Rác còn lại cho ly dính sữa & ống hút.'
                        : 'Đang mở tạm Ngăn Hữu cơ trước khi chuyển vỏ hộp bẩn sang Rác còn lại.'}
                    </p>
                  </div>
                ) : awaitingManual ? (
                  <div className="flex flex-col items-center justify-center text-center py-4 gap-2">
                    <Hand size={34} className="text-[#fbbf24]" />
                    <p className="text-[1rem] font-bold">Chế độ mở nắp thủ công</p>
                    <p className="text-[0.8125rem] text-[#cbd6df]">
                      Bấm tay cầm nắp trên mô hình 3D hoặc nút màu bên dưới. Không cấp mã QR khi mở thủ công.
                    </p>
                  </div>
                ) : isManualResult && manualBinInfo ? (
                  <div className="flex flex-col items-center justify-center text-center py-4 gap-2">
                    <Hand size={34} className="text-[#fbbf24]" />
                    <p className="text-[1rem] font-bold">Đã mở ngăn {manualBinInfo.name}</p>
                    <p className="text-[0.8125rem] text-[#cbd6df]">
                      Lượt phân loại thủ công: không cấp mã QR tích điểm.
                    </p>
                  </div>
                ) : manualOpenBinInfo ? (
                  <div className="flex flex-col items-center justify-center text-center py-4 gap-2">
                    <Hand size={34} className="text-[#fbbf24]" />
                    <p className="text-[1rem] font-bold">Đang mở tay ngăn {manualOpenBinInfo.name}</p>
                    <p className="text-[0.8125rem] text-[#cbd6df]">
                      Bấm lại tay cầm nắp 3D hoặc nút đóng để đóng nắp ngăn.
                    </p>
                  </div>
                ) : activeCategory === null && aiHealth === 'fault' ? (
                  <div className="flex flex-col items-center justify-center text-center py-4 gap-2">
                    <AlertTriangle size={34} className="text-[#f87171]" />
                    <p className="text-[1rem] font-bold">
                      {faultType === 'servo-jam'
                        ? 'Động cơ mở nắp bị kẹt'
                        : faultType === 'model-mismatch'
                          ? 'Mô hình AI không ổn định'
                          : 'Camera AI mất tín hiệu'}
                    </p>
                    <p className="text-[0.8125rem] text-[#cbd6df]">
                      Khoang bảo trì 3D đã mở — dùng tay cầm nắp hoặc nút dự phòng bên dưới.
                    </p>
                  </div>
                ) : activeCategory === null ? (
                  <div className="flex flex-col items-center justify-center text-center py-4 gap-2">
                    <QrCode size={34} className="text-[#9fb1c2]" />
                    <p className="text-[1rem] font-bold">Chờ mẫu rác tiếp theo</p>
                    <p className="text-[0.8125rem] text-[#cbd6df]">
                      Chọn hoặc kéo một mẫu rác lên Camera AI để kích hoạt nhận diện và cấp mã QR.
                    </p>
                  </div>
                ) : activeCategory === 'reject' ? (
                  activeTone === 'warning' ? (
                    <div className="flex flex-col items-center justify-center text-center py-4 gap-2">
                      <AlertTriangle size={36} className="text-[#fbbf24]" />
                      <p className="text-[1rem] font-bold">Chưa xác định vật thể</p>
                      <p className="text-[0.8125rem] text-[#cbd6df]">
                        Độ tin cậy thấp ({selectedItem.confidence}%) — không cấp mã QR. Vui lòng mở túi bỏ từng món nhỏ.
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center py-4 gap-2">
                      <ShieldAlert size={36} className="text-[#f87171]" />
                      <p className="text-[1rem] font-bold">Không mở nắp tự động</p>
                      <p className="text-[0.8125rem] text-[#cbd6df]">
                        Không cấp mã QR cho vật thể nguy hại điện tử hoặc sắc nhọn.
                      </p>
                    </div>
                  )
                ) : qrClaimed ? (
                  <div className="flex flex-col items-center justify-center text-center py-4 gap-2">
                    <CheckCircle2 size={36} className="text-[#4ade80]" />
                    <p className="text-[1rem] font-bold text-[#86efac]">
                      Đã cộng +{selectedItem.points} điểm · Mã QR đã tự hủy
                    </p>
                    <p className="text-[0.8125rem] text-[#cbd6df]">
                      Single-use Token (lượt {scanId}) đã vô hiệu hóa ngay lập tức sau khi quét để chống gian lận.
                    </p>
                  </div>
                ) : qrCountdown === 0 ? (
                  <div className="flex flex-col items-center justify-center text-center py-4 gap-2">
                    <QrCode size={34} className="text-[#94a3b8]" />
                    <p className="text-[1rem] font-bold text-[#e2e8f0]">Hết thời gian 30s · Mã QR đã hủy</p>
                    <p className="text-[0.8125rem] text-[#cbd6df]">
                      Mã thưởng dùng một lần đã hết hiệu lực. Chọn mẫu rác khác để tiếp tục mô phỏng.
                    </p>
                  </div>
                ) : (
                  <div className="flex items-center gap-3.5">
                    <div className="shrink-0">
                      <DeterministicQrSvg seed={scanId} />
                    </div>
                    <div className="flex flex-col gap-1.5 min-w-0">
                      <p className="text-[0.9375rem] font-bold leading-tight">
                        QUÉT MÃ NHẬN THƯỞNG ({QR_WINDOW_SEC}s)
                      </p>
                      <p className="text-[0.8125rem] text-[#cbd6df] tabular">
                        Thưởng +{selectedItem.points} điểm · Lượt {scanId}
                      </p>
                      <button
                        type="button"
                        onClick={handleClaimQr}
                        className="mt-1 px-3 py-2 text-[0.8125rem] font-semibold rounded-[4px] border transition-colors bg-[#1c65ad] hover:bg-[#175592] border-[#60a5fa]/40 text-white cursor-pointer"
                      >
                        Quét nhận điểm (tự hủy QR)
                      </button>
                    </div>
                  </div>
                )}

                <p className="text-[0.75rem] text-[#9fb1c2] tabular">
                  {aiHealth === 'diagnosing'
                    ? `Tiến trình khôi phục: Bước ${repairStep}/3`
                    : isScanning
                      ? `Đang phân tích: ${selectedItem.name}`
                      : preSortPhase !== null
                        ? preSortPhase === 'drain-liquid'
                          ? 'Tiền xử lý: Đổ sạch nước thừa ở khay trái'
                          : 'Tiền xử lý: Đổ thức ăn thừa vào Ngăn Hữu cơ'
                        : awaitingManual
                        ? `Đang giữ vật thể: ${selectedItem.name}`
                        : isManualResult && manualBinInfo
                          ? `Ngăn kích hoạt: ${manualBinInfo.name} (thủ công)`
                          : manualOpenBinInfo
                            ? `Đang mở tay: Ngăn ${manualOpenBinInfo.name}`
                            : activeCategory === null
                              ? 'Trạng thái: Đang chờ lượt quét mới'
                              : `Ngăn đang kích hoạt: ${selectedItem.binLabel}`}
                </p>
              </div>
            </div>

            {/* Step 3: 3-Compartment Visual Bin Hardware Rig */}
            <div className="ui-panel p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[0.9375rem] font-semibold">
                  Trạng thái đóng/mở 3 ngăn &amp; Mức đầy cảm biến
                </p>
                <span className="text-[0.8125rem] text-[var(--muted)]">
                  Cơ cấu nắp tự động kết nối IoT
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {BIN_COMPARTMENTS.map((bin) => {
                  const isJammed = jammedLid === bin.id;
                  const isPreSortOrganicOpen = preSortPhase === 'dump-food' && bin.id === 'organic';
                  const isOpen =
                    !isScanning &&
                    !isJammed &&
                    (activeCategory === bin.id ||
                      manualOpenLid === bin.id ||
                      isPreSortOrganicOpen);
                  const level = fillLevels[bin.id];
                  return (
                    <div
                      key={bin.id}
                      className="ui-surface p-3 flex flex-col gap-2.5 transition-colors duration-200"
                      style={
                        isJammed
                          ? {
                              borderColor: 'var(--negative)',
                              outline: '3px solid var(--ui-pill-neg-bg)',
                            }
                          : isOpen
                            ? {
                                borderColor: bin.colorVar,
                                outline: `3px solid ${bin.softVar}`,
                              }
                            : undefined
                      }
                    >
                      <BinLidFlap
                        isOpen={isOpen}
                        isJammed={isJammed}
                        colorVar={bin.colorVar}
                        softVar={bin.softVar}
                      />

                      <div className="flex flex-wrap items-center justify-between gap-1.5 min-h-[26px]">
                        <span className="inline-flex items-center gap-1.5 text-[0.8125rem] font-bold text-[var(--ink)]">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: bin.colorVar }}
                            aria-hidden="true"
                          />
                          <span>{bin.name}</span>
                        </span>
                        <span
                          className="px-2 py-0.5 rounded-[4px] text-[0.6875rem] font-bold tracking-[0.02em] whitespace-nowrap shrink-0"
                          style={
                            isJammed
                              ? { backgroundColor: 'var(--ui-pill-neg-bg)', color: 'var(--ui-pill-neg-ink)' }
                              : isOpen
                                ? { backgroundColor: bin.colorVar, color: bin.inkVar }
                                : { backgroundColor: 'var(--surface)', color: 'var(--muted)' }
                          }
                        >
                          {isJammed
                            ? 'KẸT NẮP'
                            : isPreSortOrganicOpen
                              ? 'ĐỔ THỨC ĂN'
                              : isOpen
                                ? 'MỞ NẮP'
                                : 'ĐANG ĐÓNG'}
                        </span>
                      </div>

                      <div className="ui-gauge-well relative h-24 overflow-hidden flex items-end">
                        <div
                          className="ui-fill-bar w-full"
                          style={{
                            height: `${level}%`,
                            backgroundColor: bin.softVar,
                          }}
                        />
                        <div className="absolute inset-0 p-2.5 flex flex-col justify-between">
                          <span className="text-[0.8125rem] font-semibold text-[var(--ink)]">
                            {bin.subtitle}
                          </span>
                          <span className="text-[1.125rem] font-bold tabular text-[var(--ink)]">
                            {level}% đầy
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Step 4: Manual Repair & Override Fallback System (synchronized with 3D model) */}
            <div
              className="ui-panel p-4 flex flex-col gap-3"
              style={
                aiHealth === 'fault'
                  ? { borderColor: 'var(--negative)', outline: '3px solid var(--ui-pill-neg-bg)' }
                  : manualMode || aiHealth === 'diagnosing'
                    ? { borderColor: 'var(--warning)', outline: '3px solid var(--ui-pill-warn-bg)' }
                    : undefined
              }
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-[0.9375rem] font-semibold">
                  <Wrench size={17} />
                  <span>Hệ thống Sửa chữa &amp; Ghi đè thủ công 3D</span>
                </span>
                <span
                  className="px-2.5 py-0.5 text-[0.8125rem] font-semibold rounded-[4px]"
                  style={
                    aiHealth === 'online'
                      ? { backgroundColor: 'var(--bin-organic-soft)', color: 'var(--bin-organic-deep)' }
                      : aiHealth === 'diagnosing'
                        ? { backgroundColor: 'var(--ui-pill-warn-bg)', color: 'var(--ui-pill-warn-ink)' }
                        : { backgroundColor: 'var(--ui-pill-neg-bg)', color: 'var(--ui-pill-neg-ink)' }
                  }
                  aria-live="polite"
                >
                  {aiHealth === 'online'
                    ? manualMode
                      ? 'AI Hoạt động · Khoang thủ công mở'
                      : 'Hệ thống AI: Hoạt động'
                    : aiHealth === 'diagnosing'
                      ? `Đang sửa chữa (${repairStep}/3)`
                      : `Sự cố: ${FAULT_OPTIONS.find((f) => f.type === faultType)?.label ?? 'AI lỗi'}`}
                </span>
              </div>

              <p className="text-[0.875rem] text-[var(--body)]" aria-live="polite">
                {overrideNotice}
              </p>

              {/* Fault simulation & hardware repair controls */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleManualMode}
                  disabled={aiHealth === 'diagnosing'}
                  aria-pressed={manualMode}
                  className={`ui-control px-3 py-1.5 text-[0.8125rem] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    manualMode
                      ? 'bg-[var(--ink)] text-[var(--paper)]'
                      : 'bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--surface-alt)]'
                  }`}
                >
                  <Hand size={15} />
                  <span>{manualMode ? 'Đóng khoang thủ công' : 'Mở khoang thủ công 3D'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleRearBay}
                  aria-pressed={rearBayOpen}
                  className={`ui-control px-3 py-1.5 text-[0.8125rem] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                    rearBayOpen
                      ? 'bg-[var(--ink)] text-[var(--paper)]'
                      : 'bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--surface-alt)]'
                  }`}
                >
                  <Cpu size={15} />
                  <span>{rearBayOpen ? 'Đóng khoang mạch sau' : 'Mở khoang mạch sau'}</span>
                </button>

                {FAULT_OPTIONS.map((opt) => {
                  const isActiveFault = aiHealth === 'fault' && faultType === opt.type;
                  return (
                    <button
                      key={opt.type}
                      type="button"
                      onClick={() => handleSimulateAiFault(opt.type)}
                      disabled={aiHealth === 'diagnosing' || isActiveFault}
                      title={opt.description}
                      className={`ui-control px-2.5 py-1.5 text-[0.8125rem] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed ${
                        isActiveFault
                          ? 'bg-[var(--ui-pill-neg-bg)] text-[var(--ui-pill-neg-ink)] border-[var(--negative)]'
                          : 'bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--surface-alt)] disabled:opacity-50'
                      }`}
                    >
                      <Zap size={14} />
                      <span>Giả lập: {opt.label}</span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={handleRepairAi}
                  disabled={aiHealth === 'diagnosing'}
                  className={`ui-control px-3 py-1.5 text-[0.8125rem] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                    aiHealth === 'fault'
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] border-[var(--accent)]'
                      : 'bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--surface-alt)]'
                  }`}
                >
                  <Wrench size={15} />
                  <span>
                    {aiHealth === 'diagnosing'
                      ? `Đang khắc phục (${repairStep}/3)...`
                      : 'Khắc phục & Sửa chữa AI'}
                  </span>
                </button>
              </div>

              {/* 3-step live hardware diagnostic progress bar during repair */}
              {aiHealth === 'diagnosing' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {REPAIR_STEPS.map((s) => {
                    const done = repairStep > s.step;
                    const active = repairStep === s.step;
                    return (
                      <div
                        key={s.step}
                        className="ui-surface px-3 py-2 text-[0.8125rem] flex items-center gap-2"
                        style={
                          done
                            ? {
                                backgroundColor: 'var(--ui-pill-pos-bg)',
                                color: 'var(--ui-pill-pos-ink)',
                                borderColor: 'var(--positive)',
                              }
                            : active
                              ? {
                                  backgroundColor: 'var(--ui-pill-warn-bg)',
                                  color: 'var(--ui-pill-warn-ink)',
                                  borderColor: 'var(--warning)',
                                }
                              : undefined
                        }
                      >
                        <span className="font-bold tabular">{s.step}.</span>
                        <span className="font-semibold">{s.label}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Direct manual lid override controls (work both for held samples AND direct manual open/close) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {BIN_COMPARTMENTS.map((bin) => {
                  const isGuide = awaitingManual && guideBinInfo?.id === bin.id;
                  const isOpenManually =
                    !awaitingManual && (manualOpenLid === bin.id || (decisionSource === 'manual' && activeCategory === bin.id));
                  const isJammed = jammedLid === bin.id;
                  return (
                    <button
                      key={bin.id}
                      type="button"
                      disabled={!manualControlsEnabled}
                      onClick={() => handleManualLidAction(bin.id)}
                      className="ui-control px-3 py-2.5 text-left text-[0.875rem] font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 flex items-center justify-between gap-2"
                      style={
                        manualControlsEnabled
                          ? { backgroundColor: bin.colorVar, color: bin.inkVar, borderColor: bin.colorVar }
                          : undefined
                      }
                    >
                      <span>
                        {awaitingManual
                          ? `Bỏ vào ${bin.name}`
                          : isOpenManually
                            ? `Đóng ngăn ${bin.name}`
                            : isJammed
                              ? `Kéo tay ngăn ${bin.name}`
                              : `Mở tay ${bin.name}`}
                      </span>
                      {isGuide ? (
                        <span className="text-[0.6875rem] font-bold px-1.5 py-0.5 rounded-[3px] bg-black/25">
                          Theo nhãn
                        </span>
                      ) : isJammed ? (
                        <span className="text-[0.6875rem] font-bold px-1.5 py-0.5 rounded-[3px] bg-black/30">
                          Đang kẹt
                        </span>
                      ) : isOpenManually ? (
                        <span className="text-[0.6875rem] font-bold px-1.5 py-0.5 rounded-[3px] bg-black/25">
                          Đang mở
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[0.8125rem] text-[var(--muted)]">
                <span>
                  {manualControlsEnabled
                    ? awaitingManual
                      ? 'Mẹo 3D: Có thể bấm trực tiếp tay cầm nắp màu trên thùng 3D hoặc nút màu trong khoang bảo trì bên trái.'
                      : 'Có thể bấm trực tiếp tay cầm nắp 3D để đóng/mở từng ngăn, hoặc chọn mẫu rác để bỏ thủ công.'
                    : 'Khi AI gặp sự cố, khoang bảo trì bên trái mô hình 3D tự động bật mở để điều khiển tay và khởi động lại phần cứng.'}
                </span>
                {(manualOpenLid || (decisionSource === 'manual' && activeCategory)) && (
                  <button
                    type="button"
                    onClick={handleCloseAllManualLids}
                    className="text-[var(--accent-text)] font-semibold hover:underline cursor-pointer shrink-0"
                  >
                    Đóng tất cả nắp
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Collector Keypad Mode */
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 mt-5">
          <div className="md:col-span-5 ui-panel p-5 flex flex-col justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-2 text-[0.9375rem] font-semibold">
                <KeyRound size={17} />
                <span>Bàn phím mật mã nhân viên thu gom</span>
              </span>
              <p className="text-[0.875rem] text-[var(--muted)] mt-1">{pinFeedback}</p>
            </div>

            <div className="bg-[var(--oled-bg)] text-[#f1f5f9] border border-[var(--oled-border)] rounded-[6px] p-4 flex items-center justify-between">
              <span className="text-[0.875rem] text-[#cbd5e1]">Mật mã nhập:</span>
              <span className="text-[1.5rem] font-bold tracking-[0.3em] tabular">
                {pinInput.padEnd(4, '•')}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleKeypadPress(digit)}
                  className="ui-control bg-[var(--paper)] text-[var(--ink)] py-3 text-[1.125rem] font-bold tabular cursor-pointer hover:bg-[var(--surface-alt)]"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setPinInput('');
                  setPinFeedback('Đã xóa bộ đệm. Mật mã thử nghiệm là 3667.');
                }}
                className="ui-control col-span-2 bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-alt)] py-3 text-[0.9375rem] font-semibold cursor-pointer"
              >
                Xóa nhập lại
              </button>
            </div>
          </div>

          <div className="md:col-span-7 ui-panel p-5 flex flex-col justify-between gap-4">
            <div>
              <h4 className="text-[1.125rem] font-bold">
                Trạng thái khoang thu gom &amp; An toàn phần cứng
              </h4>
              <p className="text-[0.875rem] text-[var(--muted)] mt-1">
                Nhân viên thu gom nhập mật mã để mở khóa toàn bộ 3 khoang chứa, lấy túi rác đã phân loại theo đúng luồng xử lý riêng biệt.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-1 xl:grid-cols-3 gap-3">
              {BIN_COMPARTMENTS.map((bin) => {
                const level = fillLevels[bin.id];
                return (
                  <div
                    key={bin.id}
                    className="ui-surface p-3.5 flex flex-col gap-2.5 transition-colors duration-200"
                    style={
                      collectorUnlocked
                        ? {
                            borderColor: bin.colorVar,
                            outline: `3px solid ${bin.softVar}`,
                          }
                        : undefined
                    }
                  >
                    <BinLidFlap
                      isOpen={collectorUnlocked}
                      colorVar={bin.colorVar}
                      softVar={bin.softVar}
                    />

                    <div className="flex flex-wrap items-center justify-between gap-1.5 min-h-[26px]">
                      <span className="inline-flex items-center gap-1.5 text-[0.875rem] font-bold text-[var(--ink)]">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: bin.colorVar }}
                          aria-hidden="true"
                        />
                        <span>{bin.name}</span>
                      </span>
                      <span
                        className="px-2 py-0.5 rounded-[4px] text-[0.6875rem] font-bold tracking-[0.02em] whitespace-nowrap shrink-0"
                        style={
                          collectorUnlocked
                            ? { backgroundColor: bin.colorVar, color: bin.inkVar }
                            : { backgroundColor: 'var(--surface)', color: 'var(--muted)' }
                        }
                      >
                        {collectorUnlocked ? 'MỞ KHÓA' : 'ĐANG KHÓA'}
                      </span>
                    </div>

                    <div>
                      <p className="text-[1.5rem] font-bold tabular text-[var(--ink)]">{level}%</p>
                      <p className="text-[0.8125rem] text-[var(--muted)] mt-0.5">
                        {collectorUnlocked ? 'Khóa cơ đang mở' : 'Đang khóa bảo vệ'}
                      </p>
                    </div>

                    <div className="h-2 w-full bg-[var(--surface)] rounded-[4px] overflow-hidden">
                      <div
                        className="h-full ui-fill-bar"
                        style={{
                          width: `${level}%`,
                          backgroundColor: bin.colorVar,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={!collectorUnlocked}
                onClick={handleEmptyAllBins}
                className="ui-control px-4 py-2.5 bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] text-[0.9375rem] font-semibold cursor-pointer disabled:bg-[var(--surface)] disabled:text-[var(--muted)] disabled:border-[var(--ui-border)] disabled:cursor-not-allowed inline-flex items-center gap-2"
              >
                <CheckCircle2 size={17} />
                <span>Xác nhận thu gom &amp; Đặt lại 0%</span>
              </button>
              <button
                type="button"
                onClick={handleLockCollector}
                className="ui-control px-4 py-2.5 bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--surface-alt)] text-[0.9375rem] font-semibold cursor-pointer inline-flex items-center gap-2"
              >
                <RotateCcw size={17} />
                <span>Khóa lại nắp thùng</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Session Event Log */}
      <div className="ui-foot-band mt-5 pt-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <p className="text-[0.875rem] font-semibold">
            Nhật ký nhận diện &amp; điểm thưởng gần nhất
          </p>
          <span className="text-[0.8125rem] text-[var(--muted)] tabular">
            Hiển thị {recentLogs.length} / {sessionStats.totalAttempts} lượt trong phiên
          </span>
        </div>

        <div className="md:hidden flex flex-col gap-2.5">
          {recentLogs.map((ev) => (
            <div key={ev.id} className="ui-surface p-3 flex flex-col gap-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <span className="text-[0.875rem] font-semibold text-[var(--ink)]">
                  {ev.itemName}
                </span>
                <span
                  className="px-2 py-0.5 rounded-[4px] text-[0.75rem] font-semibold shrink-0"
                  style={getTonePillStyle(ev.tone)}
                >
                  {ev.binLabel}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.8125rem] text-[var(--muted)] tabular">
                <span>{ev.source === 'manual' ? 'Thủ công' : `Tin cậy ${ev.confidence}%`}</span>
                <span aria-hidden="true">·</span>
                <span className={ev.pointsAwarded > 0 ? 'font-semibold text-[var(--accent-text)]' : ''}>
                  {ev.pointsAwarded > 0
                    ? `+${ev.pointsAwarded} điểm QR`
                    : ev.source === 'manual'
                      ? 'Không cấp QR'
                      : 'Chưa cộng QR'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{ev.timestamp}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="hidden md:block w-full overflow-x-auto">
          <table className="knm-table w-full min-w-[560px] text-left border-collapse text-[0.875rem]">
            <thead>
              <tr className="text-[var(--muted)]">
                <th className="py-2 pr-4 font-semibold">Mẫu rác</th>
                <th className="py-2 px-4 font-semibold">Phân loại</th>
                <th className="py-2 px-4 font-semibold text-right whitespace-nowrap">Độ tin cậy</th>
                <th className="py-2 px-4 font-semibold text-right whitespace-nowrap">Điểm QR</th>
                <th className="py-2 pl-4 font-semibold text-right whitespace-nowrap">Thời gian</th>
              </tr>
            </thead>
            <tbody>
              {recentLogs.map((ev) => (
                <tr key={ev.id}>
                  <td className="py-2.5 pr-4 font-medium">{ev.itemName}</td>
                  <td className="py-2.5 px-4 text-[var(--muted)]">{ev.binLabel}</td>
                  <td className="py-2.5 px-4 text-right tabular whitespace-nowrap">
                    {ev.source === 'manual' ? 'Thủ công' : `${ev.confidence}%`}
                  </td>
                  <td className="py-2.5 px-4 text-right tabular font-semibold whitespace-nowrap">
                    {ev.pointsAwarded > 0 ? `+${ev.pointsAwarded}` : '-'}
                  </td>
                  <td className="py-2.5 pl-4 text-right tabular text-[var(--muted)] whitespace-nowrap">
                    {ev.timestamp}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
