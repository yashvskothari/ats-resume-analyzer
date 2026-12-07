import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { analyzeResume } from "../services/resumeService";
import { getErrorMessage } from "../services/api";
import { refreshRemoteHistory, saveAnalysis } from "../hooks/useHistory";
import {
  UploadCloud,
  FileText,
  FileCheck2,
  X,
  BriefcaseBusiness,
  Sparkles,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

const GENERIC_TYPES = [
  "application/octet-stream",
  "application/zip",
  "application/x-zip-compressed",
];

export default function ResumeAnalyzer() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleFile = (selectedFile?: File) => {
    if (!selectedFile) return;

    setError("");
    setMessage("");
    

    const extension = selectedFile.name.split(".").pop()?.toLowerCase();

    // Browsers often report an empty or generic MIME type for .docx, so the
    // extension is the gate; the backend verifies the real file signature.
    if (
      !["pdf", "docx"].includes(extension || "") ||
      (selectedFile.type !== "" &&
        !ALLOWED_TYPES.includes(selectedFile.type) &&
        !GENERIC_TYPES.includes(selectedFile.type))
    ) {
      setError("Please upload a valid PDF or DOCX resume.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("File size must not exceed 10 MB.");
      return;
    }

    if (selectedFile.size === 0) {
      setError("The selected file is empty.");
      return;
    }

    setFile(selectedFile);
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setMessage("");
    

    if (!file) {
      setError("Please upload your resume first.");
      return;
    }

    if (!jobDescription.trim()) {
      setError("Please provide a job description.");
      return;
    }

    try {
      setLoading(true);
      setMessage("Parsing your resume and matching it to the job...");

      const { data, analysisId } = await analyzeResume(file, jobDescription);

      if (analysisId) {
        // Saved to the signed-in user's account by the backend.
        void refreshRemoteHistory();
        navigate(`/results/${analysisId}`);
      } else {
        // Signed out, or the server could not save: keep it in this browser.
        const saved = saveAnalysis(file.name, jobDescription, data);
        navigate(`/results/${saved.id}`);
      }
    } catch (err) {
      setError(getErrorMessage(err));
      setMessage("");
    } finally {
      setLoading(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8">

      {/* Page heading */}
      <section>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-text">
          Resume Intelligence
        </p>

        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg">
          Resume Analyzer
        </h1>

        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Upload your resume and compare it with a target job description.
          Discover your strengths, missing skills, and opportunities to
          improve your profile.
        </p>
      </section>

      <form onSubmit={handleSubmit} className="space-y-6">

        {/* Resume upload */}
        <section className="rounded-xl border border-border bg-surface p-6 sm:p-8">

          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-lg bg-surface-2 p-2.5 text-fg">
              <FileText size={20} />
            </div>

            <div>
              <h2 className="font-semibold text-fg">
                Upload your resume
              </h2>

              <p className="mt-1 text-xs text-muted">
                Step 01 · Select your document
              </p>
            </div>
          </div>

          {!file ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                handleFile(event.dataTransfer.files[0]);
              }}
              className="flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-border bg-bg px-5 py-12 text-center transition hover:border-accent hover:bg-surface-2"
            >
              <div className="mb-4 rounded-xl bg-surface-2 p-4 text-fg">
                <UploadCloud size={30} />
              </div>

              <p className="text-sm font-semibold text-fg">
                Drag and drop your resume here
              </p>

              <p className="mt-2 text-xs text-muted">
                or click to browse files
              </p>

              <span className="mt-5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs text-text">
                Browse files
              </span>

              <p className="mt-4 text-[11px] text-muted">
                Supported formats: PDF, DOCX · Maximum size: 10 MB
              </p>
            </button>
          ) : (
            <div className="flex items-center justify-between gap-4 rounded-xl border border-border-strong bg-surface-2 p-4">

              <div className="flex min-w-0 items-center gap-3">
                <div className="rounded-lg bg-surface p-3 text-fg">
                  <FileCheck2 size={22} />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-fg">
                    {file.name}
                  </p>

                  <p className="mt-1 text-xs text-text">
                    {formatFileSize(file.size)} · Ready for analysis
                  </p>
                </div>
              </div>

              <button
                type="button"
                aria-label="Remove resume"
                disabled={loading}
                onClick={() => {
                  setFile(null);
                  setError("");
                  setMessage("");
                  

                  if (fileInputRef.current) {
                    fileInputRef.current.value = "";
                  }
                }}
                className="rounded-lg p-2 text-text hover:bg-surface hover:text-fg disabled:opacity-40"
              >
                <X size={18} />
              </button>

            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="hidden"
            onChange={(event) =>
              handleFile(event.target.files?.[0])
            }
          />

        </section>

        {/* Job description */}
        <section className="rounded-xl border border-border bg-surface p-6 sm:p-8">

          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-lg bg-surface-2 p-2.5 text-fg">
              <BriefcaseBusiness size={20} />
            </div>

            <div>
              <h2 className="font-semibold text-fg">
                Job Description
              </h2>

              <p className="mt-1 text-xs text-muted">
                Step 02 · Define your target role
              </p>
            </div>
          </div>

          <div className="space-y-3">

            <label
              htmlFor="job-description"
              className="text-sm font-medium text-fg"
            >
              Paste the complete job description
            </label>

            <textarea
              id="job-description"
              value={jobDescription}
              disabled={loading}
              onChange={(event) => {
                setJobDescription(event.target.value);
                setError("");
                setMessage("");
                
              }}
              placeholder={`Paste the job description here...

Example:
We are looking for a React Developer with experience in JavaScript, TypeScript, REST APIs, Git, and responsive web development...`}
              rows={10}
              className="w-full resize-y rounded-lg border border-border bg-bg px-4 py-4 text-sm leading-6 text-fg outline-none placeholder:text-muted transition focus:border-accent"
            />

            <div className="flex justify-between text-xs text-muted">
              <span>
                {jobDescription.trim()
                  ? jobDescription.trim().split(/\s+/).length
                  : 0}{" "}
                words
              </span>

              <span>Provide as much detail as possible</span>
            </div>

          </div>
        </section>

        {/* Error and success messages */}
        {error && (
          <div className="flex items-start gap-3 rounded-lg border border-muted bg-surface-2 p-4 text-sm text-fg">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-fg" />
            {error}
          </div>
        )}

        {message && (
          <div className="flex items-start gap-3 rounded-lg border border-border-strong bg-surface-2 p-4 text-sm text-fg">
            {loading ? (
              <LoaderCircle size={18} className="mt-0.5 shrink-0 animate-spin text-fg" />
            ) : (
              <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-fg" />
            )}
            {message}
          </div>
        )}

        {/* Analysis action */}
        <section className="flex flex-col justify-between gap-5 rounded-xl border border-border bg-surface p-6 sm:flex-row sm:items-center">

          <div>
            <div className="flex items-center gap-2">
              <Sparkles size={17} className="text-fg" />

              <h3 className="text-sm font-semibold text-fg">
                Ready to evaluate your resume?
              </h3>
            </div>

            <p className="mt-2 text-xs leading-5 text-muted">
              Your resume is parsed, matched against the job description and scored.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#b82f68] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#a3265b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <LoaderCircle size={17} className="animate-spin" />
                Processing...
              </>
            ) : (
              <>
                Analyze Resume
                <ArrowRight size={17} />
              </>
            )}
          </button>

        </section>

      </form>

      <p className="text-center text-xs text-muted">
        Your documents are processed by the ATS.Lens backend.
      </p>

    </div>
  );
}