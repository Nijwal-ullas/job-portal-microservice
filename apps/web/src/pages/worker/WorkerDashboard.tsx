import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, CheckCircle2, Clock, XCircle, ArrowRight, FileText } from 'lucide-react';

import WorkerLayout from '../../layouts/WorkerLayout';
import { useAuth } from '../../hooks/useAuth';
import { getMyApplications, type MyApplication } from '../../services/applicationService';

const WorkerDashboard = () => {
  const { user } = useAuth();

  const [applications, setApplications] = useState<MyApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        setLoading(true);
        setError('');

        const data = await getMyApplications();
        setApplications(data);
      } catch (err) {
        console.error('Failed to load worker applications:', err);
        setError('Unable to load your application statistics.');
      } finally {
        setLoading(false);
      }
    };

    void fetchApplications();
  }, []);

  const activeApplications = applications.filter(
    (application) => application.status !== 'WITHDRAWN'
  );

  const shortlisted = activeApplications.filter(
    (application) => application.status === 'SHORTLISTED'
  ).length;

  const interviews = activeApplications.filter(
    (application) => application.status === 'INTERVIEW'
  ).length;

  const rejected = activeApplications.filter(
    (application) => application.status === 'REJECTED'
  ).length;

  const recentApplications = [...activeApplications].slice(-5).reverse();

  const getStatusStyle = (status: MyApplication['status']) => {
    switch (status) {
      case 'SHORTLISTED':
      case 'SELECTED':
        return 'bg-green-50 text-green-700';

      case 'INTERVIEW':
        return 'bg-purple-50 text-purple-700';

      case 'REJECTED':
        return 'bg-red-50 text-red-700';

      case 'WITHDRAWN':
        return 'bg-slate-100 text-slate-600';

      default:
        return 'bg-amber-50 text-amber-700';
    }
  };

  return (
    <WorkerLayout showSidebar>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Welcome back, {user?.name || 'Worker'}!
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Here's an overview of your career journey.
            </p>
          </div>

          <Link
            to="/worker/jobs"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Find Jobs
            <ArrowRight size={16} />
          </Link>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <Briefcase className="text-blue-600" size={22} />
            <p className="mt-3 text-sm text-slate-500">Total Applications</p>
            <h2 className="mt-2 text-3xl font-bold text-slate-900">
              {loading ? '...' : activeApplications.length}
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <CheckCircle2 className="text-green-600" size={22} />
            <p className="mt-3 text-sm text-slate-500">Shortlisted</p>
            <h2 className="mt-2 text-3xl font-bold text-green-600">
              {loading ? '...' : shortlisted}
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <Clock className="text-purple-600" size={22} />
            <p className="mt-3 text-sm text-slate-500">Interviews</p>
            <h2 className="mt-2 text-3xl font-bold text-purple-600">
              {loading ? '...' : interviews}
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <XCircle className="text-red-600" size={22} />
            <p className="mt-3 text-sm text-slate-500">Rejected</p>
            <h2 className="mt-2 text-3xl font-bold text-red-600">{loading ? '...' : rejected}</h2>
          </div>
        </div>

        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Recent Applications</h2>

            <Link
              to="/worker/applications"
              className="text-sm font-semibold text-blue-600 hover:underline"
            >
              View all
            </Link>
          </div>

          {loading ? (
            <p className="mt-5 text-sm text-slate-500">Loading applications...</p>
          ) : recentApplications.length === 0 ? (
            <div className="py-8 text-center">
              <FileText size={36} className="mx-auto text-slate-300" />

              <p className="mt-3 text-sm text-slate-500">You haven't applied for any jobs yet.</p>

              <Link
                to="/worker/jobs"
                className="mt-3 inline-block text-sm font-semibold text-blue-600 hover:underline"
              >
                Explore available jobs
              </Link>
            </div>
          ) : (
            <div className="mt-4 divide-y">
              {recentApplications.map((application) => (
                <div
                  key={application.id}
                  className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-medium text-slate-900">Job ID: {application.jobId}</p>
                    <p className="mt-1 text-xs text-slate-500">Application status</p>
                  </div>

                  <span
                    className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                      application.status
                    )}`}
                  >
                    {application.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </WorkerLayout>
  );
};

export default WorkerDashboard;
