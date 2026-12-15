import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { BriefcaseBusiness, ShieldCheck, Mail, ArrowRight, RefreshCw } from 'lucide-react';
import api from '../../services/api';

type OtpPurpose = 'REGISTRATION' | 'PASSWORD_RESET';

function VerifyOtp() {
  const location = useLocation();
  const navigate = useNavigate();

  const email = location.state?.email as string | undefined;
  const purpose = (location.state?.purpose || 'REGISTRATION') as OtpPurpose;

  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [seconds, setSeconds] = useState(60);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!email) {
      navigate('/register', { replace: true });
    }
  }, [email, navigate]);

  useEffect(() => {
    if (seconds <= 0) return;

    const timer = window.setTimeout(() => {
      setSeconds((current) => current - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [seconds]);

  const handleVerify = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setMessage('');

    if (otp.length !== 6) {
      setError('Please enter the complete 6-digit OTP.');
      return;
    }

    try {
      setLoading(true);

      if (purpose === 'REGISTRATION') {
        const response = await api.post('/auth/verify-registration-otp', {
          email,
          otp,
        });

        navigate('/login', {
          replace: true,
          state: {
            successMessage: response.data.message || 'Email verified. You can now log in.',
          },
        });
      } else {
        const response = await api.post('/auth/verify-reset-otp', {
          email,
          otp,
        });

        const resetToken = response.data.data?.resetToken;

        if (!resetToken) {
          throw new Error('Reset token was not returned by the server.');
        }

        navigate('/reset-password', {
          replace: true,
          state: { email, resetToken },
        });
      }
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        setError(error.response?.data?.message || 'OTP verification failed.');
      } else {
        setError(error instanceof Error ? error.message : 'Something went wrong.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setMessage('');

    try {
      setResending(true);

      if (purpose === 'REGISTRATION') {
        await api.post('/auth/resend-registration-otp', { email });
      } else {
        await api.post('/auth/forgot-password', { email });
      }

      setSeconds(60);
      setOtp('');
      setMessage('A new OTP request has been processed. Check your email.');
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        setError(error.response?.data?.message || 'Unable to resend OTP.');
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setResending(false);
    }
  };

  if (!email) return null;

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
            <ShieldCheck size={28} />
          </div>

          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-blue-600">
            Email verification
          </p>

          <h1 className="text-2xl font-extrabold text-slate-900">
            {purpose === 'REGISTRATION' ? 'Verify your email' : 'Verify reset code'}
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            Enter the six-digit verification code sent to
          </p>

          <div className="mt-3 flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-sm font-semibold text-slate-700">
            <Mail size={17} className="text-blue-600" />
            <span className="break-all">{email}</span>
          </div>

          <form onSubmit={handleVerify} className="mt-7 space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Verification code
              </label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={otp}
                onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-center text-2xl font-bold tracking-[0.6em] text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            {message && (
              <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Verifying...' : 'Verify OTP'}
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-slate-500">Didn't receive the code?</p>

            <button
              type="button"
              onClick={handleResend}
              disabled={seconds > 0 || resending}
              className="mt-2 inline-flex items-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-700 disabled:cursor-not-allowed disabled:text-slate-400"
            >
              <RefreshCw size={15} />
              {resending
                ? 'Sending...'
                : seconds > 0
                  ? `Resend available in ${seconds}s`
                  : 'Resend OTP'}
            </button>
          </div>

          <div className="mt-7 border-t border-slate-100 pt-5 text-center">
            <Link to="/login" className="text-sm font-semibold text-slate-500 hover:text-blue-600">
              Back to Login
            </Link>
          </div>
        </div>

        <p className="mt-7 text-center text-xs text-slate-400">
          <ShieldCheck size={13} className="mr-1 inline" />
          Your verification is protected by SkillConnect AI.
        </p>
      </div>
    </div>
  );
}

export default VerifyOtp;
