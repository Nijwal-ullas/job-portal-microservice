import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';

import {
  Save,
  UserRound,
  Pencil,
  X,
  MapPin,
  BriefcaseBusiness,
  GraduationCap,
  Code2,
  FileText,
  Upload,
} from 'lucide-react';

import WorkerLayout from '../../layouts/WorkerLayout';

import {
  getMyWorkerProfile,
  createWorkerProfile,
  updateWorkerProfile,
  type WorkerProfile,
  type WorkerProfilePayload,
} from '../../services/profileService';

import { uploadWorkerResume } from '../../services/resumeService';

type FieldErrors = {
  professionalTitle?: string;
  experience?: string;
  education?: string;
  location?: string;
  bio?: string;
};

const initialForm: WorkerProfilePayload = {
  professionalTitle: '',
  skills: [],
  experience: 0,
  education: '',
  location: '',
  bio: '',
};

const WorkerProfilePage = () => {
  const [profile, setProfile] = useState<WorkerProfile | null>(null);
  const [form, setForm] = useState<WorkerProfilePayload>(initialForm);
  const [skillsInput, setSkillsInput] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);

  const [isNewProfile, setIsNewProfile] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let isActive = true;

    const loadProfile = async () => {
      try {
        const data = await getMyWorkerProfile();

        if (!isActive) return;

        setProfile(data);
        setForm({
          professionalTitle: data.professionalTitle,
          skills: data.skills ?? [],
          experience: data.experience,
          education: data.education,
          location: data.location,
          bio: data.bio,
          resumeUrl: data.resumeUrl,
        });

        setSkillsInput((data.skills ?? []).join(', '));
        setIsNewProfile(false);
      } catch (error) {
        const status = (error as { response?: { status?: number } }).response?.status;

        if (!isActive) return;

        if (status === 404) {
          setIsNewProfile(true);
        } else {
          setError('Unable to load your profile. Please try again.');
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    void loadProfile();

    return () => {
      isActive = false;
    };
  }, []);

  const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: name === 'experience' ? Number(value) : value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: undefined,
    }));

    setError('');
  };

  const handleEdit = () => {
    if (!profile) return;

    setForm({
      professionalTitle: profile.professionalTitle,
      skills: profile.skills ?? [],
      experience: profile.experience,
      education: profile.education,
      location: profile.location,
      bio: profile.bio,
      resumeUrl: profile.resumeUrl,
    });

    setSkillsInput((profile.skills ?? []).join(', '));
    setErrors({});
    setError('');
    setMessage('');
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    if (profile) {
      setForm({
        professionalTitle: profile.professionalTitle,
        skills: profile.skills ?? [],
        experience: profile.experience,
        education: profile.education,
        location: profile.location,
        bio: profile.bio,
        resumeUrl: profile.resumeUrl,
      });

      setSkillsInput((profile.skills ?? []).join(', '));
      setErrors({});
      setError('');
      setMessage('');
      setIsEditing(false);
    }
  };

  const validateForm = (): FieldErrors => {
    const newErrors: FieldErrors = {};

    if (!form.professionalTitle.trim()) {
      newErrors.professionalTitle = 'Professional title is required.';
    } else if (form.professionalTitle.trim().length < 2) {
      newErrors.professionalTitle = 'Professional title must contain at least 2 characters.';
    }

    if (!Number.isFinite(form.experience) || form.experience < 0) {
      newErrors.experience = 'Please enter a valid experience value (0 or more).';
    }

    if (!form.education.trim()) {
      newErrors.education = 'Education is required.';
    }

    if (!form.location.trim()) {
      newErrors.location = 'Location is required.';
    }

    if (!form.bio.trim()) {
      newErrors.bio = 'About Me information is required.';
    } else if (form.bio.trim().length < 20) {
      newErrors.bio = 'Please enter at least 20 characters about yourself.';
    }

    return newErrors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError('');
    setMessage('');

    const validationErrors = validateForm();

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const skills = skillsInput
      .split(',')
      .map((skill) => skill.trim())
      .filter(Boolean);

    const payload: WorkerProfilePayload = {
      ...form,
      professionalTitle: form.professionalTitle.trim(),
      education: form.education.trim(),
      location: form.location.trim(),
      bio: form.bio.trim(),
      skills,
    };

    try {
      setSaving(true);

      if (isNewProfile) {
        const createdProfile = await createWorkerProfile(payload);

        setProfile(createdProfile);
        setForm({
          ...payload,
          resumeUrl: createdProfile.resumeUrl,
        });
        setIsNewProfile(false);
        setIsEditing(false);
        setMessage('Your profile has been created successfully.');
      } else {
        const updatedProfile = await updateWorkerProfile(payload);

        setProfile(updatedProfile);
        setForm({
          ...payload,
          resumeUrl: updatedProfile.resumeUrl,
        });
        setIsEditing(false);
        setMessage('Your profile has been updated successfully.');
      }

      setErrors({});
    } catch (error) {
      console.error('Failed to save worker profile:', error);

      setError('Unable to save your profile. Please check your details and try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleResumeUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError('');
    setMessage('');

    const isPdf = file.type === 'application/pdf' && file.name.toLowerCase().endsWith('.pdf');

    if (!isPdf) {
      setError('Only PDF files are allowed.');
      event.target.value = '';
      return;
    }

    const maxSize = 5 * 1024 * 1024;

    if (file.size > maxSize) {
      setError('Resume file must be smaller than 5 MB.');
      event.target.value = '';
      return;
    }

    if (!profile) {
      setError('Please create your worker profile first.');
      event.target.value = '';
      return;
    }

    try {
      setUploadingResume(true);

      const updatedProfile = await uploadWorkerResume(file);

      setProfile(updatedProfile);

      setForm((previous) => ({
        ...previous,
        resumeUrl: updatedProfile.resumeUrl,
      }));

      setMessage('Your resume has been uploaded successfully.');
    } catch (error) {
      console.error('Resume upload failed:', error);

      const responseMessage = (
        error as {
          response?: {
            data?: {
              message?: string;
            };
          };
        }
      ).response?.data?.message;

      setError(responseMessage || 'Unable to upload your resume. Please try again.');
    } finally {
      setUploadingResume(false);
      event.target.value = '';
    }
  };

  const inputClass = (field: keyof FieldErrors) =>
    `w-full rounded-lg border px-4 py-3 text-sm outline-none transition ${
      errors[field]
        ? 'border-red-500 ring-2 ring-red-100'
        : 'border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100'
    }`;

  if (loading) {
    return (
      <WorkerLayout showSidebar>
        <div className="rounded-xl border bg-white p-10 text-center text-slate-500">
          Loading your profile...
        </div>
      </WorkerLayout>
    );
  }

  const showForm = !profile || isEditing;

  return (
    <WorkerLayout showSidebar>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Profile</h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage your professional information and experience.
          </p>
        </div>

        {message && (
          <div className="rounded-lg bg-green-50 p-4 text-sm text-green-700">{message}</div>
        )}

        {error && <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</div>}

        {!showForm && profile && (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                    <UserRound size={32} />
                  </div>

                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      {profile.professionalTitle}
                    </h2>

                    <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
                      <MapPin size={15} />
                      {profile.location}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleEdit}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  <Pencil size={16} />
                  Edit Profile
                </button>
              </div>

              <div className="mt-6 grid gap-4 border-t border-slate-100 pt-6 sm:grid-cols-2">
                <div className="flex items-start gap-3">
                  <BriefcaseBusiness size={20} className="mt-1 text-blue-600" />

                  <div>
                    <p className="text-xs text-slate-500">Experience</p>
                    <p className="mt-1 font-medium text-slate-800">{profile.experience} years</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <GraduationCap size={21} className="mt-1 text-blue-600" />

                  <div>
                    <p className="text-xs text-slate-500">Education</p>
                    <p className="mt-1 font-medium text-slate-800">{profile.education}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="flex items-center gap-2 font-semibold text-slate-900">
                <Code2 size={19} className="text-blue-600" />
                Skills
              </h3>

              <div className="mt-4 flex flex-wrap gap-2">
                {(profile.skills ?? []).length > 0 ? (
                  (profile.skills ?? []).map((skill, index) => (
                    <span
                      key={`${skill}-${index}`}
                      className="rounded-full bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-700"
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <p className="text-sm text-slate-500">No skills added yet.</p>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="font-semibold text-slate-900">About Me</h3>

              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                {profile.bio}
              </p>
            </div>
          </div>
        )}

        {showForm && (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-5">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-blue-50 p-3 text-blue-600">
                  <UserRound size={24} />
                </div>

                <div>
                  <h2 className="font-semibold text-slate-900">
                    {isNewProfile ? 'Create Your Profile' : 'Edit Your Profile'}
                  </h2>

                  <p className="text-sm text-slate-500">
                    Add information recruiters can use to understand your experience.
                  </p>
                </div>
              </div>

              {!isNewProfile && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                  aria-label="Cancel editing"
                >
                  <X size={20} />
                </button>
              )}
            </div>

            {/* Professional Title */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Professional Title *
              </label>

              <input
                name="professionalTitle"
                value={form.professionalTitle}
                onChange={handleChange}
                placeholder="Example: Full Stack Developer"
                className={inputClass('professionalTitle')}
              />

              {errors.professionalTitle && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {errors.professionalTitle}
                </p>
              )}
            </div>

            {/* Skills */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Skills</label>

              <input
                value={skillsInput}
                onChange={(event) => {
                  setSkillsInput(event.target.value);
                }}
                placeholder="JavaScript, React, Node.js, MongoDB"
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <p className="mt-1 text-xs text-slate-400">Separate each skill with a comma.</p>
            </div>

            {/* Experience and Location */}
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Experience (years) *
                </label>

                <input
                  type="number"
                  name="experience"
                  min="0"
                  step="0.5"
                  value={form.experience}
                  onChange={handleChange}
                  className={inputClass('experience')}
                />

                {errors.experience && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">{errors.experience}</p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Location *</label>

                <input
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  placeholder="Example: Kannur, Kerala"
                  className={inputClass('location')}
                />

                {errors.location && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">{errors.location}</p>
                )}
              </div>
            </div>

            {/* Education */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Education *</label>

              <input
                name="education"
                value={form.education}
                onChange={handleChange}
                placeholder="Example: Diploma in Engineering"
                className={inputClass('education')}
              />

              {errors.education && (
                <p className="mt-1.5 text-xs font-medium text-red-600">{errors.education}</p>
              )}
            </div>

            {/* About Me */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">About Me *</label>

              <textarea
                name="bio"
                value={form.bio}
                onChange={handleChange}
                rows={5}
                placeholder="Tell recruiters about your background, skills and career goals..."
                className={`${inputClass('bio')} resize-y`}
              />

              {errors.bio && (
                <p className="mt-1.5 text-xs font-medium text-red-600">{errors.bio}</p>
              )}
            </div>

            {/* Form Actions */}
            <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
              {!isNewProfile && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={saving}
                  className="rounded-lg border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
              )}

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? (
                  'Saving...'
                ) : (
                  <>
                    <Save size={17} />
                    {isNewProfile ? 'Create Profile' : 'Save Changes'}
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Resume Section */}
        {profile && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-blue-50 p-3 text-blue-600">
                <FileText size={24} />
              </div>

              <div>
                <h3 className="font-semibold text-slate-900">Resume</h3>

                <p className="text-sm text-slate-500">
                  Upload your resume so recruiters can review your experience.
                </p>
              </div>
            </div>

            {profile.resumeUrl ? (
              <div className="mt-5 rounded-lg border border-green-100 bg-green-50 p-4">
                <p className="text-sm font-medium text-green-800">Your resume is uploaded.</p>

                <a
                  href={profile.resumeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:underline"
                >
                  <FileText size={16} />
                  View Resume
                </a>
              </div>
            ) : (
              <p className="mt-5 text-sm text-slate-500">You haven't uploaded a resume yet.</p>
            )}

            <div className="mt-5">
              <label className="mb-2 block text-sm font-medium text-slate-700">
                {profile.resumeUrl ? 'Replace Resume' : 'Choose Resume'}
              </label>

              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleResumeUpload}
                disabled={uploadingResume}
                className="block w-full cursor-pointer rounded-lg border border-slate-200 text-sm text-slate-600 file:mr-4 file:cursor-pointer file:border-0 file:bg-blue-50 file:px-4 file:py-3 file:font-semibold file:text-blue-700 hover:file:bg-blue-100 disabled:cursor-not-allowed"
              />

              <p className="mt-2 text-xs text-slate-400">PDF only. Maximum file size: 5 MB.</p>
            </div>

            {uploadingResume && (
              <p className="mt-4 flex items-center gap-2 text-sm font-medium text-blue-600">
                <Upload size={16} className="animate-bounce" />
                Uploading your resume...
              </p>
            )}
          </div>
        )}
      </div>
    </WorkerLayout>
  );
};

export default WorkerProfilePage;
