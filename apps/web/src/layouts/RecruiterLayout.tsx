import { useState } from 'react';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';

import AppHeader from '../components/common/AppHeader';
import AppFooter from '../components/common/AppFooter';
import RecruiterSidebar from '../components/recruiter/RecruiterSidebar';

interface RecruiterLayoutProps {
  children: ReactNode;
  showSidebar?: boolean;
}

const RecruiterLayout = ({ children, showSidebar = true }: RecruiterLayoutProps) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <AppHeader />

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 lg:flex-row lg:px-6">
        {showSidebar && (
          <>
            <aside className="w-full shrink-0 self-start lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:w-64 lg:overflow-y-auto">
              <div className="hidden lg:block">
                <RecruiterSidebar />
              </div>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="mb-4 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 shadow-sm lg:hidden"
              >
                <span>☰</span>
                Recruiter Menu
              </button>
            </aside>

            {mobileMenuOpen && (
              <div className="fixed inset-0 z-50 lg:hidden">
                <button
                  type="button"
                  aria-label="Close navigation"
                  onClick={() => setMobileMenuOpen(false)}
                  className="absolute inset-0 bg-slate-950/40"
                />

                <aside className="absolute inset-y-0 left-0 w-[290px] max-w-[85vw] overflow-y-auto bg-white shadow-2xl">
                  <div className="flex h-[72px] items-center justify-between border-b border-slate-100 px-5">
                    <span className="font-bold text-slate-900">Recruiter Menu</span>

                    <button
                      type="button"
                      onClick={() => setMobileMenuOpen(false)}
                      aria-label="Close menu"
                      className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  <div onClick={() => setMobileMenuOpen(false)}>
                    <RecruiterSidebar />
                  </div>
                </aside>
              </div>
            )}
          </>
        )}

        <main className="min-w-0 flex-1">{children}</main>
      </div>

      <AppFooter />
    </div>
  );
};

export default RecruiterLayout;
