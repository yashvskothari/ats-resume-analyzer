
import { useRef, useState } from "react";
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

// Node.js backend URL
const API_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

export default function ResumeAnalyzer() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<unknown>(null);

  const handleFile = (selectedFile?: File) => {
    if (!selectedFile) return;

    setError("");
    setMessage("");
    setAnalysisResult(null);

    const extension = selectedFile.name.split(".").pop()?.toLowerCase();

    if (
      !ALLOWED_TYPES.includes(selectedFile.type) ||
      !["pdf", "docx"].includes(extension || "")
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
    setAnalysisResult(null);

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
      setMessage("Uploading your resume and extracting information...");

      // Create multipart form data
      const formData = new FormData();

      // IMPORTANT: Backend expects the field name "file"
      formData.append("file", file);

      // Send resume to Node.js backend
      const response = await fetch(
        `${API_URL}/api/v1/resume/parse`,
        {
          method: "POST",
          body: formData,
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Resume processing failed."
        );
      }

      setAnalysisResult(result.data);
      setMessage("Resume parsed successfully!");

    } catch (err) {
      console.error("Resume analysis error:", err);

      if (err instanceof TypeError) {
        setError(
          "Unable to connect to the backend. Make sure your Node.js and Python servers are running."
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while processing your resume."
        );
      }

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
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C5F36A]">
          Resume Intelligence
        </p>

        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#F0F1E9]">
          Resume Analyzer
        </h1>

        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#929B90]">
          Upload your resume and compare it with a target job description.
          Discover your strengths, missing skills, and opportunities to
          improve your profile.
        </p>
      </section>

      <form onSubmit={handleSubmit} className="space-y-6">

        {/* Resume upload */}
        <section className="rounded-xl border border-[#343B32] bg-[#1B201C] p-6 sm:p-8">

          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-lg bg-[#293128] p-2.5 text-[#C5F36A]">
              <FileText size={20} />
            </div>

            <div>
              <h2 className="font-semibold text-[#F0F1E9]">
                Upload your resume
              </h2>

              <p className="mt-1 text-xs text-[#858D84]">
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
              className="flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-[#59634F] bg-[#202620] px-5 py-12 text-center transition hover:border-[#C5F36A] hover:bg-[#252D24]"
            >
              <div className="mb-4 rounded-xl bg-[#303B2B] p-4 text-[#C5F36A]">
                <UploadCloud size={30} />
              </div>

              <p className="text-sm font-semibold text-[#F0F1E9]">
                Drag and drop your resume here
              </p>

              <p className="mt-2 text-xs text-[#858D84]">
                or click to browse files
              </p>

              <span className="mt-5 rounded-md border border-[#41483F] px-3 py-1.5 text-xs text-[#A5ADA2]">
                Browse files
              </span>

              <p className="mt-4 text-[11px] text-[#737D72]">
                Supported formats: PDF, DOCX · Maximum size: 10 MB
              </p>
            </button>
          ) : (
            <div className="flex items-center justify-between gap-4 rounded-xl border border-[#48513F] bg-[#252D24] p-4">

              <div className="flex min-w-0 items-center gap-3">
                <div className="rounded-lg bg-[#303B2B] p-3 text-[#C5F36A]">
                  <FileCheck2 size={22} />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#F0F1E9]">
                    {file.name}
                  </p>

                  <p className="mt-1 text-xs text-[#929B90]">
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
                  setAnalysisResult(null);

                  if (fileInputRef.current) {
                    fileInputRef.current.value = "";
                  }
                }}
                className="rounded-lg p-2 text-[#A5ADA2] hover:bg-[#402D29] hover:text-[#E5A08A] disabled:opacity-40"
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
        <section className="rounded-xl border border-[#343B32] bg-[#1B201C] p-6 sm:p-8">

          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-lg bg-[#293128] p-2.5 text-[#C5F36A]">
              <BriefcaseBusiness size={20} />
            </div>

            <div>
              <h2 className="font-semibold text-[#F0F1E9]">
                Job Description
              </h2>

              <p className="mt-1 text-xs text-[#858D84]">
                Step 02 · Define your target role
              </p>
            </div>
          </div>

          <div className="space-y-3">

            <label
              htmlFor="job-description"
              className="text-sm font-medium text-[#D7DCD2]"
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
                setAnalysisResult(null);
              }}
              placeholder={`Paste the job description here...

Example:
We are looking for a React Developer with experience in JavaScript, TypeScript, REST APIs, Git, and responsive web development...`}
              rows={10}
              className="w-full resize-y rounded-lg border border-[#41483F] bg-[#151A16] px-4 py-4 text-sm leading-6 text-[#E7EADF] outline-none placeholder:text-[#687267] transition focus:border-[#A8CE65]"
            />

            <div className="flex justify-between text-xs text-[#737D72]">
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
          <div className="flex items-start gap-3 rounded-lg border border-[#70453B] bg-[#35251F] p-4 text-sm text-[#E5A08A]">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {message && (
          <div className="flex items-start gap-3 rounded-lg border border-[#48513F] bg-[#252D24] p-4 text-sm text-[#C5F36A]">
            {loading ? (
              <LoaderCircle size={18} className="mt-0.5 shrink-0 animate-spin" />
            ) : (
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            )}
            {message}
          </div>
        )}

        {/* Analysis action */}
        <section className="flex flex-col justify-between gap-5 rounded-xl border border-[#343B32] bg-[#1B201C] p-6 sm:flex-row sm:items-center">

          <div>
            <div className="flex items-center gap-2">
              <Sparkles size={17} className="text-[#C5F36A]" />

              <h3 className="text-sm font-semibold text-[#F0F1E9]">
                Ready to evaluate your resume?
              </h3>
            </div>

            <p className="mt-2 text-xs leading-5 text-[#858D84]">
              Your resume will be processed by the ATS extraction engine.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#C5F36A] px-6 py-3 text-sm font-semibold text-[#171A18] transition hover:bg-[#D5FF83] disabled:cursor-not-allowed disabled:opacity-60"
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

      {/* Parsed resume response */}
      {analysisResult !== null && (
        <section className="space-y-4 rounded-xl border border-[#48513F] bg-[#1B201C] p-6 sm:p-8">

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C5F36A]">
              AI Engine Response
            </p>

            <h2 className="mt-2 text-xl font-semibold text-[#F0F1E9]">
              Extracted Resume Data
            </h2>

            <p className="mt-2 text-sm text-[#929B90]">
              Your resume has been successfully processed. The following
              information was returned by the Python AI engine.
            </p>
          </div>

          <pre className="max-h-150 overflow-auto rounded-lg border border-[#343B32] bg-[#111612] p-4 text-xs leading-6 text-[#C5F36A]">
            {JSON.stringify(analysisResult, null, 2)}
          </pre>

        </section>
      )}

      <p className="text-center text-xs text-[#737D72]">
        Your documents are processed by the ATS.Lens backend.
      </p>

    </div>
  );
}
