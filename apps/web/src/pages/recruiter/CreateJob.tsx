import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Briefcase } from 'lucide-react';
import {
  createJob,
  type CreateJobPayload,
  type EmploymentType,
  type WorkMode,
} from '../../services/jobService';

const CreateJob = () => {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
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

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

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
    } catch (err) {
      console.error('Failed to create job:', err);
      setError('Unable to create job. Please check the details and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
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
  );
};

export default CreateJob;
