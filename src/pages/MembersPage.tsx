import { Link } from 'react-router-dom';
import { ArrowRight, Mail } from 'lucide-react';
import { SITE_CONFIG, TEAM_MEMBERS } from '../data/projectData';
import { useReveal } from '../hooks/useReveal';

export function MembersPage() {
  useReveal('members');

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
                    Thành viên
                  </span>
                </span>
                <span className="line">
                  <span data-line style={{ ['--i' as string]: 1 }}>
                    Nhóm 06
                  </span>
                </span>
              </h1>
              <p
                className="t-lead text-[var(--body)] mt-5"
                data-load
                style={{ ['--d' as string]: '45ms' }}
              >
                Năm sinh viên Khoa Công nghệ Thông tin (lớp 26C01) phối hợp từ ý tưởng mindmap, phần cứng AI đến hậu kỳ và báo cáo tổng kết.
              </p>
            </div>

            <div className="flex flex-wrap gap-3" data-load style={{ ['--d' as string]: '70ms' }}>
              <Link to="/hop-dong" className="btn-primary">
                <span>Hợp đồng & Quy tắc nhóm</span>
                <ArrowRight size={17} />
              </Link>
              <Link to="/hoat-dong" className="btn-surface">
                <span>Tiến độ 5 giai đoạn</span>
              </Link>
            </div>
          </div>

          <figure className="shutter m-0 lg:col-span-4 bg-[var(--panel-dark)] flex flex-col">
            <div className="flex-1 overflow-clip min-h-[240px]">
              <img
                src="./assets/mindmap-1.jpg"
                alt="Các thành viên Nhóm 06 cùng hoàn thiện bản vẽ mindmap tại khu tự học"
                width={1000}
                height={750}
                fetchPriority="high"
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="bg-[var(--panel-dark)] text-[var(--panel-dark-ink)] px-5 py-3.5 t-small">
              Nhóm “{SITE_CONFIG.groupName}” · {SITE_CONFIG.location}
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Member Cards on Colour Tiles */}
      <section className="page-wrap py-12 md:py-16" data-reveal>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <h2 className="t-head text-[var(--ink)]">Hồ sơ từng thành viên</h2>
          <p className="t-small text-[var(--muted)]">
            Chọn vào từng thành viên để xem trang thông tin chi tiết và lịch sử đóng góp qua từng tuần.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {TEAM_MEMBERS.map((member, idx) => {
            const initials = member.name
              .split(' ')
              .slice(-2)
              .map((part) => part[0])
              .join('')
              .toUpperCase();

            return (
              <article
                key={member.id}
                data-reveal-tile
                style={{ ['--rd' as string]: `${idx * 40}ms` }}
                className={`bg-[var(--paper)] flex flex-col justify-between min-w-0 ${
                  member.isLeader ? 'md:col-span-2' : ''
                }`}
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 flex-1">
                  <div
                    data-portrait-tile
                    className={`sm:col-span-4 sm:aspect-[4/5] flex sm:flex-col items-center sm:items-start justify-between gap-4 ${
                      member.avatarUrl
                        ? 'p-0 overflow-clip max-h-72 sm:max-h-none'
                        : 'p-4 sm:p-5'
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
                        <svg
                          viewBox="0 0 120 72"
                          width={120}
                          height={72}
                          aria-hidden="true"
                          className="w-16 sm:w-20 h-auto shrink-0"
                        >
                          <text
                            x="0"
                            y="58"
                            fill={member.tileInk}
                            fontFamily="Bricolage Grotesque, Helvetica Neue, Arial, sans-serif"
                            fontSize="58"
                            fontWeight="700"
                            letterSpacing="-2"
                          >
                            {initials}
                          </text>
                        </svg>
                        <div className="flex flex-col text-right sm:text-left gap-0.5">
                          <span className="t-body font-semibold">
                            {member.isLeader ? 'Nhóm trưởng' : 'Thành viên'}
                          </span>
                          <span className="t-small tabular opacity-90">{member.mssv}</span>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="sm:col-span-8 min-w-0 p-5 sm:p-6 flex flex-col justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="text-[1.25rem] font-bold leading-snug text-[var(--ink)]">
                        {member.name}
                      </h3>
                      <p className="t-small font-semibold text-[var(--accent-text)] mt-1">
                        {member.roleTitle}
                      </p>
                      <p className="t-small text-[var(--muted)] mt-2.5 leading-relaxed line-clamp-4 sm:line-clamp-3 md:line-clamp-4">
                        {member.bio}
                      </p>
                    </div>

                    <a
                      href={`mailto:${member.email}`}
                      title={member.email}
                      className="max-w-full min-w-0 text-[var(--ink)] inline-flex items-center gap-1.5 hover:text-[var(--accent-text)] no-underline"
                    >
                      <Mail size={14} className="shrink-0" />
                      <span className="min-w-0 truncate text-[11px] sm:text-xs font-mono" /* taste-skill-ignore */>
                        {member.email}
                      </span>
                    </a>
                  </div>
                </div>

                <div className="bg-[var(--surface)] px-5 py-3.5 flex items-center justify-between gap-3">
                  <span className="t-small text-[var(--muted)] tabular">
                    {member.timelineTasks.length} giai đoạn phụ trách
                  </span>
                  <Link
                    to={`/thanh-vien/${member.id}`}
                    className="t-small font-semibold text-[var(--ink)] hover:text-[var(--accent-text)] inline-flex items-center gap-1.5 no-underline shrink-0"
                  >
                    <span>Xem hồ sơ chi tiết</span>
                    <ArrowRight size={15} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Contribution Matrix Table */}
      <section className="page-wrap py-12 md:py-16" data-reveal>
        <div className="mb-6">
          <h2 className="t-head text-[var(--ink)]">Bảng tổng hợp vai trò đồ án</h2>
          <p className="t-body text-[var(--muted)] mt-2">
            Phân công chính thức trích từ kế hoạch dự án và biên bản họp định kỳ của Nhóm 06.
          </p>
        </div>

        <div className="bg-[var(--paper)] rounded-xl p-4 sm:p-5 md:p-7 min-w-0">
          <p className="t-small text-[var(--muted)] mb-2.5 md:hidden">
            Vuốt ngang để xem đầy đủ các cột phân công của 5 thành viên.
          </p>
          <div className="w-full overflow-x-auto rounded-xl">
            <table className="knm-table w-full min-w-[640px] text-left border-collapse">
              <thead>
                <tr>
                  <th className="px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm font-bold whitespace-nowrap">
                    Thành viên
                  </th>
                  <th className="px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm font-bold whitespace-nowrap">
                    MSSV
                  </th>
                  <th className="px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm font-bold">
                    Ý tưởng & Cải tiến
                  </th>
                  <th className="px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm font-bold">
                    Prototype & Video
                  </th>
                  <th className="px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm font-bold">
                    Báo cáo & Slide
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
                      {member.timelineTasks[1]?.tasks}
                    </td>
                    <td className="px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm">
                      {member.timelineTasks[2]?.tasks}
                    </td>
                    <td className="px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm">
                      {member.timelineTasks[3]?.tasks}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  );
}
