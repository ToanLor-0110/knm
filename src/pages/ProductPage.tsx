import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Download, ExternalLink, FileText, FolderKanban, PlaySquare } from 'lucide-react';
import {
  BIN_COMPARTMENTS,
  MODEL_GALLERY,
  REFERENCE_SOURCES,
  SITE_CONFIG,
  toYouTubeEmbedUrl,
} from '../data/projectData';
import { SmartBinSimulator } from '../components/SmartBinSimulator';
import { ConceptRenderBadge } from '../components/ConceptRenderBadge';
import { useReveal } from '../hooks/useReveal';

const TECH_STACK = [
  {
    layer: 'Thị giác máy tính',
    tech: 'Python + PyTorch / TensorFlow',
    role: 'Huấn luyện mô hình nhận diện 6–10 nhóm rác phổ biến tại trường học; từ chối tự đoán khi độ tin cậy thấp.',
  },
  {
    layer: 'Điều khiển phần cứng',
    tech: 'Vi điều khiển ESP32 · C / C++',
    role: 'Đọc cảm biến mức đầy, điều khiển động cơ mở nắp ngăn tương ứng, phát âm thanh loa và giao tiếp bàn phím mật mã.',
  },
  {
    layer: 'Giao tiếp & Dự phòng',
    tech: 'UART / USB + Khóa cơ dự phòng',
    role: 'Chạy xử lý tại chỗ không lệ thuộc hoàn toàn Internet; nếu AI lỗi, thùng vẫn dùng được như thùng thường có nhãn.',
  },
  {
    layer: 'Khuyến khích hành vi',
    tech: 'Màn hình OLED QR 30s + NFC/IoT',
    role: 'Hiển thị mã QR thưởng ngay sau khi phân loại đúng và đồng bộ thống kê mức đầy từng ngăn lên hệ thống.',
  },
];

export function ProductPage() {
  useReveal('product');
  const [activeAngleIdx, setActiveAngleIdx] = useState(0);
  const activeAngle = MODEL_GALLERY[activeAngleIdx];

  return (
    <main>
      {/* Product Hero Split */}
      <section className="page-wrap pt-2 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2">
          <div className="lg:col-span-7 bg-[var(--surface)] p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
            <div>
              <h1 className="t-display lines text-[var(--ink)]">
                <span className="line">
                  <span data-line style={{ ['--i' as string]: 0 }}>
                    Thùng rác AI
                  </span>
                </span>
                <span className="line">
                  <span data-line style={{ ['--i' as string]: 1 }}>
                    ba ngăn tự động
                  </span>
                </span>
              </h1>

              <p
                className="t-lead text-[var(--body)] mt-5"
                data-load
                style={{ ['--d' as string]: '45ms' }}
              >
                Thiết bị giáo dục phân loại rác tại nguồn bằng thị giác máy tính: nhận diện từng món rác nhỏ, tự động mở đúng ngăn và tặng điểm qua mã QR.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3" data-load style={{ ['--d' as string]: '70ms' }}>
              <Link to="/san-pham#mo-phong" className="btn-primary">
                <span>Chạy bộ mô phỏng 3 bước</span>
                <ArrowRight size={17} />
              </Link>
              <a
                href={SITE_CONFIG.reportPdfUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary"
              >
                <span>Đọc Cuốn báo cáo cuối kỳ PDF</span>
              </a>
            </div>
          </div>

          <figure className="shutter m-0 lg:col-span-5 bg-[var(--panel-dark)] flex flex-col">
            <div className="relative flex-1 overflow-clip min-h-[280px] bg-[#e5e7e9] flex items-center justify-center">
              <img
                src={SITE_CONFIG.productPhotoUrl}
                alt={SITE_CONFIG.productPhotoCaption}
                width={1408}
                height={1056}
                fetchPriority="high"
                className="w-full h-full object-contain object-center"
              />
              <ConceptRenderBadge visible={SITE_CONFIG.isConceptProductPhoto} />
            </div>
            <figcaption className="bg-[var(--panel-dark)] text-[var(--panel-dark-ink)] px-5 py-3.5 t-small">
              {SITE_CONFIG.productPhotoCaption}
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Interactive Simulator Section */}
      <section id="mo-phong" className="page-wrap py-10 md:py-16" data-reveal>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <h2 className="t-head text-[var(--ink)]">
            Thử nghiệm quy trình phân loại AI
          </h2>
          <p className="t-body text-[var(--muted)]">
            Kiểm tra cách thiết bị xử lý từ chai nhựa sạch, vỏ chuối cho đến các ca ngoại lệ như pin AA cũ hoặc túi rác đen kín.
          </p>
        </div>

        <SmartBinSimulator />
      </section>

      {/* 3-Compartment Design Philosophy */}
      <section className="page-wrap py-12 md:py-20" data-reveal>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8 items-end">
          <h2 className="t-head lg:col-span-6 text-[var(--ink)]">
            Phân định ba luồng rác
          </h2>
          <p className="t-body lg:col-span-6 text-[var(--body)]">
            Trong tài liệu nghiên cứu thực địa, nhóm nhận ra nhựa có thể bị nhầm với nhóm tái chế chung. Phiên bản nguyên mẫu chốt cấu trúc 3 ngăn khớp với luồng thu gom thực tế tại địa phương.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          {BIN_COMPARTMENTS.map((bin, idx) => (
            <div
              key={bin.id}
              data-reveal-tile
              style={{
                backgroundColor: bin.colorVar,
                color: bin.inkVar,
                ['--rd' as string]: `${idx * 45}ms`,
              }}
              className="p-6 md:p-8 flex flex-col justify-between min-h-[260px]"
            >
              <div>
                <h3 className="t-lead font-bold">{bin.name}</h3>
                <p className="t-body opacity-95 mt-1">{bin.subtitle}</p>
              </div>
              <div className="mt-6 flex flex-col gap-3">
                <p className="t-body">{bin.examples}</p>
                <p className="t-body opacity-95 bg-black/15 p-4">{bin.aiRule}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Technical Stack & Field Usage Image */}
      <section className="page-wrap py-12 md:py-20" data-reveal>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2">
          <div className="lg:col-span-7 flex flex-col gap-2">
            <div className="bg-[var(--surface)] p-6 sm:p-8">
              <h2 className="t-head text-[var(--ink)]">Kiến trúc kỹ thuật</h2>
              <p className="t-body text-[var(--body)] mt-3">
                Thay vì chạy mô hình ngôn ngữ nặng nề hay tự chế cơ cấu kẹt cơ khí phức tạp, hệ thống dùng Computer Vision gọn nhẹ kết hợp vi điều khiển để tăng độ bền và dễ bảo trì.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1">
              {TECH_STACK.map((item) => (
                <div key={item.layer} className="bg-[var(--paper)] p-6 flex flex-col justify-between">
                  <div>
                    <h3 className="t-lead font-bold text-[var(--ink)]">{item.tech}</h3>
                    <p className="t-body font-semibold text-[var(--accent-text)] mt-1">{item.layer}</p>
                  </div>
                  <p className="t-body text-[var(--body)] mt-4">{item.role}</p>
                </div>
              ))}
            </div>
          </div>

          <figure className="m-0 lg:col-span-5 overflow-clip bg-[var(--surface)] flex flex-col">
            <div className="relative flex-1 overflow-clip min-h-[280px] bg-[#e5e7e9] flex items-center justify-center">
              <img
                src={activeAngle.src}
                alt={activeAngle.caption}
                width={1408}
                height={1056}
                loading="lazy"
                className="w-full h-full object-contain object-center"
              />
              <ConceptRenderBadge
                visible={SITE_CONFIG.isConceptUsagePhoto}
                label="Concept Render · 4 góc cải tiến"
              />
            </div>
            <div className="bg-[var(--paper)] border-t border-[var(--ui-border)] px-4 py-2.5 flex flex-wrap gap-1.5">
              {MODEL_GALLERY.map((angle, idx) => {
                const isSelected = idx === activeAngleIdx;
                return (
                  <button
                    key={angle.id}
                    type="button"
                    onClick={() => setActiveAngleIdx(idx)}
                    aria-pressed={isSelected}
                    className={`px-2.5 py-1 text-[0.75rem] font-semibold rounded-[4px] border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)]'
                        : 'bg-[var(--surface)] text-[var(--body)] border-[var(--ui-border)] hover:border-[var(--accent)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {angle.label}
                  </button>
                );
              })}
            </div>
            <figcaption className="bg-[var(--panel-dark)] text-[var(--panel-dark-ink)] px-5 py-3.5 t-small">
              {activeAngle.caption}
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Poster & Video Slot + References */}
      <section className="page-wrap py-12 md:py-20" data-reveal>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2">
          <figure className="m-0 lg:col-span-5 bg-[var(--surface)] p-5 flex flex-col items-center justify-center">
            <img
              src={SITE_CONFIG.posterUrl}
              alt="Poster dự án Thùng Rác AI Phân Loại Thông Minh của Nhóm 06 với mô hình cải tiến 3 cụm"
              width={864}
              height={1152}
              loading="lazy"
              className="w-full max-w-[440px] h-auto object-contain"
            />
            <figcaption className="t-small text-[var(--muted)] mt-4">
              Poster chính thức giới thiệu cấu tạo 3 cụm cải tiến và nguyên lý 3 bước sản phẩm
            </figcaption>
          </figure>

          <div className="lg:col-span-7 flex flex-col gap-2">
            {/* Video Slot */}
            <div className="bg-[var(--panel-dark)] text-[var(--panel-dark-ink)] p-6 sm:p-8 flex flex-col justify-between min-h-[280px]">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-[1.75rem] font-bold">Video giới thiệu sản phẩm</h2>
                <PlaySquare size={26} />
              </div>

              {SITE_CONFIG.youtubeEmbedUrl ? (
                <div className="mt-4 aspect-video w-full overflow-clip bg-black">
                  <iframe
                    src={toYouTubeEmbedUrl(SITE_CONFIG.youtubeEmbedUrl)}
                    title="Video giới thiệu Thùng Rác AI Nhóm 06"
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="mt-6 bg-[var(--panel-dark-soft)] p-6 flex flex-col gap-3">
                  <p className="text-[1.125rem] font-semibold">
                    Video giới thiệu sản phẩm (tối đa 5 phút) — Sẵn sàng gắn link YouTube
                  </p>
                  <p className="t-small text-[var(--panel-dark-muted)]">
                    Điền đường dẫn YouTube vào trường <code>youtubeEmbedUrl</code> trong{' '}
                    <code>src/data/projectData.ts</code> để phát trực tiếp trình phát video tại khung này.
                  </p>
                  <div className="pt-2">
                    <Link to="/hoat-dong" className="btn-primary">
                      Xem lộ trình thực hiện dự án
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* References */}
            <div className="bg-[var(--paper)] p-6 sm:p-8 flex-1">
              <h3 className="text-[1.375rem] font-bold text-[var(--ink)] mb-4">
                Nguồn tư liệu tham khảo thực trạng
              </h3>
              <ul className="list-none m-0 p-0 flex flex-col gap-3">
                {REFERENCE_SOURCES.map((ref) => (
                  <li key={ref.url} className="bg-[var(--bg)] p-3.5">
                    <a
                      href={ref.url}
                      target="_blank"
                      rel="noreferrer"
                      className="t-small font-semibold text-[var(--ink)] hover:text-[var(--accent-text)] inline-flex items-center gap-2 no-underline"
                    >
                      <span>{ref.title}</span>
                      <ExternalLink size={14} className="shrink-0" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Shared Google Drive Deliverables & Final Report Section */}
      <section id="kho-tai-lieu" className="page-wrap pb-16 md:pb-24" data-reveal>
        <div className="bg-[var(--paper)] border border-[var(--ui-border)] p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div className="inline-flex items-center gap-2 text-[var(--accent-text)] t-small font-semibold">
              <FolderKanban size={18} aria-hidden="true" />
              <span>Thư mục Google Drive dành cho Giảng viên</span>
            </div>
            <h2 className="t-head text-[var(--ink)]">
              Kho sản phẩm đồ án &amp; Cuốn báo cáo cuối kỳ
            </h2>
            <p className="t-body text-[var(--body)]">
              Toàn bộ sản phẩm đồ án của Nhóm 06 — gồm Cuốn báo cáo cuối kỳ, Poster, Video giới thiệu sản phẩm, 6 Biên bản họp nhóm &amp; ảnh minh chứng, Biểu đồ Gantt và Tài liệu tham khảo — đều được lưu trữ tập trung trên Google Drive để giảng viên mở xem trực tiếp.
            </p>
          </div>

          <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-2.5">
            <a
              href={SITE_CONFIG.sharedDriveUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-primary"
            >
              <FolderKanban size={17} />
              <span>Mở Google Drive đồ án</span>
              <ExternalLink size={15} />
            </a>
            <a
              href={SITE_CONFIG.reportPdfUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary"
            >
              <FileText size={17} />
              <span>Mở Cuốn báo cáo PDF</span>
            </a>
            <a
              href={SITE_CONFIG.reportPdfUrl}
              download="Cuốn báo cáo cuối kỳ – Nhóm 06 – Thùng rác AI.pdf"
              className="btn-surface"
            >
              <Download size={16} />
              <span>Tải PDF báo cáo</span>
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
