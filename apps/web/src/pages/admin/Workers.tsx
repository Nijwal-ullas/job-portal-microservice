import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Users,
  UserCheck,
  UserX,
  ShieldCheck,
  RefreshCw,
  X,
  AlertTriangle,
  Loader2,
  RotateCcw,
  Ban,
} from 'lucide-react';

import { getAllWorkers, updateWorkerAccountStatus } from '../../services/adminService';

import type { AdminWorker, WorkerAccountStatus } from '../../services/adminService';

type WorkerFilter = 'ALL' | 'ACTIVE' | 'SUSPENDED';

const Workers = () => {
  const navigate = useNavigate();

  const [workers, setWorkers] = useState<AdminWorker[]>([]);
  const [filter, setFilter] = useState<WorkerFilter>('ALL');
  const [search, setSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');

  const [selectedWorker, setSelectedWorker] = useState<AdminWorker | null>(null);

  const [suspendReason, setSuspendReason] = useState('');
  const [modal, setModal] = useState<'SUSPEND' | 'RESTORE' | null>(null);

  const fetchWorkers = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) {
        setLoading(true);
      }

      setError('');

      const data = await getAllWorkers();
      setWorkers(data);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load workers';

      setError(message);
    } finally {
      if (showLoader) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const loadWorkers = async () => {
      await fetchWorkers(false);
      setLoading(false);
    };

    void loadWorkers();
  }, [fetchWorkers]);

  const totalWorkers = workers.length;

  const activeWorkers = workers.filter((worker) => worker.accountStatus === 'ACTIVE').length;

  const suspendedWorkers = workers.filter((worker) => worker.accountStatus === 'SUSPENDED').length;

  const filteredWorkers = useMemo(() => {
    return workers.filter((worker) => {
      const matchesFilter = filter === 'ALL' || worker.accountStatus === filter;

      const searchTerm = search.trim().toLowerCase();

      const matchesSearch =
        worker.name.toLowerCase().includes(searchTerm) ||
        worker.email.toLowerCase().includes(searchTerm);

      return matchesFilter && matchesSearch;
    });
  }, [workers, filter, search]);

  const openSuspendModal = (worker: AdminWorker) => {
    setSelectedWorker(worker);
    setSuspendReason('');
    setModal('SUSPEND');
    setError('');
  };

  const openRestoreModal = (worker: AdminWorker) => {
    setSelectedWorker(worker);
    setModal('RESTORE');
    setError('');
  };

  const closeModal = () => {
    if (updating) return;

    setModal(null);
    setSelectedWorker(null);
    setSuspendReason('');
  };

  const handleStatusUpdate = async () => {
    if (!selectedWorker || !modal) return;

    const newStatus: WorkerAccountStatus = modal === 'SUSPEND' ? 'SUSPENDED' : 'ACTIVE';

    if (modal === 'SUSPEND' && !suspendReason.trim()) {
      setError('Please provide a reason for suspension.');
      return;
    }

    try {
      setUpdating(true);
      setError('');

      const updatedWorker = await updateWorkerAccountStatus(
        selectedWorker.id,
        newStatus,
        modal === 'SUSPEND' ? suspendReason.trim() : undefined
      );

      setWorkers((currentWorkers) =>
        currentWorkers.map((worker) =>
          worker.id === updatedWorker.id ? { ...worker, ...updatedWorker } : worker
        )
      );

      setModal(null);
      setSelectedWorker(null);
      setSuspendReason('');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update worker status';

      setError(message);
    } finally {
      setUpdating(false);
    }
  };

  const stats = [
    {
      label: 'Total Workers',
      value: totalWorkers,
      filter: 'ALL' as WorkerFilter,
      icon: Users,
      iconStyle: 'bg-blue-500/10 text-blue-400',
    },
    {
      label: 'Active Workers',
      value: activeWorkers,
      filter: 'ACTIVE' as WorkerFilter,
      icon: UserCheck,
      iconStyle: 'bg-emerald-500/10 text-emerald-400',
    },
    {
      label: 'Suspended Workers',
      value: suspendedWorkers,
      filter: 'SUSPENDED' as WorkerFilter,
      icon: UserX,
      iconStyle: 'bg-red-500/10 text-red-400',
    },
  ];

  return (
    <div className="space-y-7 text-slate-100">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-blue-400">
            <ShieldCheck size={16} />
            <span>Platform Management</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Worker Management</h1>

          <p className="mt-2 text-sm text-slate-400">
            View worker accounts and manage their access to the platform.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchWorkers()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:border-blue-500 hover:text-white disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <button
              key={stat.label}
              type="button"
              onClick={() => setFilter(stat.filter)}
              className={`rounded-2xl border p-5 text-left transition ${
                filter === stat.filter
                  ? 'border-blue-500/60 bg-blue-500/5'
                  : 'border-slate-800 bg-slate-900/70 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400">{stat.label}</p>
                  <p className="mt-3 text-3xl font-bold">{stat.value}</p>
                </div>

                <div className={`rounded-xl p-3 ${stat.iconStyle}`}>
                  <Icon size={22} />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Worker list */}
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
        <div className="border-b border-slate-800 p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-lg font-semibold">Worker Accounts</h2>
              <p className="mt-1 text-sm text-slate-400">
                Manage account status and platform access.
              </p>
            </div>

            <div className="relative w-full lg:max-w-xs">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              />

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name or email..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Filters */}
          <div className="mt-5 flex flex-wrap gap-2">
            {[
              { label: 'All Workers', value: 'ALL' },
              { label: 'Active', value: 'ACTIVE' },
              { label: 'Suspended', value: 'SUSPENDED' },
            ].map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setFilter(item.value as WorkerFilter)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                  filter === item.value
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-700 bg-slate-950 text-slate-400 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mx-5 mt-5 flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
            <AlertTriangle size={17} />
            <span>{error}</span>

            <button
              type="button"
              onClick={() => setError('')}
              className="ml-auto"
              aria-label="Dismiss error"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Loading and worker data */}
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-20 text-slate-400">
            <Loader2 size={28} className="animate-spin text-blue-400" />
            <p className="text-sm">Loading worker accounts...</p>
          </div>
        ) : filteredWorkers.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-20 text-center">
            <Users size={36} className="mb-3 text-slate-600" />

            <h3 className="font-semibold text-slate-300">No workers found</h3>

            <p className="mt-2 text-sm text-slate-500">Try changing the filter or search term.</p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left">
                <thead className="border-b border-slate-800 bg-slate-950/60">
                  <tr className="text-xs uppercase tracking-wider text-slate-500">
                    <th className="px-6 py-4 font-medium">Worker</th>
                    <th className="px-6 py-4 font-medium">Account Status</th>
                    <th className="px-6 py-4 font-medium">Suspension Reason</th>
                    <th className="px-6 py-4 text-right font-medium">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-800">
                  {filteredWorkers.map((worker) => (
                    <tr key={worker.id} className="transition hover:bg-slate-800/30">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-500/10 font-semibold text-blue-400">
                            {worker.name.charAt(0).toUpperCase()}
                          </div>

                          <div>
                            <p className="font-medium text-slate-200">{worker.name}</p>
                            <p className="mt-1 text-sm text-slate-500">{worker.email}</p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        {worker.accountStatus === 'ACTIVE' ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/20 bg-red-500/10 px-3 py-1 text-xs font-medium text-red-400">
                            <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
                            Suspended
                          </span>
                        )}
                      </td>

                      <td className="max-w-xs px-6 py-4 text-sm text-slate-400">
                        {worker.suspensionReason || '—'}
                      </td>

                      {/* All action buttons must be inside a table cell */}
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/workers/${worker.id}`)}
                            className="inline-flex items-center gap-2 rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-2 text-xs font-medium text-blue-400 transition hover:bg-blue-500/20"
                          >
                            <UserCheck size={14} />
                            View Details
                          </button>

                          {worker.accountStatus === 'ACTIVE' ? (
                            <button
                              type="button"
                              onClick={() => openSuspendModal(worker)}
                              className="inline-flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-500/20"
                            >
                              <Ban size={14} />
                              Suspend
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openRestoreModal(worker)}
                              className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-400 transition hover:bg-emerald-500/20"
                            >
                              <RotateCcw size={14} />
                              Restore
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="space-y-3 p-4 md:hidden">
              {filteredWorkers.map((worker) => (
                <div
                  key={worker.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-500/10 font-semibold text-blue-400">
                      {worker.name.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-slate-200">{worker.name}</p>
                      <p className="break-all text-sm text-slate-500">{worker.email}</p>

                      <div className="mt-3">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            worker.accountStatus === 'ACTIVE'
                              ? 'bg-emerald-500/10 text-emerald-400'
                              : 'bg-red-500/10 text-red-400'
                          }`}
                        >
                          {worker.accountStatus}
                        </span>
                      </div>
                    </div>
                  </div>

                  {worker.suspensionReason && (
                    <p className="mt-3 text-sm text-slate-400">Reason: {worker.suspensionReason}</p>
                  )}

                  <button
                    type="button"
                    onClick={() => navigate(`/admin/workers/${worker.id}`)}
                    className="mt-4 w-full rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-2 text-sm font-medium text-blue-400 transition hover:bg-blue-500/20"
                  >
                    View Worker Details
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      worker.accountStatus === 'ACTIVE'
                        ? openSuspendModal(worker)
                        : openRestoreModal(worker)
                    }
                    className={`mt-3 w-full rounded-lg px-3 py-2 text-sm font-medium ${
                      worker.accountStatus === 'ACTIVE'
                        ? 'bg-red-500/10 text-red-400'
                        : 'bg-emerald-500/10 text-emerald-400'
                    }`}
                  >
                    {worker.accountStatus === 'ACTIVE' ? 'Suspend Worker' : 'Restore Worker'}
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {!loading && filteredWorkers.length > 0 && (
          <div className="border-t border-slate-800 px-5 py-4 text-sm text-slate-500">
            Showing {filteredWorkers.length} of {totalWorkers} workers
          </div>
        )}
      </div>

      {/* Suspend / Restore modal */}
      {modal && selectedWorker && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 p-4"
          style={{ isolation: 'isolate' }}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-700 p-6 shadow-2xl"
            style={{
              backgroundColor: '#0f172a',
              opacity: 1,
              position: 'relative',
              zIndex: 10000,
            }}
          >
            <div className="mb-5 flex items-start justify-between">
              <div
                className={`rounded-xl p-3 ${
                  modal === 'SUSPEND'
                    ? 'bg-red-500/10 text-red-400'
                    : 'bg-emerald-500/10 text-emerald-400'
                }`}
              >
                {modal === 'SUSPEND' ? <Ban size={22} /> : <RotateCcw size={22} />}
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={updating}
                className="text-slate-500 transition hover:text-white"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <h2 className="text-xl font-semibold">
              {modal === 'SUSPEND' ? 'Suspend Worker' : 'Restore Worker'}
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-400">
              {modal === 'SUSPEND'
                ? `You are about to suspend ${selectedWorker.name}'s account. They will lose access to the platform until restored.`
                : `You are about to restore ${selectedWorker.name}'s account. Their account status will return to ACTIVE.`}
            </p>

            <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950 p-3">
              <p className="font-medium text-slate-200">{selectedWorker.name}</p>
              <p className="mt-1 text-sm text-slate-500">{selectedWorker.email}</p>
            </div>

            {modal === 'SUSPEND' && (
              <div className="mt-5">
                <label
                  htmlFor="suspendReason"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Reason for suspension
                </label>

                <textarea
                  id="suspendReason"
                  value={suspendReason}
                  onChange={(event) => setSuspendReason(event.target.value)}
                  rows={3}
                  placeholder="Explain why this account is being suspended..."
                  className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-blue-500"
                />
              </div>
            )}

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={closeModal}
                disabled={updating}
                className="flex-1 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void handleStatusUpdate()}
                disabled={updating || (modal === 'SUSPEND' && !suspendReason.trim())}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  modal === 'SUSPEND'
                    ? 'bg-red-600 hover:bg-red-500'
                    : 'bg-emerald-600 hover:bg-emerald-500'
                }`}
              >
                {updating && <Loader2 size={16} className="animate-spin" />}

                {updating
                  ? 'Updating...'
                  : modal === 'SUSPEND'
                    ? 'Confirm Suspension'
                    : 'Restore Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Workers;
