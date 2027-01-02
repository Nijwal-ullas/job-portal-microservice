import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bot, ChevronDown, LayoutDashboard, LogOut, Menu, UserRound, X } from 'lucide-react';

import NotificationBell from './NotificationBell';

import { useAuth } from '../../hooks/useAuth';

type UserRole = 'WORKER' | 'RECRUITER' | 'ADMIN';

const roleConfig = {
  WORKER: {
    label: 'Candidate',
    dashboard: '/worker/dashboard',
    nav: [
      { label: 'Dashboard', path: '/worker/dashboard' },
      { label: 'Find Jobs', path: '/worker/jobs' },
      { label: 'Applications', path: '/worker/applications' },
    ],
    accountLinks: [
      { label: 'My Dashboard', path: '/worker/dashboard' },
      { label: 'My Profile', path: '/worker/profile' },
    ],
  },
  RECRUITER: {
    label: 'Recruiter',
    dashboard: '/recruiter/dashboard',
    nav: [
      { label: 'Dashboard', path: '/recruiter/dashboard' },
      { label: 'My Jobs', path: '/recruiter/jobs' },
      { label: 'Applicants', path: '/recruiter/applicants' },
    ],
    accountLinks: [
      { label: 'My Dashboard', path: '/recruiter/dashboard' },
      { label: 'My Jobs', path: '/recruiter/jobs' },
    ],
  },
  ADMIN: {
    label: 'Admin',
    dashboard: '/admin/dashboard',
    nav: [],
    accountLinks: [{ label: 'Admin Dashboard', path: '/admin/dashboard' }],
  },
};

const AppHeader = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const role = user?.role?.toUpperCase() as UserRole | undefined;
  const config = role && role in roleConfig ? roleConfig[role] : null;

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const closeMenus = () => {
    setIsMenuOpen(false);
    setMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    closeMenus();
    await logout();
    navigate('/login', { replace: true });
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50 hover:text-blue-700'
    }`;

  const initial = user?.name?.trim().charAt(0).toUpperCase() || 'U';

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          onClick={closeMenus}
          className="flex shrink-0 items-center gap-3"
          aria-label="SkillConnect AI homepage"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-md shadow-blue-600/20">
            <Bot size={23} />
          </div>

          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-slate-900">
              SkillConnect <span className="text-blue-600">AI</span>
            </h1>
            <p className="hidden text-[10px] font-medium tracking-wide text-slate-500 sm:block">
              CAREERS. CONNECTIONS. GROWTH.
            </p>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>

          {config?.nav.map((item) => (
            <NavLink key={item.path} to={item.path} className={navLinkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user && config ? (
            <>
              {(role === 'WORKER' || role === 'RECRUITER') && <NotificationBell />}

              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setIsMenuOpen((open) => !open)}
                  aria-expanded={isMenuOpen}
                  aria-haspopup="menu"
                  className={`flex items-center gap-2 rounded-xl p-1.5 pr-2 transition hover:bg-slate-50 ${
                    isMenuOpen ? 'bg-slate-50' : ''
                  }`}
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700 ring-2 ring-white">
                    {initial}
                  </div>

                  <div className="hidden text-left sm:block">
                    <p className="max-w-32 truncate text-sm font-semibold text-slate-800">
                      {user.name || config.label}
                    </p>
                    <p className="text-xs text-slate-500">{config.label}</p>
                  </div>

                  <ChevronDown
                    size={16}
                    className={`text-slate-500 transition-transform ${
                      isMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full mt-3 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
                  >
                    <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-4">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {user.name || config.label}
                      </p>
                      <p className="mt-1 truncate text-xs text-slate-500">{user.email || ''}</p>
                      <span className="mt-3 inline-flex rounded-full bg-blue-100 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                        {config.label}
                      </span>
                    </div>

                    <div className="p-2">
                      {config.accountLinks.map((item) => (
                        <Link
                          key={item.path}
                          to={item.path}
                          role="menuitem"
                          onClick={closeMenus}
                          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-blue-700"
                        >
                          <LayoutDashboard size={17} />
                          {item.label}
                        </Link>
                      ))}

                      {role === 'WORKER' && (
                        <Link
                          to="/worker/profile"
                          role="menuitem"
                          onClick={closeMenus}
                          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-blue-700"
                        >
                          <UserRound size={17} />
                          My Profile
                        </Link>
                      )}

                      <div className="my-2 border-t border-slate-100" />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => void handleLogout()}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                      >
                        <LogOut size={17} />
                        Logout
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-xl px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          aria-label={mobileMenuOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((open) => !open)}
          className="rounded-xl p-2 text-slate-700 transition hover:bg-slate-100 md:hidden"
        >
          {mobileMenuOpen ? <X size={23} /> : <Menu size={23} />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-slate-100 bg-white px-5 py-5 shadow-lg md:hidden">
          <div className="flex flex-col gap-3">
            <NavLink to="/" end onClick={closeMenus} className={navLinkClass}>
              Home
            </NavLink>

            <NavLink to="/about" onClick={closeMenus} className={navLinkClass}>
              About
            </NavLink>

            {config?.nav.map((item) => (
              <NavLink key={item.path} to={item.path} onClick={closeMenus} className={navLinkClass}>
                {item.label}
              </NavLink>
            ))}

            {user && config ? (
              <>
                {(role === 'WORKER' || role === 'RECRUITER') && (
                  <div className="flex justify-center rounded-xl border border-slate-200 bg-white p-3">
                    <NotificationBell />
                  </div>
                )}
                <div className="mt-2 rounded-xl bg-slate-50 p-4">
                  <p className="text-sm font-bold text-slate-900">{user.name || config.label}</p>
                  <p className="mt-1 text-xs text-slate-500">{config.label}</p>
                </div>

                {config.accountLinks.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={closeMenus}
                    className="rounded-xl border border-slate-200 px-4 py-3 text-center text-sm font-semibold text-slate-700"
                  >
                    {item.label}
                  </Link>
                ))}

                {role === 'WORKER' && (
                  <Link
                    to="/worker/profile"
                    onClick={closeMenus}
                    className="rounded-xl border border-slate-200 px-4 py-3 text-center text-sm font-semibold text-slate-700"
                  >
                    My Profile
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="rounded-xl border border-red-100 px-4 py-3 text-sm font-semibold text-red-600"
                >
                  Logout
                </button>
              </>
            ) : (
              <div className="mt-2 flex gap-3">
                <Link
                  to="/login"
                  onClick={closeMenus}
                  className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-center text-sm font-semibold"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={closeMenus}
                  className="flex-1 rounded-xl bg-blue-600 px-4 py-3 text-center text-sm font-bold text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default AppHeader;
