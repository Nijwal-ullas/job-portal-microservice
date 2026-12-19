import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  MapPin,
  Pencil,
  Users,
  Trash2,
  XCircle,
  RotateCcw,
  Archive,
  AlertTriangle,
  Loader2,
  CalendarDays,
  Building2,
} from 'lucide-react';

import { getMyJobs, changeJobStatus, deleteJob, type Job } from '../../services/jobService';

import RecruiterLayout from '../../layouts/RecruiterLayout';

const JobDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const fetchJob = async () => {
      try {
        setLoading(true);
        setError('');

        const jobs = await getMyJobs();
        const selectedJob = jobs.find((item) => item.id === id);

        if (!cancelled) {
          if (selectedJob) {
            setJob(selectedJob);
          } else {
            setError('Job posting not found.');
          }
        }
      } catch (err) {
        console.error('Failed to load job details:', err);

        if (!cancelled) {
          setError('Unable to load job details. Please try again.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void fetchJob();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleJobStatusChange = async () => {
    if (!job || job.isArchived || actionLoading) return;

    const newStatus: Job['status'] = job.status === 'CLOSED' ? 'PUBLISHED' : 'CLOSED';

    try {
      setActionLoading(true);
      setError('');

      await changeJobStatus(job.id, newStatus);

      setJob((previous) => (previous ? { ...previous, status: newStatus } : previous));
    } catch (err) {
      console.error('Failed to change job status:', err);
      setError(
        `Unable to ${newStatus === 'CLOSED' ? 'close' : 'reopen'} this job. Please try again.`
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteJob = async () => {
    if (!job) return;

    try {
      setActionLoading(true);
      setError('');

      await deleteJob(job.id);

      navigate('/recruiter/jobs', {
        replace: true,
        state: { message: 'Job deleted successfully.' },
      });
    } catch (err) {
      console.error('Failed to delete job:', err);
      setError('Unable to delete this job. Please try again.');
      setShowDeleteModal(false);
    } finally {
      setActionLoading(false);
    }
  };

  const archived = job?.isArchived === true;
  const closed = job?.status === 'CLOSED';

  const statusStyle = archived
    ? 'bg-amber-100 text-amber-800'
    : job?.status === 'PUBLISHED'
      ? 'bg-green-100 text-green-700'
      : closed
        ? 'bg-red-100 text-red-700'
        : 'bg-yellow-100 text-yellow-700';

  return (
    <RecruiterLayout>
      <div className="min-h-screen bg-slate-50 p-5 md:p-8">
        <div className="mx-auto max-w-5xl">
          <Link
            to="/recruiter/jobs"
            className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900"
          >
            <ArrowLeft size={18} />
            Back to My Jobs
          </Link>

          {error && (
            <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-16 text-slate-500">
              <Loader2 size={22} className="mr-3 animate-spin" />
              Loading job details...
            </div>
          ) : !job ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
              <Briefcase size={38} className="mx-auto mb-4 text-slate-400" />
              <h2 className="text-xl font-bold text-slate-900">Job not found</h2>
              <p className="mt-2 text-sm text-slate-500">
                This job may have been deleted or is no longer available.
              </p>
              <Link
                to="/recruiter/jobs"
                className="mt-5 inline-flex rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Back to My Jobs
              </Link>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 p-6 md:p-8">
                <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                  <div className="flex gap-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                      <Briefcase size={28} />
                    </div>

                    <div>
                      <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
                        {job.title}
                      </h1>

                      <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                        <MapPin size={16} />
                        {job.location}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`w-fit rounded-full px-4 py-1.5 text-xs font-bold ${statusStyle}`}
                  >
                    {archived ? 'ARCHIVED' : job.status}
                  </span>
                </div>

                <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <Building2 size={19} className="text-blue-600" />
                    <p className="mt-3 text-xs text-slate-500">Employment Type</p>
                    <p className="mt-1 font-semibold text-slate-900">
                      {job.employmentType.replaceAll('_', ' ')}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <Briefcase size={19} className="text-blue-600" />
                    <p className="mt-3 text-xs text-slate-500">Work Mode</p>
                    <p className="mt-1 font-semibold text-slate-900">{job.workMode}</p>
                  </div>

                  <div className="rounded-xl bg-blue-50 p-4">
                    <Users size={19} className="text-blue-600" />
                    <p className="mt-3 text-xs text-blue-700">Total Vacancies</p>
                    <p className="mt-1 text-2xl font-bold text-blue-700">{job.openings}</p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <CalendarDays size={19} className="text-blue-600" />
                    <p className="mt-3 text-xs text-slate-500">Job Status</p>
                    <p className="mt-1 font-semibold text-slate-900">
                      {archived ? 'Archived' : job.status}
                    </p>
                  </div>
                </div>
              </div>

              {archived && (
                <div className="border-b border-amber-200 bg-amber-50 p-5">
                  <div className="flex items-start gap-3 text-amber-800">
                    <Archive size={20} className="mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold">This job has been archived by an admin.</p>
                      <p className="mt-1 text-sm">
                        It is hidden from public listings and cannot receive new applications. You
                        can still manage existing applicants.
                      </p>
                      {job.archiveReason && (
                        <p className="mt-2 text-sm">Reason: {job.archiveReason}</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="p-6 md:p-8">
                <div className="mb-8">
                  <h2 className="text-lg font-bold text-slate-900">Job Description</h2>

                  <div className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                    {job.description}
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-6">
                  <h2 className="text-lg font-bold text-slate-900">Job Management</h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Manage this job posting and its applicants.
                  </p>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <Link
                      to="/recruiter/applicants"
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-50 px-5 py-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
                    >
                      <Users size={18} />
                      Manage Applicants
                    </Link>

                    {!archived && (
                      <Link
                        to={`/recruiter/jobs/${job.id}/edit`}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-50 px-5 py-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
                      >
                        <Pencil size={18} />
                        Edit Job
                      </Link>
                    )}

                    {!archived && job.status !== 'DRAFT' && (
                      <button
                        type="button"
                        onClick={() => void handleJobStatusChange()}
                        disabled={actionLoading}
                        className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          closed
                            ? 'bg-green-50 text-green-700 hover:bg-green-100'
                            : 'bg-orange-50 text-orange-700 hover:bg-orange-100'
                        }`}
                      >
                        {actionLoading ? (
                          <Loader2 size={18} className="animate-spin" />
                        ) : closed ? (
                          <RotateCcw size={18} />
                        ) : (
                          <XCircle size={18} />
                        )}

                        {actionLoading ? 'Updating...' : closed ? 'Reopen Job' : 'Close Job'}
                      </button>
                    )}

                    {!archived && (
                      <button
                        type="button"
                        onClick={() => setShowDeleteModal(true)}
                        disabled={actionLoading}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-50 px-5 py-3 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                      >
                        <Trash2 size={18} />
                        Delete Job
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {showDeleteModal && job && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={() => {
            if (!actionLoading) setShowDeleteModal(false);
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-job-title"
            className="w-full max-w-md rounded-2xl bg-white p-7 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-600">
              <AlertTriangle size={32} />
            </div>

            <h2 id="delete-job-title" className="mt-5 text-center text-xl font-bold text-slate-900">
              Delete Job Posting?
            </h2>

            <p className="mt-3 text-center text-sm leading-6 text-slate-600">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-slate-900">{job.title}</span>?
            </p>

            <p className="mt-2 text-center text-sm text-red-600">This action cannot be undone.</p>

            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                disabled={actionLoading}
                className="flex-1 rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void handleDeleteJob()}
                disabled={actionLoading}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
              >
                {actionLoading ? (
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

export default JobDetails;
