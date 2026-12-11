import { Link, useLocation } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SITE_CONFIG } from '../data/projectData';
import { useReveal } from '../hooks/useReveal';

const QUICK_ROUTES = [
  {
    to: '/san-pham',
    title: 'Sản phẩm AI',
    desc: 'Kiến trúc 3 ngăn, mô phỏng phân loại 3 bước và bảng thông số phần cứng.',
  },
  {
    to: '/thanh-vien',
    title: 'Thành viên Nhóm 06',
    desc: 'Hồ sơ 5 thành viên, vai trò phụ trách và đóng góp trong đồ án 3667.',
  },
  {
    to: '/hoat-dong',
    title: 'Hoạt động & Biên bản',
    desc: 'Lộ trình triển khai, 6 biên bản họp định kỳ và tài liệu PDF minh chứng.',
  },
  {
    to: '/hop-dong',
    title: 'Hợp đồng nhóm',
    desc: 'Nguyên tắc làm việc, cam kết tiến độ và quy ước phối hợp của nhóm.',
  },
];

export function NotFoundPage() {
  const { pathname, hash } = useLocation();
  useReveal('not-found');

  const requestedPath = `${pathname}${hash}`;

  return (
    <main>
      <section className="page-wrap pt-10 pb-14 md:pt-16 md:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 flex flex-col gap-5">
            <h1 className="t-display text-[var(--ink)]" data-load>
              Không tìm thấy trang
            </h1>

            <p
              className="t-lead text-[var(--body)] max-w-[54ch]"
              data-load
              style={{ ['--d' as string]: '35ms' }}
            >
              Đường dẫn bạn truy cập không nằm trong danh mục trang hiện có của{' '}
              {SITE_CONFIG.groupCode} · {SITE_CONFIG.shortMark}. Vui lòng quay về Trang chủ
              hoặc chọn một mục bên dưới.
            </p>

            <div
              className="bg-[var(--surface)] px-4 py-3 w-fit max-w-full"
              data-load
              style={{ ['--d' as string]: '55ms' }}
            >
              <p className="t-small text-[var(--muted)] break-all">
                Địa chỉ yêu cầu: #{requestedPath}
              </p>
            </div>

            <div
              className="flex flex-wrap items-center gap-3 pt-2"
              data-load
              style={{ ['--d' as string]: '70ms' }}
            >
              <Link to="/" className="btn-primary">
                <span>Quay về Trang chủ</span>
                <ArrowRight size={17} />
              </Link>
              <Link to="/san-pham#mo-phong" className="btn-secondary">
                <span>Mở mô phỏng 3 bước</span>
              </Link>
            </div>
          </div>

          <div
            className="lg:col-span-5 bg-[var(--surface)] p-6 md:p-8 flex flex-col justify-between gap-6"
            data-load
            style={{ ['--d' as string]: '55ms' }}
          >
            <svg
              viewBox="0 0 360 180"
              className="w-full h-auto"
              style={{ fontFamily: 'inherit' }}
              role="img"
              aria-label="Mã trạng thái 404 - Không tìm thấy trang"
            >
              <rect x="0" y="0" width="360" height="180" fill="var(--paper)" />
              <rect x="20" y="20" width="320" height="8" fill="var(--accent)" />
              <rect x="20" y="42" width="96" height="118" fill="var(--surface)" />
              <rect x="132" y="42" width="96" height="118" fill="var(--accent)" />
              <rect x="244" y="42" width="96" height="118" fill="var(--surface)" />
              <text
                x="68"
                y="118"
                textAnchor="middle"
                fill="var(--ink)"
                fontSize="52"
                fontWeight="700"
              >
                4
              </text>
              <text
                x="180"
                y="118"
                textAnchor="middle"
                fill="var(--accent-ink)"
                fontSize="52"
                fontWeight="700"
              >
                0
              </text>
              <text
                x="292"
                y="118"
                textAnchor="middle"
                fill="var(--ink)"
                fontSize="52"
                fontWeight="700"
              >
                4
              </text>
            </svg>

            <div className="flex items-center justify-between gap-4">
              <p className="t-small text-[var(--muted)]">
                Lỗi điều hướng 404 · {SITE_CONFIG.projectTitle}
              </p>
              <img
                src={SITE_CONFIG.logoUrl}
                alt="Logo Nhóm 06 - 3667"
                width={36}
                height={36}
                className="h-9 w-9 object-contain bg-white rounded-[4px] shrink-0"
              />
            </div>
          </div>
        </div>
      </section>

      <section
        aria-label="Các trang chính trong dự án"
        className="page-wrap pb-16 md:pb-24"
        data-reveal
      >
        <div className="mb-6">
          <h2 className="t-head text-[var(--ink)]">Đi tới đúng khu vực</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {QUICK_ROUTES.map((route) => (
            <Link
              key={route.to}
              to={route.to}
              className="bg-[var(--surface)] hover:bg-[var(--surface-alt)] transition-colors duration-200 p-6 flex flex-col justify-between gap-5 no-underline text-[var(--ink)]"
            >
              <div className="flex flex-col gap-2">
                <span className="t-lead font-semibold text-[var(--ink)]">
                  {route.title}
                </span>
                <p className="t-small text-[var(--muted)]">{route.desc}</p>
              </div>
              <span className="inline-flex items-center gap-2 t-small font-semibold text-[var(--accent-text)]">
                <span>Mở trang</span>
                <ArrowRight size={15} />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
