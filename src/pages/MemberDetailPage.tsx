import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Mail } from 'lucide-react';
import { SITE_CONFIG, TEAM_MEMBERS } from '../data/projectData';
import { ConceptRenderBadge } from '../components/ConceptRenderBadge';
import { useReveal } from '../hooks/useReveal';
import { NotFoundPage } from './NotFoundPage';

export function MemberDetailPage() {
  const { id } = useParams<{ id: string }>();
  const matchedMember = TEAM_MEMBERS.find((m) => m.id === id);
  useReveal(`member-${matchedMember?.id ?? 'not-found'}`);

  if (!matchedMember) {
    return <NotFoundPage />;
  }

  const member = matchedMember;

  const currentIndex = TEAM_MEMBERS.findIndex((m) => m.id === member.id);
  const nextMember = TEAM_MEMBERS[(currentIndex + 1) % TEAM_MEMBERS.length];

  const initials = member.name
    .split(' ')
    .slice(-2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  return (
    <main>
      {/* Top Back Navigation & Teammate Switcher */}
      <section className="page-wrap pt-2 pb-6">
        <div className="bg-[var(--surface)] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/thanh-vien"
            className="t-small font-semibold text-[var(--ink)] hover:text-[var(--accent-text)] inline-flex items-center gap-2 no-underline"
          >
            <ArrowLeft size={16} />
            <span>Quay lại danh sách Nhóm 06</span>
          </Link>

          <div className="flex flex-wrap gap-2">
            {TEAM_MEMBERS.map((m) => (
              <Link
                key={m.id}
                to={`/thanh-vien/${m.id}`}
                className={`px-3 py-1.5 t-small font-semibold no-underline transition-colors ${
                  m.id === member.id
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--surface-alt)]'
                }`}
              >
                {m.shortName}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Profile Header Split */}
      <section className="page-wrap pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2">
          {/* Left Portrait Slot */}
          <div className="lg:col-span-4 flex flex-col gap-2">
            <div
              data-portrait-tile
              className={`aspect-[4/5] w-full flex flex-col justify-between ${
                member.avatarUrl ? 'p-0 overflow-clip' : 'p-7'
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
                  width={480}
                  height={600}
                  fetchPriority="high"
                  className="w-full h-full object-cover"
                />
              ) : (
                <>
                  <svg
                    viewBox="0 0 140 84"
                    width={140}
                    height={84}
                    aria-hidden="true"
                    className="w-32 h-auto"
                  >
                    <text
                      x="0"
                      y="70"
                      fill={member.tileInk}
                      fontFamily="Bricolage Grotesque, Helvetica Neue, Arial, sans-serif"
                      fontSize="72"
                      fontWeight="700"
                      letterSpacing="-3"
                    >
                      {initials}
                    </text>
                  </svg>
                  <div>
                    <p className="t-lead font-bold">
                      {member.isLeader ? 'Nhóm trưởng Nhóm 06' : 'Thành viên Nhóm 06'}
                    </p>
                    <p className="t-body font-semibold tabular mt-1">
                      MSSV {member.mssv} · Lớp {SITE_CONFIG.classCode}
                    </p>
                    <p className="t-small opacity-90 mt-2">
                      Khung chân dung cá nhân · Sẵn sàng gắn ảnh thật khi nhóm cập nhật.
                    </p>
                  </div>
                </>
              )}
            </div>

            <div className="bg-[var(--paper)] p-5 flex flex-col gap-3">
              <p className="t-small font-semibold text-[var(--muted)]">Thông tin liên hệ</p>
              <a
                href={`mailto:${member.email}`}
                title={member.email}
                className="max-w-full min-w-0 font-semibold text-[var(--ink)] hover:text-[var(--accent-text)] inline-flex items-center gap-2 no-underline"
              >
                <Mail size={18} className="shrink-0" />
                <span className="min-w-0 truncate text-xs sm:text-sm font-mono" /* taste-skill-ignore */>
                  {member.email}
                </span>
              </a>
              <p className="t-small text-[var(--muted)]">
                {SITE_CONFIG.faculty} · {SITE_CONFIG.university}
              </p>
            </div>
          </div>

          {/* Right Bio & Strengths & Phase Contributions */}
          <div className="lg:col-span-8 flex flex-col gap-2">
            <div className="bg-[var(--surface)] p-6 sm:p-8 lg:p-10">
              <h1 className="t-display lines text-[var(--ink)]">
                <span className="line">
                  <span data-line style={{ ['--i' as string]: 0 }}>
                    {member.name}
                  </span>
                </span>
              </h1>
              <p
                className="text-[1.375rem] font-semibold text-[var(--accent-text)] mt-3"
                data-load
                style={{ ['--d' as string]: '40ms' }}
              >
                {member.roleTitle}
              </p>
              <p
                className="t-lead text-[var(--body)] mt-4"
                data-load
                style={{ ['--d' as string]: '65ms' }}
              >
                {member.bio}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-7">
                {member.strengths.map((str) => (
                  <div
                    key={str}
                    className="p-4"
                    style={{
                      backgroundColor: member.badgeSoft,
                      color: member.badgeInk,
                    }}
                  >
                    <p className="t-small font-semibold leading-snug">{str}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Phase Tasks Breakdown */}
            <div className="bg-[var(--paper)] p-6 sm:p-8">
              <h2 className="text-[1.625rem] font-bold text-[var(--ink)] mb-5">
                Nhiệm vụ qua các giai đoạn đồ án
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {member.timelineTasks.map((item) => (
                  <div key={item.phase} className="bg-[var(--bg)] p-5 flex flex-col justify-between gap-2">
                    <div>
                      <p className="t-small font-semibold text-[var(--accent-text)] tabular">
                        {item.period}
                      </p>
                      <h3 className="text-[1.125rem] font-bold text-[var(--ink)] mt-1">
                        {item.phase}
                      </h3>
                    </div>
                    <p className="t-small text-[var(--muted)] leading-relaxed mt-1">
                      {item.tasks}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Meeting Evaluation & Group Collaboration Proof */}
      <section className="page-wrap py-10 md:py-14" data-reveal>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2">
          <div className="lg:col-span-6 bg-[var(--panel-dark)] text-[var(--panel-dark-ink)] p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <h2 className="text-[1.75rem] font-bold">
                Ghi nhận từ biên bản họp nhóm
              </h2>
              <ul className="list-none m-0 p-0 flex flex-col gap-4 mt-5">
                {member.meetingHighlights.map((note) => (
                  <li key={note} className="bg-[var(--panel-dark-soft)] p-4 t-body">
                    {note}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <Link to="/hoat-dong" className="btn-primary">
                Xem đầy đủ biên bản PDF
              </Link>
              <Link
                to={`/thanh-vien/${nextMember.id}`}
                className="text-[1rem] font-semibold text-[var(--panel-dark-ink)] hover:underline inline-flex items-center gap-1.5 no-underline"
              >
                <span>Thành viên tiếp theo: {nextMember.shortName}</span>
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-2">
            <figure className="m-0 overflow-clip bg-[var(--surface)] aspect-[4/3]">
              <img
                src="./assets/mindmap-5.jpg"
                alt="Hình ảnh cả nhóm làm việc trực tiếp cùng nhau trên bản mindmap"
                width={800}
                height={600}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </figure>
            <figure className="m-0 overflow-clip bg-[var(--surface)] aspect-[4/3]">
              <img
                src="./assets/meeting-2.jpg"
                alt="Minh chứng tham gia họp trực tuyến của nhóm"
                width={800}
                height={600}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </figure>
            <figure className="m-0 col-span-2 relative overflow-clip bg-[var(--surface)] aspect-[16/9]">
              <img
                src={SITE_CONFIG.productPhotoUrl}
                alt={SITE_CONFIG.productPhotoCaption}
                width={1200}
                height={675}
                loading="lazy"
                className="w-full h-full object-cover"
              />
              <ConceptRenderBadge visible={SITE_CONFIG.isConceptProductPhoto} />
            </figure>
          </div>
        </div>
      </section>
    </main>
  );
}
