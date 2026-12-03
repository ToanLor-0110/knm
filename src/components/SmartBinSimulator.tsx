import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Box,
  Camera,
  CheckCircle2,
  KeyRound,
  QrCode,
  RotateCcw,
  ShieldAlert,
  Volume2,
} from 'lucide-react';
import {
  BIN_COMPARTMENTS,
  BinCategory,
  WASTE_SAMPLES,
  WasteSampleItem,
} from '../data/projectData';
import { SmartBin3DStage } from './SmartBin3DStage';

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
  colorVar,
  softVar,
}: {
  isOpen: boolean;
  colorVar: string;
  softVar: string;
}) {
  return (
    <div className="flex flex-col gap-1" aria-hidden="true">
      <div className="h-3.5 flex items-end">
        <div
          className={`ui-bin-lid h-2 w-full rounded-[3px] ${
            isOpen ? 'is-open' : ''
          }`}
          style={{ backgroundColor: colorVar }}
        />
      </div>
      <div
        className="h-[3px] w-full rounded-[2px] transition-colors duration-200"
        style={{
          backgroundColor: isOpen ? softVar : 'var(--surface-alt)',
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
  const [scanSeqKey, setScanSeqKey] = useState(0);
  const [selectedItem, setSelectedItem] = useState<WasteSampleItem>(WASTE_SAMPLES[0]);
  const [isScanning, setIsScanning] = useState(false);
  const [activeCategory, setActiveCategory] = useState<BinCategory | null>('recycle');
  const [qrCountdown, setQrCountdown] = useState(10);
  const [qrClaimed, setQrClaimed] = useState(false);
  const [scanId, setScanId] = useState('3667-INIT');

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

  // Timer & stale-callback guards across AI analysis and 10s QR countdown
  const scanTimeoutRef = useRef<number | null>(null);
  const qrIntervalRef = useRef<number | null>(null);
  const runIdRef = useRef(0);
  const scanSeqRef = useRef(102);
  const claimedScanIdRef = useRef<string | null>(null);

  const clearAllTimers = useCallback(() => {
    if (scanTimeoutRef.current !== null) {
      window.clearTimeout(scanTimeoutRef.current);
      scanTimeoutRef.current = null;
    }
    if (qrIntervalRef.current !== null) {
      window.clearInterval(qrIntervalRef.current);
      qrIntervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearAllTimers();
      runIdRef.current += 1;
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [clearAllTimers]);

  const hasCountdownRemaining = qrCountdown > 0;

  useEffect(() => {
    if (qrIntervalRef.current !== null) {
      window.clearInterval(qrIntervalRef.current);
      qrIntervalRef.current = null;
    }

    if (
      mode !== 'user' ||
      isScanning ||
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
  }, [mode, isScanning, activeCategory, qrClaimed, hasCountdownRemaining]);

  const handleSelectSample = (item: WasteSampleItem) => {
    clearAllTimers();
    const currentRunId = ++runIdRef.current;

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    scanSeqRef.current += 1;
    const nextId = `3667-${scanSeqRef.current}`;

    setMode('user');
    setSelectedItem(item);
    setIsScanning(true);
    setActiveCategory(null);
    setQrClaimed(false);
    setQrCountdown(0);
    setScanId(nextId);
    setScanSeqKey((prev) => prev + 1);
    claimedScanIdRef.current = null;

    scanTimeoutRef.current = window.setTimeout(() => {
      if (runIdRef.current !== currentRunId) return;
      scanTimeoutRef.current = null;

      const isAccepted = item.category !== 'reject';
      setIsScanning(false);
      setActiveCategory(item.category);
      setQrCountdown(isAccepted ? 10 : 0);

      if (isAccepted) {
        const targetBin = item.category as 'organic' | 'recycle' | 'residual';
        setFillLevels((prev) => ({
          ...prev,
          [targetBin]: Math.min(100, prev[targetBin] + item.fillIncrement),
        }));
      }

      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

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
            timestamp: timeStr,
          },
          ...prev,
        ].slice(0, MAX_RECENT_LOGS)
      );

      setSessionStats((prev) => ({
        ...prev,
        totalAttempts: prev.totalAttempts + 1,
        validAcceptedCount: prev.validAcceptedCount + (isAccepted ? 1 : 0),
      }));
    }, 450);
  };

  const handleSwitchMode = (nextMode: 'user' | 'collector') => {
    if (nextMode === mode) return;
    clearAllTimers();
    runIdRef.current += 1;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    if (nextMode === 'collector') {
      setIsScanning(false);
      setActiveCategory(null);
      setQrClaimed(false);
      setQrCountdown(0);
      claimedScanIdRef.current = null;
    }

    setMode(nextMode);
  };

  const handleClaimQr = () => {
    if (
      isScanning ||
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
        ev.id === activeScanId
          ? { ...ev, pointsAwarded: earnedPoints, qrClaimed: true }
          : ev
      )
    );
  };

  const handleSpeakGuidance = () => {
    if (isScanning || activeCategory === null) return;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(selectedItem.voiceGuidance);
      utterance.lang = 'vi-VN';
      utterance.rate = 1;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleKeypadPress = (digit: string) => {
    if (collectorUnlocked) return;
    if (pinInput.length >= 4) return;
    const next = pinInput + digit;
    setPinInput(next);
    if (next.length === 4) {
      if (next === '3667') {
        setCollectorUnlocked(true);
        setPinFeedback('Mật mã hợp lệ. Các nắp ngăn đã mở khóa để nhân viên thu gom lấy túi rác.');
      } else {
        setPinFeedback('Sai mật mã (mẫu thử: 3667). Vui lòng thử lại.');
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

  return (
    <div data-ui className="p-4 sm:p-6 md:p-7 text-[var(--ink)]">
      {/* Header & KPI Row (App Screen rules: type KPIs, no icon boxes) */}
      <div className="ui-head-band flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-5">
        <div>
          <h3 className="text-[1.25rem] md:text-[1.5rem] font-bold tracking-[-0.02em]">
            Mô phỏng Thùng Rác AI 3 ngăn
          </h3>
          <p className="text-[0.9375rem] text-[var(--muted)] mt-1">
            Chọn một mẫu rác bên dưới để xem Camera AI nhận diện, nắp ngăn tương ứng tự mở và quét QR tích điểm trong 10 giây.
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
            activeCategory={activeCategory}
            qrCountdown={qrCountdown}
            qrClaimed={qrClaimed}
            scanId={scanId}
            scanSeqKey={scanSeqKey}
            fillLevels={fillLevels}
            collectorUnlocked={collectorUnlocked}
            onTriggerSample={handleSelectSample}
          />
        </div>
      )}

      {mode === 'user' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-5">
          {/* Column 1: Step 1 Sample Selector */}
          <div className="lg:col-span-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <p className="text-[0.9375rem] font-semibold">
                Bước chọn mẫu rác đưa vào mắt đọc
              </p>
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
                    onClick={() => handleSelectSample(sample)}
                    style={isSelected ? getToneSelectedStyle(sampleTone) : undefined}
                    className={`ui-control text-left px-3.5 py-2.5 cursor-pointer flex items-start justify-between gap-3 ${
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

          {/* Column 2 & 3: AI Camera Analysis + 3-Bin Hardware Rig + QR OLED */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            {/* Step 2: Camera AI Recognition + OLED QR Screen */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              {/* Camera Vision Readout */}
              <div className="md:col-span-7 ui-panel p-4 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[0.875rem] font-semibold">
                    <Camera size={17} />
                    <span>Mắt đọc Thị giác máy tính</span>
                  </span>
                  <span
                    className="px-2.5 py-0.5 text-[0.8125rem] font-semibold rounded-[4px]"
                    style={
                      isScanning || activeCategory === null
                        ? {
                            backgroundColor: 'var(--ui-pill-info-bg)',
                            color: 'var(--ui-pill-info-ink)',
                          }
                        : getTonePillStyle(activeTone)
                    }
                  >
                    {isScanning
                      ? 'Đang phân tích ảnh...'
                      : activeCategory === null
                        ? 'Sẵn sàng nhận diện'
                        : activeTone === 'warning'
                          ? 'Chưa xác định · Tin cậy thấp'
                          : activeTone === 'negative'
                            ? 'Từ chối · Rác nguy hại'
                            : 'Đã xác định ngăn'}
                  </span>
                </div>

                <div>
                  <p className="text-[1.25rem] font-bold leading-snug">
                    {isScanning
                      ? `Đang quét: ${selectedItem.name}`
                      : activeCategory === null
                        ? 'Chọn một mẫu rác để bắt đầu'
                        : selectedItem.name}
                  </p>
                  <p className="text-[0.9375rem] text-[var(--muted)] mt-1">
                    {isScanning
                      ? 'Trích xuất đặc trưng hình dạng và đối chiếu danh mục tiếp nhận địa phương.'
                      : activeCategory === null
                        ? 'Camera AI đang ở trạng thái chờ vật thể tiếp theo.'
                        : selectedItem.binLabel}
                  </p>
                </div>

                {/* Confidence bar */}
                <div>
                  <div className="flex items-center justify-between text-[0.8125rem] mb-1.5">
                    <span className="text-[var(--muted)]">Độ tin cậy mô hình</span>
                    <span className="font-bold tabular">
                      {isScanning || activeCategory === null
                        ? '---'
                        : `${selectedItem.confidence}%`}
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-[var(--surface-alt)] rounded-[4px] overflow-hidden">
                    <div
                      className="h-full ui-fill-bar"
                      style={{
                        width: isScanning
                          ? '35%'
                          : activeCategory === null
                            ? '0%'
                            : `${selectedItem.confidence}%`,
                        backgroundColor:
                          isScanning || activeCategory === null
                            ? 'var(--accent)'
                            : getToneAccentColor(activeTone),
                      }}
                    />
                  </div>
                </div>

                {/* Speaker & Rule note */}
                <div className="ui-surface p-3 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[0.875rem] font-medium text-[var(--body)]">
                      {isScanning || activeCategory === null
                        ? 'Loa thông báo sẽ phát hướng dẫn ngay sau khi mắt đọc AI chốt kết quả.'
                        : `Loa thông báo: “${selectedItem.voiceGuidance}”`}
                    </p>
                    <button
                      type="button"
                      disabled={isScanning || activeCategory === null}
                      onClick={handleSpeakGuidance}
                      className="ui-control px-2.5 py-1 text-[0.8125rem] font-semibold bg-[var(--bg)] text-[var(--ink)] shrink-0 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      aria-label="Phát giọng nói hướng dẫn"
                    >
                      <Volume2 size={15} />
                      <span>Nghe</span>
                    </button>
                  </div>
                  <p className="text-[0.8125rem] text-[var(--muted)]">
                    {isScanning || activeCategory === null
                      ? 'Đang đối chiếu danh mục tiếp nhận và ngưỡng an toàn đầu vào.'
                      : selectedItem.reminder}
                  </p>
                </div>
              </div>

              {/* OLED QR Screen (matches Product.jpg top panel) */}
              <div className="md:col-span-5 bg-[var(--oled-bg)] text-[#f1f5f9] border border-[var(--oled-border)] rounded-[6px] p-4 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between text-[0.8125rem] text-[#cbd5e1]">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <QrCode size={15} />
                    <span>Màn hình OLED</span>
                  </span>
                  <span
                    className={`tabular font-semibold ${
                      !isScanning && activeCategory === 'reject'
                        ? activeTone === 'warning'
                          ? 'text-[#fbbf24]'
                          : 'text-[#f87171]'
                        : ''
                    }`}
                  >
                    {isScanning
                      ? 'Đang quét...'
                      : activeCategory === null
                        ? 'Chế độ chờ'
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

                {isScanning ? (
                  <div className="flex flex-col items-center justify-center text-center py-4 gap-2">
                    <QrCode size={34} className="text-[#93c5fd]" />
                    <p className="text-[1rem] font-bold">Đang nhận diện vật thể...</p>
                    <p className="text-[0.8125rem] text-[#cbd6df]">
                      Tạm khóa phát mã QR cho tới khi phân loại hoàn tất.
                    </p>
                  </div>
                ) : activeCategory === null ? (
                  <div className="flex flex-col items-center justify-center text-center py-4 gap-2">
                    <QrCode size={34} className="text-[#9fb1c2]" />
                    <p className="text-[1rem] font-bold">Chờ mẫu rác tiếp theo</p>
                    <p className="text-[0.8125rem] text-[#cbd6df]">
                      Chọn một mẫu rác để kích hoạt mắt đọc AI và cấp mã QR.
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
                ) : (
                  <div className="flex items-center gap-3.5">
                    <div className="shrink-0">
                      <DeterministicQrSvg seed={scanId} />
                    </div>
                    <div className="flex flex-col gap-1.5 min-w-0">
                      <p className="text-[0.9375rem] font-bold leading-tight">
                        QUÉT MÃ NHẬN THƯỞNG
                      </p>
                      <p className="text-[0.8125rem] text-[#cbd6df] tabular">
                        Thưởng +{selectedItem.points} điểm · Lượt {scanId}
                      </p>
                      <button
                        type="button"
                        disabled={qrClaimed || qrCountdown === 0}
                        onClick={handleClaimQr}
                        className={`mt-1 px-3 py-2 text-[0.8125rem] font-semibold rounded-[4px] border transition-colors ${
                          qrClaimed
                            ? 'bg-[#147b43] border-[#22a05b]/60 text-white cursor-default'
                            : qrCountdown === 0
                              ? 'bg-slate-700/80 border-slate-500/70 text-slate-200 cursor-not-allowed'
                              : 'bg-[#1c65ad] hover:bg-[#175592] border-[#60a5fa]/40 text-white cursor-pointer'
                        }`}
                      >
                        {qrClaimed
                          ? 'Đã cộng điểm'
                          : qrCountdown === 0
                            ? 'Hết thời gian 10s'
                            : 'Quét nhận điểm'}
                      </button>
                    </div>
                  </div>
                )}

                <p className="text-[0.75rem] text-[#9fb1c2] tabular">
                  {isScanning
                    ? `Đang phân tích: ${selectedItem.name}`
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
                  Trạng thái đóng/mở 3 ngăn & Mức đầy cảm biến
                </p>
                <span className="text-[0.8125rem] text-[var(--muted)]">
                  Cơ cấu nắp tự động kết nối IoT
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {BIN_COMPARTMENTS.map((bin) => {
                  const isOpen = !isScanning && activeCategory === bin.id;
                  const level = fillLevels[bin.id];
                  return (
                    <div
                      key={bin.id}
                      className="ui-surface p-3 flex flex-col gap-2.5 transition-colors duration-200"
                      style={
                        isOpen
                          ? {
                              borderColor: bin.colorVar,
                              outline: `3px solid ${bin.softVar}`,
                            }
                          : undefined
                      }
                    >
                      {/* Fixed-height Visual Lid Flap Slot (separated from text, zero CLS) */}
                      <BinLidFlap
                        isOpen={isOpen}
                        colorVar={bin.colorVar}
                        softVar={bin.softVar}
                      />

                      {/* Flat Status Header & Badge (never scaled or rotated) */}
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
                            isOpen
                              ? { backgroundColor: bin.colorVar, color: bin.inkVar }
                              : { backgroundColor: 'var(--surface)', color: 'var(--muted)' }
                          }
                        >
                          {isOpen ? 'MỞ NẮP' : 'ĐANG ĐÓNG'}
                        </span>
                      </div>

                      {/* Bin Body & Fill Level Gauge */}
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
          </div>
        </div>
      ) : (
        /* Collector Keypad Mode (from Chi_tiet_Thuc_trang_Rac_thai_AI.docx §2.2) */
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 mt-5">
          <div className="md:col-span-5 ui-panel p-5 flex flex-col justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-2 text-[0.9375rem] font-semibold">
                <KeyRound size={17} />
                <span>Bàn phím mật mã nhân viên thu gom</span>
              </span>
              <p className="text-[0.875rem] text-[var(--muted)] mt-1">
                {pinFeedback}
              </p>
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
                Trạng thái khoang thu gom & An toàn phần cứng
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
                    {/* Visual Lid Flap Slot for Collector Maintenance */}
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
                      <p className="text-[1.5rem] font-bold tabular text-[var(--ink)]">
                        {level}%
                      </p>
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
                <span>Xác nhận thu gom & Đặt lại 0%</span>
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

      {/* Session Event Log: vertical cards on mobile, 5-col scrollable table on md+ */}
      <div className="ui-foot-band mt-5 pt-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <p className="text-[0.875rem] font-semibold">
            Nhật ký nhận diện & điểm thưởng gần nhất
          </p>
          <span className="text-[0.8125rem] text-[var(--muted)] tabular">
            Hiển thị {recentLogs.length} / {sessionStats.totalAttempts} lượt trong phiên
          </span>
        </div>

        {/* Mobile (< 768px): compact 2-row cards */}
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
                <span>Tin cậy {ev.confidence}%</span>
                <span aria-hidden="true">·</span>
                <span className={ev.pointsAwarded > 0 ? 'font-semibold text-[var(--accent-text)]' : ''}>
                  {ev.pointsAwarded > 0 ? `+${ev.pointsAwarded} điểm QR` : 'Chưa cộng QR'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{ev.timestamp}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop (md+): 5-column aligned table inside scrollable container */}
        <div className="hidden md:block w-full overflow-x-auto">
          <table className="knm-table w-full min-w-[560px] text-left border-collapse text-[0.875rem]">
            <thead>
              <tr className="text-[var(--muted)]">
                <th className="py-2 pr-4 font-semibold">Mẫu rác</th>
                <th className="py-2 px-4 font-semibold">Phân loại AI</th>
                <th className="py-2 px-4 font-semibold text-right whitespace-nowrap">
                  Độ tin cậy
                </th>
                <th className="py-2 px-4 font-semibold text-right whitespace-nowrap">
                  Điểm QR
                </th>
                <th className="py-2 pl-4 font-semibold text-right whitespace-nowrap">
                  Thời gian
                </th>
              </tr>
            </thead>
            <tbody>
              {recentLogs.map((ev) => (
                <tr key={ev.id}>
                  <td className="py-2.5 pr-4 font-medium">{ev.itemName}</td>
                  <td className="py-2.5 px-4 text-[var(--muted)]">{ev.binLabel}</td>
                  <td className="py-2.5 px-4 text-right tabular whitespace-nowrap">
                    {ev.confidence}%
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
