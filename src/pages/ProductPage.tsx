import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, PlaySquare } from 'lucide-react';
import {
  BIN_COMPARTMENTS,
  REFERENCE_SOURCES,
  SITE_CONFIG,
} from '../data/projectData';
import { SmartBinSimulator } from '../components/SmartBinSimulator';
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
    tech: 'Màn hình OLED QR 10s + IoT',
    role: 'Hiển thị mã QR thưởng ngay sau khi phân loại đúng và đồng bộ thống kê mức đầy từng ngăn lên hệ thống.',
  },
];

export function ProductPage() {
  useReveal('product');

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
                className="t-lead text-[var(--ink)] mt-5"
                data-load
                style={{ ['--d' as string]: '220ms' }}
              >
                Thiết bị giáo dục phân loại rác tại nguồn bằng thị giác máy tính: nhận diện từng món rác nhỏ, tự động mở đúng ngăn và tặng điểm qua mã QR.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3" data-load style={{ ['--d' as string]: '320ms' }}>
              <a href="#mo-phong" className="btn-primary">
                <span>Chạy bộ mô phỏng 3 bước</span>
                <ArrowRight size={17} />
              </a>
              <a
                href={SITE_CONFIG.reportPdfUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary"
              >
                <span>Đọc Cuốn báo cáo PDF</span>
              </a>
            </div>
          </div>

          <figure className="shutter m-0 lg:col-span-5 bg-[var(--ink)] flex flex-col">
            <div className="flex-1 overflow-clip min-h-[280px]">
              <img
                src={SITE_CONFIG.productPhotoUrl}
                alt="Ảnh nguyên mẫu Thùng Rác AI với 3 nắp xanh lá, xanh dương, xám và màn hình QR phía trên"
                width={1200}
                height={900}
                fetchPriority="high"
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="bg-[var(--ink)] text-[var(--paper)] px-5 py-3.5 t-small">
              Nguyên mẫu triển khai thử nghiệm dưới mái che trong khuôn viên trường học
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
          <p className="t-body lg:col-span-6 text-[var(--ink)]">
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
                ['--rd' as string]: `${idx * 70}ms`,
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
              <p className="t-body text-[var(--ink)] mt-3">
                Thay vì chạy mô hình ngôn ngữ nặng nề hay tự chế cơ cấu kẹt cơ khí phức tạp, hệ thống dùng Computer Vision gọn nhẹ kết hợp vi điều khiển để tăng độ bền và dễ bảo trì.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1">
              {TECH_STACK.map((item) => (
                <div key={item.layer} className="bg-[var(--paper)] p-6 flex flex-col justify-between">
                  <div>
                    <h3 className="t-lead font-bold text-[var(--ink)]">{item.tech}</h3>
                    <p className="t-body font-semibold text-[var(--accent)] mt-1">{item.layer}</p>
                  </div>
                  <p className="t-body text-[var(--ink)] mt-4">{item.role}</p>
                </div>
              ))}
            </div>
          </div>

          <figure className="m-0 lg:col-span-5 overflow-clip bg-[var(--surface)] flex flex-col">
            <img
              src={SITE_CONFIG.usagePhotoUrl}
              alt="Sinh viên thử nghiệm bỏ rác và quét mã QR trên màn hình tích hợp"
              width={1000}
              height={800}
              loading="lazy"
              className="w-full h-full object-cover flex-1"
            />
            <figcaption className="bg-[var(--ink)] text-[var(--paper)] px-5 py-3.5 t-small">
              Mục tiêu cốt lõi: Dạy thói quen phân loại thụ động ngay khoảnh khắc bỏ rác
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
              alt="Poster dự án Thùng Rác AI Phân Loại Thông Minh của Nhóm 06"
              width={544}
              height={769}
              loading="lazy"
              className="w-full max-w-[440px] h-auto object-contain"
            />
            <figcaption className="t-small text-[var(--muted)] mt-4">
              Poster chính thức giới thiệu nguyên lý 3 bước sản phẩm
            </figcaption>
          </figure>

          <div className="lg:col-span-7 flex flex-col gap-2">
            {/* Video Slot */}
            <div className="bg-[var(--ink)] text-[var(--paper)] p-6 sm:p-8 flex flex-col justify-between min-h-[280px]">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-[1.75rem] font-bold">Video giới thiệu sản phẩm</h2>
                <PlaySquare size={26} />
              </div>

              {SITE_CONFIG.youtubeVideoUrl ? (
                <div className="mt-4 aspect-video w-full overflow-clip bg-black">
                  <iframe
                    src={SITE_CONFIG.youtubeVideoUrl}
                    title="Video giới thiệu Thùng Rác AI Nhóm 06"
                    className="w-full h-full"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="mt-6 bg-white/10 p-6 flex flex-col gap-3">
                  <p className="text-[1.125rem] font-semibold">
                    Đoạn phim ngắn tối đa 5 phút đang trong giai đoạn quay & dựng hậu kỳ (13/11 – 30/11)
                  </p>
                  <p className="t-small text-[#cbd6df]">
                    Khi hoàn tất xuất bản lên YouTube, nhóm chỉ cần điền đường dẫn nhúng vào cấu hình dự án để phát trực tiếp tại khung này.
                  </p>
                  <div className="pt-2">
                    <Link to="/hoat-dong" className="btn-primary">
                      Xem tiến độ sản xuất video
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
                      className="t-small font-semibold text-[var(--ink)] hover:text-[var(--accent)] inline-flex items-center gap-2 no-underline"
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
    </main>
  );
}
