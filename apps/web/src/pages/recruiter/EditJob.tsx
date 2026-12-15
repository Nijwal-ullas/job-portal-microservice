import { useEffect, useState } from 'react';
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

const EditJob = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [form, setForm] = useState<CreateJobPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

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

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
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
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!id || !form) return;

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

    try {
      setSaving(true);
      setError('');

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
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-gray-500">Loading job details...</p>
      </div>
    );
  }

  if (!form) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="mx-auto max-w-3xl rounded-xl bg-white p-8 text-center shadow">
          <p className="text-red-600">{error || 'Job not found.'}</p>
          <Link to="/recruiter/jobs" className="mt-5 inline-block text-blue-600 hover:underline">
            Back to My Jobs
          </Link>
        </div>
      </div>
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

            <form onSubmit={handleSubmit} className="space-y-6 p-6 md:p-8">
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">Job Title</label>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Job Description
                </label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  required
                  rows={6}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">Location</label>
                <input
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500"
                />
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
                    className="w-full rounded-lg border border-gray-300 px-4 py-3"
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
                    className="w-full rounded-lg border border-gray-300 px-4 py-3"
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
                    required
                    className="w-full rounded-lg border border-gray-300 px-4 py-3"
                  />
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
                    required
                    className="w-full rounded-lg border border-gray-300 px-4 py-3"
                  />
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
                    className="w-full rounded-lg border border-gray-300 px-4 py-3"
                  />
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
                    className="w-full rounded-lg border border-gray-300 px-4 py-3"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Required Skills
                </label>
                <input
                  value={form.skills.join(', ')}
                  onChange={(e) =>
                    setForm((previous) =>
                      previous
                        ? {
                            ...previous,
                            skills: e.target.value.split(','),
                          }
                        : previous
                    )
                  }
                  className="w-full rounded-lg border border-gray-300 px-4 py-3"
                  placeholder="React, TypeScript, Node.js"
                />
                <p className="mt-1 text-xs text-gray-500">Separate skills using commas.</p>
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
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-3"
                />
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
