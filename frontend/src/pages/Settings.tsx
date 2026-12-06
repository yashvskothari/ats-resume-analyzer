import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CircleCheck, CircleX, Moon, Sun, Trash2 } from "lucide-react";
import Card, { SectionTitle } from "../components/common/Card";
import Button from "../components/common/Button";
import { API_URL } from "../services/api";
import { checkHealth } from "../services/resumeService";
import { useHistory } from "../hooks/useHistory";
import { signOut, useAuth } from "../auth/authStore";
import { useTheme } from "../hooks/useTheme";

type State = "checking" | "up" | "down";

function Status({ label, state }: { label: string; state: State }) {
  const color = state === "up" ? "text-success" : state === "down" ? "text-danger" : "text-muted";
  const Icon = state === "up" ? CircleCheck : CircleX;
  return (
    <div className="flex items-center justify-between rounded-lg border border-border bg-bg px-4 py-3 text-sm">
      <span className="text-text">{label}</span>
      <span className={`flex items-center gap-2 ${color}`}>
        <Icon size={16} />
        {state === "checking" ? "Checking..." : state === "up" ? "Online" : "Unreachable"}
      </span>
    </div>
  );
}

export default function Settings() {
  const { entries, clear, source } = useHistory();
  const auth = useAuth();
  const { theme, setTheme } = useTheme();
  const [backend, setBackend] = useState<State>("checking");
  const [engine, setEngine] = useState<State>("checking");

  useEffect(() => {
    checkHealth()
      .then((h) => {
        setBackend("up");
        setEngine(h.aiEngine === "healthy" ? "up" : "down");
      })
      .catch(() => {
        setBackend("down");
        setEngine("down");
      });
  }, []);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Preferences</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg">Settings</h1>
      </section>

      <Card>
        <SectionTitle title="Account" />
        {auth.status === "signedIn" ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-fg">{auth.user?.name || auth.user?.email}</p>
              {auth.user?.name && <p className="truncate text-xs text-muted">{auth.user.email}</p>}
            </div>
            <Button variant="outline" onClick={signOut}>Sign out</Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-text">You are not signed in. History is kept only in this browser.</p>
            <Link to="/login"><Button>Sign in</Button></Link>
          </div>
        )}
      </Card>

      <Card>
        <SectionTitle title="Appearance" hint="Your choice is remembered in this browser." />
        <div className="flex gap-2">
          <Button variant={theme === "dark" ? "primary" : "outline"} onClick={() => setTheme("dark")} aria-pressed={theme === "dark"}>
            <Moon size={15} /> Dark
          </Button>
          <Button variant={theme === "light" ? "primary" : "outline"} onClick={() => setTheme("light")} aria-pressed={theme === "light"}>
            <Sun size={15} /> Light
          </Button>
        </div>
      </Card>

      <Card>
        <SectionTitle title="Service status" hint={`Backend URL: ${API_URL} (set VITE_API_BASE_URL to change)`} />
        <div className="space-y-2">
          <Status label="Node.js backend" state={backend} />
          <Status label="Python AI engine" state={engine} />
        </div>
      </Card>

      <Card>
        <SectionTitle title="Your data" hint={source === "server" ? "Analyses are saved to your account." : "Analyses are stored only in this browser."} />
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-text">{entries.length} saved {entries.length === 1 ? "analysis" : "analyses"}</p>
          <Button
            variant="danger"
            disabled={!entries.length}
            onClick={() => window.confirm("Delete all saved analyses?") && void clear()}
          >
            <Trash2 size={15} /> Delete history
          </Button>
        </div>
      </Card>

      <Card>
        <SectionTitle title="Privacy" />
        <p className="text-sm leading-6 text-muted">
          Uploaded files are processed in memory by the backend and AI engine and are never written to disk
          or logged. When you are signed in, the analysis result (including the extracted resume text and the
          job description) is saved to your account so you can reopen it; delete it any time from History.
        </p>
      </Card>
    </div>
  );
}
