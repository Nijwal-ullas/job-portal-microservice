import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Briefcase, ShieldAlert, ShieldX, Clock, X, UserPlus } from 'lucide-react';

import {
  createJob,
  type CreateJobPayload,
  type EmploymentType,
  type WorkMode,
} from '../../services/jobService';

import RecruiterLayout from '../../layouts/RecruiterLayout';

type ErrorModal = {
  title: string;
  message: string;
  type: 'PROFILE_REQUIRED' | 'PENDING' | 'REJECTED' | 'GENERAL';
};

const CreateJob = () => {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errorModal, setErrorModal] = useState<ErrorModal | null>(null);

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

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]:
        name === 'experienceMin' ||
        name === 'experienceMax' ||
        name === 'salaryMin' ||
        name === 'salaryMax' ||
        name === 'openings'
          ? value === ''
            ? undefined
            : Number(value)
          : value,
    }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError('');
    setErrorModal(null);

    if (form.experienceMin > form.experienceMax) {
      setError('Minimum experience cannot exceed maximum experience.');
      return;
    }

    if (
      form.salaryMin !== undefined &&
      form.salaryMax !== undefined &&
      form.salaryMin > form.salaryMax
    ) {
      setError('Minimum salary cannot exceed maximum salary.');
      return;
    }

    const payload = {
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
      const approvalStatus = apiError.response?.data?.approvalStatus;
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
        approvalStatus === 'PENDING' ||
        (status === 403 && lowerMessage.includes('pending'))
      ) {
        setErrorModal({
          title: 'Admin Approval Required',
          message:
            'Your recruiter profile is currently waiting for admin approval. You must get your profile approved before creating or publishing jobs.',
          type: 'PENDING',
        });
      } else if (
        approvalStatus === 'REJECTED' ||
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

  const closeErrorModal = () => {
    setErrorModal(null);
  };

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

            {error && <p className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="mb-2 block font-medium">Job Title</label>

                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border p-3"
                  placeholder="e.g. Frontend Developer"
                />
              </div>

              <div>
                <label className="mb-2 block font-medium">Job Description</label>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  required
                  rows={5}
                  className="w-full rounded-lg border p-3"
                  placeholder="Describe the job responsibilities and requirements..."
                />
              </div>

              <div>
                <label className="mb-2 block font-medium">Location</label>

                <input
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border p-3"
                  placeholder="e.g. Kochi, Kerala"
                />
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block font-medium">Employment Type</label>

                  <select
                    name="employmentType"
                    value={form.employmentType}
                    onChange={handleChange}
                    className="w-full rounded-lg border p-3"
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
                    className="w-full rounded-lg border p-3"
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
                    required
                    className="w-full rounded-lg border p-3"
                  />
                </div>

                <div>
                  <label className="mb-2 block font-medium">Maximum Experience (Years)</label>

                  <input
                    type="number"
                    min="0"
                    name="experienceMax"
                    value={form.experienceMax}
                    onChange={handleChange}
                    required
                    className="w-full rounded-lg border p-3"
                  />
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
                    className="w-full rounded-lg border p-3"
                    placeholder="Optional"
                  />
                </div>

                <div>
                  <label className="mb-2 block font-medium">Maximum Salary (Annual)</label>

                  <input
                    type="number"
                    min="0"
                    name="salaryMax"
                    value={form.salaryMax ?? ''}
                    onChange={handleChange}
                    className="w-full rounded-lg border p-3"
                    placeholder="Optional"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block font-medium">Required Skills</label>

                <input
                  value={form.skills.join(', ')}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      skills: e.target.value.split(','),
                    }))
                  }
                  className="w-full rounded-lg border p-3"
                  placeholder="React, TypeScript, Node.js"
                />

                <p className="mt-1 text-sm text-gray-500">Separate skills using commas.</p>
              </div>

              <div>
                <label className="mb-2 block font-medium">Number of Openings</label>

                <input
                  type="number"
                  min="1"
                  name="openings"
                  value={form.openings}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border p-3"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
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
