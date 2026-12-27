import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError, api } from "../api";
import type { Menu, Session, SoldOutItem, Station, Ticket } from "../types";
import { Names } from "./Names";
import { SoldOutStrip } from "./SoldOut";

const STATION_NAMES: Record<Station, { hi: string; en: string }> = {
  TANDOOR: { hi: "तंदूर", en: "Tandoor" },
  MAIN: { hi: "मुख्य रसोई", en: "Main kitchen" },
  HALWAI: { hi: "हलवाई", en: "Halwai" },
  CHAI: { hi: "चाय काउंटर", en: "Chai counter" },
};

const minutesSince = (iso: string, now: number) => Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));

export function Kitchen({ session, onSignOut }: { session: Session; onSignOut: () => void }) {
  const station = session.user.station!;
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [online, setOnline] = useState(true);
  const [updated, setUpdated] = useState<Date | null>(null);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState<string | null>(null);
  const [soldOut, setSoldOut] = useState<SoldOutItem[]>([]);
  const outletId = session.user.outletId;

  const refresh = useCallback(async () => {
    try {
      const res = await api<{ tickets: Ticket[] }>(`/kitchen/tickets?station=${station}`);
      setTickets(res.tickets);
      setOnline(true);
      setUpdated(new Date());
    } catch (e) {
      // Keep the last list on screen and say so (BRD R22). The next poll catches up.
      if (!(e instanceof ApiError) || e.status === 0 || e.status >= 500) setOnline(false);
    }
  }, [station]);

  useEffect(() => {
    void refresh();
    const poll = setInterval(() => void refresh(), 3000);
    const clock = setInterval(() => setNow(Date.now()), 15000);
    return () => {
      clearInterval(poll);
      clearInterval(clock);
    };
  }, [refresh]);

  // The kitchen sees what is sold out, so it can tell the captains.
  useEffect(() => {
    if (!outletId) return;
    const load = () => void api<Menu>(`/outlets/${outletId}/menu`).then((m) => setSoldOut(m.soldOut)).catch(() => {});
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [outletId]);

  async function ready(id: string) {
    setBusy(id);
    try {
      await api(`/kitchen/tickets/${id}/ready`, { method: "POST" });
      setTickets((list) => list.filter((t) => t.id !== id));
    } catch {
      setOnline(false);
    } finally {
      setBusy(null);
    }
  }

  // Tickets arrive oldest first. Items of one order sit together, in the order of the oldest item.
  const groups = useMemo(() => {
    const byOrder = new Map<string, Ticket[]>();
    for (const t of tickets) byOrder.set(t.orderId, [...(byOrder.get(t.orderId) ?? []), t]);
    return [...byOrder.values()];
  }, [tickets]);

  const name = STATION_NAMES[station];

  return (
    <div className="kitchen">
      <header className="k-top">
        <h1>
          {name.hi} <span>{name.en}</span>
        </h1>
        <div className="k-status">
          <span className={online ? "dot ok" : "dot bad"} aria-hidden />
          {online ? (
            <span>{tickets.length} टिकट · {tickets.length} open</span>
          ) : (
            <strong>कनेक्शन नहीं · No connection. Showing the last list.</strong>
          )}
          {updated && online && <small>{updated.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</small>}
        </div>
        <button className="btn ghost light" onClick={onSignOut}>Sign out</button>
      </header>

      <SoldOutStrip items={soldOut} />

      {groups.length === 0 ? (
        <p className="k-empty">कोई टिकट नहीं <span>No open tickets</span></p>
      ) : (
        <div className="k-grid">
          {groups.map((group) => {
            const first = group[0]!;
            return (
              <article key={first.orderId} className="k-card">
                <header>
                  <span className="k-table">टेबल <b>{first.tableNumber}</b></span>
                  <span className="k-meta">
                    {first.orderNumber}
                    <br />
                    {minutesSince(first.createdAt, now)} मिनट · min
                  </span>
                </header>
                <ul>
                  {group.map((t) => (
                    <li key={t.id}>
                      <span className="k-qty">{t.item.quantity}×</span>
                      <span className="k-item">
                        <Names hi={t.item.nameHi} en={t.item.nameEn} />
                        {t.item.portion !== "STANDARD" && <small>{t.item.portion === "HALF" ? "आधा · Half" : "पूरा · Full"}</small>}
                        {t.item.note && <em>✎ {t.item.note}</em>}
                      </span>
                      <button className="btn ready" disabled={busy === t.id} onClick={() => void ready(t.id)}>तैयार · Ready</button>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
