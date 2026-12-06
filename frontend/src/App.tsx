
import { BrowserRouter, Routes, Route } from "react-router-dom";
import MainLayout from "./components/layout/MainLayout";
import Dashboard from "./pages/Dashboard";
import ResumeAnalyzer from "./pages/ResumeAnalyzer";

function ComingSoon({ title }: { title: string }) {
  return (
    <div className="rounded-xl border border-[#343B32] bg-[#1B201C] p-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-[#C5F36A]">
        Under development
      </p>
      <h1 className="mt-3 text-2xl font-semibold text-[#F0F1E9]">{title}</h1>
      <p className="mt-2 text-sm text-[#929B90]">
        This section will be implemented in an upcoming development milestone.
      </p>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Dashboard />} />
<Route path="/analyzer" element={<ResumeAnalyzer />} />
          <Route
            path="/job-description"
            element={<ComingSoon title="Job Description Analyzer" />}
          />
          <Route
            path="/history"
            element={<ComingSoon title="Analysis History" />}
          />
          <Route
            path="/settings"
            element={<ComingSoon title="Settings" />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
