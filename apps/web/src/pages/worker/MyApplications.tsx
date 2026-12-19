import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ExternalLink,
  Briefcase,
  Clock,
  X,
  Search,
  MapPin,
  Video,
  ClipboardCheck,
  Loader2,
  AlertTriangle,
  MessageCircle,
  ChevronDown,
} from 'lucide-react';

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

import {
  getMyInterviewStatuses,
  type WorkerInterviewStatus,
} from '../../services/interviewService';

import { getOrCreateConversation } from '../../services/messageService';

const MyApplications = () => {
  const navigate = useNavigate();

  const [applications, setApplications] = useState<MyApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);
  const [confirmWithdrawId, setConfirmWithdrawId] = useState<string | null>(null);
  const [openingConversationId, setOpeningConversationId] = useState<string | null>(null);

  const [jobsById, setJobsById] = useState<Record<string, Job>>({});
  const [recruitersById, setRecruitersById] = useState<Record<string, PublicRecruiterProfile>>({});

  const [interviewStatuses, setInterviewStatuses] = useState<Record<string, WorkerInterviewStatus>>(
    {}
  );

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  useEffect(() => {
    let isActive = true;

    const loadApplications = async () => {
      try {
        const [applicationResult, interviewResult] = await Promise.all([
          getMyApplications(),
          getMyInterviewStatuses().catch((error) => {
            console.error('Failed to fetch interview statuses:', error);
            return [];
          }),
        ]);

        if (!isActive) return;

        setApplications(applicationResult);

        const interviewMap: Record<string, WorkerInterviewStatus> = {};

        interviewResult.forEach((interview) => {
          interviewMap[interview.applicationId] = interview;
        });

        setInterviewStatuses(interviewMap);

        const uniqueJobIds = [
          ...new Set(applicationResult.map((application) => application.jobId)),
        ];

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

        const uniqueRecruiterIds = [
          ...new Set(applicationResult.map((application) => application.recruiterId)),
        ];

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
      setConfirmWithdrawId(null);
    }
  };

  const handleMessageRecruiter = async (applicationId: string) => {
    try {
      setOpeningConversationId(applicationId);
      setError('');
      setMessage('');

      const conversation = await getOrCreateConversation(applicationId);

      navigate(`/worker/messages?conversationId=${encodeURIComponent(conversation.id)}`);
    } catch (error) {
      console.error('Failed to open recruiter conversation:', error);
      setError('Unable to open the conversation. Please try again.');
    } finally {
      setOpeningConversationId(null);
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

  const getStatusLabel = (status: MyApplication['status']) => {
    return status === 'INTERVIEW' ? 'WALK-IN INTERVIEW' : status.replaceAll('_', ' ');
  };

  const getInterviewStatusDetails = (status?: WorkerInterviewStatus['status']) => {
    switch (status) {
      case 'IN_PROGRESS':
        return {
          label: 'In progress',
          description: 'You can resume your interview.',
          style: 'bg-blue-50 text-blue-700 border-blue-200',
        };

      case 'SUBMITTED':
        return {
          label: 'Awaiting evaluation',
          description: 'Your interview has been submitted.',
          style: 'bg-amber-50 text-amber-700 border-amber-200',
        };

      case 'EVALUATED':
        return {
          label: 'Evaluated',
          description: 'Your interview evaluation is ready.',
          style: 'bg-green-50 text-green-700 border-green-200',
        };

      default:
        return {
          label: 'Not started',
          description: 'You have not started this interview yet.',
          style: 'bg-slate-50 text-slate-600 border-slate-200',
        };
    }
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
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Applications</h1>

          <p className="mt-1 text-sm text-slate-500">
            Track your job applications and AI interview progress.
          </p>
        </div>

        {message && (
          <div className="rounded-lg bg-green-50 p-4 text-sm text-green-700">{message}</div>
        )}

        {error && <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</div>}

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
              <option value="INTERVIEW">Walk-in Interview</option>
              <option value="SELECTED">Selected</option>
              <option value="REJECTED">Rejected</option>
              <option value="WITHDRAWN">Withdrawn</option>
            </select>
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border bg-white p-10 text-center text-slate-500">
            <Loader2 className="mx-auto mb-3 animate-spin" size={28} />
            Loading your applications...
          </div>
        ) : applications.length === 0 ? (
          <div className="rounded-xl border bg-white p-10 text-center">
            <Briefcase className="mx-auto mb-3 text-slate-400" size={36} />

            <h2 className="text-lg font-semibold text-slate-800">No applications yet</h2>

            <p className="mt-2 text-sm text-slate-500">
              Explore available jobs and submit your first application.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-slate-500">
              Showing {filteredApplications.length} of {applications.length} application(s)
            </p>

            {filteredApplications.length === 0 ? (
              <div className="rounded-xl border bg-white p-8 text-center">
                <Search size={32} className="mx-auto mb-3 text-slate-400" />

                <p className="font-medium text-slate-700">No matching applications found.</p>

                <p className="mt-1 text-sm text-slate-500">
                  Try changing your search or status filter.
                </p>
              </div>
            ) : (
              filteredApplications.map((application) => {
                const job = jobsById[application.jobId];
                const recruiter = recruitersById[application.recruiterId];
                const interview = interviewStatuses[application.id];

                const interviewDetails = getInterviewStatusDetails(interview?.status);

                return (
                  <details
                    key={application.id}
                    className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
                  >
                    <summary className="flex cursor-pointer list-none flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center [&::-webkit-details-marker]:hidden">
                      <div className="min-w-0">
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
                      </div>

                      <div className="flex items-center gap-3">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                            application.status
                          )}`}
                        >
                          {getStatusLabel(application.status)}
                        </span>

                        <span className="flex items-center gap-1 text-sm font-medium text-blue-600">
                          View details
                          <ChevronDown
                            size={16}
                            className="transition-transform group-open:rotate-180"
                          />
                        </span>
                      </div>
                    </summary>

                    <div className="border-t border-slate-100 p-5">
                      <div className="flex flex-col justify-between gap-4 sm:flex-row">
                        <div className="space-y-3">
                          {job && (
                            <p className="text-xs text-slate-500">
                              {job.employmentType.replaceAll('_', ' ')}
                              {' · '}
                              {job.workMode}
                            </p>
                          )}

                          <p className="text-xs text-slate-400">Application ID: {application.id}</p>

                          <div className="flex flex-wrap gap-4 text-sm text-slate-500">
                            <span className="flex items-center gap-1">
                              <Briefcase size={15} />
                              Job application
                            </span>

                            <span className="flex items-center gap-1">
                              <Clock size={15} />
                              {getStatusLabel(application.status)}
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

                        <div className="flex flex-col items-start gap-3 sm:items-end">
                          <button
                            type="button"
                            onClick={() => handleMessageRecruiter(application.id)}
                            disabled={openingConversationId === application.id}
                            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {openingConversationId === application.id ? (
                              <Loader2 size={16} className="animate-spin" />
                            ) : (
                              <MessageCircle size={16} />
                            )}

                            {openingConversationId === application.id
                              ? 'Opening...'
                              : 'Message Recruiter'}
                          </button>

                          {/* Available for selected and rejected applications too */}
                          {application.status !== 'WITHDRAWN' && (
                            <button
                              type="button"
                              onClick={() => setConfirmWithdrawId(application.id)}
                              disabled={withdrawingId === application.id}
                              className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <X size={15} />
                              Withdraw
                            </button>
                          )}

                          {['PENDING', 'SHORTLISTED', 'INTERVIEW'].includes(application.status) &&
                            interview?.status !== 'SUBMITTED' &&
                            interview?.status !== 'EVALUATED' && (
                              <button
                                type="button"
                                onClick={() =>
                                  navigate(`/worker/interview/${application.id}/instructions`)
                                }
                                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                              >
                                <Video size={16} />

                                {interview?.status === 'IN_PROGRESS'
                                  ? 'Resume Interview'
                                  : 'Start Interview'}
                              </button>
                            )}
                        </div>
                      </div>

                      <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <div className="flex items-start gap-3">
                          <div className="rounded-lg bg-white p-2 text-blue-600 shadow-sm">
                            <ClipboardCheck size={20} />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h3 className="text-sm font-semibold text-slate-800">
                                AI Interview Status
                              </h3>

                              <span
                                className={`rounded-full border px-3 py-1 text-xs font-semibold ${interviewDetails.style}`}
                              >
                                {interviewDetails.label}
                              </span>
                            </div>

                            <p className="mt-1 text-xs text-slate-500">
                              {interviewDetails.description}
                            </p>

                            {interview?.status === 'EVALUATED' && (
                              <div className="mt-3 rounded-lg border border-green-200 bg-white p-3">
                                <p className="text-xs font-medium text-slate-500">
                                  AI Interview Score
                                </p>

                                {typeof interview.totalScore === 'number' ? (
                                  <p className="mt-1 text-2xl font-bold text-green-700">
                                    {interview.totalScore}
                                    <span className="ml-1 text-sm font-medium text-slate-400">
                                      / 100
                                    </span>
                                  </p>
                                ) : (
                                  <p className="mt-1 text-sm text-slate-500">
                                    Evaluation completed. Score unavailable.
                                  </p>
                                )}

                                {interview.evaluatedAt && (
                                  <p className="mt-1 text-xs text-slate-400">
                                    Evaluated on{' '}
                                    {new Date(interview.evaluatedAt).toLocaleDateString()}
                                  </p>
                                )}
                              </div>
                            )}

                            {interview?.status === 'SUBMITTED' && interview.submittedAt && (
                              <p className="mt-2 text-xs text-slate-400">
                                Submitted on {new Date(interview.submittedAt).toLocaleDateString()}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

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
                  </details>
                );
              })
            )}
          </div>
        )}
      </div>

      {confirmWithdrawId && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget && !withdrawingId) {
              setConfirmWithdrawId(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="withdraw-modal-title"
            className="w-full max-w-md animate-in fade-in zoom-in-95 rounded-2xl bg-white p-6 shadow-2xl duration-200"
          >
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <AlertTriangle size={28} />
            </div>

            <h2 id="withdraw-modal-title" className="text-xl font-bold text-slate-900">
              Withdraw Application?
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Are you sure you want to withdraw this job application? This action may not be
              reversible, and you may lose your opportunity for this position.
            </p>

            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmWithdrawId(null)}
                disabled={withdrawingId === confirmWithdrawId}
                className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => handleWithdraw(confirmWithdrawId)}
                disabled={withdrawingId === confirmWithdrawId}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {withdrawingId === confirmWithdrawId ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Withdrawing...
                  </>
                ) : (
                  'Yes, Withdraw'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </WorkerLayout>
  );
};

export default MyApplications;
