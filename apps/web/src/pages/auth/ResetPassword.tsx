import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';

import { BriefcaseBusiness, LockKeyhole, Eye, EyeOff, ArrowRight, ShieldCheck } from 'lucide-react';

import api from '../../services/api';

type FieldErrors = {
  password?: string;
  confirmPassword?: string;
};

function ResetPassword() {
  const location = useLocation();
  const navigate = useNavigate();

  const email = location.state?.email as string | undefined;
  const resetToken = location.state?.resetToken as string | undefined;

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});

  const validateForm = () => {
    const newErrors: FieldErrors = {};

    if (!password) {
      newErrors.password = 'New password is required';
    } else if (password.length < 8) {
      newErrors.password = 'Password must contain at least 8 characters';
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your new password';
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    return newErrors;
  };

  const clearFieldError = (field: keyof FieldErrors) => {
    setErrors((previous) => ({
      ...previous,
      [field]: undefined,
    }));

    setError('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError('');

    if (!email || !resetToken) {
      setError('Your password reset session is invalid. Please start again.');
      return;
    }

    const validationErrors = validateForm();

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    try {
      setLoading(true);

      const response = await api.post('/auth/reset-password', {
        email,
        resetToken,
        newPassword: password,
      });

      navigate('/login', {
        replace: true,
        state: {
          successMessage: response.data.message || 'Password reset successfully. Please log in.',
        },
      });
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        setError(error.response?.data?.message || 'Unable to reset password.');
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (!email || !resetToken) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f9fc] px-5">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xl">
          <h1 className="text-xl font-extrabold text-slate-900">Reset session expired</h1>

          <p className="mt-3 text-sm text-slate-500">Please request a new password reset code.</p>

          <Link
            to="/forgot-password"
            className="mt-6 inline-flex rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700"
          >
            Request a new code
          </Link>
        </div>
      </div>
    );
  }

  const inputWrapperClass = (field: keyof FieldErrors) =>
    `flex items-center gap-3 rounded-xl border bg-white px-4 transition ${
      errors[field]
        ? 'border-red-500 ring-2 ring-red-100'
        : 'border-slate-200 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100'
    }`;

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f7f9fc] px-5 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-10 flex items-center justify-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
            <BriefcaseBusiness size={22} />
          </div>

          <span className="text-xl font-extrabold text-slate-900">
            SkillConnect <span className="text-blue-600">AI</span>
          </span>
        </Link>

        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/50 sm:p-9">
          <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <LockKeyhole size={27} />
          </div>

          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-blue-600">
            Secure your account
          </p>

          <h1 className="text-2xl font-extrabold text-slate-900">Create a new password</h1>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            Choose a strong password for your SkillConnect AI account.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                New password
              </label>

              <div className={inputWrapperClass('password')}>
                <LockKeyhole
                  size={18}
                  className={errors.password ? 'text-red-500' : 'text-slate-400'}
                />

                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    clearFieldError('password');

                    if (confirmPassword) {
                      setErrors((previous) => ({
                        ...previous,
                        confirmPassword: undefined,
                      }));
                    }
                  }}
                  placeholder="Enter new password"
                  className="w-full bg-transparent py-3.5 text-sm outline-none"
                  aria-invalid={!!errors.password}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="text-slate-400 hover:text-slate-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {errors.password ? (
                <p className="mt-1.5 text-xs font-medium text-red-600">{errors.password}</p>
              ) : (
                <p className="mt-2 text-xs text-slate-400">Use at least 8 characters.</p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Confirm new password
              </label>

              <div className={inputWrapperClass('confirmPassword')}>
                <LockKeyhole
                  size={18}
                  className={errors.confirmPassword ? 'text-red-500' : 'text-slate-400'}
                />

                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value);
                    clearFieldError('confirmPassword');
                  }}
                  placeholder="Confirm new password"
                  className="w-full bg-transparent py-3.5 text-sm outline-none"
                  aria-invalid={!!errors.confirmPassword}
                />

                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((value) => !value)}
                  className="text-slate-400 hover:text-slate-700"
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {errors.confirmPassword && (
                <p className="mt-1.5 text-xs font-medium text-red-600">{errors.confirmPassword}</p>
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
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Updating password...' : 'Reset password'}
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>
        </div>

        <p className="mt-7 text-center text-xs text-slate-400">
          <ShieldCheck size={13} className="mr-1 inline" />
          Your password is securely protected.
        </p>
      </div>
    </div>
  );
}

export default ResetPassword;
