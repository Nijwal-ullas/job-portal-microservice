import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Briefcase,
  MapPin,
  Trash2,
  XCircle,
  Pencil,
  X,
  AlertTriangle,
  Loader2,
  Users,
  Archive,
} from 'lucide-react';

import { getMyJobs, changeJobStatus, deleteJob, type Job } from '../../services/jobService';

import RecruiterLayout from '../../layouts/RecruiterLayout';

const MyJobs = () => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionId, setActionId] = useState<string | null>(null);

  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    jobId: string | null;
    jobTitle: string;
  }>({
    isOpen: false,
    jobId: null,
    jobTitle: '',
  });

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
      setError('');
      setActionId(jobId);

      await changeJobStatus(jobId, 'CLOSED');

      setJobs((previous) =>
        previous.map((job) => (job.id === jobId ? { ...job, status: 'CLOSED' } : job))
      );
    } catch (err) {
      console.error('Failed to close job:', err);
      setError('Unable to close this job. Please try again.');
    } finally {
      setActionId(null);
    }
  };

  const openDeleteModal = (job: Job) => {
    setDeleteModal({
      isOpen: true,
      jobId: job.id,
      jobTitle: job.title,
    });
  };

  const closeDeleteModal = () => {
    if (actionId) return;

    setDeleteModal({
      isOpen: false,
      jobId: null,
      jobTitle: '',
    });
  };

  const handleDeleteJob = async () => {
    const jobId = deleteModal.jobId;

    if (!jobId) return;

    try {
      setError('');
      setActionId(jobId);

      await deleteJob(jobId);

      setJobs((previous) => previous.filter((job) => job.id !== jobId));

      setDeleteModal({
        isOpen: false,
        jobId: null,
        jobTitle: '',
      });
    } catch (err) {
      console.error('Failed to delete job:', err);
      setError('Unable to delete this job. Please try again.');
    } finally {
      setActionId(null);
    }
  };

  return (
    <RecruiterLayout>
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
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-700"
            >
              <Plus size={18} />
              Create Job
            </Link>
          </div>

          {error && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-red-600">
              {error}
            </div>
          )}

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
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-white transition hover:bg-blue-700"
              >
                <Plus size={18} />
                Create Your First Job
              </Link>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {jobs.map((job) => {
                const archived = job.isArchived === true;
                const closed = job.status === 'CLOSED';

                return (
                  <div
                    key={job.id}
                    className={`rounded-xl bg-white p-6 shadow transition hover:shadow-md ${
                      archived ? 'border border-amber-200' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-xl font-semibold text-gray-900">{job.title}</h2>

                        <p className="mt-2 flex items-center gap-2 text-sm text-gray-500">
                          <MapPin size={16} />
                          {job.location}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                          archived
                            ? 'bg-amber-100 text-amber-800'
                            : job.status === 'PUBLISHED'
                              ? 'bg-green-100 text-green-700'
                              : closed
                                ? 'bg-red-100 text-red-700'
                                : 'bg-yellow-100 text-yellow-700'
                        }`}
                      >
                        {archived ? 'ARCHIVED' : job.status}
                      </span>
                    </div>

                    {archived && (
                      <div className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                        <Archive size={17} className="mt-0.5 shrink-0" />
                        <div>
                          <p className="font-semibold">This job has been archived by an admin.</p>
                          <p className="mt-1 text-xs">
                            It is hidden from public listings and cannot receive new applications.
                            You can still manage existing applicants.
                          </p>
                          {job.archiveReason && (
                            <p className="mt-2 text-xs">Reason: {job.archiveReason}</p>
                          )}
                        </div>
                      </div>
                    )}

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
                        to="/recruiter/applicants"
                        className="flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-700 transition hover:bg-indigo-100"
                      >
                        <Users size={16} />
                        Manage Applicants
                      </Link>

                      {!archived && !closed && (
                        <Link
                          to={`/recruiter/jobs/${job.id}/edit`}
                          className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-700 transition hover:bg-blue-100"
                        >
                          <Pencil size={16} />
                          Edit Job
                        </Link>
                      )}

                      {!archived && !closed && (
                        <button
                          type="button"
                          onClick={() => void handleCloseJob(job.id)}
                          disabled={actionId === job.id}
                          className="flex items-center gap-2 rounded-lg bg-orange-50 px-3 py-2 text-sm text-orange-700 transition hover:bg-orange-100 disabled:opacity-50"
                        >
                          <XCircle size={16} />
                          {actionId === job.id ? 'Processing...' : 'Close Job'}
                        </button>
                      )}

                      {!archived && (
                        <button
                          type="button"
                          onClick={() => openDeleteModal(job)}
                          disabled={actionId === job.id}
                          className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                        >
                          <Trash2 size={16} />
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {deleteModal.isOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={closeDeleteModal}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-modal-title"
            aria-describedby="delete-modal-description"
            className="relative w-full max-w-md rounded-2xl bg-white p-7 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeDeleteModal}
              disabled={Boolean(actionId)}
              aria-label="Close popup"
              className="absolute right-4 top-4 rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
            >
              <X size={20} />
            </button>

            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-600">
              <AlertTriangle size={32} />
            </div>

            <h2
              id="delete-modal-title"
              className="mt-5 text-center text-xl font-bold text-slate-900"
            >
              Delete Job Posting?
            </h2>

            <p
              id="delete-modal-description"
              className="mt-3 text-center text-sm leading-6 text-slate-600"
            >
              Are you sure you want to delete{' '}
              <span className="font-semibold text-slate-900">"{deleteModal.jobTitle}"</span>?
            </p>

            <p className="mt-2 text-center text-sm text-red-600">
              This action cannot be undone. The job posting will be permanently removed.
            </p>

            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row">
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={Boolean(actionId)}
                className="flex-1 rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void handleDeleteJob()}
                disabled={Boolean(actionId)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {actionId === deleteModal.jobId ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={18} />
                    Yes, Delete Job
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </RecruiterLayout>
  );
};

export default MyJobs;
