import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Plus, Briefcase, MapPin, ArrowRight, Loader2, Archive } from 'lucide-react';

import { getMyJobs, type Job } from '../../services/jobService';
import RecruiterLayout from '../../layouts/RecruiterLayout';

const MyJobs = () => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const fetchJobs = async () => {
      try {
        const data = await getMyJobs();

        if (!cancelled) {
          setJobs(data);
        }
      } catch (err) {
        console.error('Failed to load recruiter jobs:', err);

        if (!cancelled) {
          setError('Unable to load your jobs. Please try again.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void fetchJobs();

    return () => {
      cancelled = true;
    };
  }, []);

  const getStatusStyle = (job: Job) => {
    if (job.isArchived) {
      return 'bg-amber-100 text-amber-800';
    }

    if (job.status === 'PUBLISHED') {
      return 'bg-green-100 text-green-700';
    }

    if (job.status === 'CLOSED') {
      return 'bg-red-100 text-red-700';
    }

    return 'bg-yellow-100 text-yellow-700';
  };

  return (
    <RecruiterLayout>
      <div className="min-h-screen bg-slate-50 p-5 md:p-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <Link
                to="/recruiter/dashboard"
                className="mb-4 inline-flex items-center gap-2 text-sm text-slate-500 transition hover:text-slate-900"
              >
                <ArrowLeft size={17} />
                Back to Dashboard
              </Link>

              <h1 className="text-3xl font-bold tracking-tight text-slate-900">My Jobs</h1>

              <p className="mt-2 text-sm text-slate-500">
                View your job postings and manage your hiring activities.
              </p>
            </div>

            <Link
              to="/recruiter/jobs/create"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
            >
              <Plus size={18} />
              Create Job
            </Link>
          </div>

          {error && (
            <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-16 text-slate-500">
              <Loader2 className="mr-3 animate-spin" size={22} />
              Loading your jobs...
            </div>
          ) : jobs.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                <Briefcase size={30} />
              </div>

              <h2 className="text-xl font-bold text-slate-900">No jobs posted yet</h2>

              <p className="mt-2 text-sm text-slate-500">
                Create your first job posting to start receiving applications.
              </p>

              <Link
                to="/recruiter/jobs/create"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                <Plus size={18} />
                Create Your First Job
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-5 flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  Showing <span className="font-semibold text-slate-800">{jobs.length}</span> job
                  posting(s)
                </p>
              </div>

              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {jobs.map((job) => (
                  <Link
                    key={job.id}
                    to={`/recruiter/jobs/${job.id}`}
                    className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-100">
                        <Briefcase size={23} />
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(job)}`}
                      >
                        {job.isArchived ? 'ARCHIVED' : job.status}
                      </span>
                    </div>

                    <h2 className="mt-5 text-lg font-bold text-slate-900 transition group-hover:text-blue-700">
                      {job.title}
                    </h2>

                    <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                      <MapPin size={16} className="shrink-0" />
                      {job.location}
                    </p>

                    <p className="mt-4 line-clamp-3 min-h-[60px] text-sm leading-6 text-slate-600">
                      {job.description}
                    </p>

                    {job.isArchived && (
                      <div className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                        <div className="flex items-center gap-2 font-semibold">
                          <Archive size={15} />
                          Archived by Admin
                        </div>
                        {job.archiveReason && <p className="mt-1">{job.archiveReason}</p>}
                      </div>
                    )}

                    <div className="mt-5 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                      <span>{job.employmentType.replaceAll('_', ' ')}</span>
                      <span>•</span>
                      <span>{job.workMode}</span>
                    </div>

                    <div className="mt-4 rounded-xl bg-slate-50 p-4">
                      <p className="text-xs font-medium text-slate-500">Total Vacancies</p>
                      <p className="mt-1 text-2xl font-bold text-slate-900">
                        {job.openings}
                        <span className="ml-2 text-sm font-medium text-slate-500">Positions</span>
                      </p>
                    </div>

                    <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-5 mt-5">
                      <span className="text-sm font-semibold text-blue-600">View Job Details</span>

                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white">
                        <ArrowRight size={17} />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </RecruiterLayout>
  );
};

export default MyJobs;
