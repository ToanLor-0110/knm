import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, FileText, FolderKanban } from 'lucide-react';
import {
  BIN_COMPARTMENTS,
  EVIDENCE_GALLERY,
  MEETING_MINUTES,
  SITE_CONFIG,
  TEAM_MEMBERS,
  WASTE_STATISTICS,
} from '../data/projectData';
import { useReveal } from '../hooks/useReveal';
import { ConceptRenderBadge } from '../components/ConceptRenderBadge';

const HARDWARE_MODULES = [
  {
    name: 'Mắt đọc Camera AI',
    detail:
      'Gắn phía trên khoang bỏ rác, tập trung quan sát từng món rác nhỏ cầm trên tay để đảm bảo quyền riêng tư người dùng.',
  },
  {
    name: 'Màn hình OLED & Mã QR',
    detail:
      'Hiển thị tên vật liệu nhận diện, lời nhắc tách chất lỏng và mã QR dùng một lần đếm ngược 30 giây (tự hủy ngay sau khi quét).',
  },
  {
    name: 'Loa phát thanh hướng dẫn',
    detail:
      'Phát âm thanh chào hỏi và thông báo ngăn chứa cần bỏ, biến thao tác vứt rác thành trải nghiệm giáo dục trực quan.',
  },
  {
    name: 'Mạch ESP32 & Mật mã thu gom',
    detail:
      'Điều khiển động cơ đóng mở 3 nắp ngăn chính xác; nhân viên thu gom nhập mật mã riêng để lấy rác an toàn.',
  },
];

function MemberMonogramSvg({ initials, color }: { initials: string; color: string }) {
  return (
    <svg
      viewBox="0 0 120 72"
      width={120}
      height={72}
      aria-hidden="true"
      className="w-24 h-auto"
    >
      <text
        x="0"
        y="58"
        fill={color}
        fontFamily="Bricolage Grotesque, Helvetica Neue, Arial, sans-serif"
        fontSize="58"
        fontWeight="700"
        letterSpacing="-2"
      >
        {initials}
      </text>
    </svg>
  );
}

export function HomePage() {
  useReveal('home');
  const [activePanelId, setActivePanelId] = useState<string>('organic');

  const accordionPanels = [
    ...BIN_COMPARTMENTS.map((b) => ({
      id: b.id,
      title: b.name,
      subtitle: b.subtitle,
      body: `${b.examples} ${b.aiRule}`,
      bg: b.colorVar,
      ink: b.inkVar,
    })),
    {
      id: 'safety',
      title: 'An toàn AI',
      subtitle: 'Từ chối đoán bừa & Dự phòng mất điện',
      body: 'Khi gặp pin, vật sắc nhọn hoặc túi rác đen kín, camera không tự đoán mà cảnh báo đưa về luồng riêng. Khi mất kết nối, thùng vẫn mở tay dùng như thùng thường.',
      bg: 'var(--panel-dark)',
      ink: 'var(--panel-dark-ink)',
    },
  ];

  return (
    <main>
      {/* Hero Board: 50/50 split anchored cleanly to shared grid edges */}
      <section className="page-wrap pt-2 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2">
          <div className="lg:col-span-6 bg-[var(--surface)] p-6 md:p-8 flex flex-col justify-between gap-8">
            <div className="flex flex-col gap-5">
              <div className="flex items-center gap-3" data-load style={{ ['--d' as string]: '20ms' }}>
                <img
                  src={SITE_CONFIG.logoUrl}
                  alt="Logo Nhóm 06 - 3667"
                  width={44}
                  height={44}
                  className="h-11 w-11 object-contain bg-white rounded-[4px] shrink-0"
                />
                <span className="t-body font-medium text-[var(--ink)]">
                  {SITE_CONFIG.groupCode} ({SITE_CONFIG.groupName}) · {SITE_CONFIG.faculty}
                </span>
              </div>

              <h1 className="t-display lines text-[var(--ink)]">
                <span className="line">
                  <span data-line style={{ ['--i' as string]: 0 }}>
                    Thùng rác AI
                  </span>
                </span>
                <span className="line">
                  <span data-line style={{ ['--i' as string]: 1 }}>
                    cho trường học
                  </span>
                </span>
              </h1>

              <p
                className="t-lead text-[var(--body)]"
                data-load
                style={{ ['--d' as string]: '45ms' }}
              >
                Sản phẩm đồ án Kỹ năng mềm 26C01: nhận diện rác tại nguồn qua camera, tự mở 3 ngăn tách biệt và quét mã QR nhận thưởng.
              </p>

              <div
                className="flex flex-wrap items-center gap-3 pt-1"
                data-load
                style={{ ['--d' as string]: '65ms' }}
              >
                <Link to="/san-pham#mo-phong" className="btn-primary">
                  <span>Thử phân loại AI</span>
                  <ArrowRight size={18} />
                </Link>
                <Link to="/thanh-vien" className="btn-secondary">
                  <span>Hồ sơ 5 thành viên</span>
                </Link>
              </div>
            </div>

            {/* Joined 3-bin strip matching physical hardware compartments */}
            <div
              className="grid grid-cols-1 sm:grid-cols-3 gap-0 pt-2"
              data-load
              style={{ ['--d' as string]: '70ms' }}
            >
              <div className="bg-[var(--bin-organic)] text-[var(--bin-organic-ink)] p-6">
                <p className="t-lead font-bold">Hữu cơ</p>
                <p className="t-body mt-1">Thực phẩm, vỏ trái cây</p>
              </div>
              <div className="bg-[var(--bin-recycle)] text-[var(--bin-recycle-ink)] p-6">
                <p className="t-lead font-bold">Tái chế</p>
                <p className="t-body mt-1">Chai PET, lon, giấy khô</p>
              </div>
              <div className="bg-[var(--bin-residual)] text-[var(--bin-residual-ink)] p-6">
                <p className="t-lead font-bold">Rác còn lại</p>
                <p className="t-body mt-1">Xốp bẩn, bao bì ghép</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col gap-2">
            <figure className="shutter m-0 flex-1 bg-[var(--panel-dark)] flex flex-col">
              <div className="relative overflow-clip flex-1 min-h-[260px] sm:min-h-[340px] bg-[#e5e7e9] flex items-center justify-center">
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
              <figcaption className="bg-[var(--panel-dark)] text-[var(--panel-dark-ink)] px-6 md:px-8 py-4 t-body font-medium">
                {SITE_CONFIG.productPhotoCaption}
              </figcaption>
            </figure>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <figure className="m-0 sm:col-span-7 overflow-clip bg-[var(--surface)] aspect-[16/10]">
                <img
                  src="./assets/mindmap-3.jpg"
                  alt="Năm thành viên Nhóm 06 cùng nhau vẽ sơ đồ tư duy tại khu tự học FIT@HCMUS"
                  width={800}
                  height={500}
                  className="w-full h-full object-cover drift-photo"
                />
              </figure>
              <div className="sm:col-span-5 bg-[var(--paper)] p-6 flex flex-col justify-between text-[var(--ink)]">
                <div>
                  <p className="t-body text-[var(--muted)]">Thời gian đồ án</p>
                  <p className="t-lead font-bold tabular mt-1">50 ngày thực hiện</p>
                </div>
                <Link
                  to="/hoat-dong"
                  className="t-body font-semibold text-[var(--accent-text)] mt-3 inline-flex items-center gap-1.5 hover:underline no-underline"
                >
                  <span>Xem 5 giai đoạn</span>
                  <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: Problem & Real-world Context */}
      <section className="page-wrap py-16 md:py-24" data-reveal>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8 items-end">
          <h2 className="t-head lg:col-span-6 text-[var(--ink)]">
            Thực trạng rác thải 2025
          </h2>
          <p className="t-body lg:col-span-6 max-w-none text-[var(--body)]">
            Số liệu tổng hợp từ Cục Môi trường (Bộ Nông nghiệp và Môi trường) cho thấy lượng rác phát sinh lớn nhưng hạ tầng phân loại sau thu gom còn nhiều điểm nghẽn.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2">
          <figure className="m-0 lg:col-span-6 overflow-clip bg-[var(--surface)] min-h-[300px] lg:min-h-[460px] flex flex-col">
            <div className="relative flex-1 overflow-clip bg-[#e5e7e9] flex items-center justify-center">
              <img
                src={SITE_CONFIG.usagePhotoUrl}
                alt={SITE_CONFIG.usagePhotoCaption}
                width={1408}
                height={1056}
                loading="lazy"
                className="w-full h-full object-contain object-center"
              />
              <ConceptRenderBadge
                visible={SITE_CONFIG.isConceptUsagePhoto}
                label="Concept Render · Mô hình cải tiến"
              />
            </div>
            <figcaption className="bg-[var(--panel-dark)] text-[var(--panel-dark-ink)] px-6 py-3.5 t-small">
              {SITE_CONFIG.usagePhotoCaption}
            </figcaption>
          </figure>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-2">
            {WASTE_STATISTICS.map((stat, idx) => (
              <div
                key={stat.figure}
                data-reveal-tile
                data-dark-panel={idx === 2 ? '' : undefined}
                style={{
                  backgroundColor: stat.bgVar,
                  color: stat.inkVar,
                  ['--rd' as string]: `${idx * 45}ms`,
                }}
                className={`p-6 md:p-8 flex flex-col justify-between min-h-[220px] ${
                  idx === 2 ? 'sm:col-span-2' : ''
                }`}
              >
                <div>
                  <p className="t-display tabular leading-none">{stat.figure}</p>
                  <p className="t-lead font-semibold mt-2">{stat.unit}</p>
                </div>
                <div className="mt-6">
                  <p className="t-body font-semibold">{stat.label}</p>
                  <p className="t-body opacity-95 mt-1">{stat.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 2: Interactive 3-Compartment Horizontal Accordion */}
      <section className="page-wrap py-16 md:py-24" data-reveal>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8 items-end">
          <h2 className="t-head lg:col-span-6 text-[var(--ink)]">
            Cấu trúc ba ngăn tách biệt
          </h2>
          <p className="t-body lg:col-span-6 max-w-none text-[var(--body)]">
            Từ buổi họp nhóm lần 3, Nhóm 06 đã loại bỏ sự chồng lấn giữa “Nhựa” và “Tái chế” để giữ đúng 3 ngăn rõ ràng, khớp với đơn vị thu gom tại trường học.
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-2 lg:min-h-[420px]">
          {accordionPanels.map((panel) => {
            const isActive = activePanelId === panel.id;
            return (
              <button
                key={panel.id}
                type="button"
                data-dark-panel={panel.id === 'safety' ? '' : undefined}
                onClick={() => setActivePanelId(panel.id)}
                aria-expanded={isActive}
                style={{
                  backgroundColor: panel.bg,
                  color: panel.ink,
                }}
                className={`text-left p-6 md:p-8 flex flex-col justify-between cursor-pointer transition-[flex-grow,background-color] duration-300 ease-out ${
                  isActive ? 'lg:flex-[2.4]' : 'lg:flex-[1]'
                }`}
              >
                <div className="flex items-start justify-between gap-4 w-full">
                  <div>
                    <h3 className="t-lead font-bold">{panel.title}</h3>
                    <p className="t-body opacity-95 mt-1">{panel.subtitle}</p>
                  </div>
                  <span className="t-small font-semibold px-3 py-1 bg-black/20 shrink-0">
                    {isActive ? 'Đang mở' : 'Xem'}
                  </span>
                </div>

                {isActive && (
                  <p className="t-body mt-8 max-w-[46ch]">{panel.body}</p>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 3: Poster & Typographic Hardware Specs */}
      <section className="page-wrap py-16 md:py-24" data-reveal>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8 items-end">
          <h2 className="t-head lg:col-span-6 text-[var(--ink)]">
            Từ bản vẽ poster đến mô hình thật
          </h2>
          <div className="lg:col-span-6 flex lg:justify-end">
            <Link to="/san-pham" className="btn-secondary">
              <span>Khám phá trang Sản phẩm</span>
              <ArrowRight size={17} />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2">
          <figure className="m-0 lg:col-span-6 bg-[var(--surface)] p-6 md:p-8 flex items-center justify-center overflow-clip">
            <img
              src={SITE_CONFIG.posterUrl}
              alt="Poster chính thức dự án Thùng Rác AI Phân Loại Thông Minh của Nhóm 06 với mô hình cải tiến 3 cụm"
              width={864}
              height={1152}
              loading="lazy"
              className="w-full h-auto max-h-[640px] object-contain drift-photo"
            />
          </figure>

          <div className="lg:col-span-6 flex flex-col gap-2">
            <div className="flex flex-col gap-2 flex-1">
              {HARDWARE_MODULES.map((mod, idx) => (
                <div
                  key={mod.name}
                  data-reveal-tile
                  style={{ ['--rd' as string]: `${idx * 45}ms` }}
                  className={`p-6 md:p-8 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline ${
                    idx % 2 === 0 ? 'bg-[var(--paper)]' : 'bg-[var(--surface)]'
                  }`}
                >
                  <h3 className="md:col-span-5 t-lead font-bold text-[var(--ink)]">
                    {mod.name}
                  </h3>
                  <p className="md:col-span-7 t-body text-[var(--body)]">{mod.detail}</p>
                </div>
              ))}
            </div>

            <div className="bg-[var(--panel-dark)] text-[var(--panel-dark-ink)] p-6 md:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <h3 className="t-lead font-bold">
                  Kiểm thử trực tiếp quy trình 3 bước
                </h3>
                <p className="t-body text-[var(--panel-dark-muted)] mt-2">
                  Thử với các mẫu rác thật như chai nhựa, vỏ chuối, hộp xốp bẩn hay pin cũ để kiểm tra Camera AI và màn hình QR.
                </p>
              </div>
              <Link to="/san-pham#mo-phong" className="btn-primary shrink-0">
                Mở mô phỏng AI
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Team 06 Roster on Colour Tiles */}
      <section className="page-wrap py-16 md:py-24" data-reveal>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8 items-end">
          <h2 className="t-head lg:col-span-6 text-[var(--ink)]">
            Năm thành viên Nhóm 06
          </h2>
          <div className="lg:col-span-6 flex lg:justify-end">
            <Link to="/thanh-vien" className="btn-surface">
              <span>Xem trang tổng hợp thành viên</span>
              <ArrowRight size={17} />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {TEAM_MEMBERS.map((member, idx) => {
            const initials = member.name
              .split(' ')
              .slice(-2)
              .map((part) => part[0])
              .join('')
              .toUpperCase();

            return (
              <Link
                key={member.id}
                to={`/thanh-vien/${member.id}`}
                data-reveal-tile
                style={{ ['--rd' as string]: `${idx * 40}ms` }}
                className="group no-underline flex flex-col"
              >
                <div
                  data-portrait-tile
                  className={`aspect-[4/5] w-full overflow-clip flex flex-col justify-between transition-transform duration-300 group-hover:-translate-y-1 ${
                    member.avatarUrl ? 'p-0' : 'p-6'
                  }`}
                  style={{
                    backgroundColor: member.tileBg,
                    color: member.tileInk,
                  }}
                >
                  {member.avatarUrl ? (
                    <img
                      src={member.avatarUrl}
                      alt={`Chân dung ${member.name}`}
                      width={400}
                      height={500}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <>
                      <MemberMonogramSvg initials={initials} color={member.tileInk} />
                      <div className="flex flex-col gap-0.5">
                        <span className="t-body font-semibold">
                          {member.isLeader ? 'Nhóm trưởng' : 'Thành viên'}
                        </span>
                        <span className="t-small tabular opacity-90">
                          MSSV {member.mssv}
                        </span>
                      </div>
                    </>
                  )}
                </div>

                <div className="pt-3 flex flex-col gap-1">
                  <p className="t-body font-bold text-[var(--ink)] group-hover:text-[var(--accent-text)] transition-colors">
                    {member.name}
                  </p>
                  <p className="t-small text-[var(--muted)]">{member.roleTitle}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Section 5: Weekly Activities & Uneven Mosaic */}
      <section className="page-wrap py-16 md:py-24" data-reveal>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8 items-end">
          <div className="lg:col-span-6">
            <h2 className="t-head text-[var(--ink)]">Hoạt động nhóm và minh chứng</h2>
            <p className="t-body text-[var(--body)] mt-3">
              Toàn bộ {MEETING_MINUTES.length} biên bản họp tuần, bảng tiến độ 5 giai đoạn và ảnh thực tế quá trình vẽ mindmap, chế tạo prototype tại khu tự học.
            </p>
          </div>
          <div className="lg:col-span-6 flex flex-wrap lg:justify-end gap-2">
            <Link to="/hoat-dong" className="btn-secondary">
              <span>Tiến độ & Biên bản</span>
              <ArrowRight size={17} />
            </Link>
            <Link to="/hop-dong" className="btn-surface">
              <span>Hợp đồng nhóm</span>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <figure className="m-0 lg:col-span-6 bg-[var(--paper)] flex flex-col">
            <div className="aspect-[16/10] w-full overflow-clip bg-[var(--surface)]">
              <img
                src={EVIDENCE_GALLERY[0].src}
                alt={EVIDENCE_GALLERY[0].caption}
                width={900}
                height={560}
                loading="lazy"
                className="w-full h-full object-cover drift-photo"
              />
            </div>
            <figcaption className="p-6 t-body text-[var(--body)]">
              <span className="font-bold text-[var(--ink)]">{EVIDENCE_GALLERY[0].tag}: </span>
              <span>{EVIDENCE_GALLERY[0].caption}</span>
            </figcaption>
          </figure>

          <figure className="m-0 lg:col-span-6 bg-[var(--paper)] flex flex-col">
            <div className="aspect-[16/10] w-full overflow-clip bg-[var(--surface)]">
              <img
                src={EVIDENCE_GALLERY[4].src}
                alt={EVIDENCE_GALLERY[4].caption}
                width={900}
                height={560}
                loading="lazy"
                className="w-full h-full object-cover drift-photo"
              />
            </div>
            <figcaption className="p-6 t-body text-[var(--body)]">
              <span className="font-bold text-[var(--ink)]">{EVIDENCE_GALLERY[4].tag}: </span>
              <span>{EVIDENCE_GALLERY[4].caption}</span>
            </figcaption>
          </figure>

          <figure className="m-0 lg:col-span-4 bg-[var(--surface)] flex flex-col">
            <div className="aspect-[16/10] w-full overflow-clip bg-[var(--surface)]">
              <img
                src={EVIDENCE_GALLERY[2].src}
                alt={EVIDENCE_GALLERY[2].caption}
                width={640}
                height={400}
                loading="lazy"
                className="w-full h-full object-cover drift-photo"
              />
            </div>
            <figcaption className="p-6 t-body text-[var(--body)]">
              <span className="font-bold text-[var(--ink)]">{EVIDENCE_GALLERY[2].tag}: </span>
              <span>{EVIDENCE_GALLERY[2].caption}</span>
            </figcaption>
          </figure>

          <figure className="m-0 lg:col-span-8 bg-[var(--surface)] grid grid-cols-1 md:grid-cols-12 items-center">
            <div className="md:col-span-6 aspect-[16/10] h-full w-full overflow-clip bg-[var(--surface)]">
              <img
                src={EVIDENCE_GALLERY[5].src}
                alt={EVIDENCE_GALLERY[5].caption}
                width={800}
                height={500}
                loading="lazy"
                className="w-full h-full object-cover drift-photo"
              />
            </div>
            <figcaption className="md:col-span-6 p-6 md:p-8 flex flex-col justify-between gap-4">
              <div>
                <p className="t-lead font-bold text-[var(--ink)]">
                  {EVIDENCE_GALLERY[5].tag}
                </p>
                <p className="t-body text-[var(--body)] mt-2">
                  {EVIDENCE_GALLERY[5].caption}
                </p>
              </div>
              <Link
                to="/hoat-dong#bien-ban"
                className="t-body font-semibold text-[var(--accent-text)] hover:underline inline-flex items-center gap-1.5"
              >
                <span>Mở {MEETING_MINUTES.length} biên bản họp PDF</span>
                <ArrowRight size={16} />
              </Link>
            </figcaption>
          </figure>
        </div>

        {/* Report & Shared Google Drive Deliverables Strip */}
        <div className="mt-4 bg-[var(--paper)] border border-[var(--ui-border)] p-6 md:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-[64ch]">
            <div className="inline-flex items-center gap-2 text-[var(--accent-text)] t-small font-semibold">
              <FolderKanban size={17} aria-hidden="true" />
              <span>Hồ sơ nộp đồ án &amp; Kho lưu trữ trực tuyến</span>
            </div>
            <h3 className="t-lead font-bold text-[var(--ink)] mt-1">
              Cuốn báo cáo cuối kỳ &amp; Thư mục Google Drive cho Giảng viên
            </h3>
            <p className="t-body text-[var(--body)] mt-2">
              Giảng viên có thể xem trực tiếp toàn bộ sản phẩm đồ án (Cuốn báo cáo cuối kỳ, Poster, Video, 6 Biên bản họp tuần, Biểu đồ Gantt và ảnh minh chứng) trong thư mục Google Drive dùng chung của Nhóm 06.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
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
              href={SITE_CONFIG.reportViewerUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary"
            >
              <FileText size={17} />
              <span>Mở Cuốn báo cáo PDF</span>
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
