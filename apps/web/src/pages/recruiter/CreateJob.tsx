import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  ShieldAlert,
  ShieldX,
  Clock,
  X,
  UserPlus,
  Loader2,
} from 'lucide-react';

import {
  createJob,
  type CreateJobPayload,
  type EmploymentType,
  type WorkMode,
} from '../../services/jobService';

import { getMyRecruiterProfile } from '../../services/profileService';
import RecruiterLayout from '../../layouts/RecruiterLayout';

type ErrorModal = {
  title: string;
  message: string;
  type: 'PROFILE_REQUIRED' | 'PENDING' | 'REJECTED' | 'GENERAL';
};

type ApprovalStatus = 'LOADING' | 'APPROVED' | 'PENDING' | 'REJECTED' | 'NO_PROFILE' | 'ERROR';

type FieldErrors = Partial<
  Record<
    | 'title'
    | 'description'
    | 'location'
    | 'experienceMin'
    | 'experienceMax'
    | 'salaryMin'
    | 'salaryMax'
    | 'skills'
    | 'openings',
    string
  >
>;

const CreateJob = () => {
  const navigate = useNavigate();

  const [approvalStatus, setApprovalStatus] = useState<ApprovalStatus>('LOADING');

  const [loading, setLoading] = useState(false);
  const [errorModal, setErrorModal] = useState<ErrorModal | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const [form, setForm] = useState<CreateJobPayload>({
    title: '',
    description: '',
    location: '',
    employmentType: 'FULL_TIME',
    workMode: 'ONSITE',
    experienceMin: 0,
    experienceMax: 2,
    salaryMin: undefined,
    salaryMax: undefined,
    skills: [],
    openings: 1,
  });

  useEffect(() => {
    let isMounted = true;

    const checkRecruiterApproval = async () => {
      try {
        const profile = await getMyRecruiterProfile();

        if (isMounted) {
          setApprovalStatus(profile.approvalStatus);
        }
      } catch (err: unknown) {
        if (!isMounted) return;

        const status = (err as { response?: { status?: number } }).response?.status;

        if (status === 404) {
          setApprovalStatus('NO_PROFILE');
        } else {
          setApprovalStatus('ERROR');
        }
      }
    };

    void checkRecruiterApproval();

    return () => {
      isMounted = false;
    };
  }, []);

  const inputClass = (hasError?: boolean) =>
    `w-full rounded-lg border p-3 outline-none transition ${
      hasError
        ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-100'
        : 'border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100'
    }`;

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]:
        name === 'experienceMin' || name === 'experienceMax' || name === 'openings'
          ? value === ''
            ? 0
            : Number(value)
          : name === 'salaryMin' || name === 'salaryMax'
            ? value === ''
              ? undefined
              : Number(value)
            : value,
    }));

    setFieldErrors((prev) => {
      const updated = { ...prev };

      delete updated[name as keyof FieldErrors];

      if (name === 'experienceMin' || name === 'experienceMax') {
        delete updated.experienceMin;
        delete updated.experienceMax;
      }

      if (name === 'salaryMin' || name === 'salaryMax') {
        delete updated.salaryMin;
        delete updated.salaryMax;
      }

      return updated;
    });
  };

  const validateForm = (): boolean => {
    const newErrors: FieldErrors = {};

    if (!form.title.trim()) {
      newErrors.title = 'Job title is required.';
    }

    if (!form.description.trim()) {
      newErrors.description = 'Job description is required.';
    }

    if (!form.location.trim()) {
      newErrors.location = 'Location is required.';
    }

    if (!Number.isFinite(form.experienceMin) || form.experienceMin < 0) {
      newErrors.experienceMin = 'Enter a valid minimum experience.';
    }

    if (!Number.isFinite(form.experienceMax) || form.experienceMax < 0) {
      newErrors.experienceMax = 'Enter a valid maximum experience.';
    }

    if (form.experienceMin > form.experienceMax) {
      newErrors.experienceMin = 'Minimum experience cannot exceed maximum experience.';
      newErrors.experienceMax = 'Maximum experience must be greater than minimum experience.';
    }

    if (form.salaryMin !== undefined && (!Number.isFinite(form.salaryMin) || form.salaryMin < 0)) {
      newErrors.salaryMin = 'Enter a valid minimum salary.';
    }

    if (form.salaryMax !== undefined && (!Number.isFinite(form.salaryMax) || form.salaryMax < 0)) {
      newErrors.salaryMax = 'Enter a valid maximum salary.';
    }

    if (
      form.salaryMin !== undefined &&
      form.salaryMax !== undefined &&
      form.salaryMin > form.salaryMax
    ) {
      newErrors.salaryMin = 'Minimum salary cannot exceed maximum salary.';
      newErrors.salaryMax = 'Maximum salary must be greater than minimum salary.';
    }

    if (!form.skills.some((skill) => skill.trim())) {
      newErrors.skills = 'Please enter at least one required skill.';
    }

    if (!Number.isInteger(form.openings) || form.openings < 1) {
      newErrors.openings = 'At least one opening is required.';
    }

    setFieldErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const closeErrorModal = () => {
    setErrorModal(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setErrorModal(null);

    if (!validateForm()) {
      return;
    }

    const payload: CreateJobPayload = {
      ...form,
      skills: form.skills.map((skill) => skill.trim()).filter(Boolean),
    };

    try {
      setLoading(true);

      await createJob(payload);

      navigate('/recruiter/jobs');
    } catch (err: unknown) {
      console.error('Failed to create job:', err);

      const apiError = err as {
        response?: {
          status?: number;
          data?: {
            message?: string;
            approvalStatus?: string;
          };
        };
      };

      const status = apiError.response?.status;
      const message = apiError.response?.data?.message || '';
      const apiApprovalStatus = apiError.response?.data?.approvalStatus;
      const lowerMessage = message.toLowerCase();

      if (
        status === 403 &&
        (lowerMessage.includes('create your recruiter profile') ||
          lowerMessage.includes('recruiter profile not found') ||
          lowerMessage.includes('before creating jobs'))
      ) {
        setErrorModal({
          title: 'Recruiter Profile Required',
          message:
            'You cannot create jobs yet. Please create and complete your recruiter profile first. After submitting your profile, you must wait for admin verification and approval. Once approved, you will be able to create and manage job postings.',
          type: 'PROFILE_REQUIRED',
        });
      } else if (
        apiApprovalStatus === 'PENDING' ||
        (status === 403 && lowerMessage.includes('pending'))
      ) {
        setErrorModal({
          title: 'Admin Approval Required',
          message:
            'Your recruiter profile is currently waiting for admin approval. You must get your profile approved before creating or publishing jobs.',
          type: 'PENDING',
        });
      } else if (
        apiApprovalStatus === 'REJECTED' ||
        (status === 403 && lowerMessage.includes('rejected'))
      ) {
        setErrorModal({
          title: 'Job Creation Suspended',
          message:
            "You can't create or manage job postings right now because your recruiter access has been suspended by the SkillConnect AI administration team. If you believe this action was taken by mistake or want to regain access, please contact the administrator.",
          type: 'REJECTED',
        });
      } else {
        setErrorModal({
          title: 'Unable to Create Job',
          message:
            message ||
            'Something went wrong while creating your job. Please check your details and try again.',
          type: 'GENERAL',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  if (approvalStatus !== 'APPROVED') {
    const notices: Record<
      ApprovalStatus,
      {
        title: string;
        message: string;
        icon: ReactNode;
      }
    > = {
      LOADING: {
        title: 'Checking Recruiter Approval',
        message: 'Please wait while we verify your recruiter account.',
        icon: <Loader2 size={30} className="animate-spin" />,
      },
      PENDING: {
        title: 'Waiting for Admin Approval',
        message:
          'Your recruiter profile is currently under review. You will be able to create and publish jobs once the administrator approves your profile.',
        icon: <Clock size={30} />,
      },
      REJECTED: {
        title: 'Recruiter Profile Not Approved',
        message:
          'Your recruiter profile has been rejected by the administrator. Please contact the administration team for further assistance.',
        icon: <ShieldX size={30} />,
      },
      NO_PROFILE: {
        title: 'Recruiter Profile Required',
        message:
          'Please complete your recruiter profile and submit it for admin approval before creating jobs.',
        icon: <UserPlus size={30} />,
      },
      ERROR: {
        title: 'Unable to Verify Approval',
        message: 'We could not verify your recruiter approval status. Please try again later.',
        icon: <ShieldAlert size={30} />,
      },
      APPROVED: {
        title: '',
        message: '',
        icon: null,
      },
    };

    const notice = notices[approvalStatus];

    const iconColor =
      approvalStatus === 'PENDING'
        ? 'bg-amber-100 text-amber-600'
        : approvalStatus === 'LOADING' || approvalStatus === 'NO_PROFILE'
          ? 'bg-blue-100 text-blue-600'
          : 'bg-red-100 text-red-600';

    return (
      <RecruiterLayout>
        <div className="flex min-h-[70vh] items-center justify-center p-6">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <div
              className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${iconColor}`}
            >
              {notice.icon}
            </div>

            <h1 className="mt-5 text-xl font-bold text-slate-900">{notice.title}</h1>

            <p className="mt-3 text-sm leading-6 text-slate-600">{notice.message}</p>

            {approvalStatus === 'NO_PROFILE' && (
              <button
                type="button"
                onClick={() => navigate('/recruiter/profile')}
                className="mt-6 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Complete Recruiter Profile
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate('/recruiter/dashboard')}
              className="mt-4 block w-full text-sm font-semibold text-slate-500 hover:text-slate-800"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </RecruiterLayout>
    );
  }

  return (
    <RecruiterLayout>
      <div className="min-h-screen bg-gray-100 p-6 md:p-8">
        <div className="mx-auto max-w-4xl">
          <button
            type="button"
            onClick={() => navigate('/recruiter/dashboard')}
            className="mb-6 flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft size={18} />
            Back to Dashboard
          </button>

          <div className="rounded-xl bg-white p-6 shadow md:p-8">
            <div className="mb-8 flex items-center gap-3">
              <Briefcase size={32} className="text-blue-600" />

              <div>
                <h1 className="text-2xl font-bold text-gray-900">Create a Job</h1>

                <p className="text-gray-500">Enter the details to publish a new job opportunity.</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div>
                <label className="mb-2 block font-medium">Job Title</label>

                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  className={inputClass(!!fieldErrors.title)}
                  placeholder="e.g. Frontend Developer"
                  aria-invalid={!!fieldErrors.title}
                />

                {fieldErrors.title && (
                  <p className="mt-1 text-sm text-red-600">{fieldErrors.title}</p>
                )}
              </div>

              <div>
                <label className="mb-2 block font-medium">Job Description</label>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows={5}
                  className={inputClass(!!fieldErrors.description)}
                  placeholder="Describe the job responsibilities and requirements..."
                  aria-invalid={!!fieldErrors.description}
                />

                {fieldErrors.description && (
                  <p className="mt-1 text-sm text-red-600">{fieldErrors.description}</p>
                )}
              </div>

              <div>
                <label className="mb-2 block font-medium">Location</label>

                <input
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  className={inputClass(!!fieldErrors.location)}
                  placeholder="e.g. Kochi, Kerala"
                  aria-invalid={!!fieldErrors.location}
                />

                {fieldErrors.location && (
                  <p className="mt-1 text-sm text-red-600">{fieldErrors.location}</p>
                )}
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block font-medium">Employment Type</label>

                  <select
                    name="employmentType"
                    value={form.employmentType}
                    onChange={handleChange}
                    className={inputClass()}
                  >
                    {(['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP'] as EmploymentType[]).map(
                      (type) => (
                        <option key={type} value={type}>
                          {type.replace('_', ' ')}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block font-medium">Work Mode</label>

                  <select
                    name="workMode"
                    value={form.workMode}
                    onChange={handleChange}
                    className={inputClass()}
                  >
                    {(['ONSITE', 'REMOTE', 'HYBRID'] as WorkMode[]).map((mode) => (
                      <option key={mode} value={mode}>
                        {mode}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block font-medium">Minimum Experience (Years)</label>

                  <input
                    type="number"
                    min="0"
                    name="experienceMin"
                    value={form.experienceMin}
                    onChange={handleChange}
                    className={inputClass(!!fieldErrors.experienceMin)}
                    aria-invalid={!!fieldErrors.experienceMin}
                  />

                  {fieldErrors.experienceMin && (
                    <p className="mt-1 text-sm text-red-600">{fieldErrors.experienceMin}</p>
                  )}
                </div>

                <div>
                  <label className="mb-2 block font-medium">Maximum Experience (Years)</label>

                  <input
                    type="number"
                    min="0"
                    name="experienceMax"
                    value={form.experienceMax}
                    onChange={handleChange}
                    className={inputClass(!!fieldErrors.experienceMax)}
                    aria-invalid={!!fieldErrors.experienceMax}
                  />

                  {fieldErrors.experienceMax && (
                    <p className="mt-1 text-sm text-red-600">{fieldErrors.experienceMax}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block font-medium">Minimum Salary (Annual)</label>

                  <input
                    type="number"
                    min="0"
                    name="salaryMin"
                    value={form.salaryMin ?? ''}
                    onChange={handleChange}
                    className={inputClass(!!fieldErrors.salaryMin)}
                    placeholder="Optional"
                    aria-invalid={!!fieldErrors.salaryMin}
                  />

                  {fieldErrors.salaryMin && (
                    <p className="mt-1 text-sm text-red-600">{fieldErrors.salaryMin}</p>
                  )}
                </div>

                <div>
                  <label className="mb-2 block font-medium">Maximum Salary (Annual)</label>

                  <input
                    type="number"
                    min="0"
                    name="salaryMax"
                    value={form.salaryMax ?? ''}
                    onChange={handleChange}
                    className={inputClass(!!fieldErrors.salaryMax)}
                    placeholder="Optional"
                    aria-invalid={!!fieldErrors.salaryMax}
                  />

                  {fieldErrors.salaryMax && (
                    <p className="mt-1 text-sm text-red-600">{fieldErrors.salaryMax}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-2 block font-medium">Required Skills</label>

                <input
                  value={form.skills.join(', ')}
                  onChange={(e) => {
                    setForm((prev) => ({
                      ...prev,
                      skills: e.target.value.split(','),
                    }));

                    setFieldErrors((prev) => ({
                      ...prev,
                      skills: undefined,
                    }));
                  }}
                  className={inputClass(!!fieldErrors.skills)}
                  placeholder="React, TypeScript, Node.js"
                  aria-invalid={!!fieldErrors.skills}
                />

                {fieldErrors.skills && (
                  <p className="mt-1 text-sm text-red-600">{fieldErrors.skills}</p>
                )}
              </div>

              <div>
                <label className="mb-2 block font-medium">Number of Openings</label>

                <input
                  type="number"
                  min="1"
                  name="openings"
                  value={form.openings}
                  onChange={handleChange}
                  className={inputClass(!!fieldErrors.openings)}
                  aria-invalid={!!fieldErrors.openings}
                />

                {fieldErrors.openings && (
                  <p className="mt-1 text-sm text-red-600">{fieldErrors.openings}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? 'Creating Job...' : 'Create Job'}
              </button>
            </form>
          </div>
        </div>
      </div>

      {errorModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={closeErrorModal}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="approval-modal-title"
            aria-describedby="approval-modal-description"
            className="relative w-full max-w-md rounded-2xl bg-white p-7 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeErrorModal}
              aria-label="Close popup"
              className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={20} />
            </button>

            <div
              className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${
                errorModal.type === 'PENDING'
                  ? 'bg-amber-100 text-amber-600'
                  : errorModal.type === 'REJECTED'
                    ? 'bg-red-100 text-red-600'
                    : 'bg-blue-100 text-blue-600'
              }`}
            >
              {errorModal.type === 'PROFILE_REQUIRED' ? (
                <UserPlus size={32} />
              ) : errorModal.type === 'PENDING' ? (
                <Clock size={32} />
              ) : errorModal.type === 'REJECTED' ? (
                <ShieldX size={32} />
              ) : (
                <ShieldAlert size={32} />
              )}
            </div>

            <h2
              id="approval-modal-title"
              className="mt-5 text-center text-xl font-bold text-slate-900"
            >
              {errorModal.title}
            </h2>

            <p
              id="approval-modal-description"
              className="mt-3 text-center text-sm leading-6 text-slate-600"
            >
              {errorModal.message}
            </p>

            <div className="mt-5 rounded-xl bg-slate-50 p-3 text-center text-sm text-slate-600">
              {errorModal.type === 'PROFILE_REQUIRED'
                ? 'Create your recruiter profile, submit it for verification, and wait for admin approval.'
                : errorModal.type === 'PENDING'
                  ? 'Please wait until the administrator reviews your profile.'
                  : errorModal.type === 'REJECTED'
                    ? 'Contact the admin team to discuss your restriction and request a review.'
                    : 'Please try again or contact support if the problem continues.'}
            </div>

            {errorModal.type === 'PROFILE_REQUIRED' ? (
              <button
                type="button"
                onClick={() => navigate('/recruiter/profile')}
                className="mt-6 w-full rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700"
              >
                Create Recruiter Profile
              </button>
            ) : (
              <button
                type="button"
                onClick={closeErrorModal}
                className="mt-6 w-full rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700"
              >
                Okay, Got it
              </button>
            )}
          </div>
        </div>
      )}
    </RecruiterLayout>
  );
};

export default CreateJob;
