import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

import { BriefcaseBusiness, Mail, ArrowRight, ArrowLeft, ShieldCheck } from 'lucide-react';

import api from '../../services/api';

function ForgotPassword() {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [emailError, setEmailError] = useState('');

  const validateEmail = (value: string): string => {
    const trimmedEmail = value.trim();

    if (!trimmedEmail) {
      return 'Email address is required';
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(trimmedEmail)) {
      return 'Please enter a valid email address';
    }

    return '';
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError('');

    const validationMessage = validateEmail(email);
    setEmailError(validationMessage);

    if (validationMessage) {
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    try {
      setLoading(true);

      await api.post('/auth/forgot-password', {
        email: normalizedEmail,
      });

      navigate('/verify-otp', {
        state: {
          email: normalizedEmail,
          purpose: 'PASSWORD_RESET',
        },
      });
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        setError(error.response?.data?.message || 'Unable to process your request.');
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    setEmailError('');
    setError('');
  };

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
            <Mail size={27} />
          </div>

          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-blue-600">
            Account recovery
          </p>

          <h1 className="text-2xl font-extrabold text-slate-900">Forgot your password?</h1>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            Enter your registered email address. If an account exists, we'll send you a
            password-reset verification code.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Email address
              </label>

              <div
                className={`flex items-center gap-3 rounded-xl border bg-white px-4 transition ${
                  emailError
                    ? 'border-red-500 ring-2 ring-red-100'
                    : 'border-slate-200 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100'
                }`}
              >
                <Mail size={18} className={emailError ? 'text-red-500' : 'text-slate-400'} />

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(event) => handleEmailChange(event.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-transparent py-3.5 text-sm outline-none"
                  aria-invalid={!!emailError}
                />
              </div>

              {emailError && (
                <p className="mt-1.5 text-xs font-medium text-red-600">{emailError}</p>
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
              {loading ? 'Sending...' : 'Send verification code'}
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>

          <div className="mt-7 border-t border-slate-100 pt-5 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-blue-600"
            >
              <ArrowLeft size={15} />
              Back to Login
            </Link>
          </div>
        </div>

        <p className="mt-7 text-center text-xs text-slate-400">
          <ShieldCheck size={13} className="mr-1 inline" />
          Your account security matters to us.
        </p>
      </div>
    </div>
  );
}

export default ForgotPassword;
