import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { SITE_CONFIG } from '../data/projectData';
import { useTheme } from '../context/ThemeContext';

const NAV_ITEMS = [
  { to: '/', label: 'Trang chủ' },
  { to: '/thanh-vien', label: 'Thành viên' },
  { to: '/san-pham', label: 'Sản phẩm' },
  { to: '/hoat-dong', label: 'Hoạt động' },
  { to: '/hop-dong', label: 'Hợp đồng' },
];

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const themeToggleLabel = isDark
    ? 'Chuyển sang giao diện sáng'
    : 'Chuyển sang giao diện tối';

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash, location.key]);

  useEffect(() => {
    const closeDrawer = () => setMenuOpen(false);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    window.addEventListener('hashchange', closeDrawer);
    window.addEventListener('popstate', closeDrawer);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('hashchange', closeDrawer);
      window.removeEventListener('popstate', closeDrawer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

  return (
    <header className="w-full bg-[var(--bg)]">
      <div className="page-wrap flex items-center justify-between gap-4 py-4 md:py-5">
        <Link
          to="/"
          className="flex items-center gap-3 text-[var(--ink)] no-underline shrink-0"
          onClick={() => setMenuOpen(false)}
        >
          <img
            src={SITE_CONFIG.logoUrl}
            alt="Logo Nhóm 06 - 3667"
            width={40}
            height={40}
            className="h-10 w-10 object-contain bg-white rounded-[4px]"
          />
          <span className="flex flex-col leading-tight">
            <span className="t-body font-bold tracking-[-0.02em]">
              {SITE_CONFIG.groupCode} · {SITE_CONFIG.shortMark}
            </span>
            <span className="t-small text-[var(--muted)] hidden sm:inline">
              {SITE_CONFIG.course} {SITE_CONFIG.classCode}
            </span>
          </span>
        </Link>

        <nav
          aria-label="Điều hướng chính"
          className="hidden lg:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `py-2 t-body transition-colors duration-200 ${
                  isActive
                    ? 'font-semibold text-[var(--accent-text)] underline decoration-2 underline-offset-8'
                    : 'font-medium text-[var(--ink)] no-underline hover:text-[var(--accent-text)]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-pressed={isDark}
            aria-label={themeToggleLabel}
            title={themeToggleLabel}
            className="btn-surface px-3 min-h-[44px] shrink-0"
          >
            {isDark ? (
              <Sun size={19} strokeWidth={2} aria-hidden="true" />
            ) : (
              <Moon size={19} strokeWidth={2} aria-hidden="true" />
            )}
          </button>

          <Link to="/san-pham#mo-phong" className="btn-primary hidden sm:inline-flex">
            Thử phân loại AI
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="lg:hidden btn-surface px-3 min-h-[44px]"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={menuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
          >
            {menuOpen ? <X size={20} strokeWidth={2} /> : <Menu size={20} strokeWidth={2} />}
            <span className="text-[0.9375rem] font-semibold">
              {menuOpen ? 'Đóng' : 'Menu'}
            </span>
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          id="mobile-nav-drawer"
          className="lg:hidden fixed inset-0 z-50 bg-[var(--bg)] flex flex-col justify-between p-6 overflow-y-auto"
        >
          <div>
            <div className="flex items-center justify-between mb-8">
              <Link
                to="/"
                className="flex items-center gap-3 text-[var(--ink)] no-underline"
                onClick={() => setMenuOpen(false)}
              >
                <img
                  src={SITE_CONFIG.logoUrl}
                  alt="Logo Nhóm 06 - 3667"
                  width={40}
                  height={40}
                  className="h-10 w-10 object-contain bg-white rounded-[4px]"
                />
                <span className="font-bold text-[1.125rem]">
                  {SITE_CONFIG.groupCode} · {SITE_CONFIG.shortMark}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="btn-surface min-h-[44px]"
                aria-label="Đóng menu"
              >
                <X size={20} />
                <span>Đóng</span>
              </button>
            </div>

            <nav aria-label="Điều hướng di động" className="flex flex-col gap-3">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `block px-4 py-4 text-[1.375rem] font-semibold no-underline transition-colors ${
                      isActive
                        ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                        : 'bg-[var(--surface)] text-[var(--ink)]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="mt-8 pt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-pressed={isDark}
              aria-label={themeToggleLabel}
              title={themeToggleLabel}
              className="btn-surface w-full justify-center"
            >
              {isDark ? (
                <Sun size={18} strokeWidth={2} aria-hidden="true" />
              ) : (
                <Moon size={18} strokeWidth={2} aria-hidden="true" />
              )}
              <span>{isDark ? 'Chuyển sang Chế độ sáng' : 'Chuyển sang Chế độ tối'}</span>
            </button>
            <Link
              to="/san-pham#mo-phong"
              onClick={() => setMenuOpen(false)}
              className="btn-primary w-full text-center"
            >
              Thử phân loại AI
            </Link>
            <p className="t-small text-[var(--muted)]">
              {SITE_CONFIG.university} · {SITE_CONFIG.faculty}
            </p>
          </div>
        </div>
      )}
    </header>
  );
}
