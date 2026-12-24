import { useCallback, useEffect, useRef, useState } from 'react';
import {
  UploadCloud,
  FileText,
  BrainCircuit,
  Target,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  Award,
  Lightbulb,
  BriefcaseBusiness,
  GraduationCap,
  FolderKanban,
  X,
} from 'lucide-react';
import type { ReactNode } from 'react';

import WorkerLayout from '../../layouts/WorkerLayout';

import {
  uploadResume,
  getResumeHistory,
  getResumeById,
  type ResumeRecord,
} from '../../services/atsService';

const formatDate = (date?: string) => {
  if (!date) return 'Date unavailable';

  return new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const ResumeATS = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [resumes, setResumes] = useState<ResumeRecord[]>([]);
  const [selectedResume, setSelectedResume] = useState<ResumeRecord | null>(null);
  const [applicationResumeId, setApplicationResumeId] = useState<string>('');

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadHistory = useCallback(async () => {
    try {
      setLoadingHistory(true);
      const data = await getResumeHistory();
      setResumes(data);

      setApplicationResumeId((currentId) => {
        if (currentId && data.some((resume) => resume.id === currentId)) {
          return currentId;
        }

        return data[0]?.id ?? '';
      });
    } catch {
      setError('Unable to load your resume history.');
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    void getResumeHistory()
      .then((data) => {
        setResumes(data);
        setApplicationResumeId(data[0]?.id ?? '');
      })
      .catch(() => {
        setError('Unable to load your resume history.');
      })
      .finally(() => {
        setLoadingHistory(false);
      });
  }, []);

  const handleFileChange = (file?: File) => {
    setError('');
    setSuccess('');

    if (!file) return;

    const allowedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];

    if (!allowedTypes.includes(file.type)) {
      setError('Please select a PDF or DOCX resume.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be less than 5 MB.');
      return;
    }

    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Please select a resume first.');
      return;
    }

    try {
      setUploading(true);
      setError('');
      setSuccess('');
      setSelectedResume(null);

      const result = await uploadResume(selectedFile);

      setSelectedResume(result);
      setSuccess('Resume uploaded and analyzed successfully!');
      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      await loadHistory();
    } catch (err) {
      const error = err as {
        response?: { data?: { message?: string } };
      };

      setError(error.response?.data?.message || 'Resume analysis failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleViewResume = async (id: string) => {
    try {
      setLoadingDetails(true);
      setError('');

      const resume = await getResumeById(id);
      setSelectedResume(resume);
    } catch {
      setError('Unable to load resume analysis.');
    } finally {
      setLoadingDetails(false);
    }
  };

  const score = selectedResume?.atsScore?.totalScore ?? 0;
  const analysis = selectedResume?.analysis;
  const breakdown = selectedResume?.atsScore?.breakdown;

  return (
    <WorkerLayout showSidebar>
      <div className="space-y-7 pb-8">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-blue-600">
            <BrainCircuit size={17} />
            AI Career Tools
          </div>

          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Resume ATS Analyzer</h1>

          <p className="mt-2 text-sm text-slate-500">
            Upload your resume and discover how to improve your professional profile with Gemini AI.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Resumes analyzed</p>
                <h2 className="mt-2 text-3xl font-bold text-slate-900">{resumes.length}</h2>
              </div>

              <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                <FileText size={24} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Latest ATS score</p>
                <h2 className="mt-2 text-3xl font-bold text-slate-900">
                  {resumes[0]?.atsScore?.totalScore !== undefined
                    ? `${resumes[0].atsScore.totalScore}/100`
                    : '--/100'}
                </h2>
              </div>

              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                <Target size={24} />
              </div>
            </div>
          </div>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-slate-900">Upload your resume</h2>
            <p className="mt-1 text-sm text-slate-500">
              Get an AI-powered resume analysis and ATS score.
            </p>
          </div>

          <label
            htmlFor="resume-upload"
            className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50/50 px-5 py-10 text-center transition hover:border-blue-400 hover:bg-blue-50"
          >
            <div className="mb-4 rounded-full bg-white p-4 text-blue-600 shadow-sm">
              <UploadCloud size={32} />
            </div>

            <span className="font-semibold text-slate-800">Click to choose your resume</span>

            <span className="mt-2 text-sm text-slate-500">
              PDF or DOCX · Maximum file size 5 MB
            </span>

            <input
              ref={fileInputRef}
              id="resume-upload"
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="hidden"
              onChange={(event) => handleFileChange(event.target.files?.[0])}
            />
          </label>

          {selectedFile && (
            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
              <div className="flex min-w-0 items-center gap-3">
                <FileText className="shrink-0 text-blue-600" size={22} />

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedFile(null);
                  if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                  }
                }}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-red-500"
                aria-label="Remove selected file"
              >
                <X size={18} />
              </button>
            </div>
          )}

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          {success && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
              {success}
            </div>
          )}

          <button
            type="button"
            onClick={handleUpload}
            disabled={!selectedFile || uploading}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300 sm:w-auto"
          >
            {uploading ? (
              <>
                <Loader2 size={19} className="animate-spin" />
                Analyzing resume...
              </>
            ) : (
              <>
                <Sparkles size={19} />
                Upload and Analyze
              </>
            )}
          </button>

          <p className="mt-3 text-xs text-slate-400">
            Your resume is processed by our ATS service and Gemini AI.
          </p>
        </section>

        {loadingDetails && (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
            <Loader2 size={20} className="animate-spin" />
            Loading resume analysis...
          </div>
        )}

        {selectedResume && !loadingDetails && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Resume analysis</h2>
                <p className="mt-1 text-sm text-slate-500">{selectedResume.originalName}</p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedResume(null)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
              >
                Close analysis
              </button>
            </div>

            {selectedResume.atsScore && (
              <div className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-[180px_1fr] sm:items-center sm:p-7">
                <div className="flex justify-center">
                  <div
                    className="flex h-36 w-36 items-center justify-center rounded-full"
                    style={{
                      background: `conic-gradient(#2563eb ${score}%, #e2e8f0 ${score}%)`,
                    }}
                  >
                    <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-white">
                      <span className="text-4xl font-bold text-slate-900">{score}</span>
                      <span className="text-xs text-slate-500">Out of 100</span>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-2 text-blue-600">
                    <Award size={20} />
                    <span className="text-sm font-semibold">Your ATS score</span>
                  </div>

                  <h3 className="mt-2 text-xl font-bold text-slate-900">
                    {score >= 80
                      ? 'Strong resume foundation'
                      : score >= 60
                        ? 'Good progress'
                        : 'Room for improvement'}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    This score is based on the current resume scoring criteria. Review the breakdown
                    and suggestions below to improve your resume.
                  </p>
                </div>
              </div>
            )}

            {breakdown && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="mb-5 font-bold text-slate-900">ATS score breakdown</h3>

                <div className="space-y-4">
                  {Object.entries(breakdown).map(([key, value]) => (
                    <div key={key}>
                      <div className="mb-2 flex justify-between gap-3 text-sm">
                        <span className="font-medium capitalize text-slate-700">
                          {key.replace(/([A-Z])/g, ' $1')}
                        </span>
                        <span className="font-semibold text-slate-900">{value}</span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-blue-600"
                          style={{
                            width: `${Math.min(100, (value / 30) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {analysis && (
              <>
                <div className="grid gap-5 lg:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="mb-4 flex items-center gap-2">
                      <BrainCircuit className="text-blue-600" size={20} />
                      <h3 className="font-bold text-slate-900">Candidate information</h3>
                    </div>

                    <div className="space-y-3 text-sm">
                      <p>
                        <span className="text-slate-500">Name: </span>
                        <strong>{analysis.candidateName || 'Not detected'}</strong>
                      </p>
                      <p>
                        <span className="text-slate-500">Email: </span>
                        <strong>{analysis.email || 'Not detected'}</strong>
                      </p>
                      <p>
                        <span className="text-slate-500">Phone: </span>
                        <strong>{analysis.phone || 'Not detected'}</strong>
                      </p>
                    </div>

                    <div className="mt-5 border-t border-slate-100 pt-4">
                      <h4 className="mb-2 text-sm font-semibold text-slate-800">
                        Professional summary
                      </h4>
                      <p className="text-sm leading-6 text-slate-500">
                        {analysis.professionalSummary || 'No summary detected.'}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="mb-4 flex items-center gap-2">
                      <Sparkles className="text-blue-600" size={20} />
                      <h3 className="font-bold text-slate-900">Detected skills</h3>
                    </div>

                    {analysis.skills.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {analysis.skills.map((skill, index) => (
                          <span
                            key={`${skill}-${index}`}
                            className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">No skills detected.</p>
                    )}
                  </div>
                </div>

                <div className="grid gap-5 lg:grid-cols-2">
                  <AnalysisList
                    title="Experience"
                    items={analysis.experience}
                    icon={<BriefcaseBusiness size={20} />}
                  />

                  <AnalysisList
                    title="Education"
                    items={analysis.education}
                    icon={<GraduationCap size={20} />}
                  />

                  <AnalysisList
                    title="Projects"
                    items={analysis.projects}
                    icon={<FolderKanban size={20} />}
                  />

                  <AnalysisList
                    title="Certifications"
                    items={analysis.certifications}
                    icon={<Award size={20} />}
                  />
                </div>

                <div className="grid gap-5 lg:grid-cols-2">
                  <SuggestionList title="Strengths" items={analysis.strengths} color="green" />

                  <SuggestionList title="Weaknesses" items={analysis.weaknesses} color="amber" />

                  <SuggestionList
                    title="Missing information"
                    items={analysis.missingInformation}
                    color="red"
                  />

                  <SuggestionList
                    title="Improvement suggestions"
                    items={analysis.improvementSuggestions}
                    color="blue"
                  />
                </div>
              </>
            )}
          </section>
        )}

        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <h2 className="font-bold text-emerald-900">Resume selected for job applications</h2>

          {resumes.find((resume) => resume.id === applicationResumeId) ? (
            <div className="mt-2">
              <p className="text-sm text-emerald-800">
                {resumes.find((resume) => resume.id === applicationResumeId)?.originalName}
              </p>

              <p className="mt-1 text-xs text-emerald-700">
                This ATS resume will be used when applying for jobs.
              </p>
            </div>
          ) : (
            <p className="mt-2 text-sm text-emerald-800">
              Upload an ATS resume and select it before applying for jobs.
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Resume history</h2>
              <p className="mt-1 text-sm text-slate-500">View your previously uploaded resumes.</p>
            </div>

            <button
              type="button"
              onClick={() => void loadHistory()}
              disabled={loadingHistory}
              className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
            >
              <RefreshCw size={15} />
              Refresh
            </button>
          </div>

          {loadingHistory ? (
            <div className="flex justify-center py-8">
              <Loader2 className="animate-spin text-blue-600" />
            </div>
          ) : resumes.length === 0 ? (
            <div className="py-10 text-center">
              <FileText className="mx-auto mb-3 text-slate-300" size={36} />
              <p className="font-medium text-slate-700">No resumes uploaded yet</p>
              <p className="mt-1 text-sm text-slate-500">
                Upload your first resume to get an ATS analysis.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {resumes.map((resume) => (
                <div
                  key={resume.id}
                  className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                      <FileText size={21} />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {resume.originalName}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">{formatDate(resume.createdAt)}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {resume.atsScore && (
                      <span className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">
                        {resume.atsScore.totalScore}/100
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => setApplicationResumeId(resume.id)}
                      className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                        applicationResumeId === resume.id
                          ? 'bg-emerald-600 text-white'
                          : 'border border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                      }`}
                    >
                      {applicationResumeId === resume.id
                        ? 'Selected for applications'
                        : 'Use for applications'}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleViewResume(resume.id)}
                      className="rounded-lg bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100"
                    >
                      View analysis
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="flex items-start gap-2 rounded-xl border border-amber-100 bg-amber-50 p-4 text-xs leading-5 text-amber-800">
          <Lightbulb size={17} className="mt-0.5 shrink-0" />
          ATS scores are estimates based on your application's scoring criteria. They do not
          guarantee selection by an employer.
        </div>
      </div>
    </WorkerLayout>
  );
};

const AnalysisList = ({
  title,
  items,
  icon,
}: {
  title: string;
  items: string[];
  icon: ReactNode;
}) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="mb-4 flex items-center gap-2 text-blue-600">
      {icon}
      <h3 className="font-bold text-slate-900">{title}</h3>
    </div>

    {items.length > 0 ? (
      <ul className="space-y-3">
        {items.map((item, index) => (
          <li key={`${item}-${index}`} className="flex gap-2 text-sm leading-6 text-slate-600">
            <CheckCircle2 size={16} className="mt-1 shrink-0 text-emerald-500" />
            {item}
          </li>
        ))}
      </ul>
    ) : (
      <p className="text-sm text-slate-400">No information detected.</p>
    )}
  </div>
);

const SuggestionList = ({
  title,
  items,
  color,
}: {
  title: string;
  items: string[];
  color: 'green' | 'amber' | 'red' | 'blue';
}) => {
  const styles = {
    green: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    red: 'bg-red-50 text-red-700',
    blue: 'bg-blue-50 text-blue-700',
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="mb-4 font-bold text-slate-900">{title}</h3>

      {items.length > 0 ? (
        <ul className="space-y-3">
          {items.map((item, index) => (
            <li
              key={`${item}-${index}`}
              className="flex items-start gap-2 text-sm leading-6 text-slate-600"
            >
              <CheckCircle2 size={16} className="mt-1 shrink-0 text-blue-500" />
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <span className={`inline-block rounded-lg px-3 py-2 text-xs ${styles[color]}`}>
          Nothing reported
        </span>
      )}
    </div>
  );
};

export default ResumeATS;
