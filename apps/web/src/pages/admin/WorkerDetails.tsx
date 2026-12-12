import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  User,
  Mail,
  MapPin,
  Briefcase,
  GraduationCap,
  FileText,
  Calendar,
  ShieldCheck,
  ShieldAlert,
  Loader2,
  AlertCircle,
  ExternalLink,
  Ban,
  RotateCcw,
  X,
} from 'lucide-react';

import {
  getAllWorkers,
  getWorkerProfileByUserId,
  getWorkerApplicationsByUserId,
  getJobById,
  updateWorkerAccountStatus,
} from '../../services/adminService';

import type {
  AdminWorker,
  AdminWorkerProfile,
  AdminWorkerApplication,
  AdminJob,
  WorkerAccountStatus,
} from '../../services/adminService';

import { getPublicRecruiterProfile } from '../../services/profileService';

interface ApplicationWithDetails extends AdminWorkerApplication {
  job?: AdminJob | null;
  companyName?: string;
}

function WorkerDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [worker, setWorker] = useState<AdminWorker | null>(null);
  const [profile, setProfile] = useState<AdminWorkerProfile | null>(null);
  const [applications, setApplications] = useState<ApplicationWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showStatusModal, setShowStatusModal] = useState(false);
  const [suspendReason, setSuspendReason] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    const fetchWorkerDetails = async () => {
      if (!id) {
        setError('Worker ID is missing.');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError('');

        const workers = await getAllWorkers();
        const selectedWorker = workers.find((item) => item.id === id);

        if (!selectedWorker) {
          setError('Worker account not found.');
          return;
        }

        setWorker(selectedWorker);

        const [workerProfile, workerApplications] = await Promise.all([
          getWorkerProfileByUserId(id).catch(() => null),
          getWorkerApplicationsByUserId(id).catch(() => []),
        ]);

        setProfile(workerProfile);

        const enrichedApplications = await Promise.all(
          workerApplications.map(async (application) => {
            let job: AdminJob | null = null;
            let companyName = 'Company unavailable';

            const jobId = typeof application.jobId === 'string' ? application.jobId.trim() : '';

            if (jobId && jobId !== 'undefined' && jobId !== 'null') {
              try {
                job = await getJobById(jobId);
              } catch (error) {
                console.error(`Unable to load job ${jobId}:`, error);
              }
            }

            const recruiterId =
              typeof application.recruiterId === 'string' ? application.recruiterId.trim() : '';

            if (recruiterId) {
              try {
                const recruiter = await getPublicRecruiterProfile(recruiterId);
                companyName = recruiter?.companyName ?? 'Company unavailable';
              } catch {
                companyName = 'Company unavailable';
              }
            }

            return {
              ...application,
              job,
              companyName,
            };
          })
        );

        setApplications(enrichedApplications);
      } catch {
        setError('Unable to load worker details. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    void fetchWorkerDetails();
  }, [id]);

  const handleStatusUpdate = async () => {
    if (!worker) return;

    const newStatus: WorkerAccountStatus =
      worker.accountStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';

    if (newStatus === 'SUSPENDED' && !suspendReason.trim()) {
      setStatusError('Please provide a reason for suspension.');
      return;
    }

    try {
      setUpdatingStatus(true);
      setStatusError('');

      await updateWorkerAccountStatus(
        worker.id,
        newStatus,
        newStatus === 'SUSPENDED' ? suspendReason.trim() : undefined
      );

      // Refresh the worker account from Auth Service.
      const updatedWorkers = await getAllWorkers();
      const updatedWorker = updatedWorkers.find((item) => item.id === worker.id);

      if (!updatedWorker) {
        throw new Error('Unable to refresh worker account information.');
      }

      setWorker(updatedWorker);

      setStatusMessage(
        newStatus === 'SUSPENDED'
          ? 'Worker account suspended successfully.'
          : 'Worker account restored successfully.'
      );

      setShowStatusModal(false);
      setSuspendReason('');
    } catch (err: unknown) {
      setStatusError(
        err instanceof Error ? err.message : 'Unable to update worker account status.'
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'ACTIVE':
      case 'SELECTED':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';

      case 'SUSPENDED':
      case 'REJECTED':
        return 'bg-red-500/10 text-red-400 border-red-500/20';

      case 'SHORTLISTED':
      case 'INTERVIEW':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';

      default:
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-400" />
      </div>
    );
  }

  if (error || !worker) {
    return (
      <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-8 text-center">
        <AlertCircle className="mx-auto mb-3 h-8 w-8 text-red-400" />

        <h2 className="text-lg font-semibold text-white">Unable to load worker</h2>

        <p className="mt-2 text-sm text-slate-400">{error || 'Worker account not found.'}</p>

        <button
          onClick={() => navigate('/admin/workers')}
          className="mt-5 rounded-lg bg-slate-700 px-4 py-2 text-sm text-white hover:bg-slate-600"
        >
          Back to Workers
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-slate-200">
      <button
        onClick={() => navigate('/admin/workers')}
        className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
      >
        <ArrowLeft size={16} />
        Back to Workers
      </button>

      {statusMessage && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage('')}
            className="rounded p-1 hover:bg-emerald-500/10"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Worker heading */}
      <section className="rounded-2xl border border-slate-800 bg-[#111c32] p-6">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/10 text-2xl font-bold text-blue-400">
              {worker.name?.charAt(0)?.toUpperCase() || 'W'}
            </div>

            <div>
              <h1 className="text-2xl font-bold text-white">{worker.name}</h1>

              <p className="mt-1 flex items-center gap-2 text-sm text-slate-400">
                <Mail size={14} />
                {worker.email}
              </p>

              <span
                className={`mt-3 inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${getStatusStyle(worker.accountStatus)}`}
              >
                {worker.accountStatus}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-start gap-3 sm:items-end">
            <div className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-3 text-sm text-slate-400">
              {worker.accountStatus === 'ACTIVE' ? (
                <ShieldCheck className="text-emerald-400" size={18} />
              ) : (
                <ShieldAlert className="text-red-400" size={18} />
              )}
              Worker account
            </div>

            <button
              type="button"
              onClick={() => {
                setStatusError('');
                setSuspendReason('');
                setShowStatusModal(true);
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                worker.accountStatus === 'ACTIVE'
                  ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20'
                  : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
              }`}
            >
              {worker.accountStatus === 'ACTIVE' ? (
                <>
                  <Ban size={16} />
                  Suspend Worker
                </>
              ) : (
                <>
                  <RotateCcw size={16} />
                  Restore Account
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-[#111c32] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Applications</p>
            <FileText className="text-blue-400" size={20} />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">{applications.length}</p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111c32] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Experience</p>
            <Briefcase className="text-purple-400" size={20} />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">
            {profile?.experience ?? 0}
            <span className="ml-1 text-sm font-normal text-slate-400">years</span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111c32] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Skills</p>
            <User className="text-emerald-400" size={20} />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">{profile?.skills?.length ?? 0}</p>
        </div>
      </div>

      {/* Professional profile */}
      <section className="rounded-2xl border border-slate-800 bg-[#111c32] p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-lg bg-blue-500/10 p-2 text-blue-400">
            <User size={20} />
          </div>

          <div>
            <h2 className="font-semibold text-white">Professional Profile</h2>
            <p className="text-xs text-slate-500">Worker information and background</p>
          </div>
        </div>

        {profile ? (
          <div className="space-y-6">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-xs text-slate-500">Professional title</p>
                <p className="mt-1 font-medium text-white">
                  {profile.professionalTitle || 'Not provided'}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Location</p>
                <p className="mt-1 flex items-center gap-2 font-medium text-white">
                  <MapPin size={15} className="text-slate-500" />
                  {profile.location || 'Not provided'}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Experience</p>
                <p className="mt-1 font-medium text-white">{profile.experience} years</p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Education</p>
                <p className="mt-1 flex items-center gap-2 font-medium text-white">
                  <GraduationCap size={16} className="text-slate-500" />
                  {profile.education || 'Not provided'}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs text-slate-500">About</p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-300">
                {profile.bio || 'No professional bio provided.'}
              </p>
            </div>

            <div>
              <p className="mb-3 text-xs text-slate-500">Skills</p>

              <div className="flex flex-wrap gap-2">
                {profile.skills?.length ? (
                  profile.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-1.5 text-xs text-blue-300"
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <p className="text-sm text-slate-500">No skills added.</p>
                )}
              </div>
            </div>

            {profile.resumeUrl && (
              <a
                href={profile.resumeUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-blue-300 transition hover:bg-slate-800"
              >
                <FileText size={16} />
                View Resume
                <ExternalLink size={14} />
              </a>
            )}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-500">
            This worker has not created a professional profile yet.
          </p>
        )}
      </section>

      {/* Application history */}
      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#111c32]">
        <div className="border-b border-slate-800 p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-purple-500/10 p-2 text-purple-400">
              <Briefcase size={20} />
            </div>

            <div>
              <h2 className="font-semibold text-white">Application History</h2>
              <p className="text-xs text-slate-500">Jobs this worker has applied for</p>
            </div>
          </div>
        </div>

        {applications.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-900/50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-medium">Job</th>
                  <th className="px-6 py-4 font-medium">Company</th>
                  <th className="px-6 py-4 font-medium">Application date</th>
                  <th className="px-6 py-4 font-medium">Status</th>
                  <th className="px-6 py-4 font-medium">Resume</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {applications.map((application) => (
                  <tr key={application.id} className="transition hover:bg-slate-800/30">
                    <td className="px-6 py-4">
                      <p className="font-medium text-white">
                        {application.job?.title ?? 'Job unavailable'}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {application.job?.location ?? 'Location unavailable'}
                      </p>
                    </td>

                    <td className="px-6 py-4 text-slate-300">
                      {application.companyName ?? 'Company unavailable'}
                    </td>

                    <td className="px-6 py-4 text-slate-400">
                      {application.createdAt
                        ? new Date(application.createdAt).toLocaleDateString()
                        : 'Date unavailable'}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-medium ${getStatusStyle(application.status)}`}
                      >
                        {application.status}
                      </span>
                    </td>

                    <td className="px-6 py-4">
                      {application.resumeUrl ? (
                        <a
                          href={application.resumeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300"
                        >
                          View <ExternalLink size={13} />
                        </a>
                      ) : (
                        <span className="text-slate-500">Unavailable</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-10 text-center">
            <Calendar className="mx-auto mb-3 text-slate-600" size={28} />
            <p className="text-sm text-slate-400">No applications found for this worker.</p>
          </div>
        )}
      </section>

      {/* Suspend / Restore confirmation modal */}
      {showStatusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#111c32] p-6 shadow-2xl">
            <div className="mb-5 flex items-start justify-between">
              <div>
                <div
                  className={`mb-3 flex h-11 w-11 items-center justify-center rounded-xl ${
                    worker.accountStatus === 'ACTIVE'
                      ? 'bg-red-500/10 text-red-400'
                      : 'bg-emerald-500/10 text-emerald-400'
                  }`}
                >
                  {worker.accountStatus === 'ACTIVE' ? <Ban size={21} /> : <RotateCcw size={21} />}
                </div>

                <h2 className="text-lg font-semibold text-white">
                  {worker.accountStatus === 'ACTIVE'
                    ? 'Suspend worker account?'
                    : 'Restore worker account?'}
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  {worker.name} · {worker.email}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowStatusModal(false)}
                disabled={updatingStatus}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            {worker.accountStatus === 'ACTIVE' ? (
              <>
                <label
                  htmlFor="suspendReason"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Reason for suspension
                </label>

                <textarea
                  id="suspendReason"
                  value={suspendReason}
                  onChange={(event) => setSuspendReason(event.target.value)}
                  rows={4}
                  placeholder="Explain why this worker account is being suspended..."
                  className="w-full resize-none rounded-xl border border-slate-700 bg-slate-900 p-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500"
                />
              </>
            ) : (
              <p className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm leading-6 text-slate-300">
                This will remove the suspension and restore the worker's access to the platform.
              </p>
            )}

            {statusError && <p className="mt-3 text-sm text-red-400">{statusError}</p>}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowStatusModal(false)}
                disabled={updatingStatus}
                className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void handleStatusUpdate()}
                disabled={
                  updatingStatus || (worker.accountStatus === 'ACTIVE' && !suspendReason.trim())
                }
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${
                  worker.accountStatus === 'ACTIVE'
                    ? 'bg-red-600 hover:bg-red-500'
                    : 'bg-emerald-600 hover:bg-emerald-500'
                }`}
              >
                {updatingStatus ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Updating...
                  </>
                ) : worker.accountStatus === 'ACTIVE' ? (
                  'Confirm Suspension'
                ) : (
                  'Restore Account'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default WorkerDetails;
