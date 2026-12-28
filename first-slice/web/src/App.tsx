import { useCallback, useEffect, useState } from "react";
import { setToken, setUnauthorizedHandler } from "./api";
import { Captain } from "./screens/Captain";
import { Kitchen } from "./screens/Kitchen";
import { Login } from "./screens/Login";
import type { Session } from "./types";

const KEY = "tableturn.session";

function load(): Session | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function App() {
  // Session storage, not local storage: closing the tab on a shared tablet signs the captain out.
  const [session, setSession] = useState<Session | null>(() => {
    const s = load();
    setToken(s?.token ?? null);
    return s;
  });

  const signOut = useCallback(() => {
    sessionStorage.removeItem(KEY);
    setToken(null);
    setSession(null);
  }, []);

  useEffect(() => setUnauthorizedHandler(signOut), [signOut]);

  const signIn = (s: Session) => {
    sessionStorage.setItem(KEY, JSON.stringify(s));
    setToken(s.token);
    setSession(s);
  };

  if (!session) return <Login onSignedIn={signIn} />;
  const { role, station } = session.user;
  if (role === "KITCHEN_STATION" && station) return <Kitchen session={session} onSignOut={signOut} />;
  if (role === "CAPTAIN" || role === "MANAGER" || role === "CASHIER" || role === "ADMIN") {
    return <Captain session={session} onSignOut={signOut} />;
  }
  return (
    <main className="center-card">
      <h1>This screen is not ready for your role yet</h1>
      <p>Reports and the manager console arrive after the first slice.</p>
      <button className="btn" onClick={signOut}>Sign out</button>
    </main>
  );
}
