import { NavLink, Outlet } from 'react-router-dom';
import {
  ShieldCheck,
  LayoutDashboard,
  Users,
  Building2,
  BriefcaseBusiness,
  ClipboardList,
  UserCircle,
  LogOut,
  ExternalLink,
} from 'lucide-react';

import { useAuth } from '../hooks/useAuth';

const navigation = [
  {
    label: 'Dashboard',
    path: '/admin/dashboard',
    icon: LayoutDashboard,
  },
  {
    label: 'Workers',
    path: '/admin/workers',
    icon: Users,
  },
  {
    label: 'Recruiters',
    path: '/admin/recruiters',
    icon: Building2,
  },
  {
    label: 'Job Approvals',
    path: '/admin/jobs',
    icon: BriefcaseBusiness,
  },
  {
    label: 'Applications',
    path: '/admin/applications',
    icon: ClipboardList,
  },
  {
    label: 'Admin Profile',
    path: '/admin/profile',
    icon: UserCircle,
  },
];

const AdminLayout = () => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-[#0b1224] text-slate-100">
      {/* Top Header */}
      <header className="sticky top-0 z-50 border-b border-slate-800 bg-[#070d1d]">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-600 p-2.5">
              <ShieldCheck size={23} />
            </div>

            <div>
              <h1 className="text-sm font-bold tracking-wide">JobPortal Operations</h1>
              <p className="text-[10px] text-slate-400">ADMINISTRATION CONTROL CENTER</p>
            </div>
          </div>

          <div className="hidden items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 sm:flex">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="text-xs font-medium text-emerald-400">Operations Active</span>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1 text-xs text-slate-400 transition hover:text-white md:flex"
            >
              Public Portal
              <ExternalLink size={13} />
            </a>

            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold">{user?.name || 'Administrator'}</p>
              <p className="text-[10px] text-blue-400">Super Administrator</p>
            </div>

            <button
              onClick={() => void logout()}
              className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400"
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Admin Navigation */}
      <div className="border-b border-slate-800 bg-[#0b1224]">
        <nav className="mx-auto flex max-w-[1500px] gap-2 overflow-x-auto px-5 py-3">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/admin/dashboard'}
                className={({ isActive }) =>
                  `flex shrink-0 items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <Icon size={15} />
                {item.label}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Page Content */}
      <main className="mx-auto min-h-[calc(100vh-145px)] max-w-[1500px] px-5 py-7">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-[#070d1d] px-5 py-4 text-center">
        <p className="text-[11px] text-slate-500">
          JobPortal Administration Network · Secure Operations Control
        </p>
      </footer>
    </div>
  );
};

export default AdminLayout;
