import { useEffect, useMemo, useState } from 'react';
import {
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

interface ScanEvent {
  id: string;
  itemName: string;
  binLabel: string;
  category: BinCategory;
  confidence: number;
  pointsAwarded: number;
  qrClaimed: boolean;
  timestamp: string;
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
  const [selectedItem, setSelectedItem] = useState<WasteSampleItem>(WASTE_SAMPLES[0]);
  const [isScanning, setIsScanning] = useState(false);
  const [activeCategory, setActiveCategory] = useState<BinCategory>('recycle');
  const [qrCountdown, setQrCountdown] = useState(10);
  const [qrClaimed, setQrClaimed] = useState(false);
  const [scanId, setScanId] = useState('3667-INIT');

  const [fillLevels, setFillLevels] = useState({
    organic: 24,
    recycle: 38,
    residual: 19,
  });
  const [totalPoints, setTotalPoints] = useState(20);
  const [history, setHistory] = useState<ScanEvent[]>([
    {
      id: '3667-102',
      itemName: 'Chai nhựa PET rỗng',
      binLabel: 'Ngăn Tái chế',
      category: 'recycle',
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
      confidence: 94.8,
      pointsAwarded: 10,
      qrClaimed: true,
      timestamp: 'Khởi tạo mẫu',
    },
  ]);

  // Collector PIN pad state (passcode 3667)
  const [pinInput, setPinInput] = useState('');
  const [collectorUnlocked, setCollectorUnlocked] = useState(false);
  const [pinFeedback, setPinFeedback] = useState('Nhập mật mã nhóm (3667) để mở nắp bảo trì.');

  useEffect(() => {
    if (isScanning || activeCategory === 'reject' || qrClaimed || qrCountdown <= 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setQrCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isScanning, activeCategory, qrClaimed, qrCountdown]);

  const handleSelectSample = (item: WasteSampleItem) => {
    setMode('user');
    setSelectedItem(item);
    setIsScanning(true);
    setQrClaimed(false);

    const nextId = `3667-${Math.floor(100 + Math.random() * 899)}`;
    setScanId(nextId);

    window.setTimeout(() => {
      setIsScanning(false);
      setActiveCategory(item.category);
      setQrCountdown(item.category === 'reject' ? 0 : 10);

      if (item.category !== 'reject') {
        const targetBin = item.category;
        setFillLevels((prev) => ({
          ...prev,
          [targetBin]: Math.min(100, prev[targetBin] + item.fillIncrement),
        }));
      }

      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

      setHistory((prev) => [
        {
          id: nextId,
          itemName: item.name,
          binLabel: item.binLabel,
          category: item.category,
          confidence: item.confidence,
          pointsAwarded: 0,
          qrClaimed: false,
          timestamp: timeStr,
        },
        ...prev.slice(0, 6),
      ]);
    }, 450);
  };

  const handleClaimQr = () => {
    if (selectedItem.category === 'reject' || qrClaimed || qrCountdown === 0) return;
    setQrClaimed(true);
    setTotalPoints((prev) => prev + selectedItem.points);
    setHistory((prev) =>
      prev.map((ev, index) =>
        index === 0 ? { ...ev, pointsAwarded: selectedItem.points, qrClaimed: true } : ev
      )
    );
  };

  const handleSpeakGuidance = () => {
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

  const validDropsCount = history.filter((item) => item.category !== 'reject').length;
  const accuracyRate =
    history.length > 0 ? Math.round((validDropsCount / history.length) * 100) : 100;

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
            <p className="text-[1.625rem] font-bold tabular text-[var(--accent)]">
              {totalPoints} điểm
            </p>
          </div>
          <div>
            <p className="text-[0.8125rem] text-[var(--muted)]">Lượt quét phiên</p>
            <p className="text-[1.625rem] font-bold tabular">{history.length} lượt</p>
          </div>
          <div>
            <p className="text-[0.8125rem] text-[var(--muted)]">Hợp lệ vào ngăn</p>
            <p className="text-[1.625rem] font-bold tabular">{accuracyRate}%</p>
          </div>

          <div className="ui-tab-bar flex items-center gap-1.5 p-1">
            <button
              type="button"
              onClick={() => setMode('user')}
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
              onClick={() => setMode('collector')}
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
                const dotColor =
                  sample.category === 'organic'
                    ? 'var(--bin-organic)'
                    : sample.category === 'recycle'
                      ? 'var(--bin-recycle)'
                      : sample.category === 'residual'
                        ? 'var(--bin-residual)'
                        : 'var(--negative)';
                return (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleSelectSample(sample)}
                    className={`ui-control text-left px-3.5 py-2.5 cursor-pointer flex items-start justify-between gap-3 ${
                      isSelected ? 'is-selected' : 'bg-[var(--paper)] hover:bg-[var(--bg)]'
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
                    style={{
                      backgroundColor: isScanning
                        ? 'var(--ui-pill-info-bg)'
                        : activeCategory === 'reject'
                          ? 'var(--ui-pill-neg-bg)'
                          : 'var(--ui-pill-pos-bg)',
                      color: isScanning
                        ? 'var(--ui-pill-info-ink)'
                        : activeCategory === 'reject'
                          ? 'var(--ui-pill-neg-ink)'
                          : 'var(--ui-pill-pos-ink)',
                    }}
                  >
                    {isScanning
                      ? 'Đang phân tích ảnh...'
                      : activeCategory === 'reject'
                        ? 'Từ chối mở ngăn'
                        : 'Đã xác định ngăn'}
                  </span>
                </div>

                <div>
                  <p className="text-[1.25rem] font-bold leading-snug">
                    {isScanning ? 'Đang quét vật thể trước camera...' : selectedItem.name}
                  </p>
                  <p className="text-[0.9375rem] text-[var(--muted)] mt-1">
                    {isScanning
                      ? 'Trích xuất đặc trưng hình dạng và đối chiếu danh mục tiếp nhận địa phương.'
                      : selectedItem.binLabel}
                  </p>
                </div>

                {/* Confidence bar */}
                <div>
                  <div className="flex items-center justify-between text-[0.8125rem] mb-1.5">
                    <span className="text-[var(--muted)]">Độ tin cậy mô hình</span>
                    <span className="font-bold tabular">
                      {isScanning ? '---' : `${selectedItem.confidence}%`}
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-[var(--surface-alt)] rounded-[4px] overflow-hidden">
                    <div
                      className="h-full ui-fill-bar"
                      style={{
                        width: isScanning ? '35%' : `${selectedItem.confidence}%`,
                        backgroundColor:
                          activeCategory === 'reject'
                            ? 'var(--negative)'
                            : activeCategory === 'recycle'
                              ? 'var(--bin-recycle)'
                              : activeCategory === 'residual'
                                ? 'var(--bin-residual)'
                                : 'var(--bin-organic)',
                      }}
                    />
                  </div>
                </div>

                {/* Speaker & Rule note */}
                <div className="ui-surface p-3 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[0.875rem] font-medium text-[var(--ink)]">
                      Loa thông báo: “{selectedItem.voiceGuidance}”
                    </p>
                    <button
                      type="button"
                      onClick={handleSpeakGuidance}
                      className="ui-control px-2.5 py-1 text-[0.8125rem] font-semibold bg-[var(--bg)] shrink-0 inline-flex items-center gap-1 cursor-pointer"
                      aria-label="Phát giọng nói hướng dẫn"
                    >
                      <Volume2 size={15} />
                      <span>Nghe</span>
                    </button>
                  </div>
                  <p className="text-[0.8125rem] text-[var(--muted)]">{selectedItem.reminder}</p>
                </div>
              </div>

              {/* OLED QR Screen (matches Product.jpg top panel) */}
              <div className="md:col-span-5 bg-[#121d28] text-white rounded-[6px] p-4 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between text-[0.8125rem] text-[#b4c4d4]">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <QrCode size={15} />
                    <span>Màn hình OLED</span>
                  </span>
                  <span className="tabular font-semibold">
                    {activeCategory === 'reject'
                      ? 'Cảnh báo'
                      : qrClaimed
                        ? 'Đã nhận điểm'
                        : `Còn ${qrCountdown}s`}
                  </span>
                </div>

                {activeCategory === 'reject' ? (
                  <div className="flex flex-col items-center justify-center text-center py-4 gap-2">
                    <ShieldAlert size={36} className="text-[#f87171]" />
                    <p className="text-[1rem] font-bold">Không mở nắp tự động</p>
                    <p className="text-[0.8125rem] text-[#cbd6df]">
                      Không cấp mã QR cho vật thể nguy hại hoặc túi kín chưa phân loại.
                    </p>
                  </div>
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
                        disabled={isScanning || qrClaimed || qrCountdown === 0}
                        onClick={handleClaimQr}
                        className="mt-1 px-3 py-2 text-[0.8125rem] font-semibold rounded-[4px] cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        style={{
                          backgroundColor: qrClaimed ? '#147b43' : '#1f88e5',
                          color: '#ffffff',
                        }}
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
                  Ngăn đang kích hoạt: {selectedItem.binLabel}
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
                    <div key={bin.id} className="ui-surface p-3 flex flex-col gap-2.5">
                      {/* Animated Lid */}
                      <div
                        className={`ui-bin-lid h-6 w-full rounded-[4px] flex items-center justify-between px-2.5 text-[0.75rem] font-bold ${
                          isOpen ? 'is-open' : ''
                        }`}
                        style={{
                          backgroundColor: bin.colorVar,
                          color: bin.inkVar,
                        }}
                      >
                        <span>{bin.name}</span>
                        <span>{isOpen ? 'MỞ NẮP' : 'Đóng'}</span>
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

            <div className="bg-[#121d28] text-white rounded-[6px] p-4 flex items-center justify-between">
              <span className="text-[0.875rem] text-[#b4c4d4]">Mật mã nhập:</span>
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
                  className="ui-control bg-[var(--paper)] py-3 text-[1.125rem] font-bold tabular cursor-pointer hover:bg-[var(--surface)]"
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
                className="ui-control col-span-2 bg-[var(--surface)] py-3 text-[0.9375rem] font-semibold cursor-pointer"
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

            <div className="grid grid-cols-3 gap-3">
              {BIN_COMPARTMENTS.map((bin) => (
                <div key={bin.id} className="ui-surface p-3.5">
                  <p className="text-[0.875rem] font-semibold">{bin.name}</p>
                  <p className="text-[1.5rem] font-bold tabular mt-1">
                    {fillLevels[bin.id]}%
                  </p>
                  <p className="text-[0.8125rem] text-[var(--muted)] mt-1">
                    {collectorUnlocked ? 'Khóa cơ đang mở' : 'Đang khóa bảo vệ'}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={!collectorUnlocked}
                onClick={handleEmptyAllBins}
                className="ui-control px-4 py-2.5 bg-[var(--accent)] text-white text-[0.9375rem] font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-2"
              >
                <CheckCircle2 size={17} />
                <span>Xác nhận thu gom & Đặt lại 0%</span>
              </button>
              <button
                type="button"
                onClick={handleLockCollector}
                className="ui-control px-4 py-2.5 bg-[var(--paper)] text-[var(--ink)] text-[0.9375rem] font-semibold cursor-pointer inline-flex items-center gap-2"
              >
                <RotateCcw size={17} />
                <span>Khóa lại nắp thùng</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Session Event Table (aligned numbers, clean table lines) */}
      <div className="ui-foot-band mt-5 pt-4 overflow-x-auto">
        <p className="text-[0.875rem] font-semibold mb-2">
          Nhật ký nhận diện & điểm thưởng gần nhất
        </p>
        <table className="knm-table w-full text-left border-collapse text-[0.875rem]">
          <thead>
            <tr className="text-[var(--muted)]">
              <th className="py-2 pr-4 font-semibold">Mẫu rác</th>
              <th className="py-2 px-4 font-semibold">Phân loại AI</th>
              <th className="py-2 px-4 font-semibold text-right">Độ tin cậy</th>
              <th className="py-2 px-4 font-semibold text-right">Điểm QR</th>
              <th className="py-2 pl-4 font-semibold text-right">Thời gian</th>
            </tr>
          </thead>
          <tbody>
            {history.map((ev) => (
              <tr key={ev.id}>
                <td className="py-2.5 pr-4 font-medium">{ev.itemName}</td>
                <td className="py-2.5 px-4 text-[var(--muted)]">{ev.binLabel}</td>
                <td className="py-2.5 px-4 text-right tabular">{ev.confidence}%</td>
                <td className="py-2.5 px-4 text-right tabular font-semibold">
                  {ev.pointsAwarded > 0 ? `+${ev.pointsAwarded}` : '-'}
                </td>
                <td className="py-2.5 pl-4 text-right tabular text-[var(--muted)]">
                  {ev.timestamp}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
