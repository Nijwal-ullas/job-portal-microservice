import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { ReactNode } from 'react';

import {
  ArrowLeft,
  Building2,
  MapPin,
  Mail,
  Phone,
  Globe,
  ShieldCheck,
  ShieldX,
  Clock,
  Check,
  X,
  Loader2,
  AlertCircle,
  RefreshCw,
  BriefcaseBusiness,
  UserRound,
} from 'lucide-react';

import { getAllRecruiters, updateRecruiterApproval } from '../../services/adminService';

import type { AdminRecruiter, RecruiterApprovalStatus } from '../../services/adminService';

function RecruiterDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [recruiter, setRecruiter] = useState<AdminRecruiter | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Load recruiter details
  useEffect(() => {
    let isMounted = true;

    const loadRecruiter = async () => {
      if (!id) {
        setError('Recruiter ID is missing.');
        setLoading(false);
        return;
      }

      try {
        setError('');

        const recruiters = await getAllRecruiters();
        const selectedRecruiter = recruiters.find((item) => item.id === id);

        if (!selectedRecruiter) {
          if (isMounted) {
            setError('Recruiter profile not found.');
          }
          return;
        }

        if (isMounted) {
          setRecruiter(selectedRecruiter);
        }
      } catch {
        if (isMounted) {
          setError('Unable to load recruiter details.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void loadRecruiter();

    return () => {
      isMounted = false;
    };
  }, [id]);

  // Approve or reject recruiter
  const handleApproval = async (approvalStatus: RecruiterApprovalStatus) => {
    if (!recruiter) return;

    const action = approvalStatus === 'APPROVED' ? 'approve' : 'reject';

    if (!window.confirm(`Are you sure you want to ${action} ${recruiter.companyName}?`)) {
      return;
    }

    try {
      setUpdating(true);
      setError('');
      setSuccessMessage('');

      const updatedRecruiter = await updateRecruiterApproval(recruiter.id, approvalStatus);

      setRecruiter(updatedRecruiter);

      setSuccessMessage(
        `${recruiter.companyName} has been ${approvalStatus.toLowerCase()} successfully.`
      );
    } catch {
      setError(`Unable to ${action} this recruiter. Please try again.`);
    } finally {
      setUpdating(false);
    }
  };

  const getStatusStyle = (status: RecruiterApprovalStatus) => {
    switch (status) {
      case 'APPROVED':
        return 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400';

      case 'REJECTED':
        return 'border-red-500/20 bg-red-500/10 text-red-400';

      default:
        return 'border-amber-500/20 bg-amber-500/10 text-amber-400';
    }
  };

  const getStatusIcon = (status: RecruiterApprovalStatus) => {
    switch (status) {
      case 'APPROVED':
        return <ShieldCheck size={18} />;

      case 'REJECTED':
        return <ShieldX size={18} />;

      default:
        return <Clock size={18} />;
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-96 items-center justify-center gap-3 text-slate-400">
        <Loader2 className="animate-spin text-blue-400" size={24} />
        Loading recruiter details...
      </div>
    );
  }

  if (!recruiter) {
    return (
      <div className="space-y-5">
        <button
          type="button"
          onClick={() => navigate('/admin/recruiters')}
          className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to Recruiters
        </button>

        <div className="rounded-2xl border border-red-500/20 bg-[#111c32] p-8 text-center">
          <AlertCircle size={32} className="mx-auto mb-3 text-red-400" />
          <h2 className="font-semibold text-white">Recruiter not found</h2>
          <p className="mt-2 text-sm text-slate-400">
            {error || 'This recruiter profile could not be found.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7 text-slate-200">
      {/* Back navigation */}
      <button
        type="button"
        onClick={() => navigate('/admin/recruiters')}
        className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
      >
        <ArrowLeft size={17} />
        Back to Recruiters
      </button>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* Success */}
      {successMessage && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-400">
          {successMessage}
          <button type="button" onClick={() => setSuccessMessage('')}>
            <X size={17} />
          </button>
        </div>
      )}

      {/* Company heading */}
      <section className="rounded-2xl border border-slate-800 bg-[#111c32] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-400">
              <Building2 size={30} />
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-400">
                Recruiter profile
              </p>

              <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                {recruiter.companyName}
              </h1>

              <p className="mt-2 text-sm text-slate-400">
                {recruiter.industry || 'Industry not specified'}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${getStatusStyle(recruiter.approvalStatus)}`}
                >
                  {getStatusIcon(recruiter.approvalStatus)}
                  {recruiter.approvalStatus}
                </span>

                <span className="rounded-full border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-400">
                  Recruiter account
                </span>
              </div>
            </div>
          </div>

          {/* Admin actions */}
          <div className="flex flex-wrap gap-3">
            {recruiter.approvalStatus !== 'APPROVED' && (
              <button
                type="button"
                disabled={updating}
                onClick={() => void handleApproval('APPROVED')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-50"
              >
                {updating ? <Loader2 size={17} className="animate-spin" /> : <Check size={17} />}
                Approve Recruiter
              </button>
            )}

            {recruiter.approvalStatus !== 'REJECTED' && (
              <button
                type="button"
                disabled={updating}
                onClick={() => void handleApproval('REJECTED')}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-500/20 disabled:opacity-50"
              >
                <X size={17} />
                Reject Recruiter
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Company and recruiter information */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Company information */}
        <section className="rounded-2xl border border-slate-800 bg-[#111c32] p-6">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-blue-500/10 p-2.5 text-blue-400">
              <Building2 size={20} />
            </div>

            <div>
              <h2 className="font-semibold text-white">Company Information</h2>
              <p className="mt-1 text-xs text-slate-500">Registered company details</p>
            </div>
          </div>

          <div className="space-y-5">
            <InfoRow
              icon={<BriefcaseBusiness size={18} />}
              label="Company Name"
              value={recruiter.companyName}
            />

            <InfoRow icon={<Building2 size={18} />} label="Industry" value={recruiter.industry} />

            <InfoRow icon={<MapPin size={18} />} label="Location" value={recruiter.location} />

            <InfoRow icon={<Globe size={18} />} label="Website" value={recruiter.website} isLink />
          </div>

          <div className="mt-7 border-t border-slate-800 pt-5">
            <p className="mb-3 text-sm font-semibold text-white">Company Description</p>

            <p className="whitespace-pre-wrap text-sm leading-7 text-slate-400">
              {recruiter.description || 'No company description provided.'}
            </p>
          </div>
        </section>

        {/* Recruiter contact information */}
        <section className="rounded-2xl border border-slate-800 bg-[#111c32] p-6">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-purple-500/10 p-2.5 text-purple-400">
              <UserRound size={20} />
            </div>

            <div>
              <h2 className="font-semibold text-white">Recruiter Information</h2>
              <p className="mt-1 text-xs text-slate-500">Contact and account information</p>
            </div>
          </div>

          <div className="space-y-5">
            <InfoRow
              icon={<UserRound size={18} />}
              label="Recruiter Name"
              value={recruiter.recruiterName}
            />

            <InfoRow
              icon={<Mail size={18} />}
              label="Company Email"
              value={recruiter.companyEmail}
              isLink
            />

            <InfoRow icon={<Phone size={18} />} label="Phone Number" value={recruiter.phone} />

            <InfoRow
              icon={<ShieldCheck size={18} />}
              label="Verification Status"
              value={recruiter.approvalStatus}
            />
          </div>
        </section>
      </div>

      {/* Verification information */}
      <section className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-6">
        <div className="flex items-start gap-3">
          <ShieldCheck size={22} className="mt-0.5 shrink-0 text-blue-400" />

          <div>
            <h3 className="font-semibold text-blue-300">Recruiter Verification Policy</h3>

            <p className="mt-2 text-sm leading-7 text-slate-400">
              Recruiters must be approved by an administrator before publishing jobs on the
              platform. Review their company information and contact details before changing their
              verification status.
            </p>
          </div>
        </div>
      </section>

      {/* Refresh details */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => navigate('/admin/recruiters')}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-700"
        >
          <RefreshCw size={16} />
          Back to Recruiter Directory
        </button>
      </div>
    </div>
  );
}

interface InfoRowProps {
  icon: ReactNode;
  label: string;
  value?: string | null;
  isLink?: boolean;
}

function InfoRow({ icon, label, value, isLink = false }: InfoRowProps) {
  const displayValue = value?.trim() || 'Not provided';

  const href = isLink
    ? label === 'Website'
      ? /^https?:\/\//i.test(displayValue)
        ? displayValue
        : `https://${displayValue}`
      : label === 'Company Email'
        ? `mailto:${displayValue}`
        : undefined
    : undefined;

  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 text-slate-500">{icon}</div>

      <div className="min-w-0 flex-1">
        <p className="text-xs text-slate-500">{label}</p>

        {href && displayValue !== 'Not provided' ? (
          <a
            href={href}
            target={label === 'Website' ? '_blank' : undefined}
            rel={label === 'Website' ? 'noreferrer' : undefined}
            className="mt-1 block break-all text-sm font-medium text-blue-400 hover:underline"
          >
            {displayValue}
          </a>
        ) : (
          <p className="mt-1 break-words text-sm font-medium text-slate-200">{displayValue}</p>
        )}
      </div>
    </div>
  );
}

export default RecruiterDetails;
