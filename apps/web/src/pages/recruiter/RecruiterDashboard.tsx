import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Briefcase,
  PlusCircle,
  CheckCircle,
  XCircle,
  FileText,
  ArrowRight,
  TrendingUp,
  Sparkles,
  Clock,
  ShieldCheck,
  ShieldAlert,
  UserCircle,
  Loader2,
} from 'lucide-react';

import { useAuth } from '../../hooks/useAuth';
import { getMyJobs } from '../../services/jobService';
import { getRecruiterApplications } from '../../services/applicationService';
import { getMyRecruiterProfile } from '../../services/profileService';
import type { RecruiterProfile } from '../../services/profileService';
import RecruiterLayout from '../../layouts/RecruiterLayout';

interface DashboardStats {
  totalJobs: number;
  publishedJobs: number;
  closedJobs: number;
  totalApplications: number;
}

const RecruiterDashboard = () => {
  const { user } = useAuth();

  const [stats, setStats] = useState<DashboardStats>({
    totalJobs: 0,
    publishedJobs: 0,
    closedJobs: 0,
    totalApplications: 0,
  });

  const [profile, setProfile] = useState<RecruiterProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const fetchDashboardData = async () => {
      try {
        const profilePromise = getMyRecruiterProfile();
        const jobsPromise = getMyJobs();
        const applicationsPromise = getRecruiterApplications();

        const [profileResult, jobsResult, applicationsResult] = await Promise.allSettled([
          profilePromise,
          jobsPromise,
          applicationsPromise,
        ]);

        if (cancelled) return;

        if (profileResult.status === 'fulfilled') {
          setProfile(profileResult.value);
        } else {
          console.error('Failed to load recruiter profile:', profileResult.reason);
          setProfile(null);
        }

        if (jobsResult.status === 'fulfilled' && applicationsResult.status === 'fulfilled') {
          const jobs = jobsResult.value;
          const applications = applicationsResult.value;

          setStats({
            totalJobs: jobs.length,
            publishedJobs: jobs.filter((job) => job.status === 'PUBLISHED').length,
            closedJobs: jobs.filter((job) => job.status === 'CLOSED').length,
            totalApplications: applications.length,
          });
        } else {
          setError('Unable to load some dashboard statistics. Please try again.');
        }
      } catch (err) {
        console.error('Failed to load recruiter dashboard:', err);

        if (!cancelled) {
          setError('Unable to load dashboard information. Please try again.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setProfileLoading(false);
        }
      }
    };

    void fetchDashboardData();

    return () => {
      cancelled = true;
    };
  }, []);

  const approvalStatus = profile?.approvalStatus;

  const isApproved = approvalStatus === 'APPROVED';

  const statusConfig = {
    PENDING: {
      title: 'Waiting for Admin Approval',
      description:
        'Your recruiter profile has been submitted successfully. Our admin team is reviewing your information. You can create and publish jobs once your profile is approved.',
      icon: Clock,
      container: 'border-amber-200 bg-amber-50',
      iconColor: 'text-amber-600',
      titleColor: 'text-amber-900',
      textColor: 'text-amber-800',
      badge: 'bg-amber-100 text-amber-800',
    },
    APPROVED: {
      title: 'Your Recruiter Profile Is Approved!',
      description:
        'Congratulations! Your profile has been approved by the administrator. You can now create and publish job opportunities.',
      icon: ShieldCheck,
      container: 'border-emerald-200 bg-emerald-50',
      iconColor: 'text-emerald-600',
      titleColor: 'text-emerald-900',
      textColor: 'text-emerald-800',
      badge: 'bg-emerald-100 text-emerald-800',
    },
    REJECTED: {
      title: 'Recruiter Profile Rejected',
      description:
        'Unfortunately, the administrator has rejected your recruiter profile. Please contact the admin team for further information.',
      icon: ShieldAlert,
      container: 'border-red-200 bg-red-50',
      iconColor: 'text-red-600',
      titleColor: 'text-red-900',
      textColor: 'text-red-800',
      badge: 'bg-red-100 text-red-800',
    },
  };

  const status = approvalStatus ? statusConfig[approvalStatus] : null;
  const StatusIcon = status?.icon;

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
    <RecruiterLayout>
      <div className="min-h-full bg-slate-50 px-4 py-8 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">
                  Recruiter Workspace
                </p>
              </div>

              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
                Dashboard
              </h1>

              <p className="mt-2 text-sm text-slate-500 sm:text-base">
                Welcome back, {user?.name || 'Recruiter'}! Here's your hiring overview.
              </p>
            </div>

            {isApproved ? (
              <Link
                to="/recruiter/jobs/create"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                <PlusCircle size={18} />
                Create New Job
              </Link>
            ) : (
              <Link
                to="/recruiter/profile"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
              >
                <UserCircle size={18} />
                View Recruiter Profile
              </Link>
            )}
          </header>

          {profileLoading ? (
            <div className="mt-8 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
              <Loader2 size={20} className="animate-spin text-blue-600" />
              Checking your recruiter approval status...
            </div>
          ) : status && StatusIcon ? (
            <section className={`mt-8 rounded-2xl border p-6 ${status.container}`}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <div className={`rounded-xl bg-white p-3 ${status.iconColor}`}>
                  <StatusIcon size={28} />
                </div>

                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className={`text-lg font-bold ${status.titleColor}`}>{status.title}</h2>

                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${status.badge}`}>
                      {approvalStatus}
                    </span>
                  </div>

                  <p className={`mt-2 max-w-3xl text-sm leading-6 ${status.textColor}`}>
                    {status.description}
                  </p>

                  {approvalStatus === 'PENDING' && (
                    <p className="mt-3 text-xs font-semibold text-amber-800">
                      Job creation is currently disabled until admin approval.
                    </p>
                  )}

                  {approvalStatus === 'REJECTED' && (
                    <Link
                      to="/recruiter/profile"
                      className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-red-800 underline"
                    >
                      Review Your Profile
                      <ArrowRight size={16} />
                    </Link>
                  )}
                </div>
              </div>
            </section>
          ) : (
            <section className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-6">
              <h2 className="font-bold text-amber-900">Recruiter Profile Not Found</h2>
              <p className="mt-2 text-sm text-amber-800">
                Please create your recruiter profile and submit it for admin approval before
                creating jobs.
              </p>
              <Link
                to="/recruiter/profile"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Complete Profile
                <ArrowRight size={16} />
              </Link>
            </section>
          )}

          {error && (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          <section className="mt-10">
            <div className="mb-5 flex items-center gap-2">
              <TrendingUp size={20} className="text-slate-700" />
              <h2 className="text-lg font-bold text-slate-900">Hiring Overview</h2>
            </div>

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

          <section className="mt-10">
            <div className="mb-5">
              <h2 className="text-lg font-bold text-slate-900">Quick Actions</h2>
              <p className="mt-1 text-sm text-slate-500">Manage your recruitment activities.</p>
            </div>

            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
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

              {isApproved ? (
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
              ) : (
                <Link
                  to="/recruiter/profile"
                  className="rounded-2xl border border-amber-200 bg-amber-50 p-6 transition hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <div className="rounded-xl bg-white p-3 text-amber-600">
                      <Clock size={25} />
                    </div>
                    <ArrowRight size={20} className="text-amber-600" />
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-amber-900">Awaiting Approval</h3>
                  <p className="mt-2 text-sm leading-6 text-amber-800">
                    Job creation will be available after your recruiter profile is approved.
                  </p>
                </Link>
              )}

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
                  View and manage your existing job postings.
                </p>
              </Link>
            </div>
          </section>

          <section className="mt-10 overflow-hidden rounded-2xl bg-gradient-to-r from-blue-700 to-indigo-700 p-6 text-white shadow-sm sm:p-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles size={20} />
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-100">
                    Coming Soon
                  </span>
                </div>

                <h2 className="mt-3 text-2xl font-bold">AI-powered recruitment</h2>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-100">
                  Discover smarter hiring with AI candidate matching, resume screening, interview
                  question generation and candidate evaluation.
                </p>
              </div>

              <div className="shrink-0 rounded-2xl border border-white/20 bg-white/10 p-4">
                <Sparkles size={38} />
              </div>
            </div>
          </section>

          <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">Account Information</h2>

            <div className="mt-5 grid gap-5 sm:grid-cols-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Name
                </p>
                <p className="mt-2 font-medium text-slate-800">{user?.name || 'Not available'}</p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Email
                </p>
                <p className="mt-2 break-all font-medium text-slate-800">
                  {user?.email || 'Not available'}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Role
                </p>
                <p className="mt-2 font-medium text-slate-800">{user?.role || 'RECRUITER'}</p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </RecruiterLayout>
  );
};

export default RecruiterDashboard;
