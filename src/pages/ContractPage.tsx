import { Link } from 'react-router-dom';
import { ExternalLink, FolderKanban } from 'lucide-react';
import { SITE_CONFIG, TEAM_MEMBERS } from '../data/projectData';
import { useReveal } from '../hooks/useReveal';

const GROUP_RULES = [
  {
    title: 'Đúng giờ và tham gia đầy đủ',
    detail:
      'Tất cả 5 thành viên tham gia đúng giờ các buổi họp định kỳ (11h00 – 15h30 tại Khu tự học hoặc qua Google Meet), báo trước ít nhất 12 giờ nếu có lịch đột xuất.',
  },
  {
    title: 'Minh bạch tiến độ và đánh giá %',
    detail:
      'Mỗi đầu việc tuần đều có người phụ trách, hạn hoàn thành và mức đánh giá công khai trong biên bản họp (như áp dụng 20% và 23,75% ở các tuần trước).',
  },
  {
    title: 'Phản hồi xây dựng và tôn trọng ý kiến',
    detail:
      'Mọi góp ý chỉnh sửa sản phẩm (phần cứng, kịch bản video, website) được thảo luận thẳng thắn dựa trên tính khả thi thực tế tại trường học.',
  },
  {
    title: 'Bảo mật và lưu trữ tập trung',
    detail:
      'Tài liệu nghiên cứu, hình ảnh minh chứng, biên bản họp PDF và mã nguồn được đặt trong thư mục dùng chung để giảng viên và cả 5 thành viên cùng truy cập.',
  },
];

const COMM_CHANNELS = [
  {
    channel: 'Họp trực tiếp tại trường',
    cadence: 'Thứ Bảy / Chủ Nhật hàng tuần',
    purpose: 'Vẽ mindmap, lắp ráp kiểm thử prototype 3 ngăn và quay phân cảnh thực tế.',
  },
  {
    channel: 'Họp trực tuyến Google Meet',
    cadence: 'Tối giữa tuần hoặc trước hạn nộp',
    purpose: 'Rà soát biên bản họp, thống nhất nội dung thuyết trình và phân công báo cáo.',
  },
  {
    channel: 'Nhóm trao đổi nhắn tin',
    cadence: 'Cập nhật hàng ngày',
    purpose: 'Báo cáo nhanh vướng mắc kỹ thuật, gửi nháp slide/poster để cả nhóm góp ý.',
  },
  {
    channel: 'Kho tài liệu trực tuyến (Google Drive)',
    cadence: 'Đồng bộ ngay sau mỗi đầu việc',
    purpose: 'Lưu trữ biên bản PDF, ảnh minh chứng, video gốc và báo cáo tổng kết chia sẻ giảng viên.',
  },
];

export function ContractPage() {
  useReveal('contract');

  return (
    <main>
      {/* Header Board */}
      <section className="page-wrap pt-2 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2">
          <div className="lg:col-span-8 bg-[var(--surface)] p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
            <div>
              <h1 className="t-display lines text-[var(--ink)]">
                <span className="line">
                  <span data-line style={{ ['--i' as string]: 0 }}>
                    Hợp đồng nhóm
                  </span>
                </span>
                <span className="line">
                  <span data-line style={{ ['--i' as string]: 1 }}>
                    và quy tắc chung
                  </span>
                </span>
              </h1>
              <p
                className="t-lead text-[var(--body)] mt-5"
                data-load
                style={{ ['--d' as string]: '45ms' }}
              >
                Khung hợp đồng thành lập Nhóm 06 ({SITE_CONFIG.groupName}), nguyên tắc phối hợp và kế hoạch giao tiếp phục vụ môn Kỹ năng mềm ({SITE_CONFIG.semester}).
              </p>
            </div>

            <div className="bg-[var(--paper)] p-4 t-small text-[var(--body)]" data-load style={{ ['--d' as string]: '70ms' }}>
              <span className="font-bold text-[var(--ink)]">Trạng thái bản ký kết: </span>
              {SITE_CONFIG.signedContractImageUrl || SITE_CONFIG.signedContractDriveUrl
                ? 'Nhóm 06 đã đính kèm bản hợp đồng có chữ ký đầy đủ và thư mục lưu trữ minh chứng bên dưới.'
                : 'Khung nội dung bám sát quy ước thực tế của Nhóm 06; điền đường dẫn ảnh scan hoặc Google Drive trong src/data/projectData.ts để hiển thị bản đã ký trực tiếp.'}
            </div>
          </div>

          <div className="lg:col-span-4 bg-[var(--panel-dark)] text-[var(--panel-dark-ink)] p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div className="flex items-center gap-3">
              <img
                src={SITE_CONFIG.logoUrl}
                alt="Logo Nhóm 06 - 3667"
                width={48}
                height={48}
                className="h-12 w-12 object-contain bg-white rounded-[4px]"
              />
              <div>
                <p className="font-bold text-[1.125rem]">{SITE_CONFIG.groupCode} · {SITE_CONFIG.shortMark}</p>
                <p className="t-small text-[var(--panel-dark-muted)]">Lớp {SITE_CONFIG.classCode}</p>
              </div>
            </div>

            <div className="flex flex-col gap-2 t-small">
              <p>Giảng viên hướng dẫn: {SITE_CONFIG.instructor}</p>
              <p>Thời gian đồ án: {SITE_CONFIG.projectWindow}</p>
              <p>Đề tài: {SITE_CONFIG.projectTitle}</p>
            </div>

            <Link to="/hoat-dong" className="btn-primary">
              <span>Xem minh chứng biên bản họp</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Founding Members Signatory Table */}
      <section className="page-wrap py-12 md:py-16" data-reveal>
        <h2 className="t-head text-[var(--ink)] mb-6">
          Thành phần ký kết hợp đồng thành lập
        </h2>

        <div className="bg-[var(--paper)] rounded-xl p-4 sm:p-5 md:p-7 min-w-0">
          <p className="t-small text-[var(--muted)] mb-2.5 md:hidden">
            Vuốt ngang để xem đầy đủ thông tin ký kết của các thành viên.
          </p>
          <div className="w-full overflow-x-auto rounded-xl">
            <table className="knm-table w-full min-w-[600px] text-left border-collapse">
              <thead>
                <tr>
                  <th className="px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm font-bold whitespace-nowrap">
                    Họ và tên
                  </th>
                  <th className="px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm font-bold whitespace-nowrap">
                    MSSV
                  </th>
                  <th className="px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm font-bold">
                    Vai trò trong nhóm
                  </th>
                  <th className="px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm font-bold">
                    Email liên hệ
                  </th>
                  <th className="px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm font-bold text-right whitespace-nowrap">
                    Trạng thái
                  </th>
                </tr>
              </thead>
              <tbody>
                {TEAM_MEMBERS.map((member) => (
                  <tr key={member.id}>
                    <td className="px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm font-semibold whitespace-nowrap">
                      <Link
                        to={`/thanh-vien/${member.id}`}
                        className="text-[var(--ink)] hover:text-[var(--accent-text)] no-underline"
                      >
                        {member.name}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm tabular whitespace-nowrap text-[var(--muted)]">
                      {member.mssv}
                    </td>
                    <td className="px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm">
                      {member.roleTitle}
                    </td>
                    <td className="px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm whitespace-nowrap">
                      {member.email}
                    </td>
                    <td className="px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm text-right font-semibold whitespace-nowrap text-[var(--accent-text)]">
                      Đã thống nhất
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Rules Grid */}
      <section className="page-wrap py-12 md:py-16" data-reveal>
        <h2 className="t-head text-[var(--ink)] mb-6">Quy tắc làm việc nhóm</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {GROUP_RULES.map((rule, idx) => (
            <div
              key={rule.title}
              data-reveal-tile
              style={{ ['--rd' as string]: `${idx * 45}ms` }}
              className={`p-6 md:p-8 flex flex-col justify-between min-h-[190px] ${
                idx === 0 || idx === 3 ? 'bg-[var(--surface)]' : 'bg-[var(--paper)]'
              }`}
            >
              <h3 className="t-lead font-bold text-[var(--ink)]">{rule.title}</h3>
              <p className="t-body text-[var(--body)] mt-4">{rule.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Communication Plan & Shared Drive Slot */}
      <section className="page-wrap py-12 md:py-20" data-reveal>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2">
          <div className="lg:col-span-7 bg-[var(--paper)] p-6 sm:p-8">
            <h2 className="t-head text-[var(--ink)] mb-5">
              Kế hoạch giao tiếp
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {COMM_CHANNELS.map((item) => (
                <div key={item.channel} className="bg-[var(--bg)] p-5 flex flex-col justify-between gap-2">
                  <div>
                    <h3 className="t-lead font-bold text-[var(--ink)]">
                      {item.channel}
                    </h3>
                    <p className="t-body font-semibold text-[var(--accent-text)] mt-0.5">
                      {item.cadence}
                    </p>
                  </div>
                  <p className="t-body text-[var(--body)] mt-2">{item.purpose}</p>
                </div>
              ))}
            </div>
          </div>

          <div
            data-dark-surface
            className="lg:col-span-5 bg-[var(--bin-recycle)] text-[var(--bin-recycle-ink)] p-6 sm:p-8 flex flex-col justify-between gap-6"
          >
            <div>
              <div className="flex items-center gap-2.5">
                <FolderKanban size={24} />
                <h2 className="text-[1.75rem] font-bold">Thư mục chia sẻ tài nguyên</h2>
              </div>
              <p className="t-body mt-4 opacity-95">
                Theo mục 3.5 yêu cầu đồ án, toàn bộ tài liệu nhóm (Biên bản họp, Mindmap, Poster, Video, Cuốn báo cáo) được lưu tập trung và cấp quyền xem cho giảng viên hướng dẫn.
              </p>
            </div>

            {SITE_CONFIG.signedContractDriveUrl ? (
              <a
                href={SITE_CONFIG.signedContractDriveUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary inline-flex items-center gap-2 self-start"
              >
                <span>Mở Google Drive Hợp đồng & Tài liệu</span>
                <ExternalLink size={16} />
              </a>
            ) : (
              <div className="bg-black/20 p-5 flex flex-col gap-3">
                <p className="t-small font-semibold">
                  Chưa gắn đường dẫn Google Drive — điền trường{' '}
                  <code>signedContractDriveUrl</code> trong <code>src/data/projectData.ts</code>{' '}
                  để kích hoạt nút mở trực tiếp.
                </p>
                <a
                  href={SITE_CONFIG.reportPdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary self-start"
                >
                  Xem tạm Cuốn báo cáo PDF
                </a>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Signed Contract Scan Image Slot */}
      <section className="page-wrap pb-16 md:pb-24" data-reveal>
        <div className="bg-[var(--paper)] p-6 sm:p-8 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="t-lead font-bold text-[var(--ink)]">
                Bản scan / ảnh chụp Hợp đồng thành lập nhóm đã ký
              </h2>
              <p className="t-small text-[var(--muted)] mt-1">
                Tự động hiển thị ảnh gốc khi cập nhật trường <code>signedContractImageUrl</code> trong{' '}
                <code>src/data/projectData.ts</code>.
              </p>
            </div>
            {SITE_CONFIG.signedContractImageUrl && (
              <a
                href={SITE_CONFIG.signedContractImageUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-surface self-start shrink-0"
              >
                <span>Mở ảnh kích thước đầy đủ</span>
                <ExternalLink size={15} />
              </a>
            )}
          </div>

          {SITE_CONFIG.signedContractImageUrl ? (
            <figure className="m-0 bg-[var(--surface)] p-3 sm:p-4 overflow-clip">
              <img
                src={SITE_CONFIG.signedContractImageUrl}
                alt="Bản scan hợp đồng thành lập Nhóm 06 có đủ chữ ký của 5 thành viên"
                loading="lazy"
                className="w-full max-h-[760px] object-contain mx-auto"
              />
            </figure>
          ) : (
            <div className="bg-[var(--surface)] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="t-small text-[var(--muted)]">
                Khung chờ bản chụp/scan hợp đồng có chữ ký của 5 thành viên Nhóm 06 (đặt ảnh trong{' '}
                <code>public/images/</code> và gán vào <code>signedContractImageUrl</code>).
              </p>
              <Link to="/hoat-dong#bien-ban" className="btn-secondary shrink-0">
                Xem 5 biên bản họp PDF
              </Link>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
