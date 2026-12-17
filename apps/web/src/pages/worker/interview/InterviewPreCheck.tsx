import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  CircleAlert,
  Loader2,
  Monitor,
  ShieldCheck,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';

import WorkerLayout from '../../../layouts/WorkerLayout';
import { useInterviewSession } from '../../../hooks/useInterviewSession';

const InterviewPreCheck = () => {
  const { applicationId } = useParams<{ applicationId: string }>();
  const navigate = useNavigate();

  const cameraVideoRef = useRef<HTMLVideoElement>(null);
  const screenVideoRef = useRef<HTMLVideoElement>(null);

  const { cameraStream, screenStream, isOnline, setCameraStream, setScreenStream } =
    useInterviewSession();

  const [cameraLoading, setCameraLoading] = useState(false);
  const [screenLoading, setScreenLoading] = useState(false);

  const [cameraError, setCameraError] = useState('');
  const [screenError, setScreenError] = useState('');

  // Attach the shared camera stream to the preview.
  // Do not stop the stream during effect cleanup.
  useEffect(() => {
    if (cameraVideoRef.current) {
      cameraVideoRef.current.srcObject = cameraStream;
    }
  }, [cameraStream]);

  // Attach the shared screen stream to the preview.
  // Do not stop the stream during effect cleanup.
  useEffect(() => {
    if (screenVideoRef.current) {
      screenVideoRef.current.srcObject = screenStream;
    }
  }, [screenStream]);

  const startCamera = async () => {
    setCameraError('');
    setCameraLoading(true);

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera access is not supported by this browser.');
      }

      // Avoid requesting a second camera stream.
      if (cameraStream?.active) {
        setCameraLoading(false);
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });

      stream.getVideoTracks()[0]?.addEventListener(
        'ended',
        () => {
          setCameraStream(null);
        },
        { once: true }
      );

      setCameraStream(stream);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to access your camera.';

      setCameraError(message);
    } finally {
      setCameraLoading(false);
    }
  };

  const stopCamera = () => {
    cameraStream?.getTracks().forEach((track) => track.stop());
    setCameraStream(null);
  };

  const startScreenSharing = async () => {
    setScreenError('');
    setScreenLoading(true);

    try {
      if (!navigator.mediaDevices?.getDisplayMedia) {
        throw new Error('Screen sharing is not supported by this browser.');
      }

      if (screenStream?.active) {
        setScreenLoading(false);
        return;
      }

      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });

      const videoTrack = stream.getVideoTracks()[0];

      videoTrack?.addEventListener(
        'ended',
        () => {
          setScreenStream(null);
        },
        { once: true }
      );

      setScreenStream(stream);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to start screen sharing.';

      setScreenError(message);
    } finally {
      setScreenLoading(false);
    }
  };

  const stopScreenSharing = () => {
    screenStream?.getTracks().forEach((track) => track.stop());
    setScreenStream(null);
  };

  const allChecksPassed =
    Boolean(cameraStream?.active) && Boolean(screenStream?.active) && isOnline;

  // IMPORTANT: Keep both streams active when navigating.
  const handleContinue = () => {
    if (!allChecksPassed || !applicationId) return;

    navigate(`/worker/interview/${applicationId}/room`);
  };

  if (!applicationId) {
    return (
      <WorkerLayout>
        <div className="rounded-2xl border border-red-100 bg-white p-8 text-center">
          <h1 className="text-xl font-bold text-slate-900">Invalid interview link</h1>

          <button
            type="button"
            onClick={() => navigate('/worker/applications')}
            className="mt-5 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white"
          >
            Back to applications
          </button>
        </div>
      </WorkerLayout>
    );
  }

  return (
    <WorkerLayout>
      <div className="mx-auto max-w-5xl space-y-7 pb-10">
        <button
          type="button"
          onClick={() => navigate(`/worker/interview/${applicationId}/instructions`)}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-blue-600"
        >
          <ArrowLeft size={17} />
          Back to instructions
        </button>

        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
            Interview preparation
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            System compatibility check
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Verify your camera, screen-sharing permission and internet connection before entering
            the interview room.
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          {/* Camera check */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Camera size={21} />
                </div>

                <div>
                  <h2 className="font-semibold text-slate-900">Camera check</h2>
                  <p className="text-xs text-slate-500">Webcam permission</p>
                </div>
              </div>

              {cameraStream?.active ? (
                <CheckCircle2 className="text-emerald-500" size={22} />
              ) : (
                <CircleAlert className="text-amber-500" size={22} />
              )}
            </div>

            <div className="p-5">
              <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-slate-950">
                {cameraStream?.active ? (
                  <video
                    ref={cameraVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="text-center text-slate-400">
                    <Camera size={38} className="mx-auto mb-3 opacity-60" />
                    <p className="text-sm">Camera preview will appear here</p>
                  </div>
                )}

                {cameraStream?.active && (
                  <span className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-black/60 px-3 py-1.5 text-xs font-medium text-white">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    Camera active
                  </span>
                )}
              </div>

              <p className="mt-4 text-sm leading-6 text-slate-500">
                Allow camera access and check that your face is clearly visible. No video is
                recorded or uploaded during this check.
              </p>

              {cameraError && <p className="mt-3 text-xs text-red-600">{cameraError}</p>}

              <button
                type="button"
                onClick={cameraStream?.active ? stopCamera : startCamera}
                disabled={cameraLoading}
                className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition disabled:opacity-60 ${
                  cameraStream?.active
                    ? 'border border-red-200 text-red-600 hover:bg-red-50'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                {cameraLoading ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : cameraStream?.active ? (
                  <XCircle size={17} />
                ) : (
                  <Camera size={17} />
                )}

                {cameraLoading
                  ? 'Checking camera...'
                  : cameraStream?.active
                    ? 'Turn off camera'
                    : 'Enable camera'}
              </button>
            </div>
          </section>

          {/* Screen sharing check */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <Monitor size={21} />
                </div>

                <div>
                  <h2 className="font-semibold text-slate-900">Screen-sharing check</h2>
                  <p className="text-xs text-slate-500">Display permission</p>
                </div>
              </div>

              {screenStream?.active ? (
                <CheckCircle2 className="text-emerald-500" size={22} />
              ) : (
                <CircleAlert className="text-amber-500" size={22} />
              )}
            </div>

            <div className="p-5">
              <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-slate-950">
                {screenStream?.active ? (
                  <video
                    ref={screenVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="text-center text-slate-400">
                    <Monitor size={38} className="mx-auto mb-3 opacity-60" />
                    <p className="text-sm">Shared screen preview will appear here</p>
                  </div>
                )}

                {screenStream?.active && (
                  <span className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-black/60 px-3 py-1.5 text-xs font-medium text-white">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    Screen sharing active
                  </span>
                )}
              </div>

              <p className="mt-4 text-sm leading-6 text-slate-500">
                Select a screen, window or browser tab to verify screen-sharing permission. Audio is
                not requested.
              </p>

              {screenError && <p className="mt-3 text-xs text-red-600">{screenError}</p>}

              <button
                type="button"
                onClick={screenStream?.active ? stopScreenSharing : startScreenSharing}
                disabled={screenLoading}
                className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition disabled:opacity-60 ${
                  screenStream?.active
                    ? 'border border-red-200 text-red-600 hover:bg-red-50'
                    : 'bg-violet-600 text-white hover:bg-violet-700'
                }`}
              >
                {screenLoading ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : screenStream?.active ? (
                  <XCircle size={17} />
                ) : (
                  <Monitor size={17} />
                )}

                {screenLoading
                  ? 'Checking screen sharing...'
                  : screenStream?.active
                    ? 'Stop screen sharing'
                    : 'Test screen sharing'}
              </button>
            </div>
          </section>
        </div>

        {/* Internet check */}
        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                isOnline ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
              }`}
            >
              {isOnline ? <Wifi size={23} /> : <WifiOff size={23} />}
            </div>

            <div>
              <h2 className="font-semibold text-slate-900">Internet connection</h2>
              <p className="mt-1 text-sm text-slate-500">
                {isOnline
                  ? 'Your browser reports that you are online.'
                  : 'Your browser reports that you are offline.'}
              </p>
            </div>
          </div>

          <span
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
              isOnline ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
            }`}
          >
            {isOnline ? 'Connected' : 'Disconnected'}
          </span>
        </section>

        {/* Readiness */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <ShieldCheck size={23} />
            </div>

            <div className="flex-1">
              <h2 className="font-semibold text-slate-900">Interview readiness</h2>

              <p className="mt-1 text-sm leading-6 text-slate-500">
                Complete all three checks before continuing to the interview room.
              </p>

              <div className="mt-5 space-y-3">
                {[
                  {
                    label: 'Camera permission',
                    passed: Boolean(cameraStream?.active),
                  },
                  {
                    label: 'Screen-sharing permission',
                    passed: Boolean(screenStream?.active),
                  },
                  {
                    label: 'Internet connection',
                    passed: isOnline,
                  },
                ].map((check) => (
                  <div key={check.label} className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">{check.label}</span>

                    <span
                      className={`flex items-center gap-2 font-medium ${
                        check.passed ? 'text-emerald-600' : 'text-slate-400'
                      }`}
                    >
                      {check.passed ? <CheckCircle2 size={17} /> : <CircleAlert size={17} />}
                      {check.passed ? 'Ready' : 'Pending'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={handleContinue}
              disabled={!allChecksPassed}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300 sm:ml-auto sm:w-auto"
            >
              Continue to interview
              <ArrowRight size={17} />
            </button>

            {!allChecksPassed && (
              <p className="mt-3 text-right text-xs text-slate-400">
                Complete all checks to continue.
              </p>
            )}
          </div>
        </section>
      </div>
    </WorkerLayout>
  );
};

export default InterviewPreCheck;
