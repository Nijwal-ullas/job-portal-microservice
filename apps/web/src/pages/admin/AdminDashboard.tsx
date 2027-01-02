import { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Building2,
  Clock,
  RefreshCw,
  TrendingUp,
  ShieldCheck,
  Activity,
  FileText,
  UserCheck,
  UserX,
  Briefcase,
} from 'lucide-react';

import {
  getAllRecruiters,
  getAllWorkers,
  getAllApplicationsForAdmin,
  type AdminRecruiter,
  type AdminWorker,
  type AdminWorkerApplication,
} from '../../services/adminService';

const AdminDashboard = () => {
  const [recruiters, setRecruiters] = useState<AdminRecruiter[]>([]);
  const [workers, setWorkers] = useState<AdminWorker[]>([]);
  const [applications, setApplications] = useState<AdminWorkerApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError('');

        const [recruiterData, workerData, applicationData] = await Promise.all([
          getAllRecruiters(),
          getAllWorkers(),
          getAllApplicationsForAdmin(),
        ]);

        if (active) {
          setRecruiters(recruiterData);
          setWorkers(workerData);
          setApplications(applicationData);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadDashboard();

    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(
    () => ({
      totalRecruiters: recruiters.length,
      approvedRecruiters: recruiters.filter((item) => item.approvalStatus === 'APPROVED').length,
      pendingRecruiters: recruiters.filter((item) => item.approvalStatus === 'PENDING').length,
      rejectedRecruiters: recruiters.filter((item) => item.approvalStatus === 'REJECTED').length,

      totalWorkers: workers.length,
      activeWorkers: workers.filter((item) => item.accountStatus === 'ACTIVE').length,
      suspendedWorkers: workers.filter((item) => item.accountStatus === 'SUSPENDED').length,

      totalApplications: applications.length,
      pendingApplications: applications.filter((item) => item.status === 'PENDING').length,
      shortlistedApplications: applications.filter((item) => item.status === 'SHORTLISTED').length,
      interviewApplications: applications.filter((item) => item.status === 'INTERVIEW').length,
      selectedApplications: applications.filter((item) => item.status === 'SELECTED').length,
      rejectedApplications: applications.filter((item) => item.status === 'REJECTED').length,
    }),
    [recruiters, workers, applications]
  );

  const statCards = [
    {
      label: 'Total Recruiters',
      value: stats.totalRecruiters,
      icon: Building2,
      color: 'text-blue-400',
      background: 'bg-blue-500/10',
      description: 'Registered recruiter accounts',
    },
    {
      label: 'Total Candidates',
      value: stats.totalWorkers,
      icon: Users,
      color: 'text-emerald-400',
      background: 'bg-emerald-500/10',
      description: 'Registered candidate accounts',
    },
    {
      label: 'Total Applications',
      value: stats.totalApplications,
      icon: FileText,
      color: 'text-purple-400',
      background: 'bg-purple-500/10',
      description: 'Applications submitted',
    },
    {
      label: 'Pending Recruiters',
      value: stats.pendingRecruiters,
      icon: Clock,
      color: 'text-amber-400',
      background: 'bg-amber-500/10',
      description: 'Awaiting verification',
    },
  ];

  const applicationStatuses = [
    {
      label: 'Pending',
      value: stats.pendingApplications,
      color: 'bg-amber-400',
    },
    {
      label: 'Shortlisted',
      value: stats.shortlistedApplications,
      color: 'bg-blue-400',
    },
    {
      label: 'Interview',
      value: stats.interviewApplications,
      color: 'bg-purple-400',
    },
    {
      label: 'Selected',
      value: stats.selectedApplications,
      color: 'bg-emerald-400',
    },
    {
      label: 'Rejected',
      value: stats.rejectedApplications,
      color: 'bg-red-400',
    },
  ];

  const recentRecruiters = [...recruiters].slice(0, 5);

  const recentApplications = [...applications]
    .sort((a, b) => {
      return new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime();
    })
    .slice(0, 5);

  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-blue-400">
            <ShieldCheck size={15} />
            Platform Administration
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Admin Dashboard
          </h1>

          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Monitor candidates, recruiters, applications and overall job portal activity from one
            central dashboard.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start rounded-full border border-emerald-500/20 bg-emerald-500/10 px-4 py-2 text-xs font-medium text-emerald-400 md:self-auto">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          Admin system active
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      <section>
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-slate-200">Platform Overview</h2>
          <p className="mt-1 text-xs text-slate-500">Overall statistics from your database</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-800 bg-[#111b30] py-14 text-sm text-slate-400">
            <RefreshCw size={18} className="animate-spin" />
            Loading platform statistics...
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {statCards.map((card) => {
              const Icon = card.icon;

              return (
                <div
                  key={card.label}
                  className="rounded-2xl border border-slate-800 bg-[#111b30] p-5 transition hover:border-slate-700"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-slate-400">{card.label}</p>
                      <p className="mt-4 text-3xl font-bold text-white">{card.value}</p>
                    </div>

                    <div className={`rounded-xl p-3 ${card.background}`}>
                      <Icon size={21} className={card.color} />
                    </div>
                  </div>

                  <p className="mt-5 flex items-center gap-2 text-xs text-slate-500">
                    <TrendingUp size={14} />
                    {card.description}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-[#111b30] p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-white">Candidate Management</h2>
              <p className="mt-1 text-xs text-slate-400">Candidate account overview</p>
            </div>

            <Users size={21} className="text-emerald-400" />
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4">
            <div className="rounded-xl bg-slate-900/70 p-4">
              <UserCheck className="mb-3 text-emerald-400" size={20} />
              <p className="text-2xl font-bold text-white">{loading ? '—' : stats.activeWorkers}</p>
              <p className="mt-1 text-xs text-slate-400">Active Candidates</p>
            </div>

            <div className="rounded-xl bg-slate-900/70 p-4">
              <UserX className="mb-3 text-red-400" size={20} />
              <p className="text-2xl font-bold text-white">
                {loading ? '—' : stats.suspendedWorkers}
              </p>
              <p className="mt-1 text-xs text-slate-400">Suspended Candidates</p>
            </div>
          </div>

          <div className="mt-5 border-t border-slate-800 pt-4">
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Total Candidates</span>
              <span className="font-semibold text-white">{loading ? '—' : stats.totalWorkers}</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111b30] p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-white">Recruiter Management</h2>
              <p className="mt-1 text-xs text-slate-400">Company verification overview</p>
            </div>

            <Building2 size={21} className="text-blue-400" />
          </div>

          <div className="mt-6 space-y-5">
            {[
              {
                label: 'Approved',
                value: stats.approvedRecruiters,
                color: 'bg-emerald-400',
              },
              {
                label: 'Pending',
                value: stats.pendingRecruiters,
                color: 'bg-amber-400',
              },
              {
                label: 'Rejected',
                value: stats.rejectedRecruiters,
                color: 'bg-red-400',
              },
            ].map((item) => {
              const percentage =
                stats.totalRecruiters === 0 ? 0 : (item.value / stats.totalRecruiters) * 100;

              return (
                <div key={item.label}>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="text-slate-300">{item.label}</span>
                    <span className="font-semibold text-white">{loading ? '—' : item.value}</span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full ${item.color}`}
                      style={{ width: `${loading ? 0 : percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-7 border-t border-slate-800 pt-4">
            <p className="text-xs text-slate-500">
              Total recruiter accounts: {loading ? '—' : stats.totalRecruiters}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-800 bg-[#111b30] p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-white">Application Analytics</h2>
            <p className="mt-1 text-xs text-slate-400">
              Overview of candidate application progress
            </p>
          </div>

          <Briefcase size={21} className="text-purple-400" />
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {applicationStatuses.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-slate-800 bg-slate-900/50 p-4"
            >
              <div className={`mb-3 h-2 w-2 rounded-full ${item.color}`} />

              <p className="text-2xl font-bold text-white">{loading ? '—' : item.value}</p>

              <p className="mt-1 text-xs text-slate-400">{item.label}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
          <span className="text-sm text-slate-400">Total Applications</span>
          <span className="text-lg font-bold text-white">
            {loading ? '—' : stats.totalApplications}
          </span>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#111b30]">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-800 px-6 py-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-semibold text-white">Recent Recruiter Profiles</h2>
            <p className="mt-1 text-xs text-slate-400">Latest recruiter records</p>
          </div>

          <span className="text-xs text-slate-500">
            {loading ? '—' : recruiters.length} total records
          </span>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-400">
            Loading recruiter profiles...
          </div>
        ) : recentRecruiters.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <Building2 className="mx-auto text-slate-600" size={30} />
            <p className="mt-3 text-sm font-medium text-slate-300">No recruiter profiles yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left">
              <thead className="bg-slate-900/50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-semibold">Company</th>
                  <th className="px-6 py-4 font-semibold">Recruiter</th>
                  <th className="px-6 py-4 font-semibold">Location</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {recentRecruiters.map((recruiter) => (
                  <tr key={recruiter.id} className="transition hover:bg-slate-800/30">
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-white">{recruiter.companyName}</p>
                      <p className="mt-1 text-xs text-slate-500">{recruiter.industry}</p>
                    </td>

                    <td className="px-6 py-4">
                      <p className="text-sm text-slate-300">{recruiter.recruiterName}</p>
                      <p className="mt-1 text-xs text-slate-500">{recruiter.companyEmail}</p>
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-400">{recruiter.location}</td>

                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-[10px] font-semibold ${
                          recruiter.approvalStatus === 'APPROVED'
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : recruiter.approvalStatus === 'REJECTED'
                              ? 'bg-red-500/10 text-red-400'
                              : 'bg-amber-500/10 text-amber-400'
                        }`}
                      >
                        {recruiter.approvalStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#111b30]">
        <div className="border-b border-slate-800 px-6 py-5">
          <h2 className="font-semibold text-white">Recent Applications</h2>
          <p className="mt-1 text-xs text-slate-400">Latest submitted candidate applications</p>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-slate-400">Loading applications...</div>
        ) : recentApplications.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-400">
            No applications available.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[550px] text-left">
              <thead className="bg-slate-900/50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-semibold">Candidate ID</th>
                  <th className="px-6 py-4 font-semibold">Application Date</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {recentApplications.map((application) => (
                  <tr key={application.id} className="hover:bg-slate-800/30">
                    <td className="px-6 py-4 text-sm text-slate-300">{application.workerId}</td>

                    <td className="px-6 py-4 text-sm text-slate-400">
                      {application.createdAt
                        ? new Date(application.createdAt).toLocaleDateString()
                        : 'Date unavailable'}
                    </td>

                    <td className="px-6 py-4">
                      <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-400">
                        {application.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-[#111b30] p-5">
        <div className="rounded-xl bg-blue-500/10 p-3">
          <Activity size={21} className="text-blue-400" />
        </div>

        <div>
          <p className="text-sm font-semibold text-white">Platform Operations</p>
          <p className="mt-1 text-xs text-slate-400">
            Monitor accounts, recruiter verification and application activity.
          </p>
        </div>
      </section>
    </div>
  );
};

export default AdminDashboard;
