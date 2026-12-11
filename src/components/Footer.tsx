import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { SITE_CONFIG, WASTE_SAMPLES } from '../data/projectData';

export function Footer() {
  return (
    <footer className="w-full pt-16 pb-6">
      <div className="page-wrap flex flex-col gap-2">
        {/* Upper row of tiles */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
          <div className="md:col-span-5 bg-[var(--surface)] p-6 md:p-8 flex flex-col justify-between min-h-[200px]">
            <p className="t-lead text-[var(--ink)] font-medium">
              Đồ án môn {SITE_CONFIG.course} ({SITE_CONFIG.semester}) về mô hình Thùng Rác AI 3 ngăn kèm điểm thưởng QR.
            </p>
            <p className="t-body text-[var(--body)] mt-6">
              {SITE_CONFIG.university} · {SITE_CONFIG.faculty} · GVHD: {SITE_CONFIG.instructor}
            </p>
          </div>

          <div className="md:col-span-3 bg-[var(--surface)] p-6 md:p-8 flex flex-col justify-between min-h-[200px]">
            <p className="t-body font-semibold text-[var(--ink)]">Trang nội dung</p>
            <ul className="list-none m-0 p-0 flex flex-col gap-2.5 mt-4 t-body">
              <li>
                <Link to="/" className="no-underline hover:underline text-[var(--ink)]">
                  Trang chủ
                </Link>
              </li>
              <li>
                <Link to="/thanh-vien" className="no-underline hover:underline text-[var(--ink)]">
                  Thành viên nhóm
                </Link>
              </li>
              <li>
                <Link to="/san-pham" className="no-underline hover:underline text-[var(--ink)]">
                  Sản phẩm & Demo AI
                </Link>
              </li>
              <li>
                <Link to="/hoat-dong" className="no-underline hover:underline text-[var(--ink)]">
                  Hoạt động & Biên bản
                </Link>
              </li>
              <li>
                <Link to="/hop-dong" className="no-underline hover:underline text-[var(--ink)]">
                  Hợp đồng & Quy tắc
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 bg-[var(--surface)] p-6 md:p-8 flex flex-col justify-between min-h-[200px]">
            <div className="flex flex-col gap-2">
              <p className="t-body font-semibold text-[var(--ink)]">Tài liệu & Địa điểm</p>
              <p className="t-body text-[var(--ink)]">
                Lớp {SITE_CONFIG.classCode} · Nhóm “{SITE_CONFIG.groupName}”
              </p>
              <p className="t-body text-[var(--muted)]">{SITE_CONFIG.location}</p>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2.5 t-body">
              <a
                href={SITE_CONFIG.reportViewerUrl}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-[var(--accent-text)] hover:underline"
              >
                Mở Cuốn báo cáo PDF
              </a>
              <a
                href={SITE_CONFIG.sharedDriveUrl}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-[var(--ink)] hover:underline inline-flex items-center gap-1"
              >
                <span>Google Drive đồ án</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
              <Link
                to="/hoat-dong"
                className="font-semibold text-[var(--ink)] hover:underline"
              >
                Kho biên bản tuần
              </Link>
            </div>
          </div>
        </div>

        {/* Lower row: large mark tile + accent action tile */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
          <div className="md:col-span-8 bg-[var(--panel-dark)] text-[var(--panel-dark-ink)] p-6 md:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 min-h-[180px]">
            <div className="flex items-center gap-5">
              <img
                src={SITE_CONFIG.logoUrl}
                alt="Biểu tượng Nhóm 06 - 3667"
                width={84}
                height={84}
                className="h-20 w-20 object-contain bg-white rounded-[4px] shrink-0"
                loading="lazy"
              />
              <div>
                <p className="t-head tracking-[-0.03em] leading-none">
                  NHÓM 06 · 3667
                </p>
                <p className="t-body text-[var(--panel-dark-muted)] mt-2">
                  Ba sáu sáu bảy · Thời gian thực hiện {SITE_CONFIG.projectWindow}
                </p>
              </div>
            </div>
          </div>

          <div className="md:col-span-4 bg-[var(--accent)] text-[var(--accent-ink)] p-6 md:p-8 flex flex-col justify-between min-h-[180px]">
            <p className="t-lead font-semibold leading-tight max-w-[18ch]">
              Thử bộ mô phỏng Thùng Rác AI
            </p>
            <Link
              to="/san-pham#mo-phong"
              className="flex items-center justify-between mt-6 text-[var(--accent-ink)] no-underline hover:underline group"
            >
              <span className="t-body font-semibold">Thử {WASTE_SAMPLES.length} mẫu rác thực tế</span>
              <ArrowRight
                size={24}
                strokeWidth={2.2}
                className="transition-transform duration-200 group-hover:translate-x-1.5"
              />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
