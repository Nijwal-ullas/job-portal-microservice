import type { ReactNode } from 'react';

import WorkerHeader from '../components/common/AppHeader';
import WorkerSidebar from '../components/worker/WorkerSidebar';
import WorkerFooter from '../components/common/AppFooter';

interface WorkerLayoutProps {
  children: ReactNode;
  showSidebar?: boolean;
}

const WorkerLayout = ({ children, showSidebar = false }: WorkerLayoutProps) => {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <WorkerHeader />

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 lg:flex-row lg:px-6">
        {showSidebar && (
          <aside className="sticky top-24 h-fit shrink-0 self-start lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
            <WorkerSidebar />
          </aside>
        )}

        <main className="min-w-0 flex-1">{children}</main>
      </div>

      <WorkerFooter />
    </div>
  );
};

export default WorkerLayout;
