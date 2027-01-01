import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  BriefcaseBusiness,
  PlusCircle,
  Users,
  UserCircle,
  // Sparkles,
  // FileSearch,
  // BrainCircuit,
  MessageCircle,
  // Bell,
  // Settings,
  // LockKeyhole,
} from 'lucide-react';

import { useNotifications } from '../../hooks/useNotifications';

const mainLinks = [
  { label: 'Dashboard', path: '/recruiter/dashboard', icon: LayoutDashboard },
  { label: 'Create Job', path: '/recruiter/jobs/create', icon: PlusCircle },
  { label: 'My Jobs', path: '/recruiter/jobs', icon: BriefcaseBusiness },
  { label: 'Applicants', path: '/recruiter/applicants', icon: Users },
  {
    label: 'Messages',
    path: '/recruiter/messages',
    icon: MessageCircle,
  },
];

// const aiFeatures = [
//   { label: 'AI Candidate Matching', icon: Sparkles },
//   { label: 'AI Resume Screening', icon: FileSearch },
//   { label: 'AI Interview Questions', icon: BrainCircuit },
// ];

// const comingSoonFeatures = [
//   { label: 'Messages', icon: MessageSquare },
//   { label: 'Notifications', icon: Bell },
// ];

function RecruiterSidebar() {
  const { unreadMessageCount } = useNotifications();

  return (
    <aside className="flex h-full w-full flex-col border-r border-slate-200 bg-white">
      <div className="border-b border-slate-100 px-6 py-5">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">
          Recruiter workspace
        </p>

        <h2 className="mt-1 text-lg font-bold text-slate-900">Manage hiring</h2>
      </div>

      <nav className="flex-1 space-y-7 overflow-y-auto px-4 py-6">
        <div>
          <p className="mb-3 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Workspace
          </p>

          <div className="space-y-1">
            {mainLinks.map(({ label, path, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                end={path === '/recruiter/jobs'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`
                }
              >
                <Icon size={19} />
                <span className="flex-1">{label}</span>

                {label === 'Messages' && unreadMessageCount > 0 && (
                  <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1.5 text-[10px] font-bold text-white">
                    {unreadMessageCount > 99 ? '99+' : unreadMessageCount}
                  </span>
                )}
              </NavLink>
            ))}
          </div>
          <div>
            <NavLink
              to="/recruiter/profile"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              <UserCircle size={19} />
              Recruiter Profile
            </NavLink>
          </div>
        </div>

        {/*
        AI HIRING TOOLS - HIDDEN FOR NOW

        <div>
          <div className="mb-3 flex items-center justify-between px-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              AI hiring tools
            </p>
            <Sparkles size={14} className="text-blue-500" />
          </div>

          <div className="space-y-1">
            {aiFeatures.map(({ label, icon: Icon }) => (
              <div
                key={label}
                title="Coming soon"
                className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400"
              >
                <Icon size={18} />
                <span className="flex-1">{label}</span>
                <LockKeyhole size={13} />
              </div>
            ))}
          </div>
        </div>

        MORE - HIDDEN FOR NOW

        <div>
          <p className="mb-3 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            More
          </p>

          <div className="space-y-1">
            {comingSoonFeatures.map(({ label, icon: Icon }) => (
              <div
                key={label}
                title="Coming soon"
                className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400"
              >
                <Icon size={18} />
                <span className="flex-1">{label}</span>
                <LockKeyhole size={13} />
              </div>
            ))}

            <div className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400">
              <Settings size={18} />
              <span className="flex-1">Settings</span>
              <LockKeyhole size={13} />
            </div>
          </div>
        </div>
        */}
      </nav>

      {/*
      AI HIRING SUITE FOOTER - HIDDEN FOR NOW

      <div className="border-t border-slate-100 p-4">
        <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 p-4 text-white">
          <div className="flex items-center gap-2">
            <Sparkles size={17} />
            <p className="text-sm font-bold">AI hiring suite</p>
          </div>
          <p className="mt-2 text-xs leading-5 text-blue-100">
            Smarter candidate screening and interview tools are coming soon.
          </p>
          <span className="mt-3 inline-flex rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider">
            Coming soon
          </span>
        </div>
      </div>
      */}
    </aside>
  );
}

export default RecruiterSidebar;
