import { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Building2,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  TrendingUp,
  ShieldCheck,
  Activity,
  ArrowUpRight,
} from 'lucide-react';

import { getAllRecruiters, type AdminRecruiter } from '../../services/adminService';

const AdminDashboard = () => {
  const [recruiters, setRecruiters] = useState<AdminRecruiter[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      try {
        const data = await getAllRecruiters();

        if (active) {
          setRecruiters(data);
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadData();

    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(
    () => ({
      total: recruiters.length,
      pending: recruiters.filter((item) => item.approvalStatus === 'PENDING').length,
      approved: recruiters.filter((item) => item.approvalStatus === 'APPROVED').length,
      rejected: recruiters.filter((item) => item.approvalStatus === 'REJECTED').length,
    }),
    [recruiters]
  );

  const statCards = [
    {
      label: 'Total Recruiters',
      value: stats.total,
      icon: Building2,
      color: 'text-blue-400',
      background: 'bg-blue-500/10',
    },
    {
      label: 'Pending Verification',
      value: stats.pending,
      icon: Clock,
      color: 'text-amber-400',
      background: 'bg-amber-500/10',
    },
    {
      label: 'Approved Recruiters',
      value: stats.approved,
      icon: CheckCircle2,
      color: 'text-emerald-400',
      background: 'bg-emerald-500/10',
    },
    {
      label: 'Rejected Recruiters',
      value: stats.rejected,
      icon: XCircle,
      color: 'text-red-400',
      background: 'bg-red-500/10',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Page heading */}
      <section className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-blue-400">
            <ShieldCheck size={15} />
            Operations Overview
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Dashboard Overview
          </h1>

          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Monitor your job portal, recruiter verification, and platform operations from one
            central dashboard.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start rounded-full border border-emerald-500/20 bg-emerald-500/10 px-4 py-2 text-xs font-medium text-emerald-400 md:self-auto">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          Admin system active
        </div>
      </section>

      {/* Statistics */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-200">Recruiter Statistics</h2>
          <span className="text-xs text-slate-500">Live profile data</span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-800 bg-[#111b30] py-14 text-sm text-slate-400">
            <RefreshCw size={18} className="animate-spin" />
            Loading recruiter statistics...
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

                  <div className="mt-5 flex items-center gap-2 text-xs text-slate-500">
                    <TrendingUp size={14} />
                    Current database count
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Operations and verification */}
      <section className="grid gap-5 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-[#111b30] p-6 xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-white">Recruiter Verification</h2>
              <p className="mt-1 text-xs text-slate-400">Current company verification overview</p>
            </div>

            <Building2 className="text-blue-400" size={21} />
          </div>

          {error ? (
            <div className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
              {error}
            </div>
          ) : loading ? (
            <div className="py-10 text-center text-sm text-slate-400">
              Loading verification data...
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              {[
                {
                  label: 'Approved',
                  value: stats.approved,
                  color: 'bg-emerald-400',
                },
                {
                  label: 'Pending',
                  value: stats.pending,
                  color: 'bg-amber-400',
                },
                {
                  label: 'Rejected',
                  value: stats.rejected,
                  color: 'bg-red-400',
                },
              ].map((item) => {
                const percentage = stats.total === 0 ? 0 : (item.value / stats.total) * 100;

                return (
                  <div key={item.label}>
                    <div className="mb-2 flex justify-between text-sm">
                      <span className="text-slate-300">{item.label}</span>
                      <span className="font-semibold text-white">{item.value}</span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full ${item.color}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-7 border-t border-slate-800 pt-5">
            <p className="text-xs text-slate-500">
              Recruiter verification is required before companies can publish jobs.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111b30] p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-white">Platform Operations</h2>
            <Activity size={20} className="text-blue-400" />
          </div>

          <div className="mt-6 space-y-5">
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-blue-500/10 p-2">
                <Users size={17} className="text-blue-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-white">Worker Management</p>
                <p className="mt-1 text-xs leading-5 text-slate-400">
                  Manage worker accounts and access.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-purple-500/10 p-2">
                <Building2 size={17} className="text-purple-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-white">Recruiter Management</p>
                <p className="mt-1 text-xs leading-5 text-slate-400">
                  Verify and manage company accounts.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-amber-500/10 p-2">
                <ShieldCheck size={17} className="text-amber-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-white">Security Controls</p>
                <p className="mt-1 text-xs leading-5 text-slate-400">
                  Control account access and platform safety.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Latest recruiter records */}
      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#111b30]">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-800 px-6 py-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-semibold text-white">Recent Recruiter Profiles</h2>
            <p className="mt-1 text-xs text-slate-400">
              Latest recruiter records retrieved from the database
            </p>
          </div>

          <span className="text-xs text-slate-500">{recruiters.length} total records</span>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-400">
            Loading recruiter profiles...
          </div>
        ) : recruiters.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <Building2 className="mx-auto text-slate-600" size={30} />
            <p className="mt-3 text-sm font-medium text-slate-300">No recruiter profiles yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Recruiter profiles will appear here when created.
            </p>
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
                {recruiters.slice(0, 5).map((recruiter) => (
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

        <div className="flex items-center justify-between border-t border-slate-800 px-6 py-4">
          <p className="text-xs text-slate-500">Showing up to 5 recent records</p>
          <span className="flex items-center gap-1 text-xs text-blue-400">
            Recruiter overview
            <ArrowUpRight size={14} />
          </span>
        </div>
      </section>
    </div>
  );
};

export default AdminDashboard;
