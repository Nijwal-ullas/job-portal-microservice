import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Briefcase,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  GraduationCap,
  MapPin,
  Search,
  Users,
  X,
  Filter,
  Eye,
  MessageCircle,
  Loader2,
} from 'lucide-react';

import {
  getRecruiterApplications,
  updateApplicationStatus,
  type RecruiterApplication,
  type RecruiterApplicationStatus,
} from '../../services/applicationService';

import { getRecruiterJobMatch, type JobMatchAnalysis } from '../../services/atsService';

import {
  getRecruiterInterviewReport,
  evaluateRecruiterInterview,
  getRecruiterRecordingPlayback,
  type RecruiterInterviewReport,
  type InterviewRecordingType,
} from '../../services/interviewService';

import { getWorkerProfileByUserId, type WorkerProfile } from '../../services/profileService';

import { getOrCreateConversation } from '../../services/messageService';

import { getMyJobs, type Job } from '../../services/jobService';
import RecruiterLayout from '../../layouts/RecruiterLayout';

interface ApplicantWithProfile {
  application: RecruiterApplication;
  profile: WorkerProfile | null;
  jobMatch: JobMatchAnalysis | null;
  interviewReport: RecruiterInterviewReport | null;
}

interface JobApplicantGroup {
  job: Job | null;
  jobId: string;
  title: string;
  applicants: ApplicantWithProfile[];
}

type StatusFilter = 'ALL' | RecruiterApplicationStatus;

const statusOptions: RecruiterApplicationStatus[] = [
  'PENDING',
  'SHORTLISTED',
  'INTERVIEW',
  'SELECTED',
  'REJECTED',
  'WITHDRAWN',
];

const statusStyles: Record<RecruiterApplicationStatus, string> = {
  PENDING: 'bg-amber-50 text-amber-700 ring-amber-200',
  SHORTLISTED: 'bg-blue-50 text-blue-700 ring-blue-200',
  INTERVIEW: 'bg-purple-50 text-purple-700 ring-purple-200',
  SELECTED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  REJECTED: 'bg-red-50 text-red-700 ring-red-200',
  WITHDRAWN: 'bg-slate-100 text-slate-600 ring-slate-200',
};

const getStatusLabel = (status: RecruiterApplicationStatus) => {
  return status === 'INTERVIEW' ? 'WALK-IN INTERVIEW' : status.replace('_', ' ');
};

const getCandidateName = (item: ApplicantWithProfile) => {
  return (
    item.profile?.professionalTitle?.trim() || `Candidate ${item.application.workerId.slice(0, 8)}`
  );
};

const Applicants = () => {
  const navigate = useNavigate();

  const [searchParams, setSearchParams] = useSearchParams();

  const requestedWorkerId = searchParams.get('workerId');
  const requestedApplicationId = searchParams.get('applicationId');

  const [openingConversationId, setOpeningConversationId] = useState<string | null>(null);

  const [applicantProfiles, setApplicantProfiles] = useState<ApplicantWithProfile[]>([]);

  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [bulkUpdatingJobId, setBulkUpdatingJobId] = useState<string | null>(null);

  const [bulkRejectConfirmation, setBulkRejectConfirmation] = useState<{
    jobId: string;
    applicantCount: number;
  } | null>(null);

  const [jobSearchTerms, setJobSearchTerms] = useState<Record<string, string>>({});
  const [jobStatusFilters, setJobStatusFilters] = useState<Record<string, StatusFilter>>({});
  const [expandedJobs, setExpandedJobs] = useState<string[]>([]);
  const [selectedApplicant, setSelectedApplicant] = useState<ApplicantWithProfile | null>(null);
  const [evaluatingApplicationId, setEvaluatingApplicationId] = useState<string | null>(null);

  const [recordingUrls, setRecordingUrls] = useState<
    Partial<Record<InterviewRecordingType, string>>
  >({});

  const [loadingRecordingType, setLoadingRecordingType] = useState<InterviewRecordingType | null>(
    null
  );

  const [recordingErrors, setRecordingErrors] = useState<
    Partial<Record<InterviewRecordingType, string>>
  >({});

  const loadRecording = async (recordingType: InterviewRecordingType) => {
    const sessionId = selectedApplicant?.interviewReport?.sessionId;

    if (!sessionId) {
      setRecordingErrors((previous) => ({
        ...previous,
        [recordingType]: 'Interview session ID is unavailable.',
      }));
      return;
    }

    try {
      setLoadingRecordingType(recordingType);

      setRecordingErrors((previous) => ({
        ...previous,
        [recordingType]: '',
      }));

      const result = await getRecruiterRecordingPlayback(sessionId, recordingType);

      setRecordingUrls((previous) => ({
        ...previous,
        [recordingType]: result.playbackUrl,
      }));
    } catch (error) {
      console.error(`Failed to load ${recordingType} recording:`, error);

      setRecordingErrors((previous) => ({
        ...previous,
        [recordingType]: 'Unable to load recording. Please try again.',
      }));
    } finally {
      setLoadingRecordingType(null);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const loadApplications = async () => {
      try {
        setLoading(true);
        setError('');

        const [applicationsResult, jobsResult] = await Promise.allSettled([
          getRecruiterApplications(),
          getMyJobs(),
        ]);

        if (applicationsResult.status === 'rejected') {
          throw applicationsResult.reason;
        }

        const applications = applicationsResult.value;

        const recruiterJobs = jobsResult.status === 'fulfilled' ? jobsResult.value : [];

        if (jobsResult.status === 'rejected') {
          console.error('Failed to load recruiter jobs:', jobsResult.reason);
        }

        const applicants = await Promise.all(
          applications.map(async (application) => {
            const [profileResult, matchResult, interviewResult] = await Promise.allSettled([
              getWorkerProfileByUserId(application.workerId),

              application.atsResumeId
                ? getRecruiterJobMatch(application.id)
                : Promise.resolve(null),

              getRecruiterInterviewReport(application.id),
            ]);

            if (profileResult.status === 'rejected') {
              console.error(
                `Failed to load profile for ${application.workerId}:`,
                profileResult.reason
              );
            }

            if (matchResult.status === 'rejected') {
              console.error(
                `Failed to load job match for application ${application.id}:`,
                matchResult.reason
              );
            }

            if (interviewResult.status === 'rejected') {
              console.error(
                `Failed to load interview report for application ${application.id}:`,
                interviewResult.reason
              );
            }

            return {
              application,
              profile: profileResult.status === 'fulfilled' ? profileResult.value : null,
              jobMatch: matchResult.status === 'fulfilled' ? matchResult.value : null,
              interviewReport:
                interviewResult.status === 'fulfilled' ? interviewResult.value : null,
            };
          })
        );

        if (!cancelled) {
          setJobs(recruiterJobs);
          setApplicantProfiles(applicants);
          setExpandedJobs([]);
        }
      } catch (err) {
        console.error('Failed to fetch recruiter applicants:', err);

        if (!cancelled) {
          setError('Unable to load applicants. Please try again.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadApplications();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (loading || !requestedApplicationId) return;

    let cancelled = false;

    const openApplicant = () => {
      if (cancelled) return;

      const applicant = applicantProfiles.find(
        (item) =>
          item.application.id === requestedApplicationId &&
          item.application.workerId === requestedWorkerId
      );

      if (!applicant) {
        setError('The applicant for this conversation could not be found.');
        return;
      }

      setExpandedJobs((previous) =>
        previous.includes(applicant.application.jobId)
          ? previous
          : [...previous, applicant.application.jobId]
      );

      setSelectedApplicant(applicant);
      setSearchParams({}, { replace: true });
    };

    void Promise.resolve().then(openApplicant);

    return () => {
      cancelled = true;
    };
  }, [loading, applicantProfiles, requestedWorkerId, requestedApplicationId, setSearchParams]);

  const handleStatusChange = async (applicationId: string, status: RecruiterApplicationStatus) => {
    try {
      setUpdatingId(applicationId);
      setError('');

      await updateApplicationStatus(applicationId, status);

      setApplicantProfiles((previous) =>
        previous.map((item) =>
          item.application.id === applicationId
            ? {
                ...item,
                application: {
                  ...item.application,
                  status,
                },
              }
            : item
        )
      );

      setSelectedApplicant((previous) =>
        previous?.application.id === applicationId
          ? {
              ...previous,
              application: {
                ...previous.application,
                status,
              },
            }
          : previous
      );
    } catch (err) {
      console.error('Failed to update application status:', err);
      setError('Unable to update application status. Please try again.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleMessageCandidate = async (applicationId: string) => {
    try {
      setOpeningConversationId(applicationId);
      setError('');

      const conversation = await getOrCreateConversation(applicationId);

      navigate(`/recruiter/messages?conversationId=${encodeURIComponent(conversation.id)}`);
    } catch (error) {
      console.error('Failed to open candidate conversation:', error);
      setError('Unable to open the conversation. Please try again.');
    } finally {
      setOpeningConversationId(null);
    }
  };

  const handleEvaluateInterview = async (applicationId: string) => {
    try {
      setEvaluatingApplicationId(applicationId);
      setError('');

      await evaluateRecruiterInterview(applicationId);

      const updatedReport = await getRecruiterInterviewReport(applicationId);

      setApplicantProfiles((previous) =>
        previous.map((item) =>
          item.application.id === applicationId ? { ...item, interviewReport: updatedReport } : item
        )
      );

      setSelectedApplicant((previous) =>
        previous?.application.id === applicationId
          ? { ...previous, interviewReport: updatedReport }
          : previous
      );
    } catch (err) {
      console.error('Failed to evaluate interview:', err);
      setError('Unable to evaluate this interview. Please try again.');
    } finally {
      setEvaluatingApplicationId(null);
    }
  };

  const handleRejectAllExceptSelected = (jobId: string) => {
    const applicantsToReject = applicantProfiles.filter(
      (item) =>
        item.application.jobId === jobId &&
        item.application.status !== 'SELECTED' &&
        item.application.status !== 'REJECTED' &&
        item.application.status !== 'WITHDRAWN'
    );

    if (applicantsToReject.length === 0) return;

    setBulkRejectConfirmation({
      jobId,
      applicantCount: applicantsToReject.length,
    });
  };

  const confirmBulkReject = async () => {
    if (!bulkRejectConfirmation) return;

    const { jobId } = bulkRejectConfirmation;

    const applicantsToReject = applicantProfiles.filter(
      (item) =>
        item.application.jobId === jobId &&
        item.application.status !== 'SELECTED' &&
        item.application.status !== 'REJECTED' &&
        item.application.status !== 'WITHDRAWN'
    );

    if (applicantsToReject.length === 0) {
      setBulkRejectConfirmation(null);
      return;
    }

    try {
      setBulkUpdatingJobId(jobId);
      setError('');
      setBulkRejectConfirmation(null);

      const results = await Promise.allSettled(
        applicantsToReject.map((item) => updateApplicationStatus(item.application.id, 'REJECTED'))
      );

      const successfulIds = new Set(
        applicantsToReject
          .filter((_, index) => results[index].status === 'fulfilled')
          .map((item) => item.application.id)
      );

      setApplicantProfiles((previous) =>
        previous.map((item) =>
          successfulIds.has(item.application.id)
            ? {
                ...item,
                application: {
                  ...item.application,
                  status: 'REJECTED',
                },
              }
            : item
        )
      );

      setSelectedApplicant((previous) =>
        previous && successfulIds.has(previous.application.id)
          ? {
              ...previous,
              application: {
                ...previous.application,
                status: 'REJECTED',
              },
            }
          : previous
      );

      const failedCount = results.length - successfulIds.size;

      if (failedCount > 0) {
        setError(`${successfulIds.size} applicants rejected. ${failedCount} could not be updated.`);
      }
    } catch (err) {
      console.error('Bulk rejection failed:', err);
      setError('Unable to reject applicants.');
    } finally {
      setBulkUpdatingJobId(null);
    }
  };

  const jobGroups = useMemo<JobApplicantGroup[]>(() => {
    const groups = new Map<string, JobApplicantGroup>();
    const jobsById = new Map(jobs.map((job) => [job.id, job]));

    for (const item of applicantProfiles) {
      const jobId = item.application.jobId;

      let group = groups.get(jobId);

      if (!group) {
        const job = jobsById.get(jobId) ?? null;

        group = {
          job,
          jobId,
          title: job?.title || `Job (${jobId.slice(0, 8)})`,
          applicants: [],
        };

        groups.set(jobId, group);
      }

      group.applicants.push(item);
    }

    return Array.from(groups.values())
      .map((group) => ({
        ...group,
        applicants: [...group.applicants].sort((a, b) => {
          const scoreA =
            typeof a.jobMatch?.matchPercentage === 'number' ? a.jobMatch.matchPercentage : -1;

          const scoreB =
            typeof b.jobMatch?.matchPercentage === 'number' ? b.jobMatch.matchPercentage : -1;

          return scoreB - scoreA;
        }),
      }))
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [applicantProfiles, jobs]);

  const toggleJob = (jobId: string) => {
    setExpandedJobs((previous) =>
      previous.includes(jobId) ? previous.filter((id) => id !== jobId) : [...previous, jobId]
    );
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
          <p className="mt-4 text-sm font-medium text-slate-500">Loading applicants...</p>
        </div>
      </div>
    );
  }

  return (
    <RecruiterLayout>
      <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
              Recruitment Management
            </p>

            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Applicants</h1>

            <p className="mt-2 text-slate-500">Review applicants grouped by each job posting.</p>
          </div>

          {error && (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Applications by Job</h2>

              <p className="mt-1 text-sm text-slate-500">
                Showing {applicantProfiles.length} applications across {jobGroups.length} jobs
              </p>
            </div>
          </section>

          <section className="mt-6 space-y-4">
            {applicantProfiles.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
                <Users size={32} className="mx-auto text-blue-600" />

                <h2 className="mt-5 text-xl font-bold text-slate-900">No applicants yet</h2>

                <p className="mt-2 text-sm text-slate-500">
                  Applications for your jobs will appear here.
                </p>
              </div>
            ) : (
              jobGroups.map((group) => {
                const isExpanded = expandedJobs.includes(group.jobId);

                const searchQuery = (jobSearchTerms[group.jobId] ?? '').trim().toLowerCase();

                const selectedStatus = jobStatusFilters[group.jobId] ?? 'ALL';

                const visibleApplicants = group.applicants.filter((item) => {
                  const matchesSearch =
                    !searchQuery ||
                    getCandidateName(item).toLowerCase().includes(searchQuery) ||
                    (item.profile?.professionalTitle ?? '').toLowerCase().includes(searchQuery) ||
                    (item.profile?.location ?? '').toLowerCase().includes(searchQuery) ||
                    (item.profile?.skills ?? []).some((skill) =>
                      skill.toLowerCase().includes(searchQuery)
                    );

                  const matchesStatus =
                    selectedStatus === 'ALL' || item.application.status === selectedStatus;

                  return matchesSearch && matchesStatus;
                });

                const countByStatus = (status: RecruiterApplicationStatus) =>
                  group.applicants.filter((item) => item.application.status === status).length;

                const hasApplicantsToReject = group.applicants.some(
                  (item) =>
                    item.application.status !== 'SELECTED' &&
                    item.application.status !== 'REJECTED' &&
                    item.application.status !== 'WITHDRAWN'
                );

                return (
                  <article
                    key={group.jobId}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() => toggleJob(group.jobId)}
                      className="flex w-full flex-col justify-between gap-4 p-5 text-left transition hover:bg-slate-50 sm:flex-row sm:items-center sm:p-6"
                    >
                      <div className="flex items-start gap-4">
                        <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                          <Briefcase size={22} />
                        </div>

                        <div>
                          <h3 className="text-lg font-bold text-slate-900">{group.title}</h3>

                          <div className="mt-2 flex flex-wrap gap-3 text-sm text-slate-500">
                            {group.job?.location && (
                              <span className="flex items-center gap-1">
                                <MapPin size={14} />
                                {group.job.location}
                              </span>
                            )}

                            {group.job?.employmentType && (
                              <span>{group.job.employmentType.replace('_', ' ')}</span>
                            )}

                            {group.job?.workMode && <span>{group.job.workMode}</span>}
                          </div>

                          <div className="mt-3 flex flex-wrap gap-2">
                            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                              {group.applicants.length} Applicants
                            </span>

                            {typeof group.job?.openings === 'number' && (
                              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                                {group.job.openings} Total Vacancies
                              </span>
                            )}

                            {countByStatus('SHORTLISTED') > 0 && (
                              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                                {countByStatus('SHORTLISTED')} Shortlisted
                              </span>
                            )}

                            {countByStatus('INTERVIEW') > 0 && (
                              <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700">
                                {countByStatus('INTERVIEW')} Walk-in Interviews
                              </span>
                            )}

                            {countByStatus('SELECTED') > 0 && (
                              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                                {countByStatus('SELECTED')} Selected
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <span className="text-sm font-medium text-slate-500">
                          {isExpanded ? 'Hide applicants' : 'View applicants'}
                        </span>

                        {isExpanded ? (
                          <ChevronUp size={20} className="text-slate-500" />
                        ) : (
                          <ChevronDown size={20} className="text-slate-500" />
                        )}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-slate-100 bg-slate-50/70 p-4 sm:p-5">
                        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                          <div>
                            <h4 className="font-semibold text-slate-800">
                              Applicants ({visibleApplicants.length} of {group.applicants.length})
                            </h4>

                            <p className="mt-1 text-xs text-slate-500">
                              Sorted by highest Job Match score.
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => void handleRejectAllExceptSelected(group.jobId)}
                            disabled={bulkUpdatingJobId === group.jobId || !hasApplicantsToReject}
                            className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {bulkUpdatingJobId === group.jobId
                              ? 'Rejecting applicants...'
                              : 'Reject All Except Selected'}
                          </button>
                        </div>

                        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
                          <div className="relative flex-1">
                            <Search
                              size={18}
                              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                            />

                            <input
                              type="text"
                              value={jobSearchTerms[group.jobId] ?? ''}
                              onChange={(event) =>
                                setJobSearchTerms((previous) => ({
                                  ...previous,
                                  [group.jobId]: event.target.value,
                                }))
                              }
                              placeholder="Search candidates by name or skills..."
                              className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                          </div>

                          <div className="relative sm:w-56">
                            <Filter
                              size={17}
                              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                            />

                            <select
                              value={selectedStatus}
                              onChange={(event) =>
                                setJobStatusFilters((previous) => ({
                                  ...previous,
                                  [group.jobId]: event.target.value as StatusFilter,
                                }))
                              }
                              className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-9 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            >
                              <option value="ALL">All Statuses</option>

                              {statusOptions.map((status) => (
                                <option key={status} value={status}>
                                  {getStatusLabel(status)}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="space-y-4">
                          {visibleApplicants.length === 0 && (
                            <p className="rounded-xl bg-white p-6 text-center text-sm text-slate-500">
                              No applicants match your search or status filter.
                            </p>
                          )}

                          {visibleApplicants.map((item) => {
                            const { application, profile, jobMatch, interviewReport } = item;

                            const candidateName = getCandidateName(item);
                            const matchPercentage = jobMatch?.matchPercentage;

                            const interviewScore =
                              interviewReport?.status === 'EVALUATED'
                                ? interviewReport.totalScore
                                : null;

                            return (
                              <div
                                key={application.id}
                                className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
                              >
                                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                                  <div className="flex min-w-0 items-start gap-3">
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-base font-bold text-indigo-700">
                                      {candidateName.charAt(0).toUpperCase()}
                                    </div>

                                    <div className="min-w-0">
                                      <h4 className="break-words font-bold text-slate-900">
                                        {candidateName}
                                      </h4>

                                      <p className="mt-1 text-sm text-slate-500">
                                        {profile?.professionalTitle ||
                                          'Professional title not provided'}
                                      </p>

                                      <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">
                                        {profile?.experience !== undefined && (
                                          <span>{profile.experience} years experience</span>
                                        )}

                                        {profile?.location && (
                                          <span className="flex items-center gap-1">
                                            <MapPin size={12} />
                                            {profile.location}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-3">
                                    <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-2 text-center">
                                      <p className="text-[11px] font-medium uppercase tracking-wide text-indigo-600">
                                        Job Match
                                      </p>

                                      {typeof matchPercentage === 'number' ? (
                                        <p className="mt-0.5 text-2xl font-bold text-indigo-700">
                                          {Math.round(matchPercentage)}%
                                        </p>
                                      ) : (
                                        <p className="mt-1 text-xs font-semibold text-slate-500">
                                          Unavailable
                                        </p>
                                      )}
                                    </div>

                                    <div className="rounded-xl border border-purple-100 bg-purple-50/70 px-4 py-2 text-center">
                                      <p className="text-[11px] font-medium uppercase tracking-wide text-purple-600">
                                        AI Interview
                                      </p>

                                      {typeof interviewScore === 'number' ? (
                                        <p className="mt-0.5 text-2xl font-bold text-purple-700">
                                          {Math.round(interviewScore)}%
                                        </p>
                                      ) : (
                                        <p className="mt-1 text-xs font-semibold text-slate-500">
                                          {interviewReport?.status === 'SUBMITTED'
                                            ? 'Pending evaluation'
                                            : interviewReport?.status === 'IN_PROGRESS'
                                              ? 'In progress'
                                              : interviewReport?.status === 'NOT_STARTED'
                                                ? 'Not started'
                                                : 'Unavailable'}
                                        </p>
                                      )}
                                    </div>

                                    <span
                                      className={`inline-flex h-fit items-center rounded-full px-3 py-2 text-xs font-semibold ring-1 ring-inset ${statusStyles[application.status]}`}
                                    >
                                      {getStatusLabel(application.status)}
                                    </span>
                                  </div>
                                </div>

                                {typeof matchPercentage === 'number' && (
                                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-indigo-100">
                                    <div
                                      className="h-full rounded-full bg-indigo-600"
                                      style={{
                                        width: `${Math.max(0, Math.min(100, matchPercentage))}%`,
                                      }}
                                    />
                                  </div>
                                )}

                                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                                  <div className="flex flex-wrap gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setSelectedApplicant(item)}
                                      className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                                    >
                                      <Eye size={15} />
                                      View Profile
                                    </button>

                                    {(application.resumeUrl || profile?.resumeUrl) && (
                                      <a
                                        href={application.resumeUrl || profile?.resumeUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                                      >
                                        View Resume
                                        <ExternalLink size={14} />
                                      </a>
                                    )}

                                    <button
                                      type="button"
                                      onClick={() => void handleMessageCandidate(application.id)}
                                      disabled={openingConversationId === application.id}
                                      className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                      {openingConversationId === application.id ? (
                                        <Loader2 size={15} className="animate-spin" />
                                      ) : (
                                        <MessageCircle size={15} />
                                      )}

                                      {openingConversationId === application.id
                                        ? 'Opening...'
                                        : 'Message Candidate'}
                                    </button>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-2">
                                    <label
                                      htmlFor={`status-${application.id}`}
                                      className="text-xs font-medium text-slate-500"
                                    >
                                      Update status
                                    </label>

                                    <select
                                      id={`status-${application.id}`}
                                      value={application.status}
                                      disabled={
                                        updatingId === application.id ||
                                        bulkUpdatingJobId === group.jobId ||
                                        application.status === 'WITHDRAWN'
                                      }
                                      onChange={(event) =>
                                        void handleStatusChange(
                                          application.id,
                                          event.target.value as RecruiterApplicationStatus
                                        )
                                      }
                                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 disabled:opacity-50"
                                    >
                                      {statusOptions.map((status) => (
                                        <option
                                          key={status}
                                          value={status}
                                          disabled={status === 'WITHDRAWN'}
                                        >
                                          {getStatusLabel(status)}
                                        </option>
                                      ))}
                                    </select>

                                    {updatingId === application.id && (
                                      <span className="text-xs text-blue-600">Updating...</span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </section>
        </div>
      </div>

      {selectedApplicant && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4"
          onClick={() => setSelectedApplicant(null)}
        >
          <div
            className="my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                  Candidate profile
                </p>

                <h2 className="mt-1 text-xl font-bold text-slate-900">
                  {getCandidateName(selectedApplicant)}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {selectedApplicant.profile?.professionalTitle ||
                    'Professional title not provided'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedApplicant(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                aria-label="Close profile"
              >
                <X size={20} />
              </button>
            </div>

            {selectedApplicant.profile ? (
              <div className="mt-6 space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                      <Briefcase size={14} />
                      Experience
                    </p>

                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      {selectedApplicant.profile.experience} years
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                      <MapPin size={14} />
                      Location
                    </p>

                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      {selectedApplicant.profile.location || 'Not provided'}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                      <GraduationCap size={14} />
                      Education
                    </p>

                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      {selectedApplicant.profile.education || 'Not provided'}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold text-slate-500">Application status</p>

                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      {getStatusLabel(selectedApplicant.application.status)}
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Skills</h3>

                  <div className="mt-2 flex flex-wrap gap-2">
                    {selectedApplicant.profile.skills?.length ? (
                      selectedApplicant.profile.skills.map((skill, index) => (
                        <span
                          key={`${skill}-${index}`}
                          className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700"
                        >
                          {skill}
                        </span>
                      ))
                    ) : (
                      <p className="text-sm text-slate-500">No skills provided.</p>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-900">About candidate</h3>

                  <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                    {selectedApplicant.profile.bio || 'No profile summary provided.'}
                  </p>
                </div>

                {selectedApplicant.application.coverLetter && (
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">Cover letter</h3>

                    <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                      {selectedApplicant.application.coverLetter}
                    </p>
                  </div>
                )}

                <section className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-slate-900">Job Match Analysis</h3>

                      <p className="mt-1 text-xs text-slate-500">
                        Resume relevance to this specific job
                      </p>
                    </div>

                    <p className="text-2xl font-bold text-indigo-700">
                      {typeof selectedApplicant.jobMatch?.matchPercentage === 'number'
                        ? `${Math.round(selectedApplicant.jobMatch.matchPercentage)}%`
                        : 'N/A'}
                    </p>
                  </div>

                  {selectedApplicant.jobMatch ? (
                    <div className="mt-4 space-y-4">
                      <p className="text-sm leading-6 text-slate-600">
                        {selectedApplicant.jobMatch.summary}
                      </p>

                      <div>
                        <h4 className="text-sm font-semibold text-emerald-700">Matching Skills</h4>

                        <div className="mt-2 flex flex-wrap gap-2">
                          {(selectedApplicant.jobMatch.matchingSkills ?? []).length > 0 ? (
                            (selectedApplicant.jobMatch.matchingSkills ?? []).map(
                              (skill, index) => (
                                <span
                                  key={`${skill}-${index}`}
                                  className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700"
                                >
                                  {skill}
                                </span>
                              )
                            )
                          ) : (
                            <p className="text-xs text-slate-500">No matching skills identified.</p>
                          )}
                        </div>
                      </div>

                      <div>
                        <h4 className="text-sm font-semibold text-red-700">Missing Skills</h4>

                        <div className="mt-2 flex flex-wrap gap-2">
                          {(selectedApplicant.jobMatch.missingSkills ?? []).length > 0 ? (
                            (selectedApplicant.jobMatch.missingSkills ?? []).map((skill, index) => (
                              <span
                                key={`${skill}-${index}`}
                                className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700"
                              >
                                {skill}
                              </span>
                            ))
                          ) : (
                            <p className="text-xs text-slate-500">No missing skills identified.</p>
                          )}
                        </div>
                      </div>

                      <div>
                        <h4 className="text-sm font-semibold text-slate-800">Experience Match</h4>

                        <p className="mt-2 text-sm text-slate-600">
                          {selectedApplicant.jobMatch.experienceMatch.explanation}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          Candidate:{' '}
                          {selectedApplicant.jobMatch.experienceMatch.candidateExperience}
                          {' · '}
                          Required: {selectedApplicant.jobMatch.experienceMatch.requiredExperience}
                        </p>
                      </div>

                      {(selectedApplicant.jobMatch.strengths ?? []).length > 0 && (
                        <div>
                          <h4 className="text-sm font-semibold text-emerald-700">Strengths</h4>

                          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
                            {(selectedApplicant.jobMatch.strengths ?? []).map((item, index) => (
                              <li key={index}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {(selectedApplicant.jobMatch.weaknesses ?? []).length > 0 && (
                        <div>
                          <h4 className="text-sm font-semibold text-amber-700">Areas to Review</h4>

                          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
                            {(selectedApplicant.jobMatch.weaknesses ?? []).map((item, index) => (
                              <li key={index}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {(selectedApplicant.jobMatch.recommendations ?? []).length > 0 && (
                        <div>
                          <h4 className="text-sm font-semibold text-slate-800">Recommendations</h4>

                          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
                            {(selectedApplicant.jobMatch.recommendations ?? []).map(
                              (item, index) => (
                                <li key={index}>{item}</li>
                              )
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-slate-500">
                      Job match analysis is not available for this application yet.
                    </p>
                  )}
                </section>

                {/* AI Interview Evaluation */}
                <section className="rounded-xl border border-purple-100 bg-purple-50/40 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-slate-900">AI Interview Evaluation</h3>

                      <p className="mt-1 text-xs text-slate-500">
                        Candidate interview performance and question-wise feedback
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-xs font-medium uppercase tracking-wide text-purple-600">
                        Interview Score
                      </p>

                      <p className="text-2xl font-bold text-purple-700">
                        {selectedApplicant.interviewReport?.status === 'EVALUATED' &&
                        typeof selectedApplicant.interviewReport.totalScore === 'number'
                          ? `${Math.round(selectedApplicant.interviewReport.totalScore)}%`
                          : 'N/A'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3">
                    <span className="inline-flex rounded-full bg-purple-100 px-3 py-1 text-xs font-semibold text-purple-700">
                      Status: {selectedApplicant.interviewReport?.status || 'UNAVAILABLE'}
                    </span>
                  </div>

                  {selectedApplicant.interviewReport?.sessionId &&
                    ['SUBMITTED', 'EVALUATED'].includes(
                      selectedApplicant.interviewReport.status
                    ) && (
                      <div className="mt-5 border-t border-purple-100 pt-5">
                        <h4 className="text-sm font-semibold text-slate-900">
                          Interview Recordings
                        </h4>

                        <p className="mt-1 text-xs text-slate-500">
                          Review the candidate's webcam and shared-screen recordings.
                        </p>

                        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
                          {(['WEBCAM', 'SCREEN'] as const).map((recordingType) => {
                            const recordingUrl = recordingUrls[recordingType];
                            const isLoading = loadingRecordingType === recordingType;
                            const recordingError = recordingErrors[recordingType];

                            return (
                              <div
                                key={recordingType}
                                className="rounded-xl border border-slate-200 bg-white p-4"
                              >
                                <h5 className="text-sm font-semibold text-slate-800">
                                  {recordingType === 'WEBCAM'
                                    ? 'Webcam Recording'
                                    : 'Screen Recording'}
                                </h5>

                                {recordingUrl ? (
                                  <video
                                    key={recordingUrl}
                                    src={recordingUrl}
                                    controls
                                    playsInline
                                    preload="metadata"
                                    className="mt-3 aspect-video w-full rounded-lg bg-black"
                                  />
                                ) : (
                                  <div className="mt-3 flex aspect-video items-center justify-center rounded-lg bg-slate-100">
                                    <p className="text-sm text-slate-500">
                                      {isLoading ? 'Loading recording...' : 'Recording not loaded'}
                                    </p>
                                  </div>
                                )}

                                {recordingError && (
                                  <p className="mt-2 text-xs text-red-600">{recordingError}</p>
                                )}

                                <button
                                  type="button"
                                  onClick={() => void loadRecording(recordingType)}
                                  disabled={loadingRecordingType !== null}
                                  className="mt-3 inline-flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {isLoading ? (
                                    <>
                                      <Loader2 size={16} className="animate-spin" />
                                      Loading...
                                    </>
                                  ) : recordingUrl ? (
                                    'Refresh Recording'
                                  ) : (
                                    'Load Recording'
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                  {!selectedApplicant.interviewReport ? (
                    <p className="mt-4 text-sm text-slate-500">
                      Interview report is currently unavailable.
                    </p>
                  ) : selectedApplicant.interviewReport.status === 'NOT_STARTED' ? (
                    <p className="mt-4 text-sm text-slate-500">
                      The candidate has not started the AI interview.
                    </p>
                  ) : selectedApplicant.interviewReport.status === 'IN_PROGRESS' ? (
                    <p className="mt-4 text-sm text-slate-500">
                      The candidate is currently taking the AI interview. The report will be
                      available after submission.
                    </p>
                  ) : selectedApplicant.interviewReport.status === 'SUBMITTED' ? (
                    <div className="mt-4">
                      <p className="text-sm text-slate-600">
                        The candidate submitted the interview. Evaluation is pending.
                      </p>

                      <button
                        type="button"
                        onClick={() =>
                          void handleEvaluateInterview(selectedApplicant.application.id)
                        }
                        disabled={evaluatingApplicationId === selectedApplicant.application.id}
                        className="mt-4 rounded-lg bg-purple-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {evaluatingApplicationId === selectedApplicant.application.id
                          ? 'Evaluating interview...'
                          : 'Generate Interview Evaluation'}
                      </button>
                    </div>
                  ) : selectedApplicant.interviewReport.status === 'EVALUATED' &&
                    selectedApplicant.interviewReport.evaluation ? (
                    <div className="mt-5 space-y-5">
                      <div>
                        <h4 className="text-sm font-semibold text-slate-900">Overall Evaluation</h4>

                        <p className="mt-2 text-sm leading-6 text-slate-600">
                          {selectedApplicant.interviewReport.evaluation.summary}
                        </p>
                      </div>

                      <div>
                        <h4 className="text-sm font-semibold text-slate-900">
                          Question-wise Evaluation
                        </h4>

                        <div className="mt-3 space-y-4">
                          {selectedApplicant.interviewReport.evaluation.questionEvaluations.map(
                            (question) => {
                              const percentage =
                                question.maxScore > 0
                                  ? (question.score / question.maxScore) * 100
                                  : 0;

                              return (
                                <div
                                  key={question.questionNumber}
                                  className="rounded-xl border border-slate-200 bg-white p-4"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h5 className="text-sm font-semibold text-slate-900">
                                      Question {question.questionNumber}
                                    </h5>

                                    <span className="text-sm font-bold text-purple-700">
                                      {question.score}/{question.maxScore}
                                    </span>
                                  </div>

                                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                                    <div
                                      className="h-full rounded-full bg-purple-600"
                                      style={{
                                        width: `${Math.max(0, Math.min(100, percentage))}%`,
                                      }}
                                    />
                                  </div>

                                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                                    {[
                                      {
                                        label: 'Technical accuracy',
                                        value: question.technicalAccuracy,
                                      },
                                      {
                                        label: 'Relevance',
                                        value: question.relevance,
                                      },
                                      {
                                        label: 'Completeness',
                                        value: question.completeness,
                                      },
                                    ].map((criterion) => (
                                      <div
                                        key={criterion.label}
                                        className="rounded-lg bg-slate-50 p-3"
                                      >
                                        <p className="text-xs text-slate-500">{criterion.label}</p>

                                        <p className="mt-1 text-sm font-bold text-slate-800">
                                          {criterion.value}%
                                        </p>
                                      </div>
                                    ))}
                                  </div>

                                  <p className="mt-4 text-sm leading-6 text-slate-600">
                                    {question.feedback}
                                  </p>

                                  {(question.strengths ?? []).length > 0 && (
                                    <div className="mt-3">
                                      <h6 className="text-xs font-semibold text-emerald-700">
                                        Strengths
                                      </h6>

                                      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-600">
                                        {(question.strengths ?? []).map((strength, index) => (
                                          <li key={index}>{strength}</li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}

                                  {(question.improvements ?? []).length > 0 && (
                                    <div className="mt-3">
                                      <h6 className="text-xs font-semibold text-amber-700">
                                        Areas to improve
                                      </h6>

                                      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-600">
                                        {(question.improvements ?? []).map((improvement, index) => (
                                          <li key={index}>{improvement}</li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                </div>
                              );
                            }
                          )}
                        </div>
                      </div>

                      {(selectedApplicant.interviewReport.evaluation.overallStrengths ?? [])
                        .length > 0 && (
                        <div>
                          <h4 className="text-sm font-semibold text-emerald-700">
                            Overall Strengths
                          </h4>

                          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
                            {(
                              selectedApplicant.interviewReport.evaluation.overallStrengths ?? []
                            ).map((strength, index) => (
                              <li key={index}>{strength}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {(selectedApplicant.interviewReport.evaluation.areasForImprovement ?? [])
                        .length > 0 && (
                        <div>
                          <h4 className="text-sm font-semibold text-amber-700">
                            Overall Areas for Improvement
                          </h4>

                          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
                            {(
                              selectedApplicant.interviewReport.evaluation.areasForImprovement ?? []
                            ).map((area, index) => (
                              <li key={index}>{area}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ) : null}

                  <p className="mt-5 border-t border-purple-100 pt-3 text-xs leading-5 text-slate-500">
                    AI interview scores are decision-support information only. Recruiters must
                    review the candidate&apos;s answers and other qualifications before making a
                    hiring decision. No candidate is automatically rejected based on this score.
                  </p>
                </section>

                <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => void handleMessageCandidate(selectedApplicant.application.id)}
                    disabled={openingConversationId === selectedApplicant.application.id}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {openingConversationId === selectedApplicant.application.id ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <MessageCircle size={15} />
                    )}

                    {openingConversationId === selectedApplicant.application.id
                      ? 'Opening...'
                      : 'Message Candidate'}
                  </button>

                  {(selectedApplicant.application.resumeUrl ||
                    selectedApplicant.profile.resumeUrl) && (
                    <a
                      href={
                        selectedApplicant.application.resumeUrl ||
                        selectedApplicant.profile.resumeUrl
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                      Open Resume
                      <ExternalLink size={15} />
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <p className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
                Candidate profile could not be loaded.
              </p>
            )}

            <button
              type="button"
              onClick={() => setSelectedApplicant(null)}
              className="mt-6 w-full rounded-lg border border-slate-200 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {bulkRejectConfirmation && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50">
              <X className="text-red-600" size={24} />
            </div>

            <h2 className="mt-5 text-lg font-bold text-slate-900">Reject applicants?</h2>

            <p className="mt-2 text-sm leading-6 text-slate-600">
              You are about to reject{' '}
              <span className="font-bold text-red-600">
                {bulkRejectConfirmation.applicantCount} applicants
              </span>{' '}
              for this job. Selected applicants will remain unchanged.
            </p>

            <p className="mt-3 text-xs text-slate-500">
              This action updates the application status to Rejected.
            </p>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setBulkRejectConfirmation(null)}
                className="flex-1 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void confirmBulkReject()}
                disabled={bulkUpdatingJobId !== null}
                className="flex-1 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Reject Applicants
              </button>
            </div>
          </div>
        </div>
      )}
    </RecruiterLayout>
  );
};

export default Applicants;
