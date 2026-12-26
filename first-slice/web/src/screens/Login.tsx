import { useState, type FormEvent } from "react";
import { ApiError, login } from "../api";
import type { Session } from "../types";

export function Login({ onSignedIn }: { onSignedIn: (s: Session) => void }) {
  const [loginId, setLoginId] = useState("");
  const [secret, setSecret] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      onSignedIn(await login(loginId.trim(), secret));
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 0
          ? "सर्वर से कनेक्शन नहीं है। / No connection to the server."
          : err instanceof ApiError && err.status === 429
            ? "बहुत ग़लत कोशिशें। 5 मिनट रुकें। / Too many tries. Wait 5 minutes."
            : "लॉगिन या पिन ग़लत है। / Wrong login or PIN.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <form className="login-card" onSubmit={submit}>
        <p className="brand">पिंड रसोई <span>Pind Rasoi</span></p>
        <h1>साइन इन <span>Sign in</span></h1>
        <label>
          लॉगिन / Login
          <input value={loginId} onChange={(e) => setLoginId(e.target.value)} autoCapitalize="none" autoComplete="username" required />
        </label>
        <label>
          पिन या पासवर्ड / PIN or password
          <input type="password" inputMode="text" value={secret} onChange={(e) => setSecret(e.target.value)} autoComplete="current-password" required />
        </label>
        {error && <p role="alert" className="error">{error}</p>}
        <button className="btn primary big" disabled={busy}>{busy ? "…" : "अंदर जाएँ · Enter"}</button>
      </form>
    </main>
  );
}
