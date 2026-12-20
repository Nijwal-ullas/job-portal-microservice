import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import {
  Search,
  Users,
  Clock,
  ShieldCheck,
  ShieldX,
  Building2,
  MapPin,
  Check,
  X,
  RefreshCw,
  Loader2,
  AlertCircle,
} from 'lucide-react';

import { getAllRecruiters, updateRecruiterApproval } from '../../services/adminService';

import type { AdminRecruiter, RecruiterApprovalStatus } from '../../services/adminService';

import { useNavigate } from 'react-router-dom';

type RecruiterFilter = 'ALL' | RecruiterApprovalStatus;

function Recruiters() {
  const [recruiters, setRecruiters] = useState<AdminRecruiter[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<RecruiterFilter>('ALL');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [confirmation, setConfirmation] = useState<{
    recruiter: AdminRecruiter;
    status: RecruiterApprovalStatus;
  } | null>(null);

  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;

    const loadRecruiters = async () => {
      try {
        setError('');

        const data = await getAllRecruiters();

        if (isMounted) {
          setRecruiters(data);
        }
      } catch {
        if (isMounted) {
          setError('Unable to load recruiters. Please try again.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void loadRecruiters();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleRefresh = async () => {
    try {
      setLoading(true);
      setError('');
      setSuccessMessage('');

      const data = await getAllRecruiters();
      setRecruiters(data);
    } catch {
      setError('Unable to load recruiters. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const stats = useMemo(
    () => ({
      total: recruiters.length,
      pending: recruiters.filter((recruiter) => recruiter.approvalStatus === 'PENDING').length,
      approved: recruiters.filter((recruiter) => recruiter.approvalStatus === 'APPROVED').length,
      rejected: recruiters.filter((recruiter) => recruiter.approvalStatus === 'REJECTED').length,
    }),
    [recruiters]
  );

  const filteredRecruiters = useMemo(() => {
    const query = search.trim().toLowerCase();

    return recruiters.filter((recruiter) => {
      const matchesFilter = filter === 'ALL' || recruiter.approvalStatus === filter;

      const matchesSearch =
        !query ||
        recruiter.companyName?.toLowerCase().includes(query) ||
        recruiter.recruiterName?.toLowerCase().includes(query) ||
        recruiter.companyEmail?.toLowerCase().includes(query) ||
        recruiter.industry?.toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [recruiters, filter, search]);

  const handleApproval = async () => {
    if (!confirmation) return;

    const { recruiter, status } = confirmation;

    const action = status === 'APPROVED' ? 'approve' : 'reject';

    try {
      setUpdatingId(recruiter.id);
      setError('');
      setSuccessMessage('');

      const updatedRecruiter = await updateRecruiterApproval(recruiter.id, status);

      setRecruiters((previous) =>
        previous.map((item) => (item.id === recruiter.id ? updatedRecruiter : item))
      );

      setSuccessMessage(`${recruiter.companyName} has been ${status.toLowerCase()} successfully.`);

      setConfirmation(null);
    } catch {
      setError(`Unable to ${action} this recruiter. Please try again.`);
    } finally {
      setUpdatingId(null);
    }
  };

  const getStatusStyle = (status: RecruiterApprovalStatus) => {
    switch (status) {
      case 'APPROVED':
        return 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400';

      case 'REJECTED':
        return 'border-red-500/20 bg-red-500/10 text-red-400';

      default:
        return 'border-amber-500/20 bg-amber-500/10 text-amber-400';
    }
  };

  const getVerificationStyle = (status?: string) => {
    switch (status) {
      case 'VERIFIED':
        return 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400';

      case 'SUBMITTED':
      case 'UNDER_REVIEW':
        return 'border-blue-500/20 bg-blue-500/10 text-blue-400';

      case 'ADDITIONAL_INFO_REQUIRED':
        return 'border-orange-500/20 bg-orange-500/10 text-orange-400';

      default:
        return 'border-slate-700 bg-slate-800 text-slate-400';
    }
  };

  const formatVerificationStatus = (status?: string) => {
    const value = status || 'NOT_SUBMITTED';

    return value
      .replaceAll('_', ' ')
      .toLowerCase()
      .replace(/\b\w/g, (character) => character.toUpperCase());
  };

  const filterOptions: {
    label: string;
    value: RecruiterFilter;
  }[] = [
    { label: 'All Recruiters', value: 'ALL' },
    { label: 'Pending', value: 'PENDING' },
    { label: 'Approved', value: 'APPROVED' },
    { label: 'Rejected', value: 'REJECTED' },
  ];

  return (
    <div className="space-y-7 text-slate-200">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-blue-400">PLATFORM MANAGEMENT</p>

          <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">Recruiter Management</h1>

          <p className="mt-2 text-sm text-slate-400">
            Review companies and manage recruiter approval and company verification.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleRefresh()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-700 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Recruiters"
          value={stats.total}
          icon={<Users size={21} />}
          color="blue"
        />

        <StatCard
          title="Pending Approval"
          value={stats.pending}
          icon={<Clock size={21} />}
          color="amber"
        />

        <StatCard
          title="Approved Recruiters"
          value={stats.approved}
          icon={<ShieldCheck size={21} />}
          color="emerald"
        />

        <StatCard
          title="Rejected Recruiters"
          value={stats.rejected}
          icon={<ShieldX size={21} />}
          color="red"
        />
      </div>

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {successMessage && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-400">
          {successMessage}

          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            className="rounded p-1 hover:bg-emerald-500/10"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#111c32]">
        <div className="space-y-5 border-b border-slate-800 p-5 sm:p-6">
          <div>
            <h2 className="text-lg font-semibold text-white">Company Directory</h2>

            <p className="mt-1 text-sm text-slate-500">
              Search, review and manage registered companies.
            </p>
          </div>

          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-sm">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              />

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search company, recruiter or email..."
                className="w-full rounded-xl border border-slate-700 bg-slate-900 py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {filterOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setFilter(option.value)}
                  className={`rounded-lg px-3 py-2 text-xs font-medium transition sm:text-sm ${
                    filter === option.value
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-700 bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-slate-400">
            <Loader2 size={22} className="animate-spin text-blue-400" />
            Loading recruiters...
          </div>
        ) : filteredRecruiters.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Building2 size={36} className="mx-auto mb-4 text-slate-600" />

            <h3 className="font-semibold text-white">No recruiters found</h3>

            <p className="mt-2 text-sm text-slate-500">Try changing your search or filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1150px] text-left text-sm">
              <thead className="bg-slate-900/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-medium">Company</th>
                  <th className="px-6 py-4 font-medium">Recruiter</th>
                  <th className="px-6 py-4 font-medium">Industry</th>
                  <th className="px-6 py-4 font-medium">Location</th>
                  <th className="px-6 py-4 font-medium">Approval Status</th>
                  <th className="px-6 py-4 font-medium">Company Verification</th>
                  <th className="px-6 py-4 text-right font-medium">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {filteredRecruiters.map((recruiter) => (
                  <tr key={recruiter.id} className="transition hover:bg-slate-800/30">
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                          <Building2 size={20} />
                        </div>

                        <div>
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/recruiters/${recruiter.id}`)}
                            className="text-left font-semibold text-white transition hover:text-blue-400"
                          >
                            {recruiter.companyName}
                          </button>

                          <p className="mt-1 text-xs text-slate-500">{recruiter.companyEmail}</p>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-5">
                      <p className="font-medium text-slate-200">{recruiter.recruiterName}</p>

                      <p className="mt-1 text-xs text-slate-500">{recruiter.phone}</p>
                    </td>

                    <td className="px-6 py-5 text-slate-400">
                      {recruiter.industry || 'Not specified'}
                    </td>

                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2 text-slate-400">
                        <MapPin size={14} />
                        {recruiter.location || 'Not specified'}
                      </div>
                    </td>

                    <td className="px-6 py-5">
                      <span
                        className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${getStatusStyle(recruiter.approvalStatus)}`}
                      >
                        {recruiter.approvalStatus}
                      </span>
                    </td>

                    <td className="px-6 py-5">
                      <span
                        className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${getVerificationStyle(recruiter.verificationStatus)}`}
                      >
                        {formatVerificationStatus(recruiter.verificationStatus)}
                      </span>
                    </td>

                    <td className="px-6 py-5">
                      <div className="flex justify-end gap-2">
                        {recruiter.approvalStatus !== 'APPROVED' && (
                          <button
                            type="button"
                            disabled={updatingId === recruiter.id}
                            onClick={() =>
                              setConfirmation({
                                recruiter,
                                status: 'APPROVED',
                              })
                            }
                            title="Approve recruiter account"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-400 transition hover:bg-emerald-500/20 disabled:opacity-50"
                          >
                            {updatingId === recruiter.id ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <Check size={14} />
                            )}
                            Approve
                          </button>
                        )}

                        {recruiter.approvalStatus !== 'REJECTED' && (
                          <button
                            type="button"
                            disabled={updatingId === recruiter.id}
                            onClick={() =>
                              setConfirmation({
                                recruiter,
                                status: 'REJECTED',
                              })
                            }
                            title="Reject recruiter account"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-400 transition hover:bg-red-500/20 disabled:opacity-50"
                          >
                            <X size={14} />
                            Reject
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && filteredRecruiters.length > 0 && (
          <div className="border-t border-slate-800 px-6 py-4 text-xs text-slate-500">
            Showing {filteredRecruiters.length} of {recruiters.length} recruiters
          </div>
        )}
      </section>

      <div className="flex items-start gap-3 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
        <ShieldCheck size={20} className="mt-0.5 shrink-0 text-blue-400" />

        <div>
          <p className="text-sm font-semibold text-blue-300">
            Recruiter approval and company verification
          </p>

          <p className="mt-1 text-xs leading-6 text-slate-400">
            Account approval controls whether a recruiter can publish jobs. Company verification is
            a separate process in which an administrator reviews the submitted company documents.
            Approving a recruiter account does not automatically verify the company.
          </p>
        </div>
      </div>

      {confirmation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#111c32] p-6 shadow-2xl">
            <div
              className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${
                confirmation.status === 'APPROVED'
                  ? 'bg-emerald-500/10 text-emerald-400'
                  : 'bg-red-500/10 text-red-400'
              }`}
            >
              {confirmation.status === 'APPROVED' ? (
                <ShieldCheck size={24} />
              ) : (
                <ShieldX size={24} />
              )}
            </div>

            <h2 className="text-xl font-bold text-white">
              {confirmation.status === 'APPROVED'
                ? 'Approve Recruiter Account?'
                : 'Reject Recruiter Account?'}
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-400">
              Are you sure you want to {confirmation.status === 'APPROVED' ? 'approve' : 'reject'}{' '}
              <span className="font-semibold text-white">{confirmation.recruiter.companyName}</span>
              ?
            </p>

            <p className="mt-2 text-xs text-slate-500">
              {confirmation.status === 'APPROVED'
                ? 'This recruiter account will be approved and can access approved recruiter features. Company verification remains a separate review process.'
                : 'This recruiter account will be marked as rejected.'}
            </p>

            <div className="mt-7 flex justify-end gap-3">
              <button
                type="button"
                disabled={updatingId !== null}
                onClick={() => setConfirmation(null)}
                className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={updatingId !== null}
                onClick={() => void handleApproval()}
                className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition disabled:opacity-50 ${
                  confirmation.status === 'APPROVED'
                    ? 'bg-emerald-600 hover:bg-emerald-500'
                    : 'bg-red-600 hover:bg-red-500'
                }`}
              >
                {updatingId !== null ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Processing...
                  </>
                ) : confirmation.status === 'APPROVED' ? (
                  'Confirm Approval'
                ) : (
                  'Confirm Rejection'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface StatCardProps {
  title: string;
  value: number;
  icon: ReactNode;
  color: 'blue' | 'amber' | 'emerald' | 'red';
}

function StatCard({ title, value, icon, color }: StatCardProps) {
  const colorStyles = {
    blue: 'bg-blue-500/10 text-blue-400',
    amber: 'bg-amber-500/10 text-amber-400',
    emerald: 'bg-emerald-500/10 text-emerald-400',
    red: 'bg-red-500/10 text-red-400',
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-[#111c32] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>

        <div className={`rounded-xl p-2.5 ${colorStyles[color]}`}>{icon}</div>
      </div>

      <p className="mt-4 text-3xl font-bold text-white">{value}</p>
    </div>
  );
}

export default Recruiters;
