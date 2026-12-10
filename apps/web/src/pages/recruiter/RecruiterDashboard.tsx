import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  LogOut,
  Briefcase,
  PlusCircle,
  CheckCircle,
  XCircle,
  FileText,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';

import { useAuth } from '../../hooks/useAuth';
import { getMyJobs } from '../../services/jobService';
import { getRecruiterApplications } from '../../services/applicationService';

interface DashboardStats {
  totalJobs: number;
  publishedJobs: number;
  closedJobs: number;
  totalApplications: number;
}

const RecruiterDashboard = () => {
  const { user, logout } = useAuth();

  const [stats, setStats] = useState<DashboardStats>({
    totalJobs: 0,
    publishedJobs: 0,
    closedJobs: 0,
    totalApplications: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const fetchDashboardData = async () => {
      try {
        const [jobs, applications] = await Promise.all([getMyJobs(), getRecruiterApplications()]);

        if (cancelled) return;

        setStats({
          totalJobs: jobs.length,
          publishedJobs: jobs.filter((job) => job.status === 'PUBLISHED').length,
          closedJobs: jobs.filter((job) => job.status === 'CLOSED').length,
          totalApplications: applications.length,
        });
      } catch (err) {
        console.error('Failed to load recruiter dashboard:', err);

        if (!cancelled) {
          setError('Unable to load dashboard statistics.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void fetchDashboardData();

    return () => {
      cancelled = true;
    };
  }, []);

  const statCards = [
    {
      title: 'Total Jobs',
      value: stats.totalJobs,
      icon: Briefcase,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      title: 'Published Jobs',
      value: stats.publishedJobs,
      icon: CheckCircle,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
    {
      title: 'Closed Jobs',
      value: stats.closedJobs,
      icon: XCircle,
      color: 'text-orange-600',
      bg: 'bg-orange-50',
    },
    {
      title: 'Applications',
      value: stats.totalApplications,
      icon: FileText,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
              Recruiter Workspace
            </p>

            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Dashboard</h1>

            <p className="mt-2 text-slate-500">
              Welcome back, {user?.name || 'Recruiter'}! Here's your hiring overview.
            </p>
          </div>

          <button
            onClick={() => void logout()}
            className="flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 sm:self-auto"
          >
            <LogOut size={18} />
            Logout
          </button>
        </header>

        {/* Statistics */}
        <section className="mt-10">
          <div className="mb-5 flex items-center gap-2">
            <TrendingUp size={20} className="text-slate-700" />
            <h2 className="text-lg font-bold text-slate-900">Hiring Overview</h2>
          </div>

          {error && (
            <p className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
              {error}
            </p>
          )}

          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {statCards.map((card) => {
              const Icon = card.icon;

              return (
                <div
                  key={card.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <div className={`rounded-xl p-3 ${card.bg}`}>
                      <Icon size={23} className={card.color} />
                    </div>

                    <span className="text-xs font-medium text-slate-400">Live count</span>
                  </div>

                  <p className="mt-5 text-sm font-medium text-slate-500">{card.title}</p>

                  <p className="mt-1 text-3xl font-bold text-slate-900">
                    {loading ? '...' : card.value}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Quick Actions */}
        <section className="mt-10">
          <h2 className="text-lg font-bold text-slate-900">Quick Actions</h2>

          <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            <Link
              to="/recruiter/applicants"
              className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
            >
              <div className="flex items-center justify-between">
                <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                  <Users size={25} />
                </div>

                <ArrowRight
                  size={20}
                  className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-600"
                />
              </div>

              <h3 className="mt-5 text-lg font-bold text-slate-900">Manage Applicants</h3>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Review candidate profiles, resumes and applications.
              </p>
            </Link>

            <Link
              to="/recruiter/jobs/create"
              className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg"
            >
              <div className="flex items-center justify-between">
                <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                  <PlusCircle size={25} />
                </div>

                <ArrowRight
                  size={20}
                  className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-emerald-600"
                />
              </div>

              <h3 className="mt-5 text-lg font-bold text-slate-900">Create a Job</h3>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Publish a new opportunity and find the right candidates.
              </p>
            </Link>

            <Link
              to="/recruiter/jobs"
              className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-purple-200 hover:shadow-lg"
            >
              <div className="flex items-center justify-between">
                <div className="rounded-xl bg-purple-50 p-3 text-purple-600">
                  <Briefcase size={25} />
                </div>

                <ArrowRight
                  size={20}
                  className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-purple-600"
                />
              </div>

              <h3 className="mt-5 text-lg font-bold text-slate-900">Your Jobs</h3>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                View, edit, manage and close your job postings.
              </p>
            </Link>
          </div>
        </section>

        {/* Account Details */}
        <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Account Information</h2>

          <div className="mt-5 grid gap-5 sm:grid-cols-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Name</p>
              <p className="mt-2 font-medium text-slate-800">{user?.name || 'Not available'}</p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Email</p>
              <p className="mt-2 break-all font-medium text-slate-800">
                {user?.email || 'Not available'}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Role</p>
              <p className="mt-2 font-medium text-slate-800">{user?.role || 'RECRUITER'}</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default RecruiterDashboard;
