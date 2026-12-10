import { useEffect, useState } from 'react';
import { ExternalLink, Briefcase, Clock, X, Search, MapPin } from 'lucide-react';

import WorkerLayout from '../../layouts/WorkerLayout';

import {
  getMyApplications,
  withdrawApplication,
  type MyApplication,
} from '../../services/applicationService';

import { getJobById, type Job } from '../../services/jobService';

import {
  getPublicRecruiterProfile,
  type PublicRecruiterProfile,
} from '../../services/profileService';

const MyApplications = () => {
  const [applications, setApplications] = useState<MyApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);

  const [jobsById, setJobsById] = useState<Record<string, Job>>({});
  const [recruitersById, setRecruitersById] = useState<Record<string, PublicRecruiterProfile>>({});

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  useEffect(() => {
    let isActive = true;

    const loadApplications = async () => {
      try {
        const data = await getMyApplications();

        if (!isActive) return;

        setApplications(data);

        const uniqueJobIds = [...new Set(data.map((application) => application.jobId))];

        const jobResults = await Promise.all(
          uniqueJobIds.map(async (jobId) => {
            try {
              const job = await getJobById(jobId);
              return [jobId, job] as const;
            } catch (error) {
              console.error(`Failed to fetch job ${jobId}:`, error);
              return null;
            }
          })
        );

        if (!isActive) return;

        const jobMap: Record<string, Job> = {};

        jobResults.forEach((result) => {
          if (result) {
            jobMap[result[0]] = result[1];
          }
        });

        setJobsById(jobMap);

        const uniqueRecruiterIds = [...new Set(data.map((application) => application.recruiterId))];

        const recruiterResults = await Promise.all(
          uniqueRecruiterIds.map(async (recruiterId) => {
            try {
              const profile = await getPublicRecruiterProfile(recruiterId);

              return [recruiterId, profile] as const;
            } catch (error) {
              console.error(`Failed to fetch recruiter ${recruiterId}:`, error);
              return null;
            }
          })
        );

        if (!isActive) return;

        const recruiterMap: Record<string, PublicRecruiterProfile> = {};

        recruiterResults.forEach((result) => {
          if (result) {
            recruiterMap[result[0]] = result[1];
          }
        });

        setRecruitersById(recruiterMap);
      } catch (error) {
        console.error('Failed to fetch applications:', error);

        if (isActive) {
          setError('Unable to load your applications. Please try again.');
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    void loadApplications();

    return () => {
      isActive = false;
    };
  }, []);

  const handleWithdraw = async (applicationId: string) => {
    const confirmed = window.confirm('Are you sure you want to withdraw this application?');

    if (!confirmed) return;

    try {
      setWithdrawingId(applicationId);
      setError('');
      setMessage('');

      await withdrawApplication(applicationId);

      setApplications((previous) =>
        previous.map((application) =>
          application.id === applicationId ? { ...application, status: 'WITHDRAWN' } : application
        )
      );

      setMessage('Application withdrawn successfully.');
    } catch (error) {
      console.error('Failed to withdraw application:', error);

      setError('Unable to withdraw this application. Please try again.');
    } finally {
      setWithdrawingId(null);
    }
  };

  const getStatusStyle = (status: MyApplication['status']) => {
    const styles = {
      PENDING: 'bg-yellow-100 text-yellow-700',
      SHORTLISTED: 'bg-blue-100 text-blue-700',
      REJECTED: 'bg-red-100 text-red-700',
      INTERVIEW: 'bg-purple-100 text-purple-700',
      SELECTED: 'bg-green-100 text-green-700',
      WITHDRAWN: 'bg-slate-100 text-slate-600',
    };

    return styles[status];
  };

  const filteredApplications = applications.filter((application) => {
    const job = jobsById[application.jobId];
    const recruiter = recruitersById[application.recruiterId];

    const searchValue = searchTerm.trim().toLowerCase();

    const matchesSearch =
      !searchValue ||
      job?.title.toLowerCase().includes(searchValue) ||
      job?.location.toLowerCase().includes(searchValue) ||
      recruiter?.companyName.toLowerCase().includes(searchValue);

    const matchesStatus = statusFilter === 'ALL' || application.status === statusFilter;

    return Boolean(matchesSearch && matchesStatus);
  });

  return (
    <WorkerLayout showSidebar>
      <div className="space-y-6">
        {/* Page heading */}
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Applications</h1>

          <p className="mt-1 text-sm text-slate-500">
            Track the status of jobs you have applied for.
          </p>
        </div>

        {/* Success message */}
        {message && (
          <div className="rounded-lg bg-green-50 p-4 text-sm text-green-700">{message}</div>
        )}

        {/* Error message */}
        {error && <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</div>}

        {/* Search and status filter */}
        {!loading && applications.length > 0 && (
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search job title, company or location..."
                className="w-full rounded-lg border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="SHORTLISTED">Shortlisted</option>
              <option value="INTERVIEW">Interview</option>
              <option value="SELECTED">Selected</option>
              <option value="REJECTED">Rejected</option>
              <option value="WITHDRAWN">Withdrawn</option>
            </select>
          </div>
        )}

        {/* Loading */}
        {loading ? (
          <div className="rounded-xl border bg-white p-10 text-center text-slate-500">
            Loading your applications...
          </div>
        ) : applications.length === 0 ? (
          /* No applications */
          <div className="rounded-xl border bg-white p-10 text-center">
            <Briefcase className="mx-auto mb-3 text-slate-400" size={36} />

            <h2 className="text-lg font-semibold text-slate-800">No applications yet</h2>

            <p className="mt-2 text-sm text-slate-500">
              Explore available jobs and submit your first application.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Application count */}
            <p className="text-sm text-slate-500">
              Showing {filteredApplications.length} of {applications.length} application(s)
            </p>

            {/* No search results */}
            {filteredApplications.length === 0 ? (
              <div className="rounded-xl border bg-white p-8 text-center">
                <Search size={32} className="mx-auto mb-3 text-slate-400" />

                <p className="font-medium text-slate-700">No matching applications found.</p>

                <p className="mt-1 text-sm text-slate-500">
                  Try changing your search or status filter.
                </p>
              </div>
            ) : (
              /* Application cards */
              filteredApplications.map((application) => {
                const job = jobsById[application.jobId];
                const recruiter = recruitersById[application.recruiterId];

                return (
                  <div
                    key={application.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row">
                      {/* Job information */}
                      <div className="space-y-3">
                        <div>
                          <h2 className="font-semibold text-slate-900">
                            {job?.title || 'Job details unavailable'}
                          </h2>

                          <p className="mt-1 text-sm font-medium text-blue-600">
                            {recruiter?.companyName || 'Company information unavailable'}
                          </p>

                          <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
                            <MapPin size={14} />
                            {job?.location || 'Location unavailable'}
                          </p>

                          {job && (
                            <p className="mt-1 text-xs text-slate-500">
                              {job.employmentType.replaceAll('_', ' ')}
                              {' · '}
                              {job.workMode}
                            </p>
                          )}

                          <p className="mt-1 text-xs text-slate-400">
                            Application ID: {application.id}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-4 text-sm text-slate-500">
                          <span className="flex items-center gap-1">
                            <Briefcase size={15} />
                            Job application
                          </span>

                          <span className="flex items-center gap-1">
                            <Clock size={15} />
                            {application.status}
                          </span>
                        </div>

                        <a
                          href={application.resumeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline"
                        >
                          View submitted resume
                          <ExternalLink size={14} />
                        </a>
                      </div>

                      {/* Application status and actions */}
                      <div className="flex flex-col items-start gap-3 sm:items-end">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                            application.status
                          )}`}
                        >
                          {application.status.replaceAll('_', ' ')}
                        </span>

                        {application.status !== 'WITHDRAWN' &&
                          application.status !== 'SELECTED' && (
                            <button
                              type="button"
                              onClick={() => handleWithdraw(application.id)}
                              disabled={withdrawingId === application.id}
                              className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <X size={15} />

                              {withdrawingId === application.id ? 'Withdrawing...' : 'Withdraw'}
                            </button>
                          )}
                      </div>
                    </div>

                    {/* Cover letter */}
                    {application.coverLetter && (
                      <div className="mt-4 border-t border-slate-100 pt-4">
                        <p className="text-xs font-semibold uppercase text-slate-500">
                          Your cover letter
                        </p>

                        <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">
                          {application.coverLetter}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </WorkerLayout>
  );
};

export default MyApplications;
