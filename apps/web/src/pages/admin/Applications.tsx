import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  RefreshCw,
  FileText,
  Users,
  Clock,
  CheckCircle,
  Eye,
  X,
  Briefcase,
  Loader2,
} from 'lucide-react';

import {
  getAllApplicationsForAdmin,
  getAllWorkers,
  getAllRecruiters,
  getAllJobsForAdmin,
  type AdminWorkerApplication,
  type AdminApplicationStatus,
  type AdminWorker,
  type AdminRecruiter,
  type AdminJob,
} from '../../services/adminService';

type FilterStatus = 'ALL' | AdminApplicationStatus;

const statusStyles: Record<AdminApplicationStatus, string> = {
  PENDING: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  SHORTLISTED: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  INTERVIEW: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  SELECTED: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  REJECTED: 'bg-red-500/10 text-red-400 border-red-500/20',
  WITHDRAWN: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
};

const filters: FilterStatus[] = [
  'ALL',
  'PENDING',
  'SHORTLISTED',
  'INTERVIEW',
  'SELECTED',
  'REJECTED',
  'WITHDRAWN',
];

const getStatusLabel = (status: string) => {
  if (status === 'INTERVIEW') return 'Walk-in Interview';

  return status.charAt(0) + status.slice(1).toLowerCase();
};

const Applications = () => {
  const [applications, setApplications] = useState<AdminWorkerApplication[]>([]);
  const [workers, setWorkers] = useState<AdminWorker[]>([]);
  const [recruiters, setRecruiters] = useState<AdminRecruiter[]>([]);
  const [jobs, setJobs] = useState<AdminJob[]>([]);

  const [filter, setFilter] = useState<FilterStatus>('ALL');
  const [search, setSearch] = useState('');
  const [selectedApplication, setSelectedApplication] = useState<AdminWorkerApplication | null>(
    null
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');

      const [applicationData, workerData, recruiterData, jobData] = await Promise.all([
        getAllApplicationsForAdmin(),
        getAllWorkers(),
        getAllRecruiters(),
        getAllJobsForAdmin(),
      ]);

      setApplications(applicationData);
      setWorkers(workerData);
      setRecruiters(recruiterData);
      setJobs(jobData);
    } catch (err) {
      console.error('Failed to load admin applications:', err);
      setError('Unable to load applications. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const getWorker = (workerId: string) => workers.find((worker) => worker.id === workerId);

  const getRecruiter = (recruiterId: string) =>
    recruiters.find((recruiter) => recruiter.userId === recruiterId);

  const getJob = (jobId: string) => jobs.find((job) => job.id === jobId);

  const filteredApplications = useMemo(() => {
    return applications.filter((application) => {
      const matchesStatus = filter === 'ALL' || application.status === filter;

      const worker = workers.find((item) => item.id === application.workerId);

      const recruiter = recruiters.find((item) => item.userId === application.recruiterId);

      const job = jobs.find((item) => item.id === application.jobId);

      const searchText = [
        worker?.name,
        worker?.email,
        recruiter?.companyName,
        recruiter?.recruiterName,
        job?.title,
        job?.location,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      const matchesSearch = searchText.includes(search.toLowerCase());

      return matchesStatus && matchesSearch;
    });
  }, [applications, workers, recruiters, jobs, filter, search]);

  const countByStatus = (status: AdminApplicationStatus) =>
    applications.filter((application) => application.status === status).length;

  const stats = [
    {
      label: 'Total Applications',
      value: applications.length,
      icon: FileText,
      color: 'text-blue-400',
      bg: 'bg-blue-500/10',
    },
    {
      label: 'Pending Review',
      value: countByStatus('PENDING'),
      icon: Clock,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10',
    },
    {
      label: 'Walk-in Interview',
      value: countByStatus('INTERVIEW'),
      icon: Users,
      color: 'text-purple-400',
      bg: 'bg-purple-500/10',
    },
    {
      label: 'Selected',
      value: countByStatus('SELECTED'),
      icon: CheckCircle,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
    },
  ];

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-slate-400">
        <Loader2 className="mr-3 h-6 w-6 animate-spin" />
        Loading applications...
      </div>
    );
  }

  return (
    <div className="space-y-7 text-slate-100">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-blue-400">
            Administration / Applications
          </p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Applications Management</h1>
          <p className="mt-2 text-sm text-slate-400">
            Monitor job applications and track their recruitment progress.
          </p>
        </div>

        <button
          onClick={() => void loadData()}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium transition hover:bg-slate-700"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
          <button onClick={() => void loadData()} className="ml-3 font-semibold underline">
            Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400">{stat.label}</p>
                  <h2 className="mt-3 text-3xl font-bold">{stat.value}</h2>
                </div>

                <div className={`rounded-xl p-3 ${stat.bg}`}>
                  <Icon className={stat.color} size={22} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-semibold">Application Records</h2>
            <p className="mt-1 text-xs text-slate-500">
              {filteredApplications.length} applications found
            </p>
          </div>

          <div className="relative w-full lg:max-w-sm">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search candidate, company or job..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500"
            />
          </div>
        </div>

        <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
          {filters.map((item) => (
            <button
              key={item}
              onClick={() => setFilter(item)}
              className={`whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition ${
                filter === item
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-500 hover:text-white'
              }`}
            >
              {item === 'ALL' ? 'All Applications' : getStatusLabel(item)}
              {item !== 'ALL' && <span className="ml-2 opacity-70">{countByStatus(item)}</span>}
            </button>
          ))}
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead>
              <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-500">
                <th className="px-4 py-4 font-semibold">Candidate</th>
                <th className="px-4 py-4 font-semibold">Job</th>
                <th className="px-4 py-4 font-semibold">Company</th>
                <th className="px-4 py-4 font-semibold">Status</th>
                <th className="px-4 py-4 text-right font-semibold">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-800/70">
              {filteredApplications.map((application) => {
                const worker = getWorker(application.workerId);
                const recruiter = getRecruiter(application.recruiterId);
                const job = getJob(application.jobId);

                return (
                  <tr key={application.id} className="transition hover:bg-slate-800/30">
                    <td className="px-4 py-4">
                      <p className="font-medium text-white">
                        {worker?.name || 'Unknown candidate'}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {worker?.email || application.workerId}
                      </p>
                    </td>

                    <td className="px-4 py-4">
                      <p className="font-medium text-slate-200">
                        {job?.title || 'Job details unavailable'}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {job?.location || 'Location unavailable'}
                      </p>
                    </td>

                    <td className="px-4 py-4 text-sm text-slate-300">
                      {recruiter?.companyName || 'Unknown company'}
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
                          statusStyles[application.status]
                        }`}
                      >
                        {getStatusLabel(application.status)}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-right">
                      <button
                        onClick={() => setSelectedApplication(application)}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-blue-500 hover:bg-blue-500/10 hover:text-blue-400"
                      >
                        <Eye size={14} />
                        View
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filteredApplications.length === 0 && (
            <div className="py-16 text-center">
              <Briefcase className="mx-auto mb-3 text-slate-600" size={32} />
              <p className="font-medium text-slate-300">No applications found</p>
              <p className="mt-1 text-sm text-slate-500">Try changing your search or filter.</p>
            </div>
          )}
        </div>
      </div>

      {selectedApplication && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-800 bg-slate-900 p-5">
              <div>
                <h2 className="text-lg font-bold">Application Details</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Application ID: {selectedApplication.id}
                </p>
              </div>

              <button
                onClick={() => setSelectedApplication(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Close application details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                  <p className="text-xs text-slate-500">Candidate</p>
                  <p className="mt-2 font-semibold">
                    {getWorker(selectedApplication.workerId)?.name || 'Unknown candidate'}
                  </p>
                  <p className="mt-1 break-all text-xs text-slate-400">
                    {getWorker(selectedApplication.workerId)?.email || selectedApplication.workerId}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                  <p className="text-xs text-slate-500">Company</p>
                  <p className="mt-2 font-semibold">
                    {getRecruiter(selectedApplication.recruiterId)?.companyName ||
                      'Unknown company'}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {getRecruiter(selectedApplication.recruiterId)?.recruiterName ||
                      'Recruiter details unavailable'}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                <p className="text-xs text-slate-500">Applied Job</p>
                <p className="mt-2 font-semibold">
                  {getJob(selectedApplication.jobId)?.title || 'Job details unavailable'}
                </p>
                <p className="mt-1 text-sm text-slate-400">
                  {getJob(selectedApplication.jobId)?.location || ''}
                </p>
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold">Application Status</p>
                <span
                  className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-semibold ${
                    statusStyles[selectedApplication.status]
                  }`}
                >
                  {getStatusLabel(selectedApplication.status)}
                </span>
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold">Resume</p>
                {selectedApplication.resumeUrl ? (
                  <a
                    href={selectedApplication.resumeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300"
                  >
                    <FileText size={16} />
                    View Resume
                  </a>
                ) : (
                  <p className="text-sm text-slate-500">No resume available</p>
                )}
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold">Cover Letter</p>
                <div className="whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-950 p-4 text-sm leading-7 text-slate-300">
                  {selectedApplication.coverLetter || 'No cover letter provided.'}
                </div>
              </div>
            </div>

            <div className="border-t border-slate-800 p-5 text-right">
              <button
                onClick={() => setSelectedApplication(null)}
                className="rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Applications;
