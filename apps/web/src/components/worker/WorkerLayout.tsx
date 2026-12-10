import type { ReactNode } from 'react';
import WorkerHeader from './WorkerHeader';
import WorkerFooter from './WorkerFooter';

interface WorkerLayoutProps {
  children: ReactNode;
}

const WorkerLayout = ({ children }: WorkerLayoutProps) => {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <WorkerHeader />

      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-8">{children}</main>

      <WorkerFooter />
    </div>
  );
};

export default WorkerLayout;
