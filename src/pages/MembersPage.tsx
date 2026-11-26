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
                className="t-lead text-[var(--ink)] mt-5"
                data-load
                style={{ ['--d' as string]: '220ms' }}
              >
                Năm sinh viên Khoa Công nghệ Thông tin (lớp 26C01) phối hợp từ ý tưởng mindmap, phần cứng AI đến hậu kỳ và báo cáo tổng kết.
              </p>
            </div>

            <div className="flex flex-wrap gap-3" data-load style={{ ['--d' as string]: '320ms' }}>
              <Link to="/hop-dong" className="btn-primary">
                <span>Hợp đồng & Quy tắc nhóm</span>
                <ArrowRight size={17} />
              </Link>
              <Link to="/hoat-dong" className="btn-surface">
                <span>Tiến độ 5 giai đoạn</span>
              </Link>
            </div>
          </div>

          <figure className="shutter m-0 lg:col-span-4 bg-[var(--ink)] flex flex-col">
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
            <figcaption className="bg-[var(--ink)] text-[var(--paper)] px-5 py-3.5 t-small">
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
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
                style={{ ['--rd' as string]: `${idx * 65}ms` }}
                className="bg-[var(--paper)] flex flex-col justify-between"
              >
                <div className="grid grid-cols-12">
                  <div
                    className="col-span-5 aspect-[4/5] flex flex-col justify-between p-4"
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
                          className="w-20 h-auto"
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
                        <div className="flex flex-col gap-0.5">
                          <span className="t-body font-semibold">
                            {member.isLeader ? 'Nhóm trưởng' : 'Thành viên'}
                          </span>
                          <span className="t-small tabular opacity-90">{member.mssv}</span>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="col-span-7 p-5 flex flex-col justify-between gap-3">
                    <div>
                      <h3 className="text-[1.25rem] font-bold leading-snug text-[var(--ink)]">
                        {member.name}
                      </h3>
                      <p className="t-small font-semibold text-[var(--accent)] mt-1">
                        {member.roleTitle}
                      </p>
                      <p className="t-small text-[var(--muted)] mt-2 line-clamp-3">
                        {member.bio}
                      </p>
                    </div>

                    <a
                      href={`mailto:${member.email}`}
                      className="t-small text-[var(--ink)] inline-flex items-center gap-1.5 break-all hover:text-[var(--accent)]"
                    >
                      <Mail size={14} className="shrink-0" />
                      <span>{member.email}</span>
                    </a>
                  </div>
                </div>

                <div className="bg-[var(--surface)] px-5 py-3.5 flex items-center justify-between">
                  <span className="t-small text-[var(--muted)] tabular">
                    {member.timelineTasks.length} giai đoạn phụ trách
                  </span>
                  <Link
                    to={`/thanh-vien/${member.id}`}
                    className="t-small font-semibold text-[var(--ink)] hover:text-[var(--accent)] inline-flex items-center gap-1.5 no-underline"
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

        <div className="bg-[var(--paper)] p-5 md:p-7 overflow-x-auto">
          <table className="knm-table w-full text-left border-collapse">
            <thead>
              <tr>
                <th className="py-3 pr-4 font-bold">Thành viên</th>
                <th className="py-3 px-4 font-bold">MSSV</th>
                <th className="py-3 px-4 font-bold">Ý tưởng & Cải tiến</th>
                <th className="py-3 px-4 font-bold">Prototype & Video</th>
                <th className="py-3 pl-4 font-bold">Báo cáo & Slide</th>
              </tr>
            </thead>
            <tbody>
              {TEAM_MEMBERS.map((member) => (
                <tr key={member.id}>
                  <td className="py-3.5 pr-4 font-semibold whitespace-nowrap">
                    <Link
                      to={`/thanh-vien/${member.id}`}
                      className="text-[var(--ink)] hover:text-[var(--accent)] no-underline"
                    >
                      {member.name}
                    </Link>
                  </td>
                  <td className="py-3.5 px-4 tabular text-[var(--muted)]">{member.mssv}</td>
                  <td className="py-3.5 px-4 t-small">{member.timelineTasks[1]?.tasks}</td>
                  <td className="py-3.5 px-4 t-small">{member.timelineTasks[2]?.tasks}</td>
                  <td className="py-3.5 pl-4 t-small">{member.timelineTasks[3]?.tasks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
