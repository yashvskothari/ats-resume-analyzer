import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { AlertCircle, Eye, EyeOff, LoaderCircle } from "lucide-react";
import Card from "../components/common/Card";
import Button from "../components/common/Button";
import { signIn, signUp, useAuth } from "../auth/authStore";

const inputCls =
  "mt-2 w-full rounded-lg border border-border bg-bg px-4 py-3 text-sm text-fg outline-none placeholder:text-muted focus:border-fg";

export default function Login() {
  const navigate = useNavigate();
  const auth = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (auth.status === "signedIn") return <Navigate to="/" replace />;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    const failure =
      mode === "signin" ? await signIn(email, password) : await signUp(email, password, name);
    setBusy(false);
    if (failure) setError(failure);
    else navigate("/");
  };

  return (
    <div className="mx-auto max-w-md space-y-6">
      <section>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Account</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg">
          {mode === "signin" ? "Sign in" : "Create your account"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Signed-in analyses are saved to your account and available on any device. You can also
          keep using ATS-Lens without an account; history then stays in this browser.
        </p>
      </section>

      <Card>
        <form onSubmit={submit} className="space-y-5" noValidate>
          {mode === "signup" && (
            <div>
              <label htmlFor="name" className="text-sm font-medium text-fg">Name (optional)</label>
              <input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={inputCls} />
            </div>
          )}
          <div>
            <label htmlFor="email" className="text-sm font-medium text-fg">Email</label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={inputCls} />
          </div>
          <div>
            <label htmlFor="password" className="text-sm font-medium text-fg">Password</label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                className={`${inputCls} pr-12`}
              />
              <button type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 mt-1 -translate-y-1/2 rounded-md p-1 text-muted hover:text-fg">
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {mode === "signin" && <div className="mt-2 text-right"><button type="button" onClick={() => setError("Password reset will be available after email service configuration.")} className="text-xs font-medium text-accent-strong hover:underline">Forgot password?</button></div>}
            {mode === "signup" && <p className="mt-1 text-xs text-muted">At least 8 characters.</p>}
          </div>

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
              <AlertCircle size={16} className="mt-0.5 shrink-0" /> {error}
            </div>
          )}

          <Button type="submit" disabled={busy} className="w-full">
            {busy && <LoaderCircle size={16} className="animate-spin" />}
            {mode === "signin" ? "Sign in" : "Create account"}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-muted">
          {mode === "signin" ? "New here?" : "Already have an account?"}{" "}
          <button
            type="button"
            onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(""); }}
            className="font-medium text-accent-strong hover:underline"
          >
            {mode === "signin" ? "Create an account" : "Sign in"}
          </button>
        </p>
      </Card>
    </div>
  );
}
