import { useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { safePath, useAuth } from "@/lib/auth";
import { accountsEnabled } from "@/lib/neon";

export default function SignIn() {
  const { user, loading, sendLink } = useAuth();
  const [params] = useSearchParams();
  const next = safePath(params.get("next"));
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(
    params.has("error") ? "That sign-in link has expired or was already used. Enter your email for a new one." : "",
  );
  const savingFlow = next.startsWith("/build");

  if (loading) return <p className="p-16 text-center text-muted-foreground">Signing you in…</p>;
  if (user) return <Navigate to={next} replace />;

  const send = async (address: string) => {
    setBusy(true);
    setProblem("");
    try {
      await sendLink(address, next);
      setSentTo(address);
    } catch {
      setProblem("We couldn't send the link. Check the address and try again in a minute.");
    } finally {
      setBusy(false);
    }
  };

  const alert = problem && <p role="alert" className="mt-4 rounded-md bg-destructive/10 px-3 py-2 text-destructive">{problem}</p>;

  if (!accountsEnabled) {
    return <Panel title="Accounts are coming soon"><p className="mt-3 text-muted-foreground">You can still build and practice flows. They're kept in this browser.</p></Panel>;
  }

  if (sentTo) {
    return (
      <Panel title="Check your email">
        <p className="mt-3">We sent a sign-in link to <strong className="break-all">{sentTo}</strong>. It works for 15 minutes.</p>
        <p className="mt-3 text-muted-foreground">
          {savingFlow ? "Open it in this browser so we can finish saving your flow." : "Open it on the device you want to use."} Not there? Look in spam.
        </p>
        {alert}
        <div className="mt-6 flex flex-wrap gap-2">
          <Button variant="outline" disabled={busy} onClick={() => send(sentTo)}>{busy ? "Sending…" : "Send it again"}</Button>
          <Button variant="ghost" onClick={() => setSentTo(null)}>Use a different email</Button>
        </div>
      </Panel>
    );
  }

  return (
    <Panel title={savingFlow ? "Sign in to save your flow" : "Sign in"}>
      <p className="mt-3 text-muted-foreground">
        We'll email you a link. No password. New here? The same link sets up your account.
      </p>
      {alert}
      <form className="mt-6" onSubmit={(e) => { e.preventDefault(); void send(email.trim()); }}>
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" autoComplete="email" autoFocus required className="mt-2 h-12 md:text-base"
          value={email} onChange={(e) => setEmail(e.target.value)} />
        <Button type="submit" size="lg" className="mt-4 h-12 w-full text-base" disabled={busy}>
          {busy ? "Sending…" : "Email me a link"}
        </Button>
      </form>
    </Panel>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold">{title}</h1>
      {children}
    </div>
  );
}
