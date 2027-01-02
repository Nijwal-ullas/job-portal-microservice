import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  FileText,
  Search,
  UserRound,
  TrendingUp,
} from 'lucide-react';

import WorkerLayout from '../../layouts/WorkerLayout';
import { useAuth } from '../../hooks/useAuth';
import { getMyApplications, type MyApplication } from '../../services/applicationService';

const WorkerDashboard = () => {
  const { user } = useAuth();

  const [applications, setApplications] = useState<MyApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isActive = true;

    const fetchApplications = async () => {
      try {
        setLoading(true);
        setError('');

        const data = await getMyApplications();

        if (isActive) {
          setApplications(data);
        }
      } catch (err) {
        console.error('Failed to load candidate applications:', err);

        if (isActive) {
          setError('Unable to load your application statistics. Please try again.');
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    void fetchApplications();

    return () => {
      isActive = false;
    };
  }, []);

  const activeApplications = applications.filter(
    (application) => application.status !== 'WITHDRAWN'
  );

  const shortlisted = activeApplications.filter(
    (application) => application.status === 'SHORTLISTED'
  ).length;

  const interviews = activeApplications.filter(
    (application) => application.status === 'INTERVIEW'
  ).length;

  const selected = activeApplications.filter(
    (application) => application.status === 'SELECTED'
  ).length;

  const pending = activeApplications.filter(
    (application) => application.status === 'PENDING'
  ).length;

  const recentApplications = [...activeApplications].slice(-5).reverse();

  const getStatusStyle = (status: MyApplication['status']) => {
    switch (status) {
      case 'SHORTLISTED':
        return 'bg-blue-50 text-blue-700 ring-blue-600/10';
      case 'SELECTED':
        return 'bg-emerald-50 text-emerald-700 ring-emerald-600/10';
      case 'INTERVIEW':
        return 'bg-violet-50 text-violet-700 ring-violet-600/10';
      case 'REJECTED':
        return 'bg-red-50 text-red-700 ring-red-600/10';
      case 'WITHDRAWN':
        return 'bg-slate-100 text-slate-600 ring-slate-500/10';
      default:
        return 'bg-amber-50 text-amber-700 ring-amber-600/10';
    }
  };

  const stats = [
    {
      label: 'Total Applications',
      value: activeApplications.length,
      icon: BriefcaseBusiness,
      iconStyle: 'bg-blue-50 text-blue-600',
      description: 'Applications submitted',
    },
    {
      label: 'Shortlisted',
      value: shortlisted,
      icon: CheckCircle2,
      iconStyle: 'bg-emerald-50 text-emerald-600',
      description: 'Moved to shortlist',
    },
    {
      label: 'Interviews',
      value: interviews,
      icon: Clock3,
      iconStyle: 'bg-violet-50 text-violet-600',
      description: 'Interview stage',
    },
    {
      label: 'Selected',
      value: selected,
      icon: TrendingUp,
      iconStyle: 'bg-orange-50 text-orange-600',
      description: 'Selected applications',
    },
  ];

  return (
    <WorkerLayout showSidebar>
      <div className="space-y-7">
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#101a32] via-[#172c50] to-blue-900 px-6 py-8 text-white shadow-lg shadow-blue-950/10 sm:px-8 sm:py-10">
          <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border-[35px] border-white/5" />
          <div className="pointer-events-none absolute -bottom-28 right-36 h-64 w-64 rounded-full bg-blue-400/10 blur-3xl" />

          <div className="relative z-10 flex flex-col justify-between gap-7 md:flex-row md:items-center">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-blue-100">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Your candidate workspace
              </span>

              <h1 className="mt-5 text-2xl font-bold tracking-tight sm:text-3xl">
                Welcome back, {user?.name?.split(' ')[0] || 'Candidate'}!
              </h1>

              <p className="mt-3 max-w-lg text-sm leading-6 text-blue-100/80 sm:text-base">
                Keep track of your applications, explore new opportunities and take the next step in
                your career.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/worker/jobs"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-blue-800 shadow-sm transition hover:bg-blue-50"
                >
                  <Search size={17} />
                  Explore Jobs
                  <ArrowRight size={16} />
                </Link>

                <Link
                  to="/worker/profile"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15"
                >
                  <UserRound size={17} />
                  Manage Profile
                </Link>
              </div>
            </div>

            <div className="hidden h-36 w-36 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 md:flex">
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-white/10">
                <BriefcaseBusiness size={43} className="text-blue-100" />
              </div>
            </div>
          </div>
        </section>

        {error && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="shrink-0 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        <section>
          <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Application Overview</h2>
              <p className="mt-1 text-sm text-slate-500">
                A snapshot of your current job applications.
              </p>
            </div>
            <Link
              to="/worker/applications"
              className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              View all applications <ArrowRight size={15} />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <div className={`rounded-xl p-3 ${stat.iconStyle}`}>
                      <Icon size={21} />
                    </div>
                    <span className="text-xs font-medium text-slate-400">Overview</span>
                  </div>

                  <p className="mt-5 text-sm font-medium text-slate-500">{stat.label}</p>
                  <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
                    {loading ? '—' : stat.value}
                  </p>
                  <p className="mt-2 text-xs text-slate-400">{stat.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-6">
              <div>
                <h2 className="font-bold text-slate-900">Recent Applications</h2>
                <p className="mt-1 text-xs text-slate-500">Your latest application activity</p>
              </div>
              <Link
                to="/worker/applications"
                className="text-sm font-semibold text-blue-600 hover:underline"
              >
                View all
              </Link>
            </div>

            {loading ? (
              <div className="space-y-4 p-6">
                {[1, 2, 3].map((item) => (
                  <div key={item} className="flex animate-pulse items-center gap-3">
                    <div className="h-11 w-11 rounded-xl bg-slate-100" />
                    <div className="flex-1">
                      <div className="h-3 w-32 rounded bg-slate-100" />
                      <div className="mt-2 h-2.5 w-24 rounded bg-slate-100" />
                    </div>
                  </div>
                ))}
              </div>
            ) : recentApplications.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                  <FileText size={26} />
                </div>
                <h3 className="mt-4 font-semibold text-slate-800">No applications yet</h3>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-slate-500">
                  Once you apply for a job, your application activity will appear here.
                </p>
                <Link
                  to="/worker/jobs"
                  className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:underline"
                >
                  Browse available jobs <ArrowRight size={15} />
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 px-5 sm:px-6">
                {recentApplications.map((application) => (
                  <div
                    key={application.id}
                    className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <BriefcaseBusiness size={19} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          Job application
                        </p>
                        <p className="mt-1 truncate text-xs text-slate-500">
                          Application ID: {application.id}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`w-fit shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${getStatusStyle(
                        application.status
                      )}`}
                    >
                      {application.status.replaceAll('_', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="font-bold text-slate-900">Application Status</h2>
            <p className="mt-1 text-xs text-slate-500">Current status breakdown</p>

            {loading ? (
              <p className="mt-6 text-sm text-slate-400">Loading status...</p>
            ) : (
              <div className="mt-6 space-y-5">
                <div>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="text-slate-600">Pending</span>
                    <span className="font-semibold text-slate-800">{pending}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-amber-400"
                      style={{
                        width: `${activeApplications.length ? (pending / activeApplications.length) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="text-slate-600">Shortlisted</span>
                    <span className="font-semibold text-slate-800">{shortlisted}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-500"
                      style={{
                        width: `${activeApplications.length ? (shortlisted / activeApplications.length) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="text-slate-600">Interviews</span>
                    <span className="font-semibold text-slate-800">{interviews}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-violet-500"
                      style={{
                        width: `${activeApplications.length ? (interviews / activeApplications.length) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="text-slate-600">Selected</span>
                    <span className="font-semibold text-slate-800">{selected}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{
                        width: `${activeApplications.length ? (selected / activeApplications.length) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-4">
                  <p className="text-xs leading-5 text-slate-500">
                    Withdrawn applications are excluded from this breakdown.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-blue-100 bg-blue-50/70 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-bold text-slate-900">Keep your profile up to date</h2>
              <p className="mt-1 max-w-xl text-sm leading-6 text-slate-600">
                Make sure your professional details, skills and resume are current so recruiters can
                review your experience.
              </p>
            </div>
            <Link
              to="/worker/profile"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Update Profile <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </div>
    </WorkerLayout>
  );
};

export default WorkerDashboard;
