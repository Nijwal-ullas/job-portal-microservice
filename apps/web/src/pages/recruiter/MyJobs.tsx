import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Plus, Briefcase, MapPin, Trash2, XCircle, Pencil } from 'lucide-react';

import { getMyJobs, changeJobStatus, deleteJob, type Job } from '../../services/jobService';

const MyJobs = () => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionId, setActionId] = useState<string | null>(null);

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

  const handleCloseJob = async (jobId: string) => {
    try {
      setActionId(jobId);
      await changeJobStatus(jobId, 'CLOSED');

      setJobs((previous) =>
        previous.map((job) => (job.id === jobId ? { ...job, status: 'CLOSED' } : job))
      );
    } catch (err) {
      console.error('Failed to close job:', err);
      setError('Unable to close this job.');
    } finally {
      setActionId(null);
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    const confirmed = window.confirm('Are you sure you want to delete this job?');

    if (!confirmed) return;

    try {
      setActionId(jobId);
      await deleteJob(jobId);
      setJobs((previous) => previous.filter((job) => job.id !== jobId));
    } catch (err) {
      console.error('Failed to delete job:', err);
      setError('Unable to delete this job.');
    } finally {
      setActionId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6 md:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/recruiter/dashboard"
              className="mb-4 flex items-center gap-2 text-gray-600 hover:text-gray-900"
            >
              <ArrowLeft size={18} />
              Back to Dashboard
            </Link>

            <h1 className="text-3xl font-bold text-gray-900">My Jobs</h1>
            <p className="mt-2 text-gray-600">View and manage the jobs you have posted.</p>
          </div>

          <Link
            to="/recruiter/jobs/create"
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-700"
          >
            <Plus size={18} />
            Create Job
          </Link>
        </div>

        {error && <div className="mb-5 rounded-lg bg-red-50 p-4 text-red-600">{error}</div>}

        {loading ? (
          <div className="rounded-xl bg-white p-8 text-center text-gray-500 shadow">
            Loading your jobs...
          </div>
        ) : jobs.length === 0 ? (
          <div className="rounded-xl bg-white p-10 text-center shadow">
            <Briefcase size={42} className="mx-auto mb-4 text-gray-400" />

            <h2 className="text-xl font-semibold text-gray-900">No jobs posted yet</h2>

            <p className="mt-2 text-gray-500">
              Create your first job to start receiving applications.
            </p>

            <Link
              to="/recruiter/jobs/create"
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-white hover:bg-blue-700"
            >
              <Plus size={18} />
              Create Your First Job
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {jobs.map((job) => (
              <div key={job.id} className="rounded-xl bg-white p-6 shadow">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">{job.title}</h2>

                    <p className="mt-2 flex items-center gap-2 text-sm text-gray-500">
                      <MapPin size={16} />
                      {job.location}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      job.status === 'PUBLISHED'
                        ? 'bg-green-100 text-green-700'
                        : job.status === 'CLOSED'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-yellow-100 text-yellow-700'
                    }`}
                  >
                    {job.status}
                  </span>
                </div>

                <p className="mt-4 line-clamp-3 text-sm text-gray-600">{job.description}</p>

                <div className="mt-4 flex flex-wrap gap-2 text-sm text-gray-500">
                  <span>{job.employmentType.replace('_', ' ')}</span>
                  <span>•</span>
                  <span>{job.workMode}</span>
                  <span>•</span>
                  <span>{job.openings} openings</span>
                </div>

                <div className="mt-5 flex flex-wrap gap-3 border-t pt-4">
                  <Link
                    to={`/recruiter/jobs/${job.id}/edit`}
                    className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-700 transition hover:bg-blue-100"
                  >
                    <Pencil size={16} />
                    Edit Job
                  </Link>
                  {job.status !== 'CLOSED' && (
                    <button
                      type="button"
                      onClick={() => void handleCloseJob(job.id)}
                      disabled={actionId === job.id}
                      className="flex items-center gap-2 rounded-lg bg-orange-50 px-3 py-2 text-sm text-orange-700 hover:bg-orange-100 disabled:opacity-50"
                    >
                      <XCircle size={16} />
                      Close Job
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleDeleteJob(job.id)}
                    disabled={actionId === job.id}
                    className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    <Trash2 size={16} />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyJobs;
