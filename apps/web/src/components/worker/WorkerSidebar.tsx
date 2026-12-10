import { NavLink } from 'react-router-dom';

const WorkerSidebar = () => {
  const menuItems = [
    {
      label: 'Overview',
      path: '/worker/dashboard',
    },
    {
      label: 'Jobs & Careers',
      path: '/worker/jobs',
    },
    {
      label: 'My Applications & Offers',
      path: '/worker/applications',
    },
    {
      label: 'Resume ATS Profile',
      path: '/worker/resume',
    },
    {
      label: 'AI Interview',
      path: '/worker/interview',
    },
    {
      label: 'Messages',
      path: '/worker/messages',
    },
    {
      label: 'Notifications',
      path: '/worker/notifications',
    },
    {
      label: 'Profile Settings',
      path: '/worker/profile',
    },
  ];

  return (
    <aside className="w-full rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:w-64 lg:shrink-0">
      <div className="mb-5 border-b border-slate-100 pb-4">
        <h2 className="text-lg font-bold text-slate-900">Candidate Portal</h2>

        <p className="mt-1 text-xs text-slate-500">Manage your career journey</p>
      </div>

      <nav className="space-y-1">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/worker/dashboard'}
            className={({ isActive }) =>
              `block rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-blue-600'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};

export default WorkerSidebar;
