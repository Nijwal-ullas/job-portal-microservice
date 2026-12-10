import { Link, NavLink, useNavigate } from 'react-router-dom';
import { MessageCircle, Bell, ChevronDown, Bot, LogOut } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const WorkerHeader = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-50 hover:text-blue-600'
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3">
        <Link to="/worker/dashboard" className="flex items-center gap-2">
          <div className="rounded-lg bg-blue-600 p-2 text-white">
            <Bot size={22} />
          </div>

          <div>
            <h1 className="text-lg font-bold text-slate-900">
              SkillConnect <span className="text-blue-600">AI</span>
            </h1>
            <p className="text-[10px] text-slate-500">Talent & Recruiter Intelligence</p>
          </div>
        </Link>

        <nav className="hidden items-center gap-2 lg:flex">
          <NavLink to="/worker/jobs" className={navLinkClass}>
            Jobs & Careers
          </NavLink>

          <NavLink to="/worker/applications" className={navLinkClass}>
            My Applications & Offers
          </NavLink>

          <NavLink to="/worker/resume" className={navLinkClass}>
            Resume ATS Profile
          </NavLink>
        </nav>

        <div className="flex items-center gap-4">
          <button
            type="button"
            aria-label="Messages"
            className="relative text-slate-600 hover:text-blue-600"
          >
            <MessageCircle size={20} />
            <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-blue-600" />
          </button>

          <button
            type="button"
            aria-label="Notifications"
            className="relative text-slate-600 hover:text-blue-600"
          >
            <Bell size={20} />
            <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-red-500" />
          </button>

          <Link to="/worker/profile" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-700">
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </div>

            <span className="hidden text-sm font-medium text-slate-700 md:block">{user?.name}</span>

            <ChevronDown size={15} className="text-slate-500" />
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
          >
            <LogOut size={18} />
            <span className="hidden md:block">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default WorkerHeader;
