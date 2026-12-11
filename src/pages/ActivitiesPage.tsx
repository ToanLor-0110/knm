import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, ExternalLink, FileText, FolderKanban } from 'lucide-react';
import {
  EVIDENCE_GALLERY,
  MEETING_MINUTES,
  PROJECT_PHASES,
  SITE_CONFIG,
  TEAM_MEMBERS,
} from '../data/projectData';
import { useReveal } from '../hooks/useReveal';

export function ActivitiesPage() {
  useReveal('activities');
  const [selectedOwner, setSelectedOwner] = useState<string>('Tất cả');

  const ownerFilters = ['Tất cả', ...TEAM_MEMBERS.map((m) => m.shortName)];

  const matchesOwner = (ownerText: string) => {
    if (selectedOwner === 'Tất cả') return true;
    return ownerText.includes(selectedOwner) || ownerText.includes('Cả nhóm');
  };

  return (
    <main>
      {/* Hero Summary */}
      <section className="page-wrap pt-2 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2">
          <div className="lg:col-span-7 bg-[var(--surface)] p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
            <div>
              <h1 className="t-display lines text-[var(--ink)]">
                <span className="line">
                  <span data-line style={{ ['--i' as string]: 0 }}>
                    Tiến độ nhóm
                  </span>
                </span>
                <span className="line">
                  <span data-line style={{ ['--i' as string]: 1 }}>
                    và biên bản tuần
                  </span>
                </span>
              </h1>
              <p
                className="t-lead text-[var(--body)] mt-5"
                data-load
                style={{ ['--d' as string]: '45ms' }}
              >
                Theo dõi lộ trình 50 ngày ({SITE_CONFIG.projectWindow}) qua 5 giai đoạn từ Biểu đồ Gantt, kèm toàn văn {MEETING_MINUTES.length} biên bản PDF và ảnh minh chứng thực tế.
              </p>
            </div>

            <div className="flex flex-wrap gap-3" data-load style={{ ['--d' as string]: '70ms' }}>
              <a
                href={SITE_CONFIG.reportViewerUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-primary"
              >
                <FileText size={17} />
                <span>Mở Cuốn báo cáo cuối kỳ PDF</span>
              </a>
              <a
                href={SITE_CONFIG.sharedDriveUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary"
              >
                <FolderKanban size={17} />
                <span>Google Drive đồ án</span>
                <ExternalLink size={15} />
              </a>
              <Link to="/hoat-dong#bien-ban" className="btn-surface">
                <span>Xem {MEETING_MINUTES.length} biên bản họp</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-2">
            <figure className="m-0 overflow-clip bg-[var(--ink)] col-span-2 aspect-[16/9]">
              <img
                src="./assets/mindmap-4.jpg"
                alt="Toàn nhóm rà soát hoàn thiện mindmap trên bàn khu tự học FIT@HCMUS"
                width={1000}
                height={560}
                fetchPriority="high"
                className="w-full h-full object-cover"
              />
            </figure>
            <div className="bg-[var(--bin-organic)] text-[var(--bin-organic-ink)] p-5 flex flex-col justify-between">
              <span className="t-small opacity-90">Tổng thời lượng</span>
              <span className="font-bold text-[1.75rem] tabular mt-2">50 ngày</span>
            </div>
            <div className="bg-[var(--bin-recycle)] text-[var(--bin-recycle-ink)] p-5 flex flex-col justify-between">
              <span className="t-small opacity-90">Họp định kỳ</span>
              <span className="font-bold text-[1.75rem] tabular mt-2">
                {MEETING_MINUTES.length} biên bản
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 5-Stage Timeline & Gantt Filter */}
      <section className="page-wrap py-12 md:py-16" data-reveal>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="t-head text-[var(--ink)]">Năm giai đoạn thực hiện</h2>
            <p className="t-body text-[var(--muted)] mt-2">
              Lọc đầu việc theo từng thành viên để kiểm tra khối lượng và trạng thái hoàn thành từ Biểu đồ Gantt.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Lọc công việc theo thành viên">
            {ownerFilters.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setSelectedOwner(name)}
                className={`px-3.5 py-2 t-small font-semibold cursor-pointer transition-colors ${
                  selectedOwner === name
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-alt)]'
                }`}
              >
                {name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {PROJECT_PHASES.map((phase) => {
            const visibleTasks = phase.tasks.filter((t) => matchesOwner(t.owner));
            if (visibleTasks.length === 0) return null;

            const statusBg =
              phase.status === 'Đã hoàn thành'
                ? 'var(--ui-pill-pos-bg)'
                : phase.status === 'Đang triển khai'
                  ? 'var(--ui-pill-info-bg)'
                  : 'var(--surface-alt)';
            const statusInk =
              phase.status === 'Đã hoàn thành'
                ? 'var(--ui-pill-pos-ink)'
                : phase.status === 'Đang triển khai'
                  ? 'var(--ui-pill-info-ink)'
                  : 'var(--ink)';

            return (
              <div key={phase.name} className="bg-[var(--paper)] p-6 md:p-7">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
                  <div>
                    <h3 className="t-lead font-bold text-[var(--ink)]">{phase.name}</h3>
                    <p className="t-body font-semibold text-[var(--muted)] tabular mt-0.5">
                      {phase.window} · {phase.duration}
                    </p>
                  </div>
                  <span
                    className="px-3 py-1.5 t-body font-semibold self-start md:self-auto"
                    style={{ backgroundColor: statusBg, color: statusInk }}
                  >
                    {phase.status}
                  </span>
                </div>

                <p className="t-body text-[var(--body)] mb-5">{phase.summary}</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {visibleTasks.map((task) => (
                    <div
                      key={task.task}
                      className="bg-[var(--bg)] p-5 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="t-body font-semibold text-[var(--ink)]">
                          {task.task}
                        </p>
                        <span className="t-body font-bold tabular text-[var(--accent-text)] shrink-0">
                          {task.pct}%
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 t-small text-[var(--muted)]">
                        <span>{task.owner}</span>
                        <span className="tabular">{task.date}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Weekly Meeting Minutes + Direct PDF Access */}
      <section id="bien-ban" className="page-wrap py-12 md:py-20" data-reveal>
        <div className="mb-8">
          <h2 className="t-head text-[var(--ink)]">Biên bản họp nhóm hàng tuần</h2>
          <p className="t-body text-[var(--muted)] mt-2">
            Mỗi buổi họp đều có bảng phân công công việc, đánh giá kết quả thực hiện và tệp PDF gốc để mở xem hoặc tải trực tiếp.
          </p>
        </div>

        <div className="flex flex-col gap-6">
          {MEETING_MINUTES.map((meeting) => (
            <article key={meeting.id} className="bg-[var(--paper)] p-5 md:p-7">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left: Proof Photo (or clean PDF-only card) & PDF Actions */}
                <div className="lg:col-span-5 flex flex-col gap-3">
                  {meeting.photoUrl ? (
                    <figure className="m-0 relative w-full overflow-hidden bg-[var(--surface)] aspect-[16/10]">
                      <img
                        src={meeting.photoUrl}
                        alt={meeting.photoAlt}
                        width={960}
                        height={600}
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover"
                        style={
                          meeting.photoPosition
                            ? { objectPosition: meeting.photoPosition }
                            : undefined
                        }
                      />
                    </figure>
                  ) : (
                    <div className="bg-[var(--surface)] border border-dashed border-[var(--ui-border)] aspect-[16/10] p-6 flex flex-col items-center justify-center text-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-[var(--paper)] border border-[var(--ui-border)] flex items-center justify-center text-[var(--accent-text)]">
                        <FileText size={20} aria-hidden="true" />
                      </div>
                      <div>
                        <p className="t-body font-semibold text-[var(--ink)]">
                          Biên bản lưu trữ dạng văn bản PDF
                        </p>
                        <p className="t-small text-[var(--muted)] mt-1 max-w-[34ch]">
                          Buổi họp lần này không đính kèm ảnh chụp minh chứng. Xem đầy đủ bảng phân công và đánh giá ở tệp PDF bên dưới.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <a
                      href={meeting.pdfUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-primary flex-1"
                    >
                      <ExternalLink size={16} />
                      <span>Mở xem PDF</span>
                    </a>
                    <a
                      href={meeting.pdfUrl}
                      download={meeting.pdfName}
                      className="btn-surface flex-1"
                    >
                      <Download size={16} />
                      <span>Tải biên bản</span>
                    </a>
                  </div>
                </div>

                {/* Right: Structured Meeting Minutes */}
                <div className="lg:col-span-7 min-w-0 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-[1.625rem] font-bold text-[var(--ink)]">
                        {meeting.label} · {meeting.date}
                      </h3>
                      <span className="t-small font-semibold text-[var(--accent-text)] tabular">
                        {meeting.timeRange}
                      </span>
                    </div>
                    <p className="t-small text-[var(--muted)] mt-1">{meeting.location}</p>
                    <p className="t-body text-[var(--body)] mt-3">{meeting.summary}</p>

                    <div className="mt-4 bg-[var(--surface)] p-4">
                      <p className="t-small font-bold text-[var(--ink)] mb-1.5">
                        Mục tiêu buổi họp
                      </p>
                      <ul className="list-disc pl-5 m-0 flex flex-col gap-1 t-small text-[var(--body)]">
                        {meeting.goals.map((g) => (
                          <li key={g}>{g}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="w-full overflow-x-auto">
                    <table className="knm-table w-full min-w-[540px] text-left border-collapse text-[0.875rem]">
                      <thead>
                        <tr>
                          <th className="py-2 pr-3 font-bold">Phụ trách</th>
                          <th className="py-2 px-3 font-bold">Nội dung công việc</th>
                          <th className="py-2 px-3 font-bold">Thời hạn</th>
                          <th className="py-2 pl-3 font-bold text-right">Đánh giá</th>
                        </tr>
                      </thead>
                      <tbody>
                        {meeting.workItems.map((w) => (
                          <tr key={`${meeting.id}-${w.member}`}>
                            <td className="py-2 pr-3 font-semibold whitespace-nowrap">{w.member}</td>
                            <td className="py-2 px-3">{w.task}</td>
                            <td className="py-2 px-3 tabular whitespace-nowrap text-[var(--muted)]">
                              {w.window}
                            </td>
                            <td className="py-2 pl-3 text-right tabular font-semibold">
                              {w.score ?? 'Hoàn thành'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Mindmap & Field Evidence Gallery */}
      <section className="page-wrap py-12 md:py-16" data-reveal>
        <h2 className="t-head text-[var(--ink)] mb-6">Thư viện ảnh minh chứng thực hành</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {EVIDENCE_GALLERY.map((item) => (
            <figure key={item.src} className="m-0 bg-[var(--paper)] flex flex-col">
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--surface)]">
                <img
                  src={item.src}
                  alt={item.caption}
                  width={800}
                  height={500}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover drift-photo"
                  style={
                    item.photoPosition
                      ? { objectPosition: item.photoPosition }
                      : undefined
                  }
                />
              </div>
              <figcaption className="p-4 t-small text-[var(--ink)]">
                <span className="font-bold">{item.tag}: </span>
                <span className="text-[var(--muted)]">{item.caption}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </main>
  );
}
