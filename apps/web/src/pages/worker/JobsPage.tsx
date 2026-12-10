import { useEffect, useState } from 'react';
import WorkerLayout from '../../layouts/WorkerLayout';

import { Search, MapPin, Briefcase, Clock, Bookmark, CheckCircle2, X } from 'lucide-react';

import { getAllJobs } from '../../services/jobService';
import type { Job } from '../../services/jobService';

import { applyForJob, getMyApplications } from '../../services/applicationService';
import { getMyWorkerProfile } from '../../services/profileService';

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
  return type.replace('_', ' ');
};

const JobsPage = () => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');

  const [search, setSearch] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('All Locations');
  const [selectedType, setSelectedType] = useState('All Types');

  const [savedJobs, setSavedJobs] = useState<string[]>([]);

  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  const [workerResumeUrl, setWorkerResumeUrl] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [formError, setFormError] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [appliedJobIds, setAppliedJobIds] = useState<string[]>([]);
  const [applicationsLoading, setApplicationsLoading] = useState(true);
  const [applicationLoadError, setApplicationLoadError] = useState('');

  const [pageMessage, setPageMessage] = useState('');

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
    const fetchWorkerResume = async () => {
      try {
        const profile = await getMyWorkerProfile();

        setWorkerResumeUrl(profile.resumeUrl ?? '');
      } catch (error) {
        console.error('Failed to fetch worker resume:', error);
      }
    };

    void fetchWorkerResume();
  }, []);

  const locations = ['All Locations', ...new Set(jobs.map((job) => job.location))];

  const employmentTypes = ['All Types', ...new Set(jobs.map((job) => job.employmentType))];

  const filteredJobs = jobs.filter((job) => {
    const matchesSearch = `${job.title} ${job.description} ${job.skills.join(' ')}`
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesLocation =
      selectedLocation === 'All Locations' || job.location === selectedLocation;

    const matchesType = selectedType === 'All Types' || job.employmentType === selectedType;

    return matchesSearch && matchesLocation && matchesType;
  });

  const handleSaveJob = (jobId: string) => {
    setSavedJobs((previous) =>
      previous.includes(jobId) ? previous.filter((id) => id !== jobId) : [...previous, jobId]
    );
  };

  const closeApplicationModal = () => {
    if (isSubmitting) return;

    setSelectedJob(null);
    setWorkerResumeUrl('');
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

    if (!workerResumeUrl.trim() || !coverLetter.trim()) {
      setFormError('Please upload a resume in your Worker Profile and enter a cover letter.');
      return;
    }

    try {
      const parsedUrl = new URL(workerResumeUrl.trim());

      if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
        setFormError('Please enter a valid HTTP or HTTPS resume URL.');
        return;
      }
    } catch {
      setFormError('Please enter a valid resume URL.');
      return;
    }

    try {
      setFormError('');
      setIsSubmitting(true);

      const response = await applyForJob({
        jobId: selectedJob.id,
        resumeUrl: workerResumeUrl.trim(),
        coverLetter: coverLetter.trim(),
      });

      setAppliedJobIds((previous) =>
        previous.includes(selectedJob.id) ? previous : [...previous, selectedJob.id]
      );

      setPageMessage(response.message || 'Application submitted successfully!');

      setSelectedJob(null);
      setWorkerResumeUrl('');
      setCoverLetter('');
    } catch (error) {
      console.error('Application submission failed:', error);

      setFormError(
        error instanceof Error ? error.message : 'Failed to submit application. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <WorkerLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Find Your Next Opportunity</h1>

          <p className="mt-2 text-sm text-slate-500">
            Discover opportunities that match your skills and career goals.
          </p>
        </div>

        {pageMessage && (
          <div className="flex items-center justify-between rounded-lg border border-green-200 bg-green-50 p-4">
            <p className="text-sm font-medium text-green-700">{pageMessage}</p>

            <button type="button" onClick={() => setPageMessage('')} className="text-green-600">
              <X size={18} />
            </button>
          </div>
        )}

        <div className="rounded-2xl bg-gradient-to-r from-[#101a32] to-indigo-900 p-6 text-white">
          <h2 className="text-xl font-bold">Discover Your Dream Job</h2>

          <p className="mt-2 text-sm text-slate-300">
            Explore opportunities selected for your career.
          </p>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <div className="flex flex-1 items-center gap-2 rounded-lg bg-white px-3">
              <Search size={18} className="text-slate-400" />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Job title or skill"
                className="w-full py-3 text-sm text-slate-900 outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setSearch(search.trim())}
              className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold hover:bg-blue-700"
            >
              Search Jobs
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <select
            value={selectedLocation}
            onChange={(event) => setSelectedLocation(event.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-blue-500"
          >
            {locations.map((location) => (
              <option key={location} value={location}>
                {location}
              </option>
            ))}
          </select>

          <select
            value={selectedType}
            onChange={(event) => setSelectedType(event.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-blue-500"
          >
            {employmentTypes.map((type) => (
              <option key={type} value={type}>
                {type === 'All Types' ? type : formatEmploymentType(type as Job['employmentType'])}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Available Jobs</h2>

          <span className="text-sm text-slate-500">{filteredJobs.length} opportunities</span>
        </div>

        {loading && (
          <div className="rounded-xl border bg-white p-8 text-center text-slate-500">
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
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row">
                    <div>
                      <h3 className="font-bold text-slate-900">{job.title}</h3>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 size={13} className="mr-1 inline" />
                          {job.status}
                        </span>

                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                          {job.workMode}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <MapPin size={14} />
                          {job.location}
                        </span>

                        <span className="flex items-center gap-1">
                          <Briefcase size={14} />
                          {formatEmploymentType(job.employmentType)}
                        </span>

                        <span className="flex items-center gap-1">
                          <Clock size={14} />
                          {job.experienceMin}-{job.experienceMax} years
                        </span>
                      </div>

                      <p className="mt-3 text-sm text-slate-600">{job.description}</p>
                    </div>

                    <div className="shrink-0 text-sm font-semibold text-emerald-600">
                      {formatSalary(job.salaryMin, job.salaryMax)}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {job.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md bg-blue-50 px-3 py-1 text-xs text-blue-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>

                  <div className="mt-5 flex flex-wrap justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => handleSaveJob(job.id)}
                      className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition ${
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
                        setWorkerResumeUrl(workerResumeUrl);
                        setFormError('');
                        setPageMessage('');
                      }}
                      className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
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
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
                <Search className="mx-auto text-slate-400" size={30} />

                <h3 className="mt-3 font-semibold text-slate-800">No jobs found</h3>

                <p className="mt-2 text-sm text-slate-500">Try changing your search or filters.</p>

                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setSelectedLocation('All Locations');
                    setSelectedType('All Types');
                  }}
                  className="mt-4 text-sm font-medium text-blue-600 hover:underline"
                >
                  Clear Filters
                </button>
              </div>
            )}
          </div>
        )}

        {selectedJob && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={closeApplicationModal}
          >
            <div
              className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900">Apply for Job</h2>

                <button
                  type="button"
                  onClick={closeApplicationModal}
                  disabled={isSubmitting}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="mt-4 rounded-lg bg-slate-50 p-4">
                <h3 className="font-semibold text-slate-900">{selectedJob.title}</h3>

                <p className="mt-1 text-sm text-slate-500">{selectedJob.location}</p>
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
                    Resume URL
                  </label>

                  <input
                    type="url"
                    value={workerResumeUrl}
                    readOnly
                    placeholder="Upload a resume in your Worker Profile first"
                    disabled={isSubmitting || !workerResumeUrl}
                  />
                  {workerResumeUrl ? (
                    <a
                      href={workerResumeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-blue-600 hover:underline"
                    >
                      View uploaded resume
                    </a>
                  ) : (
                    <p className="text-sm text-red-500">
                      Please upload your resume in your Worker Profile before applying.
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Cover Letter
                  </label>

                  <textarea
                    value={coverLetter}
                    onChange={(event) => setCoverLetter(event.target.value)}
                    placeholder="Tell the recruiter why you are suitable for this position..."
                    rows={5}
                    required
                    disabled={isSubmitting}
                    className="w-full resize-none rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 disabled:bg-slate-100"
                  />
                </div>

                {formError && <p className="text-sm text-red-600">{formError}</p>}

                <button
                  type="submit"
                  disabled={!workerResumeUrl.trim() || !coverLetter.trim() || isSubmitting}
                  className="w-full rounded-lg bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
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
