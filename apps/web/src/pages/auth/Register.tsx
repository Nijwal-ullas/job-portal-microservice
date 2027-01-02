import { useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import axios from 'axios';
import { useState, type FormEvent } from 'react';

import {
  BriefcaseBusiness,
  UserRound,
  Building2,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';

type UserRole = 'WORKER' | 'RECRUITER';

type FieldErrors = {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  terms?: string;
};

function Register() {
  const [role, setRole] = useState<UserRole>('WORKER');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const inputClass = (field: keyof FieldErrors) =>
    `w-full bg-transparent py-3 text-sm outline-none ${errors[field] ? 'text-red-600' : ''}`;

  const wrapperClass = (field: keyof FieldErrors) =>
    `flex items-center gap-3 rounded-xl border bg-white px-4 transition ${
      errors[field]
        ? 'border-red-500 ring-2 ring-red-100'
        : 'border-slate-200 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100'
    }`;

  const clearFieldError = (field: keyof FieldErrors) => {
    setErrors((previous) => ({
      ...previous,
      [field]: undefined,
    }));
    setError('');
  };

  const validateForm = (
    name: string,
    email: string,
    password: string,
    confirmPassword: string,
    termsAccepted: boolean
  ) => {
    const newErrors: FieldErrors = {};

    if (!name) {
      newErrors.name = 'Full name is required';
    } else if (name.length < 2) {
      newErrors.name = 'Name must contain at least 2 characters';
    } else if (name.length > 100) {
      newErrors.name = 'Name cannot exceed 100 characters';
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email) {
      newErrors.email = 'Email address is required';
    } else if (!emailRegex.test(email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!password) {
      newErrors.password = 'Password is required';
    } else if (password.length < 8) {
      newErrors.password = 'Password must contain at least 8 characters';
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    if (!termsAccepted) {
      newErrors.terms = 'Please accept the Terms of Service and Privacy Policy';
    }

    return newErrors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError('');

    const formData = new FormData(event.currentTarget);

    const name = (formData.get('name') as string).trim();
    const email = (formData.get('email') as string).trim().toLowerCase();
    const password = formData.get('password') as string;
    const confirmPassword = formData.get('confirmPassword') as string;
    const termsAccepted = formData.get('terms') === 'on';

    const validationErrors = validateForm(name, email, password, confirmPassword, termsAccepted);

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    try {
      setLoading(true);

      await api.post('/auth/register', {
        name,
        email,
        password,
        role,
      });

      navigate('/verify-otp', {
        state: {
          email,
          purpose: 'REGISTRATION',
        },
      });
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        setError(error.response?.data?.message || 'Registration failed. Please try again.');
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#f7f9fc]">
      <div className="relative hidden flex-1 flex-col justify-between overflow-hidden bg-[#0b1228] p-12 text-white lg:flex">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(37,99,235,0.4),_transparent_60%)]" />

        <div className="relative">
          <a href="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600">
              <BriefcaseBusiness size={22} />
            </div>

            <div>
              <h1 className="text-xl font-extrabold">
                SkillConnect <span className="text-blue-400">AI</span>
              </h1>
              <p className="text-[9px] tracking-widest text-slate-400">
                SMART RECRUITMENT PLATFORM
              </p>
            </div>
          </a>
        </div>

        <div className="relative max-w-lg">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
            <BriefcaseBusiness size={25} />
          </div>

          <h2 className="text-4xl font-extrabold leading-tight">
            Build your future
            <span className="block text-blue-400">with SkillConnect AI.</span>
          </h2>

          <p className="mt-6 text-sm leading-7 text-slate-300">
            Join a smarter recruitment ecosystem. Discover opportunities, connect with talented
            people and make your next career move.
          </p>

          <div className="mt-10 space-y-5">
            {[
              'Create your professional profile',
              'Discover opportunities that match your skills',
              'Experience AI-powered recruitment',
            ].map((item) => (
              <div key={item} className="flex items-center gap-3">
                <CheckCircle2 size={18} className="text-emerald-400" />
                <span className="text-sm text-slate-300">{item}</span>
              </div>
            ))}
          </div>

          <Link
            to="/"
            className="mt-10 inline-flex items-center gap-2 rounded-xl border border-blue-400/40 bg-blue-500/10 px-6 py-3 text-sm font-semibold text-white transition hover:border-blue-400 hover:bg-blue-600"
          >
            <ArrowRight size={17} className="rotate-180" />
            Back to Home
          </Link>
        </div>

        <p className="relative text-xs text-slate-500">
          © 2026 SkillConnect AI. All rights reserved.
        </p>
      </div>

      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <a href="/" className="mb-8 flex items-center gap-2 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
              <BriefcaseBusiness size={19} />
            </div>
            <span className="font-extrabold text-slate-900">
              SkillConnect <span className="text-blue-600">AI</span>
            </span>
          </a>

          <div className="mb-7">
            <p className="mb-3 text-xs font-bold uppercase tracking-widest text-blue-600">
              Get Started
            </p>

            <h2 className="text-3xl font-extrabold text-slate-900">Create your account</h2>

            <p className="mt-3 text-sm text-slate-500">
              Join SkillConnect AI and start your journey.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label className="mb-3 block text-sm font-semibold text-slate-700">
                I want to join as
              </label>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('WORKER')}
                  className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                    role === 'WORKER'
                      ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-100'
                      : 'border-slate-200 bg-white hover:border-blue-300'
                  }`}
                >
                  <UserRound
                    size={21}
                    className={role === 'WORKER' ? 'text-blue-600' : 'text-slate-400'}
                  />

                  <div>
                    <p className="text-sm font-bold text-slate-800">Candidate</p>
                    <p className="text-[10px] text-slate-500">Find jobs</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setRole('RECRUITER')}
                  className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                    role === 'RECRUITER'
                      ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-100'
                      : 'border-slate-200 bg-white hover:border-blue-300'
                  }`}
                >
                  <Building2
                    size={21}
                    className={role === 'RECRUITER' ? 'text-blue-600' : 'text-slate-400'}
                  />

                  <div>
                    <p className="text-sm font-bold text-slate-800">Recruiter</p>
                    <p className="text-[10px] text-slate-500">Hire talent</p>
                  </div>
                </button>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">Full Name</label>

              <div className={wrapperClass('name')}>
                <UserRound size={18} className={errors.name ? 'text-red-500' : 'text-slate-400'} />

                <input
                  type="text"
                  name="name"
                  required
                  minLength={2}
                  maxLength={100}
                  placeholder="Enter your full name"
                  className={inputClass('name')}
                  onChange={() => clearFieldError('name')}
                />
              </div>

              {errors.name && (
                <p className="mt-1.5 text-xs font-medium text-red-600">{errors.name}</p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Email Address
              </label>

              <div className={wrapperClass('email')}>
                <Mail size={18} className={errors.email ? 'text-red-500' : 'text-slate-400'} />

                <input
                  type="email"
                  name="email"
                  required
                  placeholder="you@example.com"
                  className={inputClass('email')}
                  onChange={() => clearFieldError('email')}
                />
              </div>

              {errors.email && (
                <p className="mt-1.5 text-xs font-medium text-red-600">{errors.email}</p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">Password</label>

              <div className={wrapperClass('password')}>
                <LockKeyhole
                  size={18}
                  className={errors.password ? 'text-red-500' : 'text-slate-400'}
                />

                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  required
                  minLength={8}
                  placeholder="Create a password"
                  className={inputClass('password')}
                  onChange={() => {
                    clearFieldError('password');
                    setErrors((previous) => ({
                      ...previous,
                      confirmPassword: undefined,
                    }));
                  }}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                  className="text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {errors.password && (
                <p className="mt-1.5 text-xs font-medium text-red-600">{errors.password}</p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Confirm Password
              </label>

              <div className={wrapperClass('confirmPassword')}>
                <LockKeyhole
                  size={18}
                  className={errors.confirmPassword ? 'text-red-500' : 'text-slate-400'}
                />

                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  required
                  minLength={8}
                  placeholder="Confirm your password"
                  className={inputClass('confirmPassword')}
                  onChange={() => clearFieldError('confirmPassword')}
                />

                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label="Toggle confirm password visibility"
                  className="text-slate-400 hover:text-slate-700"
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {errors.confirmPassword && (
                <p className="mt-1.5 text-xs font-medium text-red-600">{errors.confirmPassword}</p>
              )}
            </div>

            <div>
              <label className="flex cursor-pointer items-start gap-2 pt-1">
                <input
                  type="checkbox"
                  name="terms"
                  required
                  className="mt-1 h-4 w-4 accent-blue-600"
                  onChange={() => clearFieldError('terms')}
                />

                <span className="text-xs leading-5 text-slate-500">
                  I agree to the{' '}
                  <Link
                    to="/terms"
                    className="font-medium text-blue-500 transition hover:text-blue-400 hover:underline"
                  >
                    Terms of Service
                  </Link>{' '}
                  &{' '}
                  <Link
                    to="/privacy"
                    className="font-medium text-blue-500 transition hover:text-blue-400 hover:underline"
                  >
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>

              {errors.terms && (
                <p className="mt-1.5 text-xs font-medium text-red-600">{errors.terms}</p>
              )}
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Creating account...' : 'Continue to verification'}
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>

          <div className="my-6 text-center text-sm text-slate-500">
            Already have an account?{' '}
            <a href="/login" className="font-bold text-blue-600 hover:text-blue-700">
              Sign In
            </a>
          </div>

          <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
            <ShieldCheck size={14} />
            Your information is protected.
          </div>
        </div>
      </div>
    </div>
  );
}

export default Register;
