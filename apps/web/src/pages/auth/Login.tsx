import { useNavigate, useLocation, Link } from 'react-router-dom';
import axios from 'axios';
import api from '../../services/api';
import { useState, type FormEvent } from 'react';
import { useAuth } from '../../hooks/useAuth';

import {
  BriefcaseBusiness,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';

type FieldErrors = {
  email?: string;
  password?: string;
};

function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  const { login } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const successMessage = location.state?.successMessage;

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

  const validateForm = (email: string, password: string) => {
    const newErrors: FieldErrors = {};

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email) {
      newErrors.email = 'Email address is required';
    } else if (!emailRegex.test(email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!password) {
      newErrors.password = 'Password is required';
    }

    return newErrors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError('');

    const formData = new FormData(event.currentTarget);

    const email = (formData.get('email') as string).trim().toLowerCase();
    const password = formData.get('password') as string;

    const validationErrors = validateForm(email, password);

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    try {
      setLoading(true);

      const response = await api.post('/auth/login', {
        email,
        password,
      });

      const { accessToken, user } = response.data.data;

      login(accessToken, user, rememberMe);

      let defaultRoute = '';

      switch (user.role) {
        case 'WORKER':
          defaultRoute = '/worker/dashboard';
          break;

        case 'RECRUITER':
          defaultRoute = '/recruiter/dashboard';
          break;

        case 'ADMIN':
          defaultRoute = '/admin/dashboard';
          break;

        default:
          setError('Invalid user role');
          return;
      }

      const requestedPath = (location.state as { from?: { pathname?: string } } | null)?.from
        ?.pathname;

      const rolePrefix = `/${user.role.toLowerCase()}/`;

      const destination = requestedPath?.startsWith(rolePrefix) ? requestedPath : defaultRoute;

      navigate(destination, { replace: true });
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        setError(
          error.response?.data?.message ||
            (error.response ? `Server error (${error.response.status})` : 'Cannot reach the server')
        );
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
            <Sparkles size={25} />
          </div>

          <h2 className="text-4xl font-extrabold leading-tight">
            Your next opportunity
            <span className="block text-blue-400">starts here.</span>
          </h2>

          <p className="mt-6 text-sm leading-7 text-slate-300">
            Connect with opportunities, discover qualified talent and experience smarter recruitment
            powered by AI.
          </p>

          <div className="mt-10 space-y-5">
            {[
              'Discover opportunities that match your skills',
              'Experience intelligent AI-powered recruitment',
              'Manage your career journey in one place',
            ].map((item) => (
              <div key={item} className="flex items-center gap-3">
                <ShieldCheck size={18} className="text-emerald-400" />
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
          <a href="/" className="mb-10 flex items-center gap-2 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
              <BriefcaseBusiness size={19} />
            </div>
            <span className="font-extrabold text-slate-900">
              SkillConnect <span className="text-blue-600">AI</span>
            </span>
          </a>

          <div className="mb-8">
            <p className="mb-3 text-xs font-bold uppercase tracking-widest text-blue-600">
              Welcome Back
            </p>

            <h2 className="text-3xl font-extrabold text-slate-900">Sign in to your account</h2>

            <p className="mt-3 text-sm text-slate-500">
              Enter your credentials to continue to SkillConnect AI.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {successMessage && (
              <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                {successMessage}
              </div>
            )}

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
                  className="w-full bg-transparent py-3.5 text-sm outline-none"
                  onChange={() => clearFieldError('email')}
                />
              </div>

              {errors.email && (
                <p className="mt-1.5 text-xs font-medium text-red-600">{errors.email}</p>
              )}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-sm font-semibold text-slate-700">Password</label>

                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  Forgot password?
                </Link>
              </div>

              <div className={wrapperClass('password')}>
                <LockKeyhole
                  size={18}
                  className={errors.password ? 'text-red-500' : 'text-slate-400'}
                />

                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  required
                  placeholder="Enter your password"
                  className="w-full bg-transparent py-3.5 text-sm outline-none"
                  onChange={() => clearFieldError('password')}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-slate-400 hover:text-slate-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {errors.password && (
                <p className="mt-1.5 text-xs font-medium text-red-600">{errors.password}</p>
              )}
            </div>

            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
                className="h-4 w-4 accent-blue-600"
              />
              <span className="text-sm text-slate-600">Remember me</span>
            </label>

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
              {loading ? 'Signing in...' : 'Sign In'}
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>

          <div className="my-7 flex items-center gap-4">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-xs text-slate-400">New to SkillConnect?</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <Link
            to="/register"
            className="block w-full rounded-xl border border-slate-200 bg-white py-3.5 text-center text-sm font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50"
          >
            Create an Account
          </Link>

          <p className="mt-8 text-center text-xs text-slate-400">
            Protected by SkillConnect AI security.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
