import { Link } from 'react-router-dom';
import { Bot, BriefcaseBusiness, FileText, UserRound } from 'lucide-react';

const WorkerFooter = () => {
  return (
    <footer className="mt-auto bg-[#101a32] text-slate-300">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-6 py-12 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div className="sm:col-span-2 lg:col-span-2">
          <Link to="/worker/dashboard" className="inline-flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Bot size={22} />
            </div>
            <span className="text-xl font-extrabold text-white">
              SkillConnect <span className="text-blue-400">AI</span>
            </span>
          </Link>

          <p className="mt-4 max-w-md text-sm leading-7 text-slate-400">
            Connecting talented professionals with meaningful career opportunities and helping
            recruiters discover the right talent.
          </p>
        </div>

        <div>
          <h3 className="font-semibold text-white">Your Workspace</h3>
          <ul className="mt-4 space-y-3 text-sm text-slate-400">
            <li>
              <Link to="/worker/dashboard" className="hover:text-white">
                Dashboard
              </Link>
            </li>
            <li>
              <Link to="/worker/jobs" className="hover:text-white">
                Find Jobs
              </Link>
            </li>
            <li>
              <Link to="/worker/applications" className="hover:text-white">
                My Applications
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-semibold text-white">Your Account</h3>
          <ul className="mt-4 space-y-3 text-sm text-slate-400">
            <li>
              <Link
                to="/worker/profile"
                className="inline-flex items-center gap-2 hover:text-white"
              >
                <UserRound size={15} />
                Profile & Resume
              </Link>
            </li>
            <li className="flex items-center gap-2">
              <BriefcaseBusiness size={15} />
              Career Opportunities
            </li>
            <li className="flex items-center gap-2">
              <FileText size={15} />
              Application Tracking
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-3 px-6 py-5 text-xs text-slate-500 sm:flex-row lg:px-8">
          <p>© {new Date().getFullYear()} SkillConnect AI. All rights reserved.</p>
          <p>Built to connect talent with opportunity.</p>
        </div>
      </div>
    </footer>
  );
};

export default WorkerFooter;
