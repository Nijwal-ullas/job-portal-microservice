import type { ReactNode } from 'react';

import WorkerHeader from '../components/worker/WorkerHeader';
import WorkerSidebar from '../components/worker/WorkerSidebar';
import WorkerFooter from '../components/worker/WorkerFooter';

interface WorkerLayoutProps {
  children: ReactNode;
  showSidebar?: boolean;
}

const WorkerLayout = ({ children, showSidebar = false }: WorkerLayoutProps) => {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <WorkerHeader />

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 lg:flex-row lg:px-6">
        {showSidebar && <WorkerSidebar />}

        <main className="min-w-0 flex-1">{children}</main>
      </div>

      <WorkerFooter />
    </div>
  );
};

export default WorkerLayout;
