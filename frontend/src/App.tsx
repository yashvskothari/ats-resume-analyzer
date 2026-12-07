import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import MainLayout from "./components/layout/MainLayout";
import Dashboard from "./pages/Dashboard";
import ResumeAnalyzer from "./pages/ResumeAnalyzer";
import JobDescription from "./pages/JobDescription";
import AnalysisResults from "./pages/AnalysisResults";
import History from "./pages/History";
import Settings from "./pages/Settings";
import About from "./pages/About";
import Login from "./pages/Login";

function NotFound() {
  return (
    <div className="mx-auto max-w-md rounded-xl border border-border bg-surface p-8 text-center">
      <h1 className="text-2xl font-semibold text-fg">Page not found</h1>
      <Link to="/" className="mt-4 inline-block text-sm text-accent-strong hover:underline">
        Back to dashboard
      </Link>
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
          <Route path="/job-description" element={<JobDescription />} />
          <Route path="/results/:id" element={<AnalysisResults />} />
          <Route path="/history" element={<History />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/about" element={<About />} />
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
