import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Camera, CircleCheck, CircleX, Eye, EyeOff, Moon, Sun, Trash2, UserRound, LockKeyhole } from "lucide-react";
import Card, { SectionTitle } from "../components/common/Card";
import Button from "../components/common/Button";
import { API_URL } from "../services/api";
import { checkHealth } from "../services/resumeService";
import { useHistory } from "../hooks/useHistory";
import { signOut, updateAuthUser, useAuth } from "../auth/authStore";
import { useTheme } from "../hooks/useTheme";
import { changePassword, updateProfile } from "../services/authService";
import { getErrorMessage } from "../services/api";

type State = "checking" | "up" | "down";
function Status({ label, state }: { label: string; state: State }) {
  const color = state === "up" ? "text-success" : state === "down" ? "text-danger" : "text-muted";
  const Icon = state === "up" ? CircleCheck : CircleX;
  return <div className="flex items-center justify-between rounded-lg border border-border bg-bg px-4 py-3 text-sm"><span className="text-text">{label}</span><span className={`flex items-center gap-2 ${color}`}><Icon size={16}/>{state === "checking" ? "Checking..." : state === "up" ? "Online" : "Unreachable"}</span></div>;
}

async function imageToDataUrl(file: File): Promise<string> {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) throw new Error("Choose a PNG, JPG or WEBP image.");
  if (file.size > 5 * 1024 * 1024) throw new Error("Choose an image smaller than 5 MB.");
  const source = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 320 / Math.max(source.width, source.height));
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to process this image.");
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  source.close();
  return canvas.toDataURL("image/jpeg", 0.78);
}

export default function Settings() {
  const { entries, clear, source } = useHistory();
  const auth = useAuth();
  const { theme, setTheme } = useTheme();
  const [backend, setBackend] = useState<State>("checking");
  const [engine, setEngine] = useState<State>("checking");
  const [name, setName] = useState(auth.user?.name ?? "");
  const [avatar, setAvatar] = useState<string | null>(auth.user?.avatarData ?? null);
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    checkHealth().then(h => { setBackend("up"); setEngine(h.aiEngine === "healthy" ? "up" : "down"); })
      .catch(() => { setBackend("down"); setEngine("down"); });
  }, []);

  useEffect(() => { setName(auth.user?.name ?? ""); setAvatar(auth.user?.avatarData ?? null); }, [auth.user?.name, auth.user?.avatarData]);

  const selectImage = async (file?: File) => {
    if (!file) return;
    setProfileError(""); setProfileMessage("");
    try { setAvatar(await imageToDataUrl(file)); }
    catch (error) { setProfileError(error instanceof Error ? error.message : "Unable to use this image."); }
  };

  const saveProfile = async () => {
    setProfileBusy(true); setProfileError(""); setProfileMessage("");
    try {
      const user = await updateProfile({ name, avatarData: avatar });
      updateAuthUser(user);
      setProfileMessage("Your profile has been updated.");
    } catch (error) { setProfileError(getErrorMessage(error)); }
    finally { setProfileBusy(false); }
  };

  const savePassword = async (event: FormEvent) => {
    event.preventDefault(); setPasswordError(""); setPasswordMessage("");
    if (newPassword !== confirmPassword) { setPasswordError("New password and confirmation do not match."); return; }
    if (newPassword.length < 8) { setPasswordError("Password must contain at least 8 characters."); return; }
    setPasswordBusy(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
      setPasswordMessage("Password changed successfully.");
    } catch (error) { setPasswordError(getErrorMessage(error)); }
    finally { setPasswordBusy(false); }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section><p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Preferences</p><h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg">Settings</h1><p className="mt-2 text-sm text-muted">Manage your profile, security and workspace preferences.</p></section>

      <Card>
        <SectionTitle title="Profile" hint="Update the name and picture associated with your ATS-Lens account."/>
        {auth.status === "signedIn" ? <>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="relative h-20 w-20 shrink-0">
              {avatar ? <img src={avatar} alt="Profile preview" className="h-20 w-20 rounded-full border border-border object-cover"/> : <div className="flex h-20 w-20 items-center justify-center rounded-full bg-surface-2 text-muted"><UserRound size={30}/></div>}
              <button type="button" onClick={() => fileRef.current?.click()} aria-label="Upload profile picture" className="absolute bottom-0 right-0 rounded-full border border-border bg-surface p-2 text-fg shadow hover:bg-surface-2"><Camera size={14}/></button>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={e => void selectImage(e.target.files?.[0])}/>
            </div>
            <div className="min-w-0 flex-1"><p className="text-sm font-medium text-fg">{auth.user?.email}</p><p className="mt-1 text-xs text-muted">PNG, JPG or WEBP. The image is resized before being saved.</p><div className="mt-2 flex gap-3"><button type="button" onClick={() => fileRef.current?.click()} className="text-xs font-medium text-accent-strong hover:underline">Change picture</button>{avatar && <button type="button" onClick={() => setAvatar(null)} className="text-xs text-danger hover:underline">Remove picture</button>}</div></div>
          </div>
          <div className="mt-5 max-w-md"><label className="mb-2 block text-xs font-medium text-text">Display name</label><input value={name} onChange={e => setName(e.target.value)} maxLength={80} placeholder="Your name" className="w-full rounded-lg border border-border bg-bg px-3 py-2.5 text-sm text-fg outline-none focus:border-accent"/></div>
          {(profileMessage || profileError) && <p className={`mt-3 text-xs ${profileError ? "text-danger" : "text-success"}`}>{profileError || profileMessage}</p>}
          <div className="mt-4"><Button onClick={() => void saveProfile()} disabled={profileBusy}>{profileBusy ? "Saving..." : "Save profile"}</Button></div>
        </> : <div className="flex items-center justify-between gap-4"><p className="text-sm text-text">Sign in to manage your profile.</p><Link to="/login"><Button>Sign in</Button></Link></div>}
      </Card>

      {auth.status === "signedIn" && <Card>
        <SectionTitle title="Password & security" hint="Use your current password to set a new one."/>
        <form onSubmit={savePassword} className="max-w-md space-y-3">
          {[["Current password",currentPassword,setCurrentPassword],["New password",newPassword,setNewPassword],["Confirm new password",confirmPassword,setConfirmPassword]].map(([label,value,setter]) => (
            <label key={label as string} className="block"><span className="mb-1.5 block text-xs font-medium text-text">{label as string}</span><input type={showPasswords ? "text" : "password"} value={value as string} onChange={e => (setter as (v:string)=>void)(e.target.value)} required minLength={label === "Current password" ? 1 : 8} maxLength={128} autoComplete={label === "Current password" ? "current-password" : "new-password"} className="w-full rounded-lg border border-border bg-bg px-3 py-2.5 text-sm text-fg outline-none focus:border-accent"/></label>
          ))}
          <button type="button" onClick={() => setShowPasswords(v => !v)} className="flex items-center gap-1.5 text-xs text-muted hover:text-fg">{showPasswords ? <EyeOff size={14}/> : <Eye size={14}/>} {showPasswords ? "Hide passwords" : "Show passwords"}</button>
          {(passwordMessage || passwordError) && <p className={`text-xs ${passwordError ? "text-danger" : "text-success"}`}>{passwordError || passwordMessage}</p>}
          <Button type="submit" disabled={passwordBusy}><LockKeyhole size={15}/>{passwordBusy ? "Updating..." : "Change password"}</Button>
        </form>
      </Card>}

      <Card>
        <SectionTitle title="Account"/>
        {auth.status === "signedIn" ? <div className="flex flex-wrap items-center justify-between gap-4"><div className="min-w-0"><p className="truncate text-sm font-medium text-fg">{auth.user?.name || auth.user?.email}</p>{auth.user?.name && <p className="truncate text-xs text-muted">{auth.user.email}</p>}</div><Button variant="outline" onClick={signOut}>Sign out</Button></div> : <div className="flex flex-wrap items-center justify-between gap-4"><p className="text-sm text-text">You are not signed in. History is kept only in this browser.</p><Link to="/login"><Button>Sign in</Button></Link></div>}
      </Card>

      <Card><SectionTitle title="Appearance" hint="Your choice is remembered in this browser."/><div className="flex gap-2"><Button variant={theme === "dark" ? "primary" : "outline"} onClick={() => setTheme("dark")} aria-pressed={theme === "dark"}><Moon size={15}/> Dark</Button><Button variant={theme === "light" ? "primary" : "outline"} onClick={() => setTheme("light")} aria-pressed={theme === "light"}><Sun size={15}/> Light</Button></div></Card>

      <Card><SectionTitle title="Service status" hint={`Backend URL: ${API_URL} (set VITE_API_BASE_URL to change)`}/><div className="space-y-2"><Status label="Node.js backend" state={backend}/><Status label="Python AI engine" state={engine}/></div></Card>

      <Card><SectionTitle title="Your data" hint={source === "server" ? "Analyses are saved to your account." : "Analyses are stored only in this browser."}/><div className="flex items-center justify-between gap-4"><p className="text-sm text-text">{entries.length} saved {entries.length === 1 ? "analysis" : "analyses"}</p><Button variant="danger" disabled={!entries.length} onClick={() => window.confirm("Delete all saved analyses?") && void clear()}><Trash2 size={15}/> Delete history</Button></div></Card>

      <Card><SectionTitle title="Privacy"/><p className="text-sm leading-6 text-muted">Uploaded files are processed in memory by the backend and AI engine and are never written to disk or logged. When you are signed in, the analysis result (including the extracted resume text and the job description) is saved to your account so you can reopen it; delete it any time from History.</p></Card>
    </div>
  );
}
