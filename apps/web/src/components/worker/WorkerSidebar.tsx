import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Search,
  BriefcaseBusiness,
  UserRound,
  FileText,
  // BrainCircuit,
  // Sparkles,
  MessageCircle,
  // Bell,
  // Video,
  type LucideIcon,
} from 'lucide-react';

interface SidebarItem {
  label: string;
  path: string;
  icon: LucideIcon;
  comingSoon?: boolean;
}

import { useNotifications } from '../../hooks/useNotifications';

const workspaceItems: SidebarItem[] = [
  {
    label: 'Overview',
    path: '/worker/dashboard',
    icon: LayoutDashboard,
  },
  {
    label: 'Find Jobs',
    path: '/worker/jobs',
    icon: Search,
  },
  {
    label: 'My Applications',
    path: '/worker/applications',
    icon: BriefcaseBusiness,
  },
  {
    label: 'Resume ATS Score',
    path: '/worker/resume',
    icon: FileText,
  },
  {
    label: 'Messages',
    path: '/worker/messages',
    icon: MessageCircle,
  },
  {
    label: 'My Profile',
    path: '/worker/profile',
    icon: UserRound,
  },
];

// const careerItems: SidebarItem[] = [
//   {
//     label: 'AI Resume Analysis',
//     path: '/worker/resume-analysis',
//     icon: BrainCircuit,
//     comingSoon: true,
//   },
//   {
//     label: 'AI Resume Improvement',
//     path: '/worker/resume-improvement',
//     icon: Sparkles,
//     comingSoon: true,
//   },
//   {
//     label: 'AI Interview Preparation',
//     path: '/worker/interview',
//     icon: Video,
//     comingSoon: true,
//   },
// ];

// const communicationItems: SidebarItem[] = [
//   {
//     label: 'Messages',
//     path: '/worker/messages',
//     icon: MessageCircle,
//     comingSoon: true,
//   },
//   {
//     label: 'Notifications',
//     path: '/worker/notifications',
//     icon: Bell,
//     comingSoon: true,
//   },
// ];

function SidebarSection({ title, items }: { title: string; items: SidebarItem[] }) {
  const { unreadMessageCount } = useNotifications();

  return (
    <div className="mb-7">
      <h3 className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
        {title}
      </h3>

      <nav className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon;

          if (item.comingSoon) {
            return (
              <div
                key={item.label}
                className="flex cursor-not-allowed items-center justify-between gap-2 rounded-xl px-3 py-3 text-sm text-slate-400"
                title="This feature is coming soon"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Icon size={18} className="shrink-0" />
                  <span className="truncate">{item.label}</span>
                </div>

                <span className="shrink-0 rounded-md bg-slate-100 px-2 py-1 text-[9px] font-semibold uppercase tracking-wide text-slate-500">
                  Soon
                </span>
              </div>
            );
          }

          return (
            <NavLink
              key={item.label}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-blue-600'
                }`
              }
            >
              <Icon size={18} />
              <span className="flex-1">{item.label}</span>

              {item.label === 'Messages' && unreadMessageCount > 0 && (
                <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1.5 text-[10px] font-bold text-white">
                  {unreadMessageCount > 99 ? '99+' : unreadMessageCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}

export default function WorkerSidebar() {
  return (
    <aside className="w-full shrink-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:w-64">
      <div className="mb-7 border-b border-slate-100 px-3 pb-5">
        <h2 className="text-lg font-bold text-slate-900">Candidate Portal</h2>
        <p className="mt-1 text-xs text-slate-500">Manage your career journey</p>
      </div>

      <SidebarSection title="Workspace" items={workspaceItems} />

      {/* <SidebarSection title="Career Tools" items={careerItems} /> */}

      {/* <SidebarSection title="Communication" items={communicationItems} /> */}

      {/* <div className="rounded-xl bg-blue-50 p-4">
        <div className="mb-2 flex items-center gap-2 text-blue-700">
          <Sparkles size={17} />
          <span className="text-sm font-semibold">More opportunities ahead</span>
        </div>
        <p className="text-xs leading-relaxed text-blue-600">
          AI-powered career tools and communication features are coming soon.
        </p>
      </div> */}
    </aside>
  );
}
