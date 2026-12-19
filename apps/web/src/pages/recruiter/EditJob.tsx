import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, Save, Briefcase } from 'lucide-react';

import {
  getJobById,
  updateJob,
  type CreateJobPayload,
  type EmploymentType,
  type WorkMode,
} from '../../services/jobService';

import RecruiterLayout from '../../layouts/RecruiterLayout';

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

const EditJob = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [form, setForm] = useState<CreateJobPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    let cancelled = false;

    const fetchJob = async () => {
      if (!id) {
        setError('Invalid job ID.');
        setLoading(false);
        return;
      }

      try {
        const job = await getJobById(id);

        if (!cancelled) {
          setForm({
            title: job.title,
            description: job.description,
            location: job.location,
            employmentType: job.employmentType,
            workMode: job.workMode,
            experienceMin: job.experienceMin,
            experienceMax: job.experienceMax,
            salaryMin: job.salaryMin,
            salaryMax: job.salaryMax,
            skills: job.skills,
            openings: job.openings,
          });
        }
      } catch (err) {
        console.error('Failed to fetch job:', err);

        if (!cancelled) {
          setError('Unable to load job details.');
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

  const inputClass = (hasError?: boolean) =>
    `w-full rounded-lg border px-4 py-3 outline-none transition ${
      hasError
        ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-100'
        : 'border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100'
    }`;

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;

    setForm((previous) => {
      if (!previous) return previous;

      const numericFields = [
        'experienceMin',
        'experienceMax',
        'salaryMin',
        'salaryMax',
        'openings',
      ];

      return {
        ...previous,
        [name]: numericFields.includes(name) ? (value === '' ? undefined : Number(value)) : value,
      };
    });

    setFieldErrors((previous) => {
      const updated = { ...previous };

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

  const validateForm = (currentForm: CreateJobPayload): boolean => {
    const newErrors: FieldErrors = {};

    if (!currentForm.title.trim()) {
      newErrors.title = 'Job title is required.';
    }

    if (!currentForm.description.trim()) {
      newErrors.description = 'Job description is required.';
    }

    if (!currentForm.location.trim()) {
      newErrors.location = 'Location is required.';
    }

    if (!Number.isFinite(currentForm.experienceMin) || currentForm.experienceMin < 0) {
      newErrors.experienceMin = 'Enter a valid minimum experience.';
    }

    if (!Number.isFinite(currentForm.experienceMax) || currentForm.experienceMax < 0) {
      newErrors.experienceMax = 'Enter a valid maximum experience.';
    }

    if (currentForm.experienceMin > currentForm.experienceMax) {
      newErrors.experienceMin = 'Minimum experience cannot exceed maximum experience.';
      newErrors.experienceMax = 'Maximum experience must be greater than minimum experience.';
    }

    if (
      currentForm.salaryMin !== undefined &&
      (!Number.isFinite(currentForm.salaryMin) || currentForm.salaryMin < 0)
    ) {
      newErrors.salaryMin = 'Enter a valid minimum salary.';
    }

    if (
      currentForm.salaryMax !== undefined &&
      (!Number.isFinite(currentForm.salaryMax) || currentForm.salaryMax < 0)
    ) {
      newErrors.salaryMax = 'Enter a valid maximum salary.';
    }

    if (
      currentForm.salaryMin !== undefined &&
      currentForm.salaryMax !== undefined &&
      currentForm.salaryMin > currentForm.salaryMax
    ) {
      newErrors.salaryMin = 'Minimum salary cannot exceed maximum salary.';
      newErrors.salaryMax = 'Maximum salary must be greater than minimum salary.';
    }

    if (!currentForm.skills.some((skill) => skill.trim())) {
      newErrors.skills = 'Please enter at least one required skill.';
    }

    if (!Number.isInteger(currentForm.openings) || currentForm.openings < 1) {
      newErrors.openings = 'At least one opening is required.';
    }

    setFieldErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!id || !form) return;

    setError('');

    if (!validateForm(form)) {
      return;
    }

    try {
      setSaving(true);

      await updateJob(id, {
        ...form,
        skills: form.skills.map((skill) => skill.trim()).filter(Boolean),
      });

      navigate('/recruiter/jobs');
    } catch (err) {
      console.error('Failed to update job:', err);
      setError('Unable to update job. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <RecruiterLayout>
        <div className="flex min-h-screen items-center justify-center bg-gray-50">
          <p className="text-gray-500">Loading job details...</p>
        </div>
      </RecruiterLayout>
    );
  }

  if (!form) {
    return (
      <RecruiterLayout>
        <div className="min-h-screen bg-gray-50 p-8">
          <div className="mx-auto max-w-3xl rounded-xl bg-white p-8 text-center shadow">
            <p className="text-red-600">{error || 'Job not found.'}</p>

            <Link to="/recruiter/jobs" className="mt-5 inline-block text-blue-600 hover:underline">
              Back to My Jobs
            </Link>
          </div>
        </div>
      </RecruiterLayout>
    );
  }

  return (
    <RecruiterLayout>
      <div className="min-h-screen bg-gray-50 px-4 py-8 md:px-8">
        <div className="mx-auto max-w-4xl">
          <Link
            to="/recruiter/jobs"
            className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-blue-600"
          >
            <ArrowLeft size={18} />
            Back to My Jobs
          </Link>

          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-100 bg-white p-6 md:p-8">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-blue-50 p-3">
                  <Briefcase className="text-blue-600" size={25} />
                </div>

                <div>
                  <h1 className="text-2xl font-bold text-gray-900">Edit Job</h1>

                  <p className="mt-1 text-sm text-gray-500">Update your job opportunity details.</p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-6 p-6 md:p-8">
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">Job Title</label>

                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  className={inputClass(!!fieldErrors.title)}
                  aria-invalid={!!fieldErrors.title}
                  placeholder="e.g. Frontend Developer"
                />

                {fieldErrors.title && (
                  <p className="mt-1 text-sm text-red-600">{fieldErrors.title}</p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Job Description
                </label>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows={6}
                  className={inputClass(!!fieldErrors.description)}
                  aria-invalid={!!fieldErrors.description}
                  placeholder="Describe the job responsibilities and requirements..."
                />

                {fieldErrors.description && (
                  <p className="mt-1 text-sm text-red-600">{fieldErrors.description}</p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">Location</label>

                <input
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  className={inputClass(!!fieldErrors.location)}
                  aria-invalid={!!fieldErrors.location}
                  placeholder="e.g. Kochi, Kerala"
                />

                {fieldErrors.location && (
                  <p className="mt-1 text-sm text-red-600">{fieldErrors.location}</p>
                )}
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Employment Type
                  </label>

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
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Work Mode
                  </label>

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
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Minimum Experience (Years)
                  </label>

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
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Maximum Experience (Years)
                  </label>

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
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Minimum Annual Salary
                  </label>

                  <input
                    type="number"
                    min="0"
                    name="salaryMin"
                    value={form.salaryMin ?? ''}
                    onChange={handleChange}
                    className={inputClass(!!fieldErrors.salaryMin)}
                    aria-invalid={!!fieldErrors.salaryMin}
                    placeholder="Optional"
                  />

                  {fieldErrors.salaryMin && (
                    <p className="mt-1 text-sm text-red-600">{fieldErrors.salaryMin}</p>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Maximum Annual Salary
                  </label>

                  <input
                    type="number"
                    min="0"
                    name="salaryMax"
                    value={form.salaryMax ?? ''}
                    onChange={handleChange}
                    className={inputClass(!!fieldErrors.salaryMax)}
                    aria-invalid={!!fieldErrors.salaryMax}
                    placeholder="Optional"
                  />

                  {fieldErrors.salaryMax && (
                    <p className="mt-1 text-sm text-red-600">{fieldErrors.salaryMax}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Required Skills
                </label>

                <input
                  value={form.skills.join(', ')}
                  onChange={(e) => {
                    setForm((previous) =>
                      previous
                        ? {
                            ...previous,
                            skills: e.target.value.split(','),
                          }
                        : previous
                    );

                    setFieldErrors((previous) => ({
                      ...previous,
                      skills: undefined,
                    }));
                  }}
                  className={inputClass(!!fieldErrors.skills)}
                  aria-invalid={!!fieldErrors.skills}
                  placeholder="React, TypeScript, Node.js"
                />

                {fieldErrors.skills && (
                  <p className="mt-1 text-sm text-red-600">{fieldErrors.skills}</p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Number of Openings
                </label>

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

              <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-6 sm:flex-row sm:justify-end">
                <Link
                  to="/recruiter/jobs"
                  className="rounded-lg border border-gray-300 px-6 py-3 text-center text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </Link>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Save size={18} />
                  {saving ? 'Saving Changes...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </RecruiterLayout>
  );
};

export default EditJob;
