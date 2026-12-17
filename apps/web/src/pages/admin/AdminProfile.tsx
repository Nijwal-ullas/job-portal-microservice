import {
  ShieldCheck,
  UserRound,
  Mail,
  Fingerprint,
  Shield,
  LockKeyhole,
  CheckCircle2,
  CalendarDays,
} from 'lucide-react';

import { useAuth } from '../../hooks/useAuth';

const AdminProfile = () => {
  const { user } = useAuth();

  if (!user) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center text-slate-400">
        Unable to load administrator information.
      </div>
    );
  }

  const initials = user.name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const details = [
    {
      label: 'Full Name',
      value: user.name,
      icon: UserRound,
    },
    {
      label: 'Email Address',
      value: user.email,
      icon: Mail,
    },
    {
      label: 'Account ID',
      value: user.id,
      icon: Fingerprint,
    },
    {
      label: 'Account Role',
      value: user.role,
      icon: Shield,
    },
  ];

  return (
    <div className="space-y-7 text-slate-100">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-blue-400">
          Administration / Profile
        </p>

        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Admin Profile</h1>

        <p className="mt-2 text-sm text-slate-400">
          Manage and review your administrator account information.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
        <div className="h-32 bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900" />

        <div className="px-6 pb-6">
          <div className="-mt-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-slate-900 bg-blue-600 text-3xl font-bold text-white shadow-xl">
                {initials || 'AD'}
              </div>

              <div className="pb-1">
                <h2 className="text-xl font-bold text-white">{user.name}</h2>

                <p className="mt-1 text-sm text-slate-400">{user.email}</p>
              </div>
            </div>

            <div className="flex w-fit items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-400">
              <CheckCircle2 size={15} />
              Authenticated Account
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900 p-6 lg:col-span-2">
          <div>
            <h2 className="text-lg font-bold">Personal Information</h2>
            <p className="mt-1 text-sm text-slate-400">Your administrator account details.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {details.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.label}
                  className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"
                >
                  <div className="mb-3 flex items-center gap-2 text-slate-500">
                    <Icon size={17} />
                    <span className="text-xs font-medium">{item.label}</span>
                  </div>

                  <p className="break-all text-sm font-semibold text-slate-200">{item.value}</p>
                </div>
              );
            })}
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
            <LockKeyhole className="mt-0.5 shrink-0 text-blue-400" size={18} />

            <div>
              <p className="text-sm font-semibold text-blue-300">Protected Account</p>
              <p className="mt-1 text-xs leading-6 text-slate-400">
                Your account information is retrieved from your authenticated session. Only
                authorized administrators can access this area.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <div>
            <h2 className="text-lg font-bold">Account Overview</h2>
            <p className="mt-1 text-sm text-slate-400">Administrator privileges.</p>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950 p-4">
            <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
              <ShieldCheck size={23} />
            </div>

            <div>
              <p className="text-sm font-semibold">Administrator</p>
              <p className="mt-1 text-xs text-slate-500">{user.role}</p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
            <div className="flex items-center gap-3">
              <CalendarDays className="text-slate-400" size={19} />

              <p className="text-sm font-semibold">Session Information</p>
            </div>

            <p className="mt-2 text-xs leading-6 text-slate-500">
              You are viewing your account through an authenticated administrator session.
            </p>
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <div className="flex items-start gap-4">
          <div className="rounded-xl bg-amber-500/10 p-3 text-amber-400">
            <LockKeyhole size={22} />
          </div>

          <div>
            <h2 className="font-bold">Account Security</h2>

            <p className="mt-2 text-sm leading-6 text-slate-400">
              Keep your administrator credentials secure. Password management can be connected to
              the existing authentication service.
            </p>

            <p className="mt-3 text-xs text-slate-500">
              Password changes are not yet available on this page.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default AdminProfile;
