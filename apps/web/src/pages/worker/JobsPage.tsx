import { useEffect, useState } from 'react';
import WorkerLayout from '../../layouts/WorkerLayout';

import {
  Search,
  MapPin,
  Briefcase,
  Clock,
  Bookmark,
  CheckCircle2,
  X,
  SlidersHorizontal,
  RotateCcw,
  Sparkles,
  Check,
  AlertCircle,
  Loader2,
} from 'lucide-react';

import { getAllJobs } from '../../services/jobService';
import type { Job } from '../../services/jobService';

import { applyForJob, getMyApplications } from '../../services/applicationService';

import { getJobMatch, getSavedJobMatches } from '../../services/atsService';

import type { JobMatchAnalysis } from '../../services/atsService';

import { getMyWorkerProfile, getPublicRecruiterProfile } from '../../services/profileService';

import type { PublicRecruiterProfile, WorkerProfile } from '../../services/profileService';

const formatSalary = (min?: number, max?: number) => {
  if (min === undefined && max === undefined) {
    return 'Salary not disclosed';
  }

  const formatAmount = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;

  if (min !== undefined && max !== undefined) {
    return `${formatAmount(min)} - ${formatAmount(max)} / year`;
  }

  return min !== undefined
    ? `From ${formatAmount(min)} / year`
    : `Up to ${formatAmount(max!)} / year`;
};

const formatEmploymentType = (type: Job['employmentType']) => {
  return type.replace(/_/g, ' ');
};

const formatWorkMode = (mode: Job['workMode']) => {
  return mode.replace(/_/g, ' ');
};

const normalizeFilterValue = (value: string) => value.toLowerCase().replace(/[\s_-]/g, '');

const employmentTypeOptions = [
  { value: 'ALL', label: 'All Employment Types' },
  { value: 'FULL_TIME', label: 'Full Time' },
  { value: 'PART_TIME', label: 'Part Time' },
  { value: 'CONTRACT', label: 'Contract' },
  { value: 'INTERNSHIP', label: 'Internship' },
];

const workModeOptions = [
  { value: 'ALL', label: 'All Work Modes' },
  { value: 'ON_SITE', label: 'On-site' },
  { value: 'REMOTE', label: 'Remote' },
  { value: 'HYBRID', label: 'Hybrid' },
];

const getErrorMessage = (error: unknown, fallback: string) =>
  (error as { response?: { data?: { message?: string } } }).response?.data?.message || fallback;

const JobsPage = () => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');

  const [search, setSearch] = useState('');
  const [locationSearch, setLocationSearch] = useState('');
  const [selectedType, setSelectedType] = useState('ALL');
  const [selectedWorkMode, setSelectedWorkMode] = useState('ALL');

  const [savedJobs, setSavedJobs] = useState<string[]>([]);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  const [workerProfile, setWorkerProfile] = useState<WorkerProfile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);

  const [coverLetter, setCoverLetter] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [appliedJobIds, setAppliedJobIds] = useState<string[]>([]);
  const [applicationsLoading, setApplicationsLoading] = useState(true);
  const [applicationLoadError, setApplicationLoadError] = useState('');

  const [pageMessage, setPageMessage] = useState('');

  const [matchResults, setMatchResults] = useState<Record<string, JobMatchAnalysis>>({});

  const [matchingJobId, setMatchingJobId] = useState<string | null>(null);
  const [matchErrors, setMatchErrors] = useState<Record<string, string>>({});
  const [selectedMatchJob, setSelectedMatchJob] = useState<Job | null>(null);

  const [selectedCompanyJob, setSelectedCompanyJob] = useState<Job | null>(null);
  const [companyProfile, setCompanyProfile] = useState<PublicRecruiterProfile | null>(null);
  const [companyLoading, setCompanyLoading] = useState(false);
  const [companyError, setCompanyError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setApiError('');

        const data = await getAllJobs();
        setJobs(data);
      } catch (error) {
        console.error('Failed to fetch jobs:', error);
        setApiError('Unable to load jobs. Please try again.');
      } finally {
        setLoading(false);
      }

      try {
        setApplicationsLoading(true);
        setApplicationLoadError('');

        const applications = await getMyApplications();

        setAppliedJobIds(
          applications
            .filter((application) => application.status !== 'WITHDRAWN')
            .map((application) => application.jobId)
        );
      } catch (error) {
        console.error('Failed to fetch applications:', error);

        setApplicationLoadError(
          'Unable to check your existing applications. Please refresh the page.'
        );
      } finally {
        setApplicationsLoading(false);
      }
    };

    void fetchData();
  }, []);

  useEffect(() => {
    let cancelled = false;

    const fetchWorkerProfile = async () => {
      try {
        const profile = await getMyWorkerProfile();

        if (!cancelled) {
          setWorkerProfile(profile);
        }
      } catch (error) {
        if (!cancelled) {
          console.error('Failed to fetch worker profile:', error);
          setWorkerProfile(null);
        }
      } finally {
        if (!cancelled) {
          setProfileLoaded(true);
        }
      }
    };

    void fetchWorkerProfile();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!profileLoaded || !workerProfile?.resumeUrl || jobs.length === 0) {
      return;
    }

    let cancelled = false;

    const fetchSavedMatches = async () => {
      try {
        const savedMatches = await getSavedJobMatches();

        if (cancelled) return;

        const results: Record<string, JobMatchAnalysis> = {};

        savedMatches.forEach((match) => {
          results[match.jobId] = match.analysis;
        });

        setMatchResults(results);
      } catch (error) {
        if (!cancelled) {
          console.error('Failed to load saved job matches:', error);
        }
      }
    };

    void fetchSavedMatches();

    return () => {
      cancelled = true;
    };
  }, [profileLoaded, workerProfile?.resumeUrl, jobs]);

  const filteredJobs = jobs.filter((job) => {
    const searchValue = search.trim().toLowerCase();
    const locationValue = locationSearch.trim().toLowerCase();

    const searchableContent = [
      job.title,
      job.description,
      job.location,
      job.skills.join(' '),
      job.employmentType,
      job.workMode,
    ]
      .join(' ')
      .toLowerCase();

    const matchesSearch = !searchValue || searchableContent.includes(searchValue);

    const matchesLocation = !locationValue || job.location.toLowerCase().includes(locationValue);

    const matchesType =
      selectedType === 'ALL' ||
      normalizeFilterValue(job.employmentType) === normalizeFilterValue(selectedType);

    const matchesWorkMode =
      selectedWorkMode === 'ALL' ||
      normalizeFilterValue(job.workMode) === normalizeFilterValue(selectedWorkMode);

    return matchesSearch && matchesLocation && matchesType && matchesWorkMode;
  });

  const clearFilters = () => {
    setSearch('');
    setLocationSearch('');
    setSelectedType('ALL');
    setSelectedWorkMode('ALL');
  };

  const handleSaveJob = (jobId: string) => {
    setSavedJobs((previous) =>
      previous.includes(jobId) ? previous.filter((id) => id !== jobId) : [...previous, jobId]
    );
  };

  const handleViewCompanyDetails = async (job: Job) => {
    setSelectedCompanyJob(job);
    setCompanyProfile(null);
    setCompanyError('');
    setCompanyLoading(true);

    try {
      const profile = await getPublicRecruiterProfile(job.recruiterId);
      setCompanyProfile(profile);
    } catch (error) {
      console.error('Failed to fetch company details:', error);

      setCompanyError(
        'Company profile is currently unavailable. It may be awaiting verification or approval.'
      );
    } finally {
      setCompanyLoading(false);
    }
  };

  const closeCompanyModal = () => {
    setSelectedCompanyJob(null);
    setCompanyProfile(null);
    setCompanyError('');
    setCompanyLoading(false);
  };

  const closeApplicationModal = () => {
    if (isSubmitting) return;

    setSelectedJob(null);
    setCoverLetter('');
    setFormError('');
  };

  const handleApply = async () => {
    if (!selectedJob || isSubmitting) {
      return;
    }

    if (appliedJobIds.includes(selectedJob.id)) {
      setFormError('You have already applied for this job.');
      return;
    }

    if (selectedJob.status !== 'PUBLISHED') {
      setFormError('This job is no longer accepting applications.');
      return;
    }

    const resumeUrl = workerProfile?.resumeUrl;

    if (!resumeUrl) {
      setFormError('Please upload your resume in your Worker Profile before applying.');
      return;
    }

    if (!coverLetter.trim()) {
      setFormError('Please enter a cover letter.');
      return;
    }

    try {
      const parsedUrl = new URL(resumeUrl);

      if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
        setFormError('Please upload a valid profile resume.');
        return;
      }
    } catch {
      setFormError('Your profile resume URL is invalid.');
      return;
    }

    try {
      setFormError('');
      setIsSubmitting(true);

      const response = await applyForJob({
        jobId: selectedJob.id,
        resumeUrl,
        coverLetter: coverLetter.trim(),
      });

      setAppliedJobIds((previous) =>
        previous.includes(selectedJob.id) ? previous : [...previous, selectedJob.id]
      );

      setPageMessage(response.message || 'Application submitted successfully!');

      setSelectedJob(null);
      setCoverLetter('');
    } catch (error) {
      console.error('Application submission failed:', error);

      setFormError(getErrorMessage(error, 'Failed to submit application. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCheckMatch = async (job: Job) => {
    if (matchingJobId) return;

    if (!profileLoaded) {
      setMatchErrors((previous) => ({
        ...previous,
        [job.id]: 'Please wait while your profile is loading.',
      }));
      return;
    }

    if (!workerProfile?.resumeUrl) {
      setMatchErrors((previous) => ({
        ...previous,
        [job.id]: 'Please upload your resume in your Worker Profile.',
      }));
      return;
    }

    try {
      setMatchingJobId(job.id);

      setMatchErrors((previous) => ({
        ...previous,
        [job.id]: '',
      }));

      const result = await getJobMatch(job.id);

      setMatchResults((previous) => ({
        ...previous,
        [job.id]: result,
      }));
    } catch (error) {
      console.error('Job match calculation failed:', error);

      setMatchErrors((previous) => ({
        ...previous,
        [job.id]: getErrorMessage(error, 'Unable to calculate job match. Please try again.'),
      }));
    } finally {
      setMatchingJobId(null);
    }
  };

  return (
    <WorkerLayout showSidebar>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold text-blue-600">CAREER OPPORTUNITIES</p>

            <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
              Find Your Next Opportunity
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Discover opportunities that match your skills and career goals.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
            <p className="text-xs text-slate-500">Available opportunities</p>
            <p className="text-xl font-bold text-slate-900">
              {loading ? '...' : filteredJobs.length}
            </p>
          </div>
        </div>

        {pageMessage && (
          <div className="flex items-center justify-between rounded-xl border border-green-200 bg-green-50 p-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={18} className="text-green-600" />
              <p className="text-sm font-medium text-green-700">{pageMessage}</p>
            </div>

            <button
              type="button"
              onClick={() => setPageMessage('')}
              className="text-green-600"
              aria-label="Dismiss message"
            >
              <X size={18} />
            </button>
          </div>
        )}

        <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-[#101a32] to-indigo-900 p-6 text-white shadow-sm">
          <div className="max-w-2xl">
            <div className="mb-2 flex items-center gap-2 text-blue-200">
              <Briefcase size={18} />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Your next career move
              </span>
            </div>

            <h2 className="text-xl font-bold sm:text-2xl">Discover Your Dream Job</h2>

            <p className="mt-2 text-sm text-slate-300">
              Search by job title, skills, technology, or keywords.
            </p>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <div className="flex flex-1 items-center gap-3 rounded-xl bg-white px-4">
              <Search size={19} className="shrink-0 text-slate-400" />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    setSearch(search.trim());
                  }
                }}
                placeholder="Search job title, skills..."
                className="w-full py-3.5 text-sm text-slate-900 outline-none placeholder:text-slate-400"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="text-slate-400 hover:text-slate-700"
                  aria-label="Clear search"
                >
                  <X size={17} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSearch(search.trim())}
              className="rounded-xl bg-blue-600 px-7 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Search Jobs
            </button>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal size={18} className="text-slate-700" />
              <h2 className="font-semibold text-slate-900">Filter Opportunities</h2>
            </div>

            <button
              type="button"
              onClick={clearFilters}
              className="flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-800"
            >
              <RotateCcw size={14} />
              Clear filters
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label
                htmlFor="location-search"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Location
              </label>

              <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 transition focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
                <MapPin size={17} className="shrink-0 text-slate-400" />

                <input
                  id="location-search"
                  type="text"
                  value={locationSearch}
                  onChange={(event) => setLocationSearch(event.target.value)}
                  placeholder="Enter any city or area"
                  className="w-full py-3 text-sm text-slate-700 outline-none"
                />

                {locationSearch && (
                  <button
                    type="button"
                    onClick={() => setLocationSearch('')}
                    className="text-slate-400 hover:text-slate-700"
                    aria-label="Clear location"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="employment-type"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Employment Type
              </label>

              <select
                id="employment-type"
                value={selectedType}
                onChange={(event) => setSelectedType(event.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                {employmentTypeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="work-mode" className="mb-2 block text-sm font-medium text-slate-700">
                Work Mode
              </label>

              <select
                id="work-mode"
                value={selectedWorkMode}
                onChange={(event) => setSelectedWorkMode(event.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                {workModeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Available Jobs</h2>
            <p className="mt-1 text-sm text-slate-500">
              Explore roles from recruiters on the platform.
            </p>
          </div>

          <span className="rounded-full bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-700">
            {filteredJobs.length} opportunities
          </span>
        </div>

        {loading && (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-500">
            <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
            Loading available jobs...
          </div>
        )}

        {!loading && apiError && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="text-sm text-red-600">{apiError}</p>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-3 text-sm font-semibold text-blue-600 hover:underline"
            >
              Try Again
            </button>
          </div>
        )}

        {!loading && !apiError && applicationLoadError && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm text-amber-700">{applicationLoadError}</p>
          </div>
        )}

        {!loading && !apiError && (
          <div className="space-y-4">
            {filteredJobs.map((job) => {
              const hasApplied = appliedJobIds.includes(job.id);

              const canApply =
                job.status === 'PUBLISHED' &&
                !hasApplied &&
                !applicationsLoading &&
                !applicationLoadError;

              return (
                <article
                  key={job.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-200 hover:shadow-md sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-lg font-bold text-slate-900">{job.title}</h3>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            job.status === 'PUBLISHED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <CheckCircle2 size={13} className="mr-1 inline" />
                          {job.status}
                        </span>

                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                          {formatWorkMode(job.workMode)}
                        </span>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-3 text-sm text-slate-500">
                        <span className="flex items-center gap-1.5">
                          <MapPin size={15} />
                          {job.location}
                        </span>

                        <span className="flex items-center gap-1.5">
                          <Briefcase size={15} />
                          {formatEmploymentType(job.employmentType)}
                        </span>

                        <span className="flex items-center gap-1.5">
                          <Clock size={15} />
                          {job.experienceMin}-{job.experienceMax} years
                        </span>
                      </div>

                      <p className="mt-4 whitespace-pre-line text-sm leading-6 text-slate-600">
                        {job.description}
                      </p>
                    </div>

                    <div className="shrink-0 lg:min-w-48 lg:text-right">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Salary
                      </p>
                      <p className="mt-1 text-sm font-bold text-emerald-600">
                        {formatSalary(job.salaryMin, job.salaryMax)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2">
                    {job.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>

                  <div className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex items-center gap-2">
                          <Sparkles size={17} className="text-indigo-600" />
                          <h4 className="font-semibold text-slate-900">AI Job Match</h4>
                        </div>

                        <p className="mt-1 text-xs text-slate-500">
                          Compare this job with your Worker Profile resume.
                        </p>
                      </div>

                      {!profileLoaded ? (
                        <div className="flex items-center gap-2 text-sm text-slate-500">
                          <Loader2 size={16} className="animate-spin" />
                          Loading your profile...
                        </div>
                      ) : !workerProfile?.resumeUrl ? (
                        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 sm:max-w-sm">
                          <div className="flex items-center gap-2">
                            <AlertCircle size={17} className="shrink-0 text-amber-600" />
                            <p className="text-sm font-semibold text-amber-800">
                              Profile resume not available
                            </p>
                          </div>

                          <p className="mt-2 text-xs leading-5 text-amber-700">
                            Upload your resume in your Worker Profile before checking your AI job
                            match.
                          </p>

                          <a
                            href="/worker/profile"
                            className="mt-2 inline-block text-sm font-semibold text-indigo-700 hover:underline"
                          >
                            Update Worker Profile
                          </a>
                        </div>
                      ) : matchResults[job.id] ? (
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <p className="text-2xl font-bold text-indigo-700">
                              {matchResults[job.id].matchPercentage}%
                            </p>

                            <p className="text-xs text-slate-500">Match score</p>
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedMatchJob(job)}
                            className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                          >
                            View Analysis
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={matchingJobId !== null}
                          onClick={() => void handleCheckMatch(job)}
                          className="flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {matchingJobId === job.id ? (
                            <>
                              <Loader2 size={16} className="animate-spin" />
                              Analyzing...
                            </>
                          ) : (
                            <>
                              <Sparkles size={16} />
                              Check AI Match
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {matchErrors[job.id] && (
                      <p className="mt-3 text-sm text-red-600">{matchErrors[job.id]}</p>
                    )}

                    {matchResults[job.id] && (
                      <div className="mt-3">
                        <div className="h-2 overflow-hidden rounded-full bg-indigo-100">
                          <div
                            className="h-full rounded-full bg-indigo-600 transition-all"
                            style={{
                              width: `${matchResults[job.id].matchPercentage}%`,
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      onClick={() => void handleViewCompanyDetails(job)}
                      className="rounded-lg border border-indigo-200 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
                    >
                      View Company Details
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSaveJob(job.id)}
                      className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition ${
                        savedJobs.includes(job.id)
                          ? 'border-blue-200 bg-blue-50 text-blue-700'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Bookmark
                        size={16}
                        fill={savedJobs.includes(job.id) ? 'currentColor' : 'none'}
                      />
                      {savedJobs.includes(job.id) ? 'Saved' : 'Save Job'}
                    </button>

                    <button
                      type="button"
                      disabled={!canApply}
                      onClick={() => {
                        setSelectedJob(job);
                        setFormError('');
                        setPageMessage('');
                      }}
                      className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                      {applicationsLoading
                        ? 'Checking...'
                        : applicationLoadError
                          ? 'Unavailable'
                          : hasApplied
                            ? 'Applied'
                            : job.status !== 'PUBLISHED'
                              ? 'Not Available'
                              : 'Apply Now'}
                    </button>
                  </div>
                </article>
              );
            })}

            {filteredJobs.length === 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
                  <Search size={25} className="text-slate-400" />
                </div>

                <h3 className="mt-4 font-semibold text-slate-900">No jobs found</h3>

                <p className="mt-2 text-sm text-slate-500">
                  Try another keyword, location, employment type, or work mode.
                </p>

                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  <RotateCcw size={15} />
                  Clear Filters
                </button>
              </div>
            )}
          </div>
        )}

        {selectedCompanyJob && (
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
            onClick={closeCompanyModal}
          >
            <div
              className="my-auto max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                    Company Information
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-slate-900">
                    {selectedCompanyJob.title}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={closeCompanyModal}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  aria-label="Close company details"
                >
                  <X size={20} />
                </button>
              </div>

              {companyLoading && (
                <div className="flex items-center justify-center gap-3 py-12 text-sm text-slate-500">
                  <Loader2 size={20} className="animate-spin text-indigo-600" />
                  Loading company details...
                </div>
              )}

              {!companyLoading && companyError && (
                <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4">
                  <p className="text-sm text-red-700">{companyError}</p>

                  <button
                    type="button"
                    onClick={() => void handleViewCompanyDetails(selectedCompanyJob)}
                    className="mt-3 text-sm font-semibold text-red-700 underline"
                  >
                    Try Again
                  </button>
                </div>
              )}

              {!companyLoading && companyProfile && (
                <div className="mt-6 space-y-5">
                  <div className="rounded-xl bg-indigo-50 p-5">
                    <h3 className="text-lg font-bold text-slate-900">
                      {companyProfile.companyName}
                    </h3>

                    <p className="mt-1 text-sm font-medium text-indigo-700">
                      {companyProfile.industry}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">About the company</h3>

                    <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">
                      {companyProfile.description || 'No company description provided.'}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">Location</h3>

                    <p className="mt-1 flex items-center gap-2 text-sm text-slate-600">
                      <MapPin size={16} className="text-slate-400" />
                      {companyProfile.location || 'Location not provided'}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">Company Website</h3>

                    {companyProfile.website ? (
                      <a
                        href={
                          /^https?:\/\//i.test(companyProfile.website)
                            ? companyProfile.website
                            : `https://${companyProfile.website}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-block break-all text-sm font-medium text-blue-600 hover:underline"
                      >
                        {companyProfile.website}
                      </a>
                    ) : (
                      <p className="mt-1 text-sm text-slate-500">Not provided</p>
                    )}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={closeCompanyModal}
                className="mt-6 w-full rounded-lg bg-slate-900 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* AI Job Match Analysis Modal */}
        {selectedMatchJob &&
          matchResults[selectedMatchJob.id] &&
          (() => {
            const result = matchResults[selectedMatchJob.id];

            return (
              <div
                className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
                onClick={() => setSelectedMatchJob(null)}
              >
                <div
                  className="my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
                  onClick={(event) => event.stopPropagation()}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 text-indigo-600">
                        <Sparkles size={18} />
                        <span className="text-xs font-bold uppercase tracking-wider">
                          AI Job Match Analysis
                        </span>
                      </div>

                      <h2 className="mt-2 text-xl font-bold text-slate-900">
                        {selectedMatchJob.title}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedMatchJob(null)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                      aria-label="Close analysis"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  <div className="mt-6 rounded-2xl bg-indigo-50 p-6 text-center">
                    <p className="text-sm font-medium text-indigo-700">Your Job Match Score</p>

                    <p className="mt-2 text-5xl font-bold text-indigo-700">
                      {result.matchPercentage}%
                    </p>

                    <p className="mt-2 text-sm text-slate-600">{result.summary}</p>
                  </div>

                  <div className="mt-6 grid gap-5 sm:grid-cols-2">
                    <div>
                      <h3 className="mb-3 font-semibold text-slate-900">
                        <Check className="mr-2 inline text-green-600" size={17} />
                        Matching Skills
                      </h3>

                      <div className="flex flex-wrap gap-2">
                        {result.matchingSkills.length ? (
                          result.matchingSkills.map((skill) => (
                            <span
                              key={skill}
                              className="rounded-lg bg-green-50 px-3 py-1.5 text-xs font-medium text-green-700"
                            >
                              {skill}
                            </span>
                          ))
                        ) : (
                          <p className="text-sm text-slate-500">No matching skills identified.</p>
                        )}
                      </div>
                    </div>

                    <div>
                      <h3 className="mb-3 font-semibold text-slate-900">
                        <AlertCircle className="mr-2 inline text-amber-600" size={17} />
                        Missing Skills
                      </h3>

                      <div className="flex flex-wrap gap-2">
                        {result.missingSkills.length ? (
                          result.missingSkills.map((skill) => (
                            <span
                              key={skill}
                              className="rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-700"
                            >
                              {skill}
                            </span>
                          ))
                        ) : (
                          <p className="text-sm text-slate-500">No missing skills identified.</p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 border-t border-slate-100 pt-5">
                    <h3 className="font-semibold text-slate-900">Experience Compatibility</h3>

                    <p className="mt-2 text-sm text-slate-600">
                      Candidate: {result.experienceMatch.candidateExperience}
                    </p>

                    <p className="mt-1 text-sm text-slate-600">
                      Required: {result.experienceMatch.requiredExperience}
                    </p>

                    <p className="mt-2 text-sm text-slate-600">
                      {result.experienceMatch.explanation}
                    </p>
                  </div>

                  {[
                    { title: 'Your Strengths', items: result.strengths },
                    { title: 'Areas to Improve', items: result.weaknesses },
                    { title: 'AI Recommendations', items: result.recommendations },
                    { title: 'Additional Skills', items: result.additionalSkills },
                  ].map((section) => (
                    <div key={section.title} className="mt-5 border-t border-slate-100 pt-4">
                      <h3 className="font-semibold text-slate-900">{section.title}</h3>

                      {section.items.length ? (
                        <ul className="mt-2 space-y-2">
                          {section.items.map((item, index) => (
                            <li
                              key={`${section.title}-${index}`}
                              className="flex gap-2 text-sm leading-6 text-slate-600"
                            >
                              <span className="text-indigo-500">•</span>
                              {item}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 text-sm text-slate-500">No information available.</p>
                      )}
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => setSelectedMatchJob(null)}
                    className="mt-6 w-full rounded-lg bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800"
                  >
                    Close Analysis
                  </button>
                </div>
              </div>
            );
          })()}

        {selectedJob && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
            onClick={closeApplicationModal}
          >
            <div
              className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                    Job application
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-slate-900">Apply for Job</h2>
                </div>

                <button
                  type="button"
                  onClick={closeApplicationModal}
                  disabled={isSubmitting}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                  aria-label="Close application form"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50 p-4">
                <h3 className="font-semibold text-slate-900">{selectedJob.title}</h3>

                <div className="mt-2 flex flex-wrap gap-3 text-sm text-slate-500">
                  <span className="flex items-center gap-1">
                    <MapPin size={14} />
                    {selectedJob.location}
                  </span>

                  <span className="flex items-center gap-1">
                    <Briefcase size={14} />
                    {formatEmploymentType(selectedJob.employmentType)}
                  </span>
                </div>
              </div>

              <form
                className="mt-5 space-y-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleApply();
                }}
              >
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Your Profile Resume
                  </label>

                  {!profileLoaded ? (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <p className="text-sm text-slate-500">Loading your profile resume...</p>
                    </div>
                  ) : workerProfile?.resumeUrl ? (
                    <div className="rounded-lg border border-green-200 bg-green-50 p-4">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={18} className="text-green-600" />

                        <p className="text-sm font-semibold text-green-800">Profile resume ready</p>
                      </div>

                      <p className="mt-2 text-xs text-green-700">
                        This is the same resume that will be attached to your application.
                      </p>

                      <a
                        href={workerProfile.resumeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-block text-sm font-semibold text-blue-600 hover:underline"
                      >
                        View your resume
                      </a>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                      <p className="text-sm font-medium text-red-700">
                        No resume found in your Worker Profile.
                      </p>

                      <a
                        href="/worker/profile"
                        className="mt-2 inline-block text-sm font-semibold text-blue-600 hover:underline"
                      >
                        Upload your resume
                      </a>
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="cover-letter"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Cover Letter
                  </label>

                  <textarea
                    id="cover-letter"
                    value={coverLetter}
                    onChange={(event) => setCoverLetter(event.target.value)}
                    placeholder="Tell the recruiter why you are suitable for this position..."
                    rows={5}
                    required
                    disabled={isSubmitting}
                    className="w-full resize-none rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
                  />
                </div>

                {formError && (
                  <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={
                    !profileLoaded ||
                    !workerProfile?.resumeUrl ||
                    !coverLetter.trim() ||
                    isSubmitting
                  }
                  className="w-full rounded-lg bg-blue-600 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Application'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </WorkerLayout>
  );
};

export default JobsPage;
