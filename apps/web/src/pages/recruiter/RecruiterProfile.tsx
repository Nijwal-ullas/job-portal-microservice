import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent, ReactNode } from 'react';

import {
  Building2,
  User,
  Mail,
  Phone,
  Globe,
  MapPin,
  BriefcaseBusiness,
  FileText,
  Save,
  Loader2,
  Pencil,
  CheckCircle2,
  Clock,
  XCircle,
  Upload,
  ShieldCheck,
  FileCheck,
  AlertCircle,
} from 'lucide-react';

import RecruiterLayout from '../../layouts/RecruiterLayout';

import {
  getMyRecruiterProfile,
  createRecruiterProfile,
  updateRecruiterProfile,
  uploadRecruiterVerificationDocument,
} from '../../services/profileService';

import type {
  RecruiterProfile as RecruiterProfileType,
  RecruiterProfilePayload,
  RecruiterVerificationDocumentType,
  RecruiterVerificationStatus,
} from '../../services/profileService';

import { useAuth } from '../../hooks/useAuth';

type FieldErrors = Partial<Record<keyof RecruiterProfilePayload, string>>;

const initialForm: RecruiterProfilePayload = {
  companyName: '',
  recruiterName: '',
  companyEmail: '',
  phone: '',
  website: '',
  industry: '',
  description: '',
  location: '',
  companyRegistrationNumber: '',
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const documentTypes: {
  type: RecruiterVerificationDocumentType;
  title: string;
  description: string;
}[] = [
  {
    type: 'COMPANY_REGISTRATION',
    title: 'Company Registration Document',
    description: 'Upload your official company registration certificate.',
  },
  {
    type: 'RECRUITER_AUTHORIZATION',
    title: 'Recruiter Authorization Document',
    description: 'Upload proof that you are authorized to recruit for this company.',
  },
];

function RecruiterProfile() {
  const { user } = useAuth();

  const [profile, setProfile] = useState<RecruiterProfileType | null>(null);

  const [form, setForm] = useState<RecruiterProfilePayload>(initialForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const [verificationStatus, setVerificationStatus] =
    useState<RecruiterVerificationStatus>('NOT_SUBMITTED');

  const [verificationDocuments, setVerificationDocuments] = useState<
    RecruiterProfileType['verificationDocuments']
  >([]);

  const [uploadingDocument, setUploadingDocument] =
    useState<RecruiterVerificationDocumentType | null>(null);

  useEffect(() => {
    let cancelled = false;

    const fetchProfile = async () => {
      try {
        const data = await getMyRecruiterProfile();

        if (cancelled) return;

        setProfile(data);

        setForm({
          companyName: data.companyName,
          recruiterName: data.recruiterName,
          companyEmail: data.companyEmail,
          phone: data.phone,
          website: data.website || '',
          industry: data.industry,
          description: data.description,
          location: data.location,
          companyRegistrationNumber: data.companyRegistrationNumber || '',
        });

        setVerificationStatus(data.verificationStatus ?? 'NOT_SUBMITTED');
        setVerificationDocuments(data.verificationDocuments ?? []);
      } catch {
        if (cancelled) return;

        setProfile(null);
        setVerificationStatus('NOT_SUBMITTED');
        setVerificationDocuments([]);

        setForm({
          ...initialForm,
          recruiterName: user?.name || '',
          companyEmail: user?.email || '',
        });

        setEditing(true);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void fetchProfile();

    return () => {
      cancelled = true;
    };
  }, [user]);

  const inputClass = (hasError?: boolean) =>
    `w-full rounded-xl border bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:ring-2 disabled:bg-slate-50 disabled:text-slate-500 ${
      hasError
        ? 'border-red-500 focus:border-red-500 focus:ring-red-100'
        : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100'
    }`;

  const labelClass = 'mb-2 block text-sm font-semibold text-slate-700';

  const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFieldErrors((previous) => ({
      ...previous,
      [name]: undefined,
    }));
  };

  const validateForm = (): boolean => {
    const newErrors: FieldErrors = {};

    if (!form.companyName.trim()) {
      newErrors.companyName = 'Company name is required.';
    }

    if (!form.recruiterName.trim()) {
      newErrors.recruiterName = 'Recruiter name is required.';
    }

    if (!form.companyEmail.trim()) {
      newErrors.companyEmail = 'Company email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.companyEmail.trim())) {
      newErrors.companyEmail = 'Please enter a valid email address.';
    }

    if (!form.phone.trim()) {
      newErrors.phone = 'Phone number is required.';
    } else if (!/^\+?[0-9\s()-]{7,20}$/.test(form.phone.trim())) {
      newErrors.phone = 'Please enter a valid phone number.';
    }

    if (
      form.website?.trim() &&
      !/^(https?:\/\/)?([\w-]+\.)+[\w-]{2,}(\/.*)?$/i.test(form.website.trim())
    ) {
      newErrors.website = 'Please enter a valid website URL.';
    }

    if (!form.industry.trim()) {
      newErrors.industry = 'Industry is required.';
    }

    if (!form.location.trim()) {
      newErrors.location = 'Company location is required.';
    }

    if (!form.description.trim()) {
      newErrors.description = 'Company description is required.';
    } else if (form.description.trim().length < 20) {
      newErrors.description = 'Company description must contain at least 20 characters.';
    }

    setFieldErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError('');
    setSuccess('');

    if (!validateForm()) {
      return;
    }

    setSaving(true);

    try {
      const payload: RecruiterProfilePayload = {
        ...form,
        companyName: form.companyName.trim(),
        recruiterName: form.recruiterName.trim(),
        companyEmail: form.companyEmail.trim(),
        phone: form.phone.trim(),
        website: form.website?.trim() || undefined,
        industry: form.industry.trim(),
        description: form.description.trim(),
        location: form.location.trim(),
        companyRegistrationNumber: form.companyRegistrationNumber?.trim() || undefined,
      };

      const updatedProfile = profile
        ? await updateRecruiterProfile(payload)
        : await createRecruiterProfile(payload);

      setProfile(updatedProfile);

      setForm({
        companyName: updatedProfile.companyName,
        recruiterName: updatedProfile.recruiterName,
        companyEmail: updatedProfile.companyEmail,
        phone: updatedProfile.phone,
        website: updatedProfile.website || '',
        industry: updatedProfile.industry,
        description: updatedProfile.description,
        location: updatedProfile.location,
        companyRegistrationNumber: updatedProfile.companyRegistrationNumber || '',
      });

      setVerificationStatus(updatedProfile.verificationStatus ?? 'NOT_SUBMITTED');

      setVerificationDocuments(updatedProfile.verificationDocuments ?? []);

      setFieldErrors({});
      setEditing(false);

      setSuccess(
        profile
          ? 'Recruiter profile updated successfully.'
          : 'Recruiter profile created successfully. You can now upload your verification documents.'
      );
    } catch (err: unknown) {
      const message =
        typeof err === 'object' &&
        err !== null &&
        'response' in err &&
        typeof err.response === 'object' &&
        err.response !== null &&
        'data' in err.response &&
        typeof err.response.data === 'object' &&
        err.response.data !== null &&
        'message' in err.response.data &&
        typeof err.response.data.message === 'string'
          ? err.response.data.message
          : 'Unable to save your profile. Please try again.';

      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const handleVerificationDocumentUpload = async (
    documentType: RecruiterVerificationDocumentType,
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError('');
    setSuccess('');

    const isPdf = file.type === 'application/pdf' && file.name.toLowerCase().endsWith('.pdf');

    if (!isPdf) {
      setError('Only PDF documents are allowed.');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('The document must be smaller than 5 MB.');
      event.target.value = '';
      return;
    }

    try {
      setUploadingDocument(documentType);

      const result = await uploadRecruiterVerificationDocument(documentType, file);

      setVerificationStatus(result.verificationStatus);
      setVerificationDocuments(result.documents);

      setProfile((previous) =>
        previous
          ? {
              ...previous,
              verificationStatus: result.verificationStatus,
              verificationDocuments: result.documents,
            }
          : previous
      );

      setSuccess('Verification document uploaded successfully.');
    } catch (err: unknown) {
      const message =
        typeof err === 'object' &&
        err !== null &&
        'response' in err &&
        typeof err.response === 'object' &&
        err.response !== null &&
        'data' in err.response &&
        typeof err.response.data === 'object' &&
        err.response.data !== null &&
        'message' in err.response.data &&
        typeof err.response.data.message === 'string'
          ? err.response.data.message
          : 'Unable to upload the document. Please try again.';

      setError(message);
    } finally {
      setUploadingDocument(null);
      event.target.value = '';
    }
  };

  const approvalStatusConfig = {
    PENDING: {
      label: 'Pending Approval',
      icon: Clock,
      className: 'bg-amber-50 text-amber-700 border-amber-200',
      description: 'Your recruiter profile is waiting for admin approval.',
    },
    APPROVED: {
      label: 'Approved',
      icon: CheckCircle2,
      className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      description: 'Your recruiter profile has been approved.',
    },
    REJECTED: {
      label: 'Rejected',
      icon: XCircle,
      className: 'bg-red-50 text-red-700 border-red-200',
      description: 'Your recruiter profile was rejected. Please contact the administrator.',
    },
  };

  const verificationStatusConfig = {
    NOT_SUBMITTED: {
      label: 'Not Submitted',
      icon: FileText,
      className: 'bg-slate-50 text-slate-700 border-slate-200',
      description: 'Upload both required documents to submit your company for verification.',
    },
    SUBMITTED: {
      label: 'Submitted',
      icon: Upload,
      className: 'bg-blue-50 text-blue-700 border-blue-200',
      description: 'Your documents have been submitted and are waiting for admin review.',
    },
    UNDER_REVIEW: {
      label: 'Under Review',
      icon: Clock,
      className: 'bg-amber-50 text-amber-700 border-amber-200',
      description: 'The administrator is currently reviewing your verification documents.',
    },
    ADDITIONAL_INFO_REQUIRED: {
      label: 'Additional Information Required',
      icon: AlertCircle,
      className: 'bg-orange-50 text-orange-700 border-orange-200',
      description:
        'The administrator needs additional information. Please review the request and upload the required documents.',
    },
    VERIFIED: {
      label: 'Verified',
      icon: ShieldCheck,
      className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      description: 'Your company verification has been completed successfully.',
    },
  };

  const renderInput = (
    label: string,
    name: keyof RecruiterProfilePayload,
    Icon: typeof Building2,
    placeholder: string,
    required = true
  ): ReactNode => {
    const hasError = !!fieldErrors[name];

    return (
      <div>
        <label htmlFor={name} className={labelClass}>
          {label}
          {required && <span className="ml-1 text-red-500">*</span>}
        </label>

        <div className="relative">
          <Icon size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />

          <input
            id={name}
            name={name}
            value={form[name] || ''}
            onChange={handleChange}
            placeholder={placeholder}
            disabled={!editing}
            className={`${inputClass(hasError)} pl-11`}
            aria-invalid={hasError}
            aria-describedby={hasError ? `${name}-error` : undefined}
          />
        </div>

        {fieldErrors[name] && (
          <p id={`${name}-error`} className="mt-1.5 text-sm text-red-600">
            {fieldErrors[name]}
          </p>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <RecruiterLayout>
        <div className="flex min-h-[400px] items-center justify-center">
          <Loader2 className="animate-spin text-blue-600" size={32} />
        </div>
      </RecruiterLayout>
    );
  }

  const approvalStatus = profile ? approvalStatusConfig[profile.approvalStatus] : null;

  const ApprovalIcon = approvalStatus?.icon;

  const currentVerificationStatus = verificationStatusConfig[verificationStatus];

  const VerificationIcon = currentVerificationStatus.icon;

  return (
    <RecruiterLayout>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Recruiter Profile</h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage your company information and verification documents.
            </p>
          </div>

          {profile && !editing && (
            <button
              type="button"
              onClick={() => {
                setEditing(true);
                setSuccess('');
                setError('');
                setFieldErrors({});
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              <Pencil size={17} />
              Edit Profile
            </button>
          )}
        </div>

        {approvalStatus && ApprovalIcon && (
          <div
            className={`flex items-start gap-3 rounded-2xl border p-4 ${approvalStatus.className}`}
          >
            <ApprovalIcon size={22} className="mt-0.5 shrink-0" />

            <div>
              <p className="font-bold">{approvalStatus.label}</p>
              <p className="mt-1 text-sm">{approvalStatus.description}</p>
            </div>
          </div>
        )}

        {!profile && (
          <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
            <h2 className="font-bold text-blue-900">Complete your recruiter profile</h2>

            <p className="mt-1 text-sm text-blue-700">
              Add your company details first. After saving your profile, you can upload your
              verification documents.
            </p>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
          >
            {success}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          noValidate
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
        >
          <div className="border-b border-slate-100 p-6">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                <Building2 size={22} />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">Company Information</h2>

                <p className="text-sm text-slate-500">Basic details about your organization.</p>
              </div>
            </div>

            <div className="mt-6 grid gap-5 md:grid-cols-2">
              {renderInput('Company Name', 'companyName', Building2, 'Enter company name')}

              {renderInput(
                'Industry',
                'industry',
                BriefcaseBusiness,
                'e.g. Information Technology'
              )}

              {renderInput('Company Website', 'website', Globe, 'https://example.com', false)}

              {renderInput('Company Location', 'location', MapPin, 'City, State, Country')}

              {renderInput(
                'Company Registration Number',
                'companyRegistrationNumber',
                FileCheck,
                'Enter your company registration number',
                false
              )}
            </div>

            <div className="mt-5">
              <label htmlFor="description" className={labelClass}>
                Company Description
                <span className="ml-1 text-red-500">*</span>
              </label>

              <div className="relative">
                <FileText size={18} className="absolute left-4 top-4 text-slate-400" />

                <textarea
                  id="description"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  disabled={!editing}
                  rows={5}
                  placeholder="Describe your company, its mission and what it does..."
                  className={`${inputClass(!!fieldErrors.description)} resize-y pl-11`}
                  aria-invalid={!!fieldErrors.description}
                  aria-describedby={fieldErrors.description ? 'description-error' : undefined}
                />
              </div>

              {fieldErrors.description && (
                <p id="description-error" className="mt-1.5 text-sm text-red-600">
                  {fieldErrors.description}
                </p>
              )}
            </div>
          </div>

          <div className="p-6">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                <User size={22} />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">Recruiter Information</h2>

                <p className="text-sm text-slate-500">Contact details for your recruitment team.</p>
              </div>
            </div>

            <div className="mt-6 grid gap-5 md:grid-cols-2">
              {renderInput('Recruiter Name', 'recruiterName', User, 'Enter your full name')}

              {renderInput('Company Email', 'companyEmail', Mail, 'recruiter@company.com')}

              {renderInput('Phone Number', 'phone', Phone, 'Enter phone number')}
            </div>
          </div>

          {editing && (
            <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 bg-slate-50 p-6 sm:flex-row">
              {profile && (
                <button
                  type="button"
                  onClick={() => {
                    setForm({
                      companyName: profile.companyName,
                      recruiterName: profile.recruiterName,
                      companyEmail: profile.companyEmail,
                      phone: profile.phone,
                      website: profile.website || '',
                      industry: profile.industry,
                      description: profile.description,
                      location: profile.location,
                      companyRegistrationNumber: profile.companyRegistrationNumber || '',
                    });

                    setEditing(false);
                    setError('');
                    setSuccess('');
                    setFieldErrors({});
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
              )}

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}

                {saving ? 'Saving...' : profile ? 'Save Changes' : 'Create Recruiter Profile'}
              </button>
            </div>
          )}
        </form>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                  <ShieldCheck size={22} />
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">Company Verification</h2>

                  <p className="text-sm text-slate-500">
                    Submit documents to verify your company and recruiter identity.
                  </p>
                </div>
              </div>

              <span
                className={`inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${currentVerificationStatus.className}`}
              >
                <VerificationIcon size={15} />
                {currentVerificationStatus.label}
              </span>
            </div>

            <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
              {currentVerificationStatus.description}
            </p>

            <p className="mt-3 text-xs text-slate-500">
              Accepted format: PDF only. Maximum file size: 5 MB per document.
            </p>
          </div>

          <div className="space-y-5 p-6">
            {documentTypes.map((document) => {
              const uploadedDocument = verificationDocuments.find(
                (item) => item.documentType === document.type
              );

              const isUploading = uploadingDocument === document.type;

              return (
                <div key={document.type} className="rounded-xl border border-slate-200 p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-3">
                      <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
                        <FileText size={21} />
                      </div>

                      <div>
                        <h3 className="font-semibold text-slate-800">{document.title}</h3>

                        <p className="mt-1 text-sm text-slate-500">{document.description}</p>
                      </div>
                    </div>

                    {uploadedDocument ? (
                      <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 size={14} />
                        Uploaded
                      </span>
                    ) : (
                      <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
                        <Clock size={14} />
                        Required
                      </span>
                    )}
                  </div>

                  {uploadedDocument && (
                    <div className="mt-4 flex items-center gap-3 rounded-lg bg-slate-50 p-3">
                      <FileCheck size={19} className="shrink-0 text-emerald-600" />

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-700">
                          {uploadedDocument.originalName}
                        </p>

                        <p className="mt-0.5 text-xs text-slate-500">
                          {(uploadedDocument.size / 1024 / 1024).toFixed(2)} MB
                          {' · '}
                          Uploaded {new Date(uploadedDocument.uploadedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="mt-4">
                    <label
                      htmlFor={`document-${document.type}`}
                      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                        !profile || uploadingDocument
                          ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                          : 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
                      }`}
                    >
                      {isUploading ? (
                        <Loader2 size={17} className="animate-spin" />
                      ) : (
                        <Upload size={17} />
                      )}

                      {isUploading
                        ? 'Uploading...'
                        : uploadedDocument
                          ? 'Replace Document'
                          : 'Upload Document'}
                    </label>

                    <input
                      id={`document-${document.type}`}
                      type="file"
                      accept=".pdf,application/pdf"
                      className="hidden"
                      disabled={!profile || uploadingDocument !== null}
                      onChange={(event) =>
                        void handleVerificationDocumentUpload(document.type, event)
                      }
                    />

                    {!profile && (
                      <p className="mt-2 text-xs text-amber-700">
                        Save your recruiter profile before uploading documents.
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border-t border-slate-100 bg-slate-50 px-6 py-4">
            <div className="flex items-start gap-2 text-sm text-slate-600">
              <ShieldCheck size={17} className="mt-0.5 shrink-0 text-emerald-600" />

              <p>
                Your verification documents are submitted for administrator review. Uploading
                documents does not automatically verify your company or approve your recruiter
                account.
              </p>
            </div>
          </div>
        </section>
      </div>
    </RecruiterLayout>
  );
}

export default RecruiterProfile;
