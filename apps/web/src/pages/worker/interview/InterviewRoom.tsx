import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  Code2,
  FileText,
  Flag,
  ShieldCheck,
  Camera,
  Monitor,
  X,
  Mic,
  MicOff,
  Volume2,
  Square,
  AlertCircle,
} from 'lucide-react';

import WorkerLayout from '../../../layouts/WorkerLayout';
import { useInterviewSession } from '../../../hooks/useInterviewSession';
import { useSpeechInterview } from '../../../hooks/useSpeechInterview';
import {
  startInterview,
  saveInterviewAnswer,
  submitInterview,
  acceptRecordingConsent,
  getRecordingUploadSignature,
  uploadInterviewRecording,
  completeInterviewRecording,
  type InterviewRecordingType,
  type InterviewQuestion as ApiInterviewQuestion,
} from '../../../services/interviewService';

type QuestionType = 'INTRODUCTION' | 'THEORY' | 'CODING' | 'PRACTICAL' | 'PROBLEM_SOLVING';

type SpeechTarget = 'answer' | 'codeExplanation';

interface InterviewQuestion {
  id: number;
  type: QuestionType;
  title: string;
  question: string;
  description: string;
  duration: string;
  scored: boolean;
}

const getQuestionTitle = (type: QuestionType): string => {
  const titles: Record<QuestionType, string> = {
    INTRODUCTION: 'Introduction',
    THEORY: 'Technical Theory',
    CODING: 'Coding Challenge',
    PRACTICAL: 'Practical Scenario',
    PROBLEM_SOLVING: 'Problem Solving',
  };

  return titles[type];
};

const getQuestionDescription = (type: QuestionType): string => {
  const descriptions: Record<QuestionType, string> = {
    INTRODUCTION: 'Introduce yourself and explain your professional background.',
    THEORY: 'Explain the relevant concepts clearly and support your answer with examples.',
    CODING: 'Implement your solution in the code editor and explain your approach.',
    PRACTICAL: 'Explain how you would approach this scenario in a real-world application.',
    PROBLEM_SOLVING: 'Describe your investigation process, possible solutions, and reasoning.',
  };

  return descriptions[type];
};

const getQuestionDuration = (type: QuestionType): string => {
  const durations: Record<QuestionType, string> = {
    INTRODUCTION: '3 minutes',
    THEORY: '5 minutes',
    CODING: '15 minutes',
    PRACTICAL: '7 minutes',
    PROBLEM_SOLVING: '7 minutes',
  };

  return durations[type];
};

const mapApiQuestion = (question: ApiInterviewQuestion): InterviewQuestion => ({
  id: question.questionNumber,
  type: question.type,
  title: getQuestionTitle(question.type),
  question: question.question,
  description: getQuestionDescription(question.type),
  duration: getQuestionDuration(question.type),
  scored: question.type !== 'INTRODUCTION',
});

const InterviewRoom = () => {
  const navigate = useNavigate();
  const { applicationId } = useParams();

  const cameraVideoRef = useRef<HTMLVideoElement>(null);
  const screenVideoRef = useRef<HTMLVideoElement>(null);

  const webcamRecorderRef = useRef<MediaRecorder | null>(null);
  const screenRecorderRef = useRef<MediaRecorder | null>(null);

  const recordingChunksRef = useRef<Record<InterviewRecordingType, Blob[]>>({
    WEBCAM: [],
    SCREEN: [],
  });

  const recordingBlobsRef = useRef<Record<InterviewRecordingType, Blob | null>>({
    WEBCAM: null,
    SCREEN: null,
  });

  const uploadedRecordingIdsRef = useRef<Record<InterviewRecordingType, string | null>>({
    WEBCAM: null,
    SCREEN: null,
  });

  const completedRecordingTypesRef = useRef<Record<InterviewRecordingType, boolean>>({
    WEBCAM: false,
    SCREEN: false,
  });

  const [hasRecordingConsent, setHasRecordingConsent] = useState(false);
  const [isStartingRecording, setIsStartingRecording] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingError, setRecordingError] = useState('');

  const { cameraStream, screenStream, isOnline, stopMedia } = useInterviewSession();

  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [code, setCode] = useState('');
  const [codeExplanation, setCodeExplanation] = useState('');
  const [language, setLanguage] = useState('typescript');
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [speechTarget, setSpeechTarget] = useState<SpeechTarget>('answer');

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);

  const [isSavingAnswer, setIsSavingAnswer] = useState(false);
  const [saveError, setSaveError] = useState('');

  const finalizeRecorder = (
    recorder: MediaRecorder | null,
    recordingType: InterviewRecordingType
  ): Promise<Blob> => {
    if (!recorder) {
      return Promise.reject(new Error(`${recordingType} recorder is not available.`));
    }

    const existingBlob = recordingBlobsRef.current[recordingType];

    if (existingBlob) {
      return Promise.resolve(existingBlob);
    }

    const createBlob = () => {
      const blob = new Blob(recordingChunksRef.current[recordingType], {
        type: recorder.mimeType || 'video/webm',
      });

      if (!blob.size) {
        throw new Error(`${recordingType} recording is empty. Please record again.`);
      }

      recordingBlobsRef.current[recordingType] = blob;
      return blob;
    };

    if (recorder.state === 'inactive') {
      try {
        return Promise.resolve(createBlob());
      } catch (error) {
        return Promise.reject(error);
      }
    }

    return new Promise((resolve, reject) => {
      recorder.onstop = () => {
        try {
          resolve(createBlob());
        } catch (error) {
          reject(error);
        }
      };

      recorder.onerror = () => {
        reject(new Error(`${recordingType} recording could not be finalized.`));
      };

      try {
        recorder.stop();
      } catch (error) {
        reject(error);
      }
    });
  };

  const startInterviewRecording = async () => {
    if (!sessionId || isStartingRecording || isRecording) return;

    if (!cameraStream?.active || !screenStream?.active) {
      setRecordingError('Both camera and screen sharing must be active before recording.');
      return;
    }

    if (
      typeof MediaRecorder === 'undefined' ||
      !cameraStream.getVideoTracks().length ||
      !screenStream.getVideoTracks().length
    ) {
      setRecordingError('Your browser does not support the required video recording.');
      return;
    }

    setIsStartingRecording(true);
    setRecordingError('');

    let webcamRecorder: MediaRecorder | null = null;
    let screenRecorder: MediaRecorder | null = null;

    try {
      // Obtain explicit consent before starting either recording.
      await acceptRecordingConsent(sessionId);

      const mimeType = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(
        (type) => MediaRecorder.isTypeSupported(type)
      );

      const createRecorder = (
        stream: MediaStream,
        recordingType: InterviewRecordingType
      ): MediaRecorder => {
        const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);

        recordingChunksRef.current[recordingType] = [];

        recorder.ondataavailable = (event: BlobEvent) => {
          if (event.data.size > 0) {
            recordingChunksRef.current[recordingType].push(event.data);
          }
        };

        recorder.onerror = () => {
          setRecordingError(
            `${recordingType === 'WEBCAM' ? 'Camera' : 'Screen'} recording failed.`
          );
        };

        return recorder;
      };

      webcamRecorder = createRecorder(cameraStream, 'WEBCAM');
      screenRecorder = createRecorder(screenStream, 'SCREEN');

      // Start both recorders.
      webcamRecorder.start(1000);
      screenRecorder.start(1000);

      webcamRecorderRef.current = webcamRecorder;
      screenRecorderRef.current = screenRecorder;

      setHasRecordingConsent(true);
      setIsRecording(true);
    } catch (error) {
      if (webcamRecorder?.state === 'recording') {
        webcamRecorder.stop();
      }

      if (screenRecorder?.state === 'recording') {
        screenRecorder.stop();
      }

      webcamRecorderRef.current = null;
      screenRecorderRef.current = null;

      setRecordingError(
        error instanceof Error ? error.message : 'Unable to start interview recording.'
      );
    } finally {
      setIsStartingRecording(false);
    }
  };

  const handleLanguageChange = (newLanguage: string) => {
    if (newLanguage === language) return;

    setLanguage(newLanguage);
    setCode('');
  };

  useEffect(() => {
    let isActive = true;

    const loadInterview = async () => {
      if (!applicationId) {
        setLoadError('Application ID is missing.');
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setLoadError('');

      try {
        const session = await startInterview(applicationId);

        if (!isActive) return;

        setSessionId(session.sessionId);

        const restoredAnswers: Record<number, string> = {};
        let restoredCode = '';
        let restoredExplanation = '';
        let restoredLanguage = 'typescript';

        session.answers?.forEach((answer) => {
          if (answer.questionNumber === 3) {
            try {
              const parsed = JSON.parse(answer.answer) as {
                type?: string;
                code?: string;
                explanation?: string;
                language?: string;
              };

              if (parsed.type === 'CODING') {
                restoredCode = parsed.code ?? '';
                restoredExplanation = parsed.explanation ?? '';
                restoredLanguage = parsed.language ?? 'typescript';
              } else {
                restoredExplanation = answer.answer;
              }
            } catch {
              restoredExplanation = answer.answer;
            }
          } else {
            restoredAnswers[answer.questionNumber] = answer.answer;
          }
        });

        setAnswers(restoredAnswers);
        setCode(restoredCode);
        setCodeExplanation(restoredExplanation);
        setLanguage(restoredLanguage);

        const mappedQuestions = session.questions.map(mapApiQuestion);

        if (mappedQuestions.length !== 5) {
          throw new Error('The interview session does not contain all five questions.');
        }

        setQuestions(mappedQuestions);

        const initialIndex = Math.min(
          Math.max(session.currentQuestionNumber - 1, 0),
          mappedQuestions.length - 1
        );

        setCurrentIndex(initialIndex);
      } catch (error) {
        if (!isActive) return;

        setLoadError(error instanceof Error ? error.message : 'Unable to load your interview.');
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    void loadInterview();

    return () => {
      isActive = false;
    };
  }, [applicationId, loadAttempt]);

  const currentQuestion = questions[currentIndex];
  const isCodingQuestion = currentQuestion?.type === 'CODING';

  const currentQuestionId = currentQuestion?.id;

  const handleTranscriptChange = useCallback(
    (value: string) => {
      if (speechTarget === 'codeExplanation') {
        setCodeExplanation(value);
        return;
      }

      if (currentQuestionId === undefined) return;

      setAnswers((previous) => ({
        ...previous,
        [currentQuestionId]: value,
      }));
    },
    [speechTarget, currentQuestionId]
  );

  const {
    setTranscript,
    isListening,
    isSpeaking,
    speechError,
    isSpeechRecognitionSupported,
    isTextToSpeechSupported,
    speakQuestion,
    stopSpeaking,
    startListening,
    stopListening,
  } = useSpeechInterview({
    onTranscriptChange: handleTranscriptChange,
  });

  useEffect(() => {
    const video = cameraVideoRef.current;

    if (!video) return;

    if (!cameraStream) {
      video.srcObject = null;
      return;
    }

    video.srcObject = cameraStream;

    const playCamera = async () => {
      try {
        await video.play();
        console.log('Camera preview started', {
          width: video.videoWidth,
          height: video.videoHeight,
          tracks: cameraStream.getVideoTracks().map((track) => ({
            enabled: track.enabled,
            readyState: track.readyState,
          })),
        });
      } catch (error) {
        console.error('Camera preview error:', error);
      }
    };

    void playCamera();

    return () => {
      video.pause();
      video.srcObject = null;
    };
  }, [cameraStream, isLoading]);

  // Screen-sharing preview
  useEffect(() => {
    const video = screenVideoRef.current;

    if (!video) return;

    if (!screenStream) {
      video.srcObject = null;
      return;
    }

    video.srcObject = screenStream;

    const playScreen = async () => {
      try {
        await video.play();
        console.log('Screen preview started', {
          width: video.videoWidth,
          height: video.videoHeight,
          tracks: screenStream.getVideoTracks().map((track) => ({
            enabled: track.enabled,
            readyState: track.readyState,
          })),
        });
      } catch (error) {
        console.error('Screen preview error:', error);
      }
    };

    void playScreen();

    return () => {
      video.pause();
      video.srcObject = null;
    };
  }, [screenStream, isLoading]);

  const codeIsAnswered = Boolean(code.trim());

  const codingQuestionAnswered = codeIsAnswered && Boolean(codeExplanation.trim());

  const answeredCount = questions.filter((question) => {
    if (question.type === 'CODING') {
      return codingQuestionAnswered;
    }

    return Boolean(answers[question.id]?.trim());
  }).length;

  const progress = questions.length ? ((currentIndex + 1) / questions.length) * 100 : 0;

  const updateAnswer = (value: string) => {
    if (!currentQuestion) return;

    setAnswers((previous) => ({
      ...previous,
      [currentQuestion.id]: value,
    }));
  };

  const stopVoiceFeatures = () => {
    stopListening();
    stopSpeaking();
    setSpeechTarget('answer');
    setTranscript('');
  };

  const startDictation = (target: SpeechTarget) => {
    stopSpeaking();
    setSpeechTarget(target);
    setTranscript('');
    startListening();
  };

  // Save the current answer before moving to another question.
  const goToQuestion = async (index: number) => {
    if (index < 0 || index >= questions.length || index === currentIndex || isSavingAnswer) {
      return;
    }

    if (!sessionId || !currentQuestion) {
      setSaveError('Interview session is not available.');
      return;
    }

    const currentAnswer =
      currentQuestion.type === 'CODING'
        ? JSON.stringify({
            type: 'CODING',
            language,
            code,
            explanation: codeExplanation,
          })
        : (answers[currentQuestion.id] ?? '');

    try {
      setSaveError('');

      if (currentAnswer.trim()) {
        setIsSavingAnswer(true);

        await saveInterviewAnswer(sessionId, currentQuestion.id, currentAnswer);
      }

      stopVoiceFeatures();
      setCurrentIndex(index);
    } catch (error) {
      console.error('Failed to save interview answer:', error);

      setSaveError(
        error instanceof Error ? error.message : 'Unable to save your answer. Please try again.'
      );
    } finally {
      setIsSavingAnswer(false);
    }
  };

  // Save the final question before opening the confirmation modal.
  const handleOpenSubmit = async () => {
    if (!sessionId || !currentQuestion || isSavingAnswer) {
      return;
    }

    const currentAnswer =
      currentQuestion.type === 'CODING'
        ? JSON.stringify({
            type: 'CODING',
            language,
            code,
            explanation: codeExplanation,
          })
        : (answers[currentQuestion.id] ?? '');

    try {
      setSaveError('');

      if (currentAnswer.trim()) {
        setIsSavingAnswer(true);

        await saveInterviewAnswer(sessionId, currentQuestion.id, currentAnswer);
      }

      stopVoiceFeatures();
      setShowSubmitModal(true);
    } catch (error) {
      console.error('Failed to save final answer:', error);

      setSaveError(
        error instanceof Error ? error.message : 'Unable to save your answer. Please try again.'
      );
    } finally {
      setIsSavingAnswer(false);
    }
  };

  const handleExit = () => {
    stopVoiceFeatures();
    stopMedia();
    navigate('/worker/applications');
  };

  const handleSubmit = async () => {
    if (!sessionId || isSubmitting) {
      setSubmitError('Interview session is not available. Please try again.');
      return;
    }

    if (answeredCount !== questions.length) {
      setSubmitError('Please answer all five questions before submitting.');
      return;
    }

    if (!hasRecordingConsent || !webcamRecorderRef.current || !screenRecorderRef.current) {
      setSubmitError(
        'Please provide recording consent and start both webcam and screen recordings before submitting.'
      );
      return;
    }

    try {
      setIsSubmitting(true);
      setSubmitError('');

      // Finalize both recorders. The resulting blobs are cached in refs,
      // so a failed upload can be retried without losing the recordings.
      const [webcamBlob, screenBlob] = await Promise.all([
        finalizeRecorder(webcamRecorderRef.current, 'WEBCAM'),
        finalizeRecorder(screenRecorderRef.current, 'SCREEN'),
      ]);

      setIsRecording(false);

      const recordings: Array<{
        type: InterviewRecordingType;
        blob: Blob;
      }> = [
        { type: 'WEBCAM', blob: webcamBlob },
        { type: 'SCREEN', blob: screenBlob },
      ];

      // Upload each recording and persist its verified metadata before
      // submitting the interview itself.
      for (const recording of recordings) {
        const { type, blob } = recording;

        if (completedRecordingTypesRef.current[type]) {
          continue;
        }

        let publicId = uploadedRecordingIdsRef.current[type];

        if (!publicId) {
          const signature = await getRecordingUploadSignature(sessionId, type);
          publicId = await uploadInterviewRecording(blob, signature);
          uploadedRecordingIdsRef.current[type] = publicId;
        }

        await completeInterviewRecording(sessionId, type, publicId);
        completedRecordingTypesRef.current[type] = true;
      }

      // The interview is submitted only after both recordings are stored.
      await submitInterview(sessionId);

      setShowSubmitModal(false);
      stopVoiceFeatures();
      stopMedia();
      setShowSuccessModal(true);
    } catch (error) {
      console.error('Failed to upload interview recordings or submit interview:', error);

      setSubmitError(
        error instanceof Error
          ? error.message
          : 'Unable to upload your recordings or submit your interview. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <WorkerLayout>
        <div className="flex min-h-[70vh] items-center justify-center px-4">
          <div className="text-center">
            <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />

            <h2 className="mt-5 text-lg font-semibold text-slate-900">
              Preparing your AI interview
            </h2>

            <p className="mt-2 text-sm text-slate-500">Retrieving your interview questions...</p>
          </div>
        </div>
      </WorkerLayout>
    );
  }

  if (loadError || !currentQuestion) {
    return (
      <WorkerLayout>
        <div className="flex min-h-[70vh] items-center justify-center px-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertCircle size={26} />
            </div>

            <h2 className="mt-5 text-xl font-bold text-slate-900">Unable to load interview</h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              {loadError || 'No interview questions were returned.'}
            </p>

            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/worker/applications')}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Go back
              </button>

              <button
                type="button"
                onClick={() => setLoadAttempt((previous) => previous + 1)}
                className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      </WorkerLayout>
    );
  }

  const renderVoiceControls = (target: SpeechTarget) => {
    const isTargetListening = isListening && speechTarget === target;

    return (
      <div className="space-y-3">
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={!isTextToSpeechSupported}
            onClick={() => (isSpeaking ? stopSpeaking() : speakQuestion(currentQuestion.question))}
            className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSpeaking ? <Square size={16} /> : <Volume2 size={17} />}

            {isSpeaking ? 'Stop question' : 'Listen to question'}
          </button>

          <button
            type="button"
            disabled={!isSpeechRecognitionSupported}
            onClick={() => {
              if (isTargetListening) {
                stopListening();
              } else {
                if (isListening) {
                  stopListening();
                }

                startDictation(target);
              }
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
              isTargetListening
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            {isTargetListening ? <MicOff size={17} /> : <Mic size={17} />}

            {isTargetListening ? 'Stop recording' : 'Answer by voice'}
          </button>
        </div>

        {isTargetListening && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-600" />
            Listening... Speak your answer clearly.
          </div>
        )}

        {!isSpeechRecognitionSupported && (
          <p className="text-xs text-amber-700">
            Speech recognition is unavailable in this browser. You can still type your answer.
          </p>
        )}

        {speechError && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <span>{speechError}</span>
          </div>
        )}
      </div>
    );
  };

  return (
    <WorkerLayout>
      <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl space-y-6">
          {/* Header */}
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <button
                type="button"
                onClick={handleExit}
                className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-blue-600"
              >
                <ArrowLeft size={16} />
                Exit interview
              </button>

              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                AI Technical Interview
              </h1>

              <p className="mt-1 text-sm text-slate-500">Application ID: {applicationId}</p>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
              <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
                <Clock3 size={20} />
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500">Interview session</p>

                <p className="text-sm font-semibold text-slate-800">{questions.length} questions</p>
              </div>
            </div>
          </div>

          {/* Progress */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-slate-800">Interview progress</p>

                <p className="mt-1 text-xs text-slate-500">
                  Question {currentIndex + 1} of {questions.length}
                </p>
              </div>

              <p className="text-sm font-semibold text-blue-600">
                {Math.round(progress)}% completed
              </p>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {questions.map((question, index) => (
                <button
                  key={question.id}
                  type="button"
                  onClick={() => void goToQuestion(index)}
                  disabled={isSavingAnswer || currentIndex === index}
                  className={`flex h-9 w-9 items-center justify-center rounded-lg text-sm font-semibold transition ${
                    currentIndex === index
                      ? 'bg-blue-600 text-white shadow-sm'
                      : index < currentIndex
                        ? 'bg-blue-50 text-blue-700'
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                  }`}
                  aria-label={`Go to question ${index + 1}`}
                >
                  {index < currentIndex ? <Check size={16} /> : index + 1}
                </button>
              ))}
            </div>
          </section>

          {/* Main content */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
            <main className="min-w-0 space-y-5">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                {/* Question heading */}
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-blue-50 p-2 text-blue-600">
                      {isCodingQuestion ? <Code2 size={20} /> : <FileText size={20} />}
                    </span>

                    <div>
                      <p className="text-xs font-medium text-slate-500">
                        Question {currentQuestion.id}
                      </p>

                      <h2 className="font-semibold text-slate-900">{currentQuestion.title}</h2>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        currentQuestion.scored
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {currentQuestion.scored ? 'Scored question' : 'Unscored'}
                    </span>

                    <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                      {currentQuestion.duration}
                    </span>
                  </div>
                </div>

                {/* Question text */}
                <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-5">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                      AI Interviewer
                    </p>

                    <button
                      type="button"
                      disabled={!isTextToSpeechSupported}
                      onClick={() =>
                        isSpeaking ? stopSpeaking() : speakQuestion(currentQuestion.question)
                      }
                      className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50"
                    >
                      {isSpeaking ? <Square size={14} /> : <Volume2 size={15} />}

                      {isSpeaking ? 'Stop audio' : 'Listen'}
                    </button>
                  </div>

                  <h3 className="text-xl font-bold leading-relaxed text-slate-900 sm:text-2xl">
                    {currentQuestion.question}
                  </h3>

                  <p className="mt-3 text-sm leading-6 text-slate-600">
                    {currentQuestion.description}
                  </p>
                </div>

                <div className="mt-7 border-t border-slate-100 pt-6">
                  {isCodingQuestion ? (
                    <div className="space-y-6">
                      {/* Code editor */}
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <h4 className="font-semibold text-slate-800">1. Write your code</h4>

                            <p className="mt-1 text-xs text-slate-500">
                              Implement your solution in the editor.
                            </p>
                          </div>

                          <select
                            value={language}
                            onChange={(event) => handleLanguageChange(event.target.value)}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500"
                          >
                            <option value="typescript">TypeScript</option>
                            <option value="javascript">JavaScript</option>
                            <option value="python">Python</option>
                            <option value="java">Java</option>
                          </select>
                        </div>

                        <div className="overflow-hidden rounded-xl border border-slate-200">
                          <Editor
                            height="380px"
                            language={language}
                            theme="vs-dark"
                            value={code}
                            onChange={(value) => setCode(value ?? '')}
                            options={{
                              minimap: { enabled: false },
                              fontSize: 14,
                              lineNumbers: 'on',
                              scrollBeyondLastLine: false,
                              automaticLayout: true,
                              tabSize: 2,
                              padding: { top: 16 },
                            }}
                          />
                        </div>

                        <p className="text-xs text-slate-500">
                          Code execution and hidden test cases will be connected later.
                        </p>
                      </div>

                      {/* Coding explanation */}
                      <div className="space-y-4 border-t border-slate-100 pt-5">
                        <div>
                          <h4 className="font-semibold text-slate-800">2. Explain your approach</h4>

                          <p className="mt-1 text-xs leading-5 text-slate-500">
                            Explain your logic, edge cases, and time and space complexity. You can
                            speak or type.
                          </p>
                        </div>

                        {renderVoiceControls('codeExplanation')}

                        <textarea
                          value={codeExplanation}
                          onChange={(event) => setCodeExplanation(event.target.value)}
                          rows={5}
                          placeholder="Your spoken transcription or typed explanation will appear here..."
                          className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <h4 className="font-semibold text-slate-800">Your answer</h4>

                        <p className="mt-1 text-xs text-slate-500">
                          Answer using your microphone or type below. Review the transcript before
                          continuing.
                        </p>
                      </div>

                      {renderVoiceControls('answer')}

                      <textarea
                        value={answers[currentQuestion.id] ?? ''}
                        onChange={(event) => updateAnswer(event.target.value)}
                        rows={9}
                        placeholder="Your spoken transcription or typed answer will appear here..."
                        className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50"
                      />

                      <p className="text-xs text-slate-500">
                        You can correct spelling and transcription errors before moving to the next
                        question.
                      </p>
                    </div>
                  )}
                </div>

                {saveError && (
                  <div className="mt-5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    <AlertCircle size={17} className="mt-0.5 shrink-0" />
                    <span>{saveError}</span>
                  </div>
                )}

                {/* Navigation */}
                <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                  <button
                    type="button"
                    onClick={() => void goToQuestion(currentIndex - 1)}
                    disabled={currentIndex === 0 || isSavingAnswer}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ArrowLeft size={16} />
                    Previous
                  </button>

                  {currentIndex < questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => void goToQuestion(currentIndex + 1)}
                      disabled={isSavingAnswer}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isSavingAnswer ? 'Saving...' : 'Next question'}
                      {!isSavingAnswer && <ArrowRight size={16} />}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleOpenSubmit()}
                      disabled={isSavingAnswer}
                      className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Flag size={16} />
                      {isSavingAnswer ? 'Saving...' : 'Submit interview'}
                    </button>
                  )}
                </div>
              </section>
            </main>

            {/* Right sidebar */}
            <aside className="space-y-5">
              {/* Camera and screen-sharing previews */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="font-semibold text-slate-900">Interview monitoring</h3>

                <div className="mt-3 space-y-3">
                  <div
                    className={`rounded-lg p-3 text-sm ${
                      isRecording
                        ? 'border border-red-200 bg-red-50 text-red-700'
                        : 'border border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    {isRecording
                      ? 'Recording is active. Your webcam and shared screen are being recorded.'
                      : 'Your webcam and shared screen will be recorded after you give consent.'}
                  </div>

                  {recordingError && (
                    <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                      <AlertCircle size={17} className="mt-0.5 shrink-0" />
                      <span>{recordingError}</span>
                    </div>
                  )}

                  {!hasRecordingConsent && (
                    <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
                      <p className="text-sm leading-6 text-blue-900">
                        I consent to recording my webcam and shared screen for this AI interview.
                        Microphone audio is not included in these recordings.
                      </p>

                      <button
                        type="button"
                        onClick={() => void startInterviewRecording()}
                        disabled={isStartingRecording}
                        className="mt-3 w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isStartingRecording
                          ? 'Starting recording...'
                          : 'I agree and start recording'}
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-4 space-y-4">
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="flex items-center gap-2 text-sm font-medium text-slate-700">
                        <Camera size={16} />
                        Camera
                      </span>

                      <span
                        className={`text-xs font-semibold ${
                          cameraStream?.active ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {cameraStream?.active ? 'Active' : 'Disconnected'}
                      </span>
                    </div>

                    <div className="aspect-video overflow-hidden rounded-xl bg-slate-950">
                      {cameraStream?.active ? (
                        <video
                          ref={cameraVideoRef}
                          autoPlay
                          muted
                          playsInline
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-slate-400">
                          Camera unavailable
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="flex items-center gap-2 text-sm font-medium text-slate-700">
                        <Monitor size={16} />
                        Screen sharing
                      </span>

                      <span
                        className={`text-xs font-semibold ${
                          screenStream?.active ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {screenStream?.active ? 'Active' : 'Disconnected'}
                      </span>
                    </div>

                    <div className="aspect-video overflow-hidden rounded-xl bg-slate-950">
                      {screenStream?.active ? (
                        <video
                          ref={screenVideoRef}
                          autoPlay
                          muted
                          playsInline
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-slate-400">
                          Screen sharing unavailable
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              {/* Question overview */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="font-semibold text-slate-900">Question overview</h3>

                <div className="mt-4 space-y-3">
                  {questions.map((question, index) => {
                    const isAnswered =
                      question.type === 'CODING'
                        ? codingQuestionAnswered
                        : Boolean(answers[question.id]?.trim());

                    return (
                      <button
                        key={question.id}
                        type="button"
                        onClick={() => void goToQuestion(index)}
                        disabled={isSavingAnswer || currentIndex === index}
                        className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition disabled:cursor-not-allowed ${
                          currentIndex === index
                            ? 'border-blue-200 bg-blue-50'
                            : 'border-slate-100 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                            isAnswered
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {isAnswered ? <Check size={16} /> : question.id}
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-slate-800">
                            {question.title}
                          </span>

                          <span className="mt-1 block text-xs text-slate-500">
                            {question.scored ? 'Scored' : 'Introduction'}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Answer progress */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="font-semibold text-slate-900">Answer progress</h3>

                <div className="mt-4 flex items-center justify-between">
                  <span className="text-sm text-slate-500">Questions answered</span>

                  <span className="text-lg font-bold text-slate-900">
                    {answeredCount}/{questions.length}
                  </span>
                </div>

                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{
                      width: `${(answeredCount / questions.length) * 100}%`,
                    }}
                  />
                </div>

                <p className="mt-3 text-xs leading-5 text-slate-500">
                  Your non-empty answers are saved to your interview session as you move between
                  questions. You can resume your interview later.
                </p>
              </section>

              {/* Integrity */}
              <section className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
                <div className="flex items-center gap-2 text-blue-700">
                  <ShieldCheck size={19} />
                  <h3 className="font-semibold">Interview integrity</h3>
                </div>

                <p className="mt-2 text-xs leading-5 text-blue-800">
                  Keep your screen sharing active and remain on the interview page. With your
                  consent, your webcam and shared screen are recorded throughout the interview.
                  Microphone audio is not included in these recordings. Relevant session events may
                  also be logged.
                </p>

                <p className="mt-2 text-xs leading-5 text-blue-800">
                  Microphone access is used only when you choose voice input. Browser speech
                  recognition may process speech through its speech service.
                </p>

                {!isOnline && (
                  <p className="mt-3 text-xs font-semibold text-red-700">
                    Your internet connection appears to be offline.
                  </p>
                )}
              </section>
            </aside>
          </div>
        </div>
      </div>

      {/* Submit confirmation */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                <Flag size={23} />
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!isSubmitting) {
                    setSubmitError('');
                    setShowSubmitModal(false);
                  }
                }}
                disabled={isSubmitting}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                aria-label="Close confirmation"
              >
                <X size={20} />
              </button>
            </div>

            <h2 className="mt-5 text-xl font-bold text-slate-900">Submit your interview?</h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Please review your answers before submitting. Once submitted, your answers will be
              final and cannot be edited.
            </p>

            <div className="mt-5 rounded-xl bg-slate-50 p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Answered questions</span>

                <span className="font-semibold text-slate-900">
                  {answeredCount} of {questions.length}
                </span>
              </div>

              {answeredCount < questions.length && (
                <p className="mt-2 text-xs text-amber-700">You still have unanswered questions.</p>
              )}

              {submitError && (
                <p className="mt-3 text-sm font-medium text-red-600">{submitError}</p>
              )}

              {!cameraStream?.active && (
                <p className="mt-2 text-xs text-red-600">Camera connection is not active.</p>
              )}

              {!screenStream?.active && (
                <p className="mt-2 text-xs text-red-600">Screen sharing is not active.</p>
              )}
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => {
                  if (!isSubmitting) {
                    setSubmitError('');
                    setShowSubmitModal(false);
                  }
                }}
                disabled={isSubmitting}
                className="flex-1 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Continue interview
              </button>

              <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={
                  isSubmitting ||
                  answeredCount !== questions.length ||
                  !hasRecordingConsent ||
                  !isRecording
                }
                className="flex-1 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? 'Uploading recordings and submitting...' : 'Confirm submit'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Successful submission */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-7 text-center shadow-2xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <Check size={30} />
            </div>

            <h2 className="mt-5 text-xl font-bold text-slate-900">
              Interview submitted successfully
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Your answers have been submitted and are now locked. You can return to your
              applications.
            </p>

            <button
              type="button"
              onClick={() => navigate('/worker/applications')}
              className="mt-6 w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Go to my applications
            </button>
          </div>
        </div>
      )}
    </WorkerLayout>
  );
};

export default InterviewRoom;
