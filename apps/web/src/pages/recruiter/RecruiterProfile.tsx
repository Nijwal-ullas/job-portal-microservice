import { useEffect, useState } from 'react';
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
} from 'lucide-react';

import RecruiterLayout from '../../layouts/RecruiterLayout';

import {
  getMyRecruiterProfile,
  createRecruiterProfile,
  updateRecruiterProfile,
} from '../../services/profileService';

import type {
  RecruiterProfile as RecruiterProfileType,
  RecruiterProfilePayload,
} from '../../services/profileService';

const initialForm: RecruiterProfilePayload = {
  companyName: '',
  recruiterName: '',
  companyEmail: '',
  phone: '',
  website: '',
  industry: '',
  description: '',
  location: '',
};

function RecruiterProfile() {
  const [profile, setProfile] = useState<RecruiterProfileType | null>(null);
  const [form, setForm] = useState<RecruiterProfilePayload>(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await getMyRecruiterProfile();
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
        });
      } catch {
        setProfile(null);
        setEditing(true);
      } finally {
        setLoading(false);
      }
    };

    void fetchProfile();
  }, []);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const payload: RecruiterProfilePayload = {
        ...form,
        website: form.website?.trim() || undefined,
      };

      const updatedProfile = profile
        ? await updateRecruiterProfile(payload)
        : await createRecruiterProfile(payload);

      setProfile(updatedProfile);
      setEditing(false);
      setSuccess(
        profile
          ? 'Recruiter profile updated successfully.'
          : 'Recruiter profile created successfully.'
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

  const statusConfig = {
    PENDING: {
      label: 'Pending Approval',
      icon: Clock,
      className: 'bg-amber-50 text-amber-700 border-amber-200',
      description: 'Your profile is waiting for admin approval.',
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

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50 disabled:text-slate-500';

  const labelClass = 'mb-2 block text-sm font-semibold text-slate-700';

  const renderInput = (
    label: string,
    name: keyof RecruiterProfilePayload,
    icon: React.ElementType,
    placeholder: string,
    required = true
  ) => {
    const Icon = icon;

    return (
      <div>
        <label htmlFor={name} className={labelClass}>
          {label}
        </label>
        <div className="relative">
          <Icon size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            id={name}
            name={name}
            value={form[name] || ''}
            onChange={handleChange}
            placeholder={placeholder}
            required={required}
            disabled={!editing}
            className={`${inputClass} pl-11`}
          />
        </div>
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

  const status = profile ? statusConfig[profile.approvalStatus] : null;
  const StatusIcon = status?.icon;

  return (
    <RecruiterLayout>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Recruiter Profile</h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage your company and recruiter information.
            </p>
          </div>

          {profile && !editing && (
            <button
              type="button"
              onClick={() => {
                setEditing(true);
                setSuccess('');
                setError('');
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              <Pencil size={17} />
              Edit Profile
            </button>
          )}
        </div>

        {status && StatusIcon && (
          <div className={`flex items-start gap-3 rounded-2xl border p-4 ${status.className}`}>
            <StatusIcon size={22} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-bold">{status.label}</p>
              <p className="mt-1 text-sm">{status.description}</p>
            </div>
          </div>
        )}

        {!profile && (
          <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
            <h2 className="font-bold text-blue-900">Complete your recruiter profile</h2>
            <p className="mt-1 text-sm text-blue-700">
              Add your company details to establish your recruiter identity. Your profile will be
              submitted for admin approval.
            </p>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            {success}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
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
            </div>

            <div className="mt-5">
              <label htmlFor="description" className={labelClass}>
                Company Description
              </label>
              <div className="relative">
                <FileText size={18} className="absolute left-4 top-4 text-slate-400" />
                <textarea
                  id="description"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  disabled={!editing}
                  required
                  rows={5}
                  placeholder="Describe your company, its mission and what it does..."
                  className={`${inputClass} resize-y pl-11`}
                />
              </div>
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
                    });
                    setEditing(false);
                    setError('');
                    setSuccess('');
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
      </div>
    </RecruiterLayout>
  );
}

export default RecruiterProfile;
