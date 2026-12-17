import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock,
  Code2,
  Monitor,
  ShieldCheck,
  Video,
  Wifi,
} from 'lucide-react';

import WorkerLayout from '../../../layouts/WorkerLayout';

const InterviewInstructions = () => {
  const { applicationId } = useParams<{ applicationId: string }>();
  const navigate = useNavigate();

  const requirements = [
    {
      icon: Camera,
      title: 'Camera access',
      description: 'Keep your webcam enabled throughout the interview.',
    },
    {
      icon: Monitor,
      title: 'Screen sharing',
      description: 'Share your screen when requested so the interview environment can be verified.',
    },
    {
      icon: Wifi,
      title: 'Stable internet',
      description: 'Use a reliable internet connection to avoid interruptions.',
    },
    {
      icon: Code2,
      title: 'Coding environment',
      description: 'Some questions may require you to write and solve code.',
    },
  ];

  const guidelines = [
    'Complete the interview independently without outside assistance.',
    'Read each question carefully before submitting your answer.',
    'Do not refresh or close the browser during the interview.',
    'Your answers are saved as you progress through the interview.',
    'Once submitted, your answers cannot be changed.',
  ];

  if (!applicationId) {
    return (
      <WorkerLayout>
        <div className="mx-auto max-w-3xl rounded-2xl border border-red-100 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">Invalid interview link</h1>
          <p className="mt-2 text-sm text-slate-500">
            We could not identify the job application associated with this interview.
          </p>
          <button
            onClick={() => navigate('/worker/applications')}
            className="mt-6 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Back to applications
          </button>
        </div>
      </WorkerLayout>
    );
  }

  return (
    <WorkerLayout>
      <div className="mx-auto max-w-4xl space-y-7 pb-10">
        <button
          onClick={() => navigate('/worker/applications')}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-blue-600"
        >
          <ArrowLeft size={17} />
          Back to applications
        </button>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="bg-gradient-to-br from-slate-950 via-blue-950 to-blue-800 px-6 py-10 text-white sm:px-10">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10">
              <Video size={29} />
            </div>

            <p className="text-sm font-semibold uppercase tracking-widest text-blue-200">
              AI-powered assessment
            </p>

            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Your interview starts here.
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-7 text-blue-100 sm:text-base">
              Demonstrate your knowledge, problem-solving ability and practical skills through a
              structured interview tailored to the job role.
            </p>

            <div className="mt-7 flex flex-wrap gap-5 text-sm text-blue-100">
              <span className="flex items-center gap-2">
                <Clock size={17} />
                Approximately 30–45 minutes
              </span>
              <span className="flex items-center gap-2">
                <ShieldCheck size={17} />
                Secure interview session
              </span>
            </div>
          </div>

          <div className="space-y-8 p-6 sm:p-10">
            <section>
              <div className="mb-4">
                <h2 className="text-lg font-bold text-slate-900">Before you begin</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Make sure your environment is ready for the interview.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {requirements.map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.title}
                      className="flex gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-blue-200 hover:bg-blue-50/30"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <Icon size={20} />
                      </div>

                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                        <p className="mt-1 text-xs leading-6 text-slate-500">{item.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <div className="border-t border-slate-100" />

            <section>
              <h2 className="text-lg font-bold text-slate-900">Interview guidelines</h2>

              <div className="mt-4 space-y-3">
                {guidelines.map((guideline) => (
                  <div key={guideline} className="flex items-start gap-3">
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-500" />
                    <p className="text-sm leading-6 text-slate-600">{guideline}</p>
                  </div>
                ))}
              </div>
            </section>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex gap-3">
                <ShieldCheck size={21} className="shrink-0 text-amber-600" />
                <div>
                  <h3 className="text-sm font-semibold text-amber-900">
                    Interview monitoring and privacy
                  </h3>
                  <p className="mt-1 text-xs leading-6 text-amber-800">
                    Camera and screen-sharing permissions will be requested before the interview.
                    Relevant session events may be recorded for integrity review. Continuous video
                    and audio recording are not part of this interview experience.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-4 border-t border-slate-100 pt-6 sm:flex-row sm:items-center">
              <p className="text-xs leading-5 text-slate-400">Application: {applicationId}</p>

              <button
                type="button"
                onClick={() => navigate(`/worker/interview/${applicationId}/pre-check`)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                Continue to system check
                <ArrowRight size={17} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </WorkerLayout>
  );
};

export default InterviewInstructions;
