import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  Briefcase,
  MapPin,
  Building2,
  CheckCircle2,
  FileText,
  XCircle,
  RefreshCw,
  Loader2,
  AlertCircle,
  Archive,
  RotateCcw,
  Eye,
  X,
  Clock,
  Users,
} from 'lucide-react';

import {
  getAllJobsForAdmin,
  getAllRecruiters,
  deleteAdminJob,
  restoreAdminJob,
  type AdminJob,
  type AdminJobStatus,
  type AdminRecruiter,
} from '../../services/adminService';

type JobFilter = 'ALL' | 'ARCHIVED' | AdminJobStatus;

const statusStyles: Record<AdminJobStatus, string> = {
  PUBLISHED: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  DRAFT: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  CLOSED: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
};

const archivedStyle = 'bg-amber-500/10 text-amber-400 border-amber-500/20';

function Jobs() {
  const [jobs, setJobs] = useState<AdminJob[]>([]);
  const [recruiters, setRecruiters] = useState<AdminRecruiter[]>([]);

  const [filter, setFilter] = useState<JobFilter>('ALL');
  const [search, setSearch] = useState('');
  const [selectedJob, setSelectedJob] = useState<AdminJob | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    job: AdminJob;
    action: 'ARCHIVE' | 'RESTORE';
  } | null>(null);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = useCallback(async (showRefresh = false) => {
    if (showRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError('');

    try {
      const [jobsData, recruitersData] = await Promise.all([
        getAllJobsForAdmin(),
        getAllRecruiters(),
      ]);

      setJobs(jobsData);
      setRecruiters(recruitersData);
    } catch (err) {
      console.error('Failed to load admin jobs:', err);
      setError('Unable to load jobs. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadData]);

  const stats = useMemo(
    () => ({
      total: jobs.length,
      published: jobs.filter((job) => !job.isArchived && job.status === 'PUBLISHED').length,
      draft: jobs.filter((job) => !job.isArchived && job.status === 'DRAFT').length,
      closed: jobs.filter((job) => !job.isArchived && job.status === 'CLOSED').length,
      archived: jobs.filter((job) => job.isArchived).length,
    }),
    [jobs]
  );

  const filteredJobs = useMemo(() => {
    const query = search.trim().toLowerCase();

    return jobs.filter((job) => {
      const recruiter = recruiters.find((item) => item.userId === job.recruiterId);

      const matchesFilter =
        filter === 'ALL'
          ? !job.isArchived
          : filter === 'ARCHIVED'
            ? job.isArchived === true
            : !job.isArchived && job.status === filter;

      const matchesSearch =
        !query ||
        job.title.toLowerCase().includes(query) ||
        job.location.toLowerCase().includes(query) ||
        (recruiter?.companyName ?? '').toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [jobs, recruiters, filter, search]);

  const getRecruiterName = (recruiterId: string) => {
    const recruiter = recruiters.find((item) => item.userId === recruiterId);

    return recruiter?.companyName || 'Recruiter information unavailable';
  };

  const handleArchive = (job: AdminJob) => {
    setPendingAction({ job, action: 'ARCHIVE' });
  };

  const handleRestore = (job: AdminJob) => {
    setPendingAction({ job, action: 'RESTORE' });
  };

  const confirmJobAction = async () => {
    if (!pendingAction) return;

    const { job, action } = pendingAction;

    setActionId(job.id);
    setError('');
    setSuccess('');
    setPendingAction(null);

    try {
      if (action === 'ARCHIVE') {
        await deleteAdminJob(job.id);

        const updatedJob = { ...job, isArchived: true };

        setJobs((current) => current.map((item) => (item.id === job.id ? updatedJob : item)));

        setSelectedJob((current) => (current?.id === job.id ? updatedJob : current));

        setSuccess('Job archived successfully.');
      } else {
        await restoreAdminJob(job.id);

        const updatedJob = {
          ...job,
          isArchived: false,
          archivedAt: undefined,
          archivedBy: undefined,
          archiveReason: undefined,
        };

        setJobs((current) => current.map((item) => (item.id === job.id ? updatedJob : item)));

        setSelectedJob((current) => (current?.id === job.id ? updatedJob : current));

        setSuccess('Job restored successfully.');
      }
    } catch (err) {
      console.error(`Failed to ${action.toLowerCase()} job:`, err);

      setError(
        action === 'ARCHIVE'
          ? 'Unable to archive this job. Please try again.'
          : 'Unable to restore this job. Please try again.'
      );
    } finally {
      setActionId(null);
    }
  };

  const formatSalary = (job: AdminJob) => {
    if (job.salaryMin == null && job.salaryMax == null) {
      return 'Not specified';
    }

    if (job.salaryMin != null && job.salaryMax != null) {
      return `${job.salaryMin.toLocaleString()} - ${job.salaryMax.toLocaleString()}`;
    }

    return (job.salaryMin ?? job.salaryMax)?.toLocaleString() ?? 'Not specified';
  };

  const renderActions = (job: AdminJob) => (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => setSelectedJob(job)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800"
      >
        <Eye size={14} />
        View
      </button>

      {job.isArchived ? (
        <button
          type="button"
          disabled={actionId === job.id}
          onClick={() => void handleRestore(job)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/20 px-3 py-2 text-xs font-medium text-emerald-400 transition hover:bg-emerald-500/10 disabled:opacity-50"
        >
          {actionId === job.id ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <RotateCcw size={14} />
          )}
          Restore
        </button>
      ) : (
        <button
          type="button"
          disabled={actionId === job.id}
          onClick={() => void handleArchive(job)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/20 px-3 py-2 text-xs font-medium text-amber-400 transition hover:bg-amber-500/10 disabled:opacity-50"
          title="Archive job"
        >
          {actionId === job.id ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Archive size={14} />
          )}
          Archive
        </button>
      )}
    </div>
  );

  const getStatusStyle = (job: AdminJob) =>
    job.isArchived ? archivedStyle : statusStyles[job.status];

  const getStatusLabel = (job: AdminJob) => (job.isArchived ? 'ARCHIVED' : job.status);

  return (
    <div className="space-y-7 text-slate-100">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-400">
            Platform Management
          </p>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Jobs Management</h1>

          <p className="mt-2 text-sm text-slate-400">
            Monitor job listings and manage archived jobs.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadData(true)}
          disabled={refreshing || loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300">
          <span>{success}</span>

          <button type="button" onClick={() => setSuccess('')} aria-label="Dismiss message">
            <X size={16} />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[
          {
            label: 'Total Jobs',
            value: stats.total,
            icon: Briefcase,
            color: 'text-indigo-400',
            bg: 'bg-indigo-500/10',
          },
          {
            label: 'Published',
            value: stats.published,
            icon: CheckCircle2,
            color: 'text-emerald-400',
            bg: 'bg-emerald-500/10',
          },
          {
            label: 'Draft',
            value: stats.draft,
            icon: FileText,
            color: 'text-amber-400',
            bg: 'bg-amber-500/10',
          },
          {
            label: 'Closed',
            value: stats.closed,
            icon: XCircle,
            color: 'text-slate-400',
            bg: 'bg-slate-500/10',
          },
          {
            label: 'Archived',
            value: stats.archived,
            icon: Archive,
            color: 'text-orange-400',
            bg: 'bg-orange-500/10',
          },
        ].map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">{stat.label}</p>

                <div className={`rounded-xl p-2.5 ${stat.bg}`}>
                  <Icon size={19} className={stat.color} />
                </div>
              </div>

              <p className="mt-4 text-3xl font-bold">{stat.value}</p>

              <p className="mt-1 text-xs text-slate-500">Platform listings</p>
            </div>
          );
        })}
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
        <div className="border-b border-slate-800 p-5">
          <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
            <div>
              <h2 className="text-lg font-semibold">All Job Listings</h2>

              <p className="mt-1 text-sm text-slate-500">{filteredJobs.length} jobs found</p>
            </div>

            <div className="relative w-full xl:max-w-sm">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search title, location or company..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {(
              [
                ['ALL', 'Active Jobs'],
                ['ARCHIVED', 'Archived'],
                ['PUBLISHED', 'Published'],
                ['DRAFT', 'Drafts'],
                ['CLOSED', 'Closed'],
              ] as [JobFilter, string][]
            ).map(([value, label]) => (
              <button
                type="button"
                key={value}
                onClick={() => setFilter(value)}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                  filter === value
                    ? 'bg-indigo-500 text-white'
                    : 'border border-slate-700 bg-slate-950 text-slate-400 hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <Loader2 size={30} className="mb-3 animate-spin text-indigo-400" />
            <p className="text-sm">Loading job listings...</p>
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-20 text-center">
            <Briefcase size={35} className="mb-3 text-slate-600" />

            <h3 className="font-semibold text-slate-300">No jobs found</h3>

            <p className="mt-2 text-sm text-slate-500">
              Try changing your search or selected filter.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-left">
                <thead className="border-b border-slate-800 bg-slate-950/50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Job</th>
                    <th className="px-5 py-4 font-semibold">Company</th>
                    <th className="px-5 py-4 font-semibold">Location</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                    <th className="px-5 py-4 font-semibold">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-800/80">
                  {filteredJobs.map((job) => (
                    <tr key={job.id} className="transition hover:bg-slate-800/30">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-200">{job.title}</p>

                        <p className="mt-1 text-xs text-slate-500">
                          {job.employmentType} · {job.workMode}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-400">
                        {getRecruiterName(job.recruiterId)}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-400">
                        <span className="flex items-center gap-2">
                          <MapPin size={14} />
                          {job.location}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full border px-3 py-1 text-xs font-semibold ${getStatusStyle(job)}`}
                        >
                          {getStatusLabel(job)}
                        </span>
                      </td>

                      <td className="px-5 py-4">{renderActions(job)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 p-4 lg:hidden">
              {filteredJobs.map((job) => (
                <div
                  key={job.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/60 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-slate-200">{job.title}</h3>

                      <p className="mt-1 text-xs text-slate-500">
                        {getRecruiterName(job.recruiterId)}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${getStatusStyle(job)}`}
                    >
                      {getStatusLabel(job)}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
                    <MapPin size={14} />
                    {job.location}
                  </div>

                  <div className="mt-4">{renderActions(job)}</div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {selectedJob && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setSelectedJob(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="job-details-title"
            className="my-auto w-full max-w-2xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-800 p-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                  Job Details
                </p>

                <h2 id="job-details-title" className="mt-2 text-xl font-bold">
                  {selectedJob.title}
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  {getRecruiterName(selectedJob.recruiterId)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                aria-label="Close job details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="max-h-[65vh] space-y-6 overflow-y-auto p-6">
              <div className="flex flex-wrap gap-2">
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${getStatusStyle(selectedJob)}`}
                >
                  {getStatusLabel(selectedJob)}
                </span>

                <span className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300">
                  {selectedJob.employmentType}
                </span>

                <span className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300">
                  {selectedJob.workMode}
                </span>
              </div>

              {selectedJob.isArchived && (
                <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-3 text-sm text-amber-300">
                  This job is archived. It is hidden from public listings and cannot receive new
                  applications.
                  {selectedJob.archiveReason && (
                    <p className="mt-2">Reason: {selectedJob.archiveReason}</p>
                  )}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex gap-3">
                  <MapPin className="mt-1 text-indigo-400" size={18} />

                  <div>
                    <p className="text-xs text-slate-500">Location</p>
                    <p className="mt-1 text-sm text-slate-200">{selectedJob.location}</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Users className="mt-1 text-indigo-400" size={18} />

                  <div>
                    <p className="text-xs text-slate-500">Openings</p>
                    <p className="mt-1 text-sm text-slate-200">{selectedJob.openings}</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Clock className="mt-1 text-indigo-400" size={18} />

                  <div>
                    <p className="text-xs text-slate-500">Experience</p>
                    <p className="mt-1 text-sm text-slate-200">
                      {selectedJob.experienceMin} - {selectedJob.experienceMax} years
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Building2 className="mt-1 text-indigo-400" size={18} />

                  <div>
                    <p className="text-xs text-slate-500">Salary</p>
                    <p className="mt-1 text-sm text-slate-200">{formatSalary(selectedJob)}</p>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-sm font-semibold text-slate-200">Job Description</h3>

                <p className="whitespace-pre-wrap text-sm leading-7 text-slate-400">
                  {selectedJob.description}
                </p>
              </div>

              <div>
                <h3 className="mb-3 text-sm font-semibold text-slate-200">Required Skills</h3>

                <div className="flex flex-wrap gap-2">
                  {selectedJob.skills?.length ? (
                    selectedJob.skills.map((skill, index) => (
                      <span
                        key={`${skill}-${index}`}
                        className="rounded-lg border border-indigo-500/20 bg-indigo-500/10 px-3 py-1.5 text-xs text-indigo-300"
                      >
                        {skill}
                      </span>
                    ))
                  ) : (
                    <p className="text-sm text-slate-500">No skills specified.</p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-800 p-5">
              {selectedJob.isArchived ? (
                <button
                  type="button"
                  onClick={() => void handleRestore(selectedJob)}
                  disabled={actionId === selectedJob.id}
                  className="mr-auto inline-flex items-center gap-2 rounded-lg border border-emerald-500/20 px-4 py-2.5 text-sm font-medium text-emerald-400 hover:bg-emerald-500/10 disabled:opacity-50"
                >
                  {actionId === selectedJob.id ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <RotateCcw size={15} />
                  )}
                  Restore Job
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleArchive(selectedJob)}
                  disabled={actionId === selectedJob.id}
                  className="mr-auto inline-flex items-center gap-2 rounded-lg border border-amber-500/20 px-4 py-2.5 text-sm font-medium text-amber-400 hover:bg-amber-500/10 disabled:opacity-50"
                >
                  {actionId === selectedJob.id ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Archive size={15} />
                  )}
                  Archive Job
                </button>
              )}

              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      {pendingAction && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                pendingAction.action === 'ARCHIVE'
                  ? 'bg-amber-500/10 text-amber-400'
                  : 'bg-emerald-500/10 text-emerald-400'
              }`}
            >
              {pendingAction.action === 'ARCHIVE' ? <Archive size={23} /> : <RotateCcw size={23} />}
            </div>

            <h2 className="mt-5 text-lg font-bold text-white">
              {pendingAction.action === 'ARCHIVE' ? 'Archive this job?' : 'Restore this job?'}
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-400">
              {pendingAction.action === 'ARCHIVE'
                ? `Are you sure you want to archive "${pendingAction.job.title}"? It will no longer appear in public job listings.`
                : `Are you sure you want to restore "${pendingAction.job.title}"?`}
            </p>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="flex-1 rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void confirmJobAction()}
                className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold text-white ${
                  pendingAction.action === 'ARCHIVE'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {pendingAction.action === 'ARCHIVE' ? 'Archive Job' : 'Restore Job'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Jobs;
