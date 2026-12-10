import { Link } from 'react-router-dom';
import { Bot, Mail } from 'lucide-react';

const WorkerFooter = () => {
  return (
    <footer className="bg-[#101a32] text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Link to="/worker/dashboard" className="flex items-center gap-2">
            <div className="rounded-lg bg-blue-600 p-2 text-white">
              <Bot size={22} />
            </div>

            <h2 className="text-xl font-bold text-white">
              SkillConnect <span className="text-blue-400">AI</span>
            </h2>
          </Link>

          <p className="mt-4 text-sm leading-6 text-slate-400">
            Connecting talented professionals with the right opportunities through intelligent
            recruitment.
          </p>

          <div className="mt-5">
            <a
              href="mailto:support@skillconnect.ai"
              aria-label="Email support"
              className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
            >
              <Mail size={19} />
              Contact Support
            </a>
          </div>
        </div>

        <div>
          <h3 className="font-semibold text-white">AI & Candidate Suite</h3>

          <ul className="mt-4 space-y-3 text-sm text-slate-400">
            <li>AI Interview Room</li>
            <li>Universal Job Openings</li>
            <li>ATS Resume Scorer</li>
            <li>Career Insights</li>
          </ul>
        </div>

        <div>
          <h3 className="font-semibold text-white">Recruiter & Enterprise</h3>

          <ul className="mt-4 space-y-3 text-sm text-slate-400">
            <li>Recruiter Portal</li>
            <li>Talent Management</li>
            <li>Candidate Scoring</li>
            <li>Hiring Analytics</li>
          </ul>
        </div>

        <div>
          <h3 className="font-semibold text-white">Trust & Transparency</h3>

          <p className="mt-4 text-sm leading-6 text-slate-400">
            Building a transparent and trusted hiring ecosystem for candidates and recruiters.
          </p>
        </div>
      </div>

      <div className="border-t border-slate-800">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 px-6 py-5 text-xs text-slate-500 sm:flex-row">
          <p>© 2026 SkillConnect AI. All rights reserved.</p>

          <div className="flex gap-5">
            <a href="#" className="hover:text-white">
              Privacy Policy
            </a>
            <a href="#" className="hover:text-white">
              Terms of Service
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default WorkerFooter;
