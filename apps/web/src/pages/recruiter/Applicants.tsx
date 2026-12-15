import { useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  Users,
  MapPin,
  Briefcase,
  GraduationCap,
  Search,
  Clock,
  CheckCircle,
  XCircle,
  CalendarCheck,
  UserCheck,
  Filter,
} from 'lucide-react';

import {
  getRecruiterApplications,
  updateApplicationStatus,
  type RecruiterApplication,
  type RecruiterApplicationStatus,
} from '../../services/applicationService';
import { getRecruiterResumeByApplication, type ResumeRecord } from '../../services/atsService';

import { getWorkerProfileByUserId, type WorkerProfile } from '../../services/profileService';
import RecruiterLayout from '../../layouts/RecruiterLayout';

interface ApplicantWithProfile {
  application: RecruiterApplication;
  profile: WorkerProfile | null;
  atsResume: ResumeRecord | null;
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

const Applicants = () => {
  const [applicantProfiles, setApplicantProfiles] = useState<ApplicantWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  useEffect(() => {
    let cancelled = false;

    const loadApplications = async () => {
      try {
        const data = await getRecruiterApplications();

        if (cancelled) return;

        const applicants = await Promise.all(
          data.map(async (application) => {
            const [profileResult, atsResult] = await Promise.allSettled([
              getWorkerProfileByUserId(application.workerId),

              application.atsResumeId
                ? getRecruiterResumeByApplication(application.id, application.atsResumeId)
                : Promise.resolve(null),
            ]);

            const profile = profileResult.status === 'fulfilled' ? profileResult.value : null;

            const atsResume = atsResult.status === 'fulfilled' ? atsResult.value : null;

            if (profileResult.status === 'rejected') {
              console.error(
                `Failed to load profile for ${application.workerId}:`,
                profileResult.reason
              );
            }

            if (atsResult.status === 'rejected') {
              console.error(
                `Failed to load ATS report for application ${application.id}:`,
                atsResult.reason
              );
            }

            return {
              application,
              profile,
              atsResume,
            };
          })
        );

        if (!cancelled) {
          setApplicantProfiles(applicants);
        }
      } catch (err) {
        console.error('Failed to fetch applications:', err);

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
    } catch (err) {
      console.error('Failed to update application status:', err);
      setError('Unable to update application status. Please try again.');
    } finally {
      setUpdatingId(null);
    }
  };

  const statistics = useMemo(() => {
    const applications = applicantProfiles.map((item) => item.application);

    return {
      total: applications.length,
      pending: applications.filter((app) => app.status === 'PENDING').length,
      shortlisted: applications.filter((app) => app.status === 'SHORTLISTED').length,
      interview: applications.filter((app) => app.status === 'INTERVIEW').length,
      selected: applications.filter((app) => app.status === 'SELECTED').length,
      rejected: applications.filter((app) => app.status === 'REJECTED').length,
    };
  }, [applicantProfiles]);

  const filteredApplicants = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return applicantProfiles.filter(({ application, profile }) => {
      const matchesSearch =
        !query ||
        (profile?.professionalTitle || '').toLowerCase().includes(query) ||
        application.workerId.toLowerCase().includes(query) ||
        application.jobId.toLowerCase().includes(query) ||
        (profile?.location || '').toLowerCase().includes(query) ||
        (profile?.skills || []).some((skill) => skill.toLowerCase().includes(query));

      const matchesStatus = statusFilter === 'ALL' || application.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [applicantProfiles, searchTerm, statusFilter]);

  const statCards = [
    {
      label: 'Total Applications',
      value: statistics.total,
      icon: Users,
      style: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Pending Review',
      value: statistics.pending,
      icon: Clock,
      style: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Shortlisted',
      value: statistics.shortlisted,
      icon: UserCheck,
      style: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Interviews',
      value: statistics.interview,
      icon: CalendarCheck,
      style: 'bg-purple-50 text-purple-600',
    },
    {
      label: 'Selected',
      value: statistics.selected,
      icon: CheckCircle,
      style: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Rejected',
      value: statistics.rejected,
      icon: XCircle,
      style: 'bg-red-50 text-red-600',
    },
  ];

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

            <p className="mt-2 text-slate-500">
              Review candidates, evaluate their profiles and manage applications.
            </p>
          </div>

          {error && (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          <section className="mt-8">
            <h2 className="mb-4 text-lg font-bold text-slate-900">Application Overview</h2>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {statCards.map((card) => {
                const Icon = card.icon;

                return (
                  <div
                    key={card.label}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-500">{card.label}</p>

                        <p className="mt-2 text-3xl font-bold text-slate-900">{card.value}</p>
                      </div>

                      <div className={`rounded-xl p-3 ${card.style}`}>
                        <Icon size={23} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Candidate Applications</h2>

                <p className="mt-1 text-sm text-slate-500">
                  Showing {filteredApplicants.length} of {applicantProfiles.length} applications
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative">
                  <Search
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    placeholder="Search candidates..."
                    className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-64"
                  />
                </div>

                <div className="relative">
                  <Filter
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
                    className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-9 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-48"
                  >
                    <option value="ALL">All Statuses</option>
                    {statusOptions.map((status) => (
                      <option key={status} value={status}>
                        {status.charAt(0) + status.slice(1).toLowerCase()}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </section>

          <section className="mt-6 space-y-5">
            {applicantProfiles.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                  <Users size={30} />
                </div>

                <h2 className="mt-5 text-xl font-bold text-slate-900">No applicants yet</h2>

                <p className="mt-2 text-sm text-slate-500">
                  Applications for your jobs will appear here.
                </p>
              </div>
            ) : filteredApplicants.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
                <Search className="mx-auto text-slate-400" size={30} />

                <h2 className="mt-4 font-semibold text-slate-800">No matching applicants</h2>

                <p className="mt-2 text-sm text-slate-500">
                  Try changing your search or status filter.
                </p>

                <button
                  onClick={() => {
                    setSearchTerm('');
                    setStatusFilter('ALL');
                  }}
                  className="mt-4 text-sm font-semibold text-blue-600 hover:text-blue-700"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              filteredApplicants.map(({ application, profile, atsResume }) => (
                <article
                  key={application.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
                >
                  <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-6 sm:flex-row sm:items-start">
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-lg font-bold text-blue-600">
                        {(profile?.professionalTitle || 'W').charAt(0).toUpperCase()}
                      </div>

                      <div>
                        <h3 className="text-lg font-bold text-slate-900">
                          {profile?.professionalTitle || 'Worker Profile'}
                        </h3>

                        <p className="mt-1 break-all text-xs text-slate-500">
                          Candidate ID: {application.workerId}
                        </p>

                        <p className="mt-1 break-all text-xs text-slate-500">
                          Job ID: {application.jobId}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex h-fit w-fit items-center rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${
                        statusStyles[application.status]
                      }`}
                    >
                      {application.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="p-6">
                    {profile ? (
                      <>
                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                          <div>
                            <p className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                              <Briefcase size={17} className="text-slate-400" />
                              Experience
                            </p>

                            <p className="mt-2 text-sm text-slate-600">
                              {profile.experience} years
                            </p>
                          </div>

                          <div>
                            <p className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                              <MapPin size={17} className="text-slate-400" />
                              Location
                            </p>

                            <p className="mt-2 text-sm text-slate-600">
                              {profile.location || 'Not provided'}
                            </p>
                          </div>

                          <div>
                            <p className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                              <GraduationCap size={17} className="text-slate-400" />
                              Education
                            </p>

                            <p className="mt-2 text-sm text-slate-600">
                              {profile.education || 'Not provided'}
                            </p>
                          </div>
                        </div>

                        {profile.skills && profile.skills.length > 0 && (
                          <div className="mt-6">
                            <h4 className="text-sm font-semibold text-slate-800">Skills</h4>

                            <div className="mt-3 flex flex-wrap gap-2">
                              {profile.skills.map((skill, index) => (
                                <span
                                  key={`${skill}-${index}`}
                                  className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {profile.bio && (
                          <div className="mt-6">
                            <h4 className="text-sm font-semibold text-slate-800">
                              About Candidate
                            </h4>

                            <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                              {profile.bio}
                            </p>
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
                        Candidate profile could not be loaded.
                      </p>
                    )}

                    {application.coverLetter && (
                      <div className="mt-6 rounded-xl bg-slate-50 p-5">
                        <h4 className="text-sm font-semibold text-slate-800">Cover Letter</h4>

                        <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                          {application.coverLetter}
                        </p>
                      </div>
                    )}

                    <div className="mt-6 rounded-2xl border border-indigo-100 bg-indigo-50/40 p-5">
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div>
                          <h4 className="text-base font-bold text-slate-900">
                            ATS Resume Evaluation
                          </h4>
                          <p className="mt-1 text-sm text-slate-500">
                            Analysis of the resume submitted with this application
                          </p>
                        </div>

                        {atsResume?.atsScore ? (
                          <div className="flex items-center gap-3 rounded-xl border border-indigo-100 bg-white px-4 py-3">
                            <div>
                              <p className="text-xs font-medium text-slate-500">ATS Score</p>
                              <p className="text-2xl font-bold text-indigo-700">
                                {atsResume.atsScore.totalScore}
                                <span className="text-sm text-slate-400"> / 100</span>
                              </p>
                            </div>
                          </div>
                        ) : (
                          <span className="rounded-lg bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-700">
                            ATS score unavailable
                          </span>
                        )}
                      </div>

                      {atsResume?.atsScore && (
                        <div className="mt-5">
                          <h5 className="mb-3 text-sm font-semibold text-slate-800">
                            Score Breakdown
                          </h5>

                          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            {(
                              [
                                [
                                  'Contact Information',
                                  atsResume.atsScore.breakdown.contactInformation,
                                ],
                                [
                                  'Professional Summary',
                                  atsResume.atsScore.breakdown.professionalSummary,
                                ],
                                ['Skills', atsResume.atsScore.breakdown.skills],
                                ['Experience', atsResume.atsScore.breakdown.experience],
                                ['Education', atsResume.atsScore.breakdown.education],
                                ['Projects', atsResume.atsScore.breakdown.projects],
                                ['Certifications', atsResume.atsScore.breakdown.certifications],
                              ] as [string, number][]
                            ).map(([label, score]) => (
                              <div
                                key={label}
                                className="rounded-xl border border-slate-100 bg-white p-3"
                              >
                                <div className="flex justify-between gap-2">
                                  <span className="text-xs font-medium text-slate-600">
                                    {label}
                                  </span>
                                  <span className="text-xs font-bold text-indigo-700">{score}</span>
                                </div>

                                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                                  <div
                                    className="h-full rounded-full bg-indigo-500"
                                    style={{
                                      width: `${Math.max(0, Math.min(100, score))}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {atsResume?.analysis && (
                        <div className="mt-6 space-y-5">
                          {atsResume.analysis.professionalSummary && (
                            <div>
                              <h5 className="text-sm font-semibold text-slate-800">
                                Resume Summary
                              </h5>
                              <p className="mt-2 text-sm leading-6 text-slate-600">
                                {atsResume.analysis.professionalSummary}
                              </p>
                            </div>
                          )}

                          <div className="grid gap-5 md:grid-cols-2">
                            <div>
                              <h5 className="text-sm font-semibold text-emerald-700">Strengths</h5>
                              {atsResume.analysis.strengths.length > 0 ? (
                                <ul className="mt-2 space-y-2">
                                  {atsResume.analysis.strengths.map((item, index) => (
                                    <li key={index} className="flex gap-2 text-sm text-slate-600">
                                      <span className="text-emerald-600">✓</span>
                                      {item}
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="mt-2 text-sm text-slate-500">
                                  No strengths available.
                                </p>
                              )}
                            </div>

                            <div>
                              <h5 className="text-sm font-semibold text-red-700">Weaknesses</h5>
                              {atsResume.analysis.weaknesses.length > 0 ? (
                                <ul className="mt-2 space-y-2">
                                  {atsResume.analysis.weaknesses.map((item, index) => (
                                    <li key={index} className="flex gap-2 text-sm text-slate-600">
                                      <span className="text-red-500">•</span>
                                      {item}
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="mt-2 text-sm text-slate-500">
                                  No weaknesses available.
                                </p>
                              )}
                            </div>

                            <div>
                              <h5 className="text-sm font-semibold text-amber-700">
                                Missing Information
                              </h5>
                              {atsResume.analysis.missingInformation.length > 0 ? (
                                <ul className="mt-2 space-y-2">
                                  {atsResume.analysis.missingInformation.map((item, index) => (
                                    <li key={index} className="text-sm text-slate-600">
                                      • {item}
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="mt-2 text-sm text-slate-500">
                                  No missing information reported.
                                </p>
                              )}
                            </div>

                            <div>
                              <h5 className="text-sm font-semibold text-blue-700">
                                Improvement Suggestions
                              </h5>
                              {atsResume.analysis.improvementSuggestions.length > 0 ? (
                                <ul className="mt-2 space-y-2">
                                  {atsResume.analysis.improvementSuggestions.map((item, index) => (
                                    <li key={index} className="text-sm text-slate-600">
                                      • {item}
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="mt-2 text-sm text-slate-500">
                                  No suggestions available.
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {!atsResume && (
                        <p className="mt-4 text-sm text-slate-500">
                          No ATS report is available for the resume submitted with this application.
                        </p>
                      )}
                    </div>

                    <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex flex-wrap gap-3">
                        {(application.resumeUrl || profile?.resumeUrl) && (
                          <a
                            href={application.resumeUrl || profile?.resumeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                          >
                            View Resume
                            <ExternalLink size={16} />
                          </a>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <label
                          htmlFor={`status-${application.id}`}
                          className="text-sm font-medium text-slate-600"
                        >
                          Update Status
                        </label>

                        <select
                          id={`status-${application.id}`}
                          value={application.status}
                          disabled={
                            updatingId === application.id || application.status === 'WITHDRAWN'
                          }
                          onChange={(event) =>
                            void handleStatusChange(
                              application.id,
                              event.target.value as RecruiterApplicationStatus
                            )
                          }
                          className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {statusOptions.map((status) => (
                            <option key={status} value={status} disabled={status === 'WITHDRAWN'}>
                              {status.replace('_', ' ')}
                            </option>
                          ))}
                        </select>

                        {updatingId === application.id && (
                          <span className="text-xs font-medium text-blue-600">Updating...</span>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              ))
            )}
          </section>
        </div>
      </div>
    </RecruiterLayout>
  );
};

export default Applicants;
