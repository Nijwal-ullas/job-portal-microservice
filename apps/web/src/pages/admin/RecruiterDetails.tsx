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
  FileText,
  Download,
  CalendarDays,
  Hash,
} from 'lucide-react';

import {
  getAllRecruiters,
  updateRecruiterApproval,
  getRecruiterVerificationDetails,
  getRecruiterVerificationDocumentUrl,
} from '../../services/adminService';

import type {
  AdminRecruiter,
  RecruiterApprovalStatus,
  AdminRecruiterVerificationDetails,
  RecruiterVerificationDocumentType,
} from '../../services/adminService';

function RecruiterDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [recruiter, setRecruiter] = useState<AdminRecruiter | null>(null);
  const [verification, setVerification] = useState<AdminRecruiterVerificationDetails | null>(null);

  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [downloading, setDownloading] = useState<RecruiterVerificationDocumentType | null>(null);

  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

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

        const [recruiters, verificationDetails] = await Promise.all([
          getAllRecruiters(),
          getRecruiterVerificationDetails(id),
        ]);

        const selectedRecruiter = recruiters.find((item) => item.id === id);

        if (!isMounted) return;

        if (!selectedRecruiter) {
          setError('Recruiter profile not found.');
          return;
        }

        setRecruiter(selectedRecruiter);
        setVerification(verificationDetails);
      } catch {
        if (isMounted) {
          setError('Unable to load recruiter verification details.');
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

  const handleDocumentDownload = async (documentType: RecruiterVerificationDocumentType) => {
    // Open a blank tab immediately so the browser does not block the download tab.
    const downloadWindow = window.open('', '_blank');

    if (!downloadWindow) {
      setError('Your browser blocked the download window. Please allow pop-ups and try again.');
      return;
    }

    try {
      setDownloading(documentType);
      setError('');

      const result = await getRecruiterVerificationDocumentUrl(recruiter!.id, documentType);

      if (!result?.downloadUrl) {
        throw new Error('Download URL was not returned.');
      }

      downloadWindow.location.href = result.downloadUrl;
    } catch {
      downloadWindow.close();
      setError('Unable to download this document. Please try again.');
    } finally {
      setDownloading(null);
    }
  };

  const getApprovalStyle = (status: RecruiterApprovalStatus) => {
    switch (status) {
      case 'APPROVED':
        return 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400';
      case 'REJECTED':
        return 'border-red-500/20 bg-red-500/10 text-red-400';
      default:
        return 'border-amber-500/20 bg-amber-500/10 text-amber-400';
    }
  };

  const getApprovalIcon = (status: RecruiterApprovalStatus) => {
    switch (status) {
      case 'APPROVED':
        return <ShieldCheck size={17} />;
      case 'REJECTED':
        return <ShieldX size={17} />;
      default:
        return <Clock size={17} />;
    }
  };

  const getVerificationStyle = (status?: string) => {
    switch (status) {
      case 'VERIFIED':
        return 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400';
      case 'SUBMITTED':
      case 'UNDER_REVIEW':
        return 'border-blue-500/20 bg-blue-500/10 text-blue-400';
      case 'ADDITIONAL_INFO_REQUIRED':
        return 'border-orange-500/20 bg-orange-500/10 text-orange-400';
      default:
        return 'border-slate-700 bg-slate-800 text-slate-400';
    }
  };

  const formatStatus = (status?: string) => {
    if (!status) return 'Not submitted';

    return status
      .toLowerCase()
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const formatDate = (date: string | Date) => {
    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return 'Unknown date';

    return parsedDate.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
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

  const documents = verification?.documents ?? [];
  const companyRegistrationDocument = documents.find(
    (document) => document.documentType === 'COMPANY_REGISTRATION'
  );
  const recruiterAuthorizationDocument = documents.find(
    (document) => document.documentType === 'RECRUITER_AUTHORIZATION'
  );

  return (
    <div className="space-y-7 text-slate-200">
      <button
        type="button"
        onClick={() => navigate('/admin/recruiters')}
        className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
      >
        <ArrowLeft size={17} />
        Back to Recruiters
      </button>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {successMessage && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-400">
          {successMessage}
          <button type="button" onClick={() => setSuccessMessage('')}>
            <X size={17} />
          </button>
        </div>
      )}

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

              <div className="mt-4 flex flex-wrap gap-2">
                <StatusBadge
                  label={`Approval: ${formatStatus(recruiter.approvalStatus)}`}
                  className={getApprovalStyle(recruiter.approvalStatus)}
                  icon={getApprovalIcon(recruiter.approvalStatus)}
                />

                <StatusBadge
                  label={`Company: ${formatStatus(
                    verification?.verificationStatus ?? recruiter.verificationStatus
                  )}`}
                  className={getVerificationStyle(
                    verification?.verificationStatus ?? recruiter.verificationStatus
                  )}
                  icon={<ShieldCheck size={16} />}
                />
              </div>
            </div>
          </div>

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

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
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
            <InfoRow
              icon={<Hash size={18} />}
              label="Company Registration Number"
              value={verification?.companyRegistrationNumber ?? recruiter.companyRegistrationNumber}
            />
          </div>

          <div className="mt-7 border-t border-slate-800 pt-5">
            <p className="mb-3 text-sm font-semibold text-white">Company Description</p>
            <p className="whitespace-pre-wrap text-sm leading-7 text-slate-400">
              {recruiter.description || 'No company description provided.'}
            </p>
          </div>
        </section>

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
              label="Admin Approval"
              value={formatStatus(recruiter.approvalStatus)}
            />
            <InfoRow
              icon={<ShieldCheck size={18} />}
              label="Company Verification"
              value={formatStatus(verification?.verificationStatus ?? recruiter.verificationStatus)}
            />
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-slate-800 bg-[#111c32] p-6 sm:p-7">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-amber-500/10 p-2.5 text-amber-400">
              <FileText size={20} />
            </div>
            <div>
              <h2 className="font-semibold text-white">Verification Documents</h2>
              <p className="mt-1 text-xs text-slate-500">
                Review the evidence submitted by this recruiter.
              </p>
            </div>
          </div>

          <span
            className={`inline-flex w-fit items-center rounded-full border px-3 py-1.5 text-xs font-semibold ${getVerificationStyle(
              verification?.verificationStatus
            )}`}
          >
            {formatStatus(verification?.verificationStatus)}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <DocumentCard
            title="Company Registration Document"
            description="Evidence that the company is legally registered."
            document={companyRegistrationDocument}
            downloading={downloading === 'COMPANY_REGISTRATION'}
            onDownload={() => void handleDocumentDownload('COMPANY_REGISTRATION')}
          />

          <DocumentCard
            title="Recruiter Authorization Document"
            description="Evidence that this person is authorized to recruit for the company."
            document={recruiterAuthorizationDocument}
            downloading={downloading === 'RECRUITER_AUTHORIZATION'}
            onDownload={() => void handleDocumentDownload('RECRUITER_AUTHORIZATION')}
          />
        </div>

        <p className="mt-5 text-xs leading-6 text-slate-500">
          Documents are supporting evidence for manual review. Their presence does not automatically
          establish that a company or recruiter is genuine.
        </p>
      </section>

      {verification?.approvalReviewHistory && verification.approvalReviewHistory.length > 0 && (
        <section className="rounded-2xl border border-slate-800 bg-[#111c32] p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-slate-700/50 p-2.5 text-slate-300">
              <CalendarDays size={20} />
            </div>
            <div>
              <h2 className="font-semibold text-white">Approval History</h2>
              <p className="mt-1 text-xs text-slate-500">Previous admin approval decisions.</p>
            </div>
          </div>

          <div className="space-y-4">
            {verification.approvalReviewHistory.map((review, index) => (
              <div
                key={`${review.reviewedAt}-${index}`}
                className="rounded-xl border border-slate-800 bg-slate-900/40 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-white">
                    {formatStatus(review.previousStatus)} → {formatStatus(review.newStatus)}
                  </p>
                  <p className="text-xs text-slate-500">{formatDate(review.reviewedAt)}</p>
                </div>

                <p className="mt-2 text-xs text-slate-400">Reviewed by: {review.reviewedBy}</p>

                {review.reason && (
                  <p className="mt-2 text-sm leading-6 text-slate-300">{review.reason}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-6">
        <div className="flex items-start gap-3">
          <ShieldCheck size={22} className="mt-0.5 shrink-0 text-blue-400" />
          <div>
            <h3 className="font-semibold text-blue-300">Admin Review Guidance</h3>
            <p className="mt-2 text-sm leading-7 text-slate-400">
              Admin approval controls whether a recruiter can publish jobs. Company verification is
              a separate evidence-review process. Check the submitted documents and company
              information before making a decision. Do not treat uploaded documents alone as proof
              of authenticity.
            </p>
          </div>
        </div>
      </section>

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

interface StatusBadgeProps {
  label: string;
  className: string;
  icon: ReactNode;
}

function StatusBadge({ label, className, icon }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${className}`}
    >
      {icon}
      {label}
    </span>
  );
}

interface DocumentCardProps {
  title: string;
  description: string;
  document?: {
    originalName: string;
    mimeType: string;
    size: number;
    uploadedAt: string | Date;
  };
  downloading: boolean;
  onDownload: () => void;
}

function DocumentCard({
  title,
  description,
  document,
  downloading,
  onDownload,
}: DocumentCardProps) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5">
      <div className="flex items-start gap-3">
        <div className="rounded-lg bg-red-500/10 p-2.5 text-red-400">
          <FileText size={21} />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-white">{title}</h3>
          <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
        </div>
      </div>

      {document ? (
        <>
          <div className="mt-5 space-y-2 rounded-lg border border-slate-800 bg-[#111c32] p-3">
            <p className="break-all text-sm font-medium text-slate-200">{document.originalName}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
              <span>{formatBytes(document.size)}</span>
              <span>Uploaded {formatUploadedDate(document.uploadedAt)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onDownload}
            disabled={downloading}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-blue-500/30 bg-blue-500/10 px-4 py-2.5 text-sm font-semibold text-blue-300 transition hover:bg-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {downloading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            {downloading ? 'Preparing download...' : 'Download PDF'}
          </button>
        </>
      ) : (
        <div className="mt-5 rounded-lg border border-dashed border-slate-700 p-5 text-center">
          <FileText size={24} className="mx-auto text-slate-600" />
          <p className="mt-2 text-sm font-medium text-slate-400">Document not uploaded</p>
          <p className="mt-1 text-xs text-slate-600">
            The recruiter has not submitted this document yet.
          </p>
        </div>
      )}
    </div>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatUploadedDate(date: string | Date) {
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return 'Unknown date';

  return parsedDate.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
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
