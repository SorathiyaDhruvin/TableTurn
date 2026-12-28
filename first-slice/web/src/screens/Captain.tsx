import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ApiError, api, newOrderId, rupees } from "../api";
import type { Area, Menu, MenuItem, Portion, SentOrder, Session, TableInfo } from "../types";
import { Names } from "./Names";
import { SoldOutStrip, StockPanel } from "./SoldOut";

interface Line {
  item: MenuItem;
  portion: Portion;
  quantity: number;
  note: string;
}

const portionLabel = (p: Portion["name"]) => (p === "HALF" ? "आधा · Half" : p === "FULL" ? "पूरा · Full" : "");

export function Captain({ session, onSignOut }: { session: Session; onSignOut: () => void }) {
  const outletId = session.user.outletId;
  const [menu, setMenu] = useState<Menu | null>(null);
  const [tables, setTables] = useState<TableInfo[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [table, setTable] = useState<TableInfo | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [lines, setLines] = useState<Map<string, Line>>(new Map());
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sent, setSent] = useState<SentOrder | null>(null);
  // One ID per order. If a send fails, the retry carries the same ID, so the
  // server cannot save the order twice. Any change to the order makes a new ID.
  const orderId = useRef<string | null>(null);

  const loadMenu = useCallback(async () => {
    if (!outletId) return;
    const m = await api<Menu>(`/outlets/${outletId}/menu`);
    setMenu(m);
    setCategoryId((cur) => (cur && m.categories.some((c) => c.id === cur) ? cur : (m.categories[0]?.id ?? null)));
  }, [outletId]);

  useEffect(() => {
    if (!outletId) {
      setLoadError("This login is not tied to one dhaba. Sign in as a captain or shift manager.");
      return;
    }
    Promise.all([loadMenu(), api<{ tables: TableInfo[] }>(`/outlets/${outletId}/tables`)])
      .then(([, t]) => setTables(t.tables))
      .catch((e: unknown) => setLoadError(e instanceof ApiError ? e.message : "Could not load the menu."));
    // Sold-out changes reach every till within a few seconds.
    const refresh = setInterval(() => void loadMenu().catch(() => {}), 10000);
    return () => clearInterval(refresh);
  }, [outletId, loadMenu]);

  const area: Area = table?.area ?? "OPEN";
  const category = menu?.categories.find((c) => c.id === categoryId);

  const total = useMemo(
    () => [...lines.values()].reduce((sum, l) => sum + (l.portion.ratesPaise[area] ?? 0) * l.quantity, 0),
    [lines, area],
  );
  const count = useMemo(() => [...lines.values()].reduce((n, l) => n + l.quantity, 0), [lines]);

  function changed(next: Map<string, Line>) {
    orderId.current = null;
    setSendError(null);
    setLines(next);
  }
  function add(item: MenuItem, portion: Portion) {
    const key = `${item.id}:${portion.id}`;
    const next = new Map(lines);
    const cur = next.get(key);
    next.set(key, cur ? { ...cur, quantity: Math.min(99, cur.quantity + 1) } : { item, portion, quantity: 1, note: "" });
    changed(next);
  }
  function step(key: string, delta: number) {
    const next = new Map(lines);
    const cur = next.get(key);
    if (!cur) return;
    if (cur.quantity + delta <= 0) next.delete(key);
    else next.set(key, { ...cur, quantity: Math.min(99, cur.quantity + delta) });
    changed(next);
  }
  function setNote(key: string, note: string) {
    const next = new Map(lines);
    const cur = next.get(key);
    if (cur) next.set(key, { ...cur, note });
    changed(next);
  }

  async function send() {
    if (!table || lines.size === 0 || sending) return;
    orderId.current ??= newOrderId();
    setSending(true);
    setSendError(null);
    try {
      const order = await api<SentOrder>("/orders", {
        method: "POST",
        body: {
          clientOrderId: orderId.current,
          tableId: table.id,
          takenAt: new Date().toISOString(),
          items: [...lines.values()].map((l) => ({
            menuItemId: l.item.id,
            portionId: l.portion.id,
            quantity: l.quantity,
            ...(l.note.trim() ? { note: l.note.trim() } : {}),
          })),
        },
      });
      setSent(order);
      setLines(new Map());
      orderId.current = null;
    } catch (e) {
      // First slice: no offline queue yet. The order stays on screen and is NOT sent.
      setSendError(
        e instanceof ApiError && e.status === 0
          ? "इंटरनेट नहीं है। ऑर्डर किचन को नहीं गया। फिर से दबाएँ। · No internet. The order was NOT sent. Tap Send again."
          : e instanceof ApiError
            ? e.message
            : "Could not send the order.",
      );
      void loadMenu().catch(() => {}); // an item may have just gone sold out
    } finally {
      setSending(false);
    }
  }

  if (loadError) {
    return (
      <main className="center-card">
        <h1>{loadError}</h1>
        <button className="btn" onClick={onSignOut}>Sign out</button>
      </main>
    );
  }

  return (
    <div className="captain">
      <header className="topbar">
        <div>
          <strong>{session.user.name}</strong>
          <span className="muted"> · Murthal</span>
        </div>
        <button className="btn ghost" onClick={onSignOut}>Sign out</button>
      </header>

      {menu && <SoldOutStrip items={menu.soldOut} />}

      {sent && (
        <section className="sent" role="status">
          <p className="sent-title">किचन को भेज दिया · Sent to kitchen</p>
          <p className="sent-no">{sent.orderNumber}</p>
          <p>टेबल {sent.tableNumber} · Table {sent.tableNumber} · {rupees(sent.totalPaise)}</p>
          <div className="row">
            <button className="btn primary big" onClick={() => setSent(null)}>टेबल {sent.tableNumber} पर और ऑर्डर · More for this table</button>
            <button className="btn big" onClick={() => { setSent(null); setTable(null); }}>दूसरी टेबल · Another table</button>
          </div>
        </section>
      )}

      {!sent && !table && (
        <section>
          <h2>टेबल चुनें <span>Choose a table</span></h2>
          {tables.length === 0 && <p className="muted">Loading…</p>}
          <div className="table-grid">
            {tables.map((t) => (
              <button key={t.id} className="table-btn" onClick={() => setTable(t)}>{t.tableNumber}</button>
            ))}
          </div>
        </section>
      )}

      {!sent && table && menu && (
        <div className="layout">
          <section className="menu">
            <div className="table-bar">
              <span className="table-chip">टेबल {table.tableNumber} <small>Table {table.tableNumber}</small></span>
              <button className="btn ghost" onClick={() => { setTable(null); setLines(new Map()); orderId.current = null; }}>बदलें · Change</button>
            </div>
            <nav className="tabs" aria-label="Categories">
              {menu.categories.map((c) => (
                <button key={c.id} className={c.id === categoryId ? "tab on" : "tab"} onClick={() => setCategoryId(c.id)}>
                  {c.nameHi ?? c.nameEn}
                  {c.nameHi && <small>{c.nameEn}</small>}
                </button>
              ))}
            </nav>
            <ul className="items">
              {category?.items.map((item) =>
                item.portions.map((p) => (
                  <li key={p.id}>
                    <button className="item" onClick={() => add(item, p)}>
                      <span className="item-names">
                        <Names hi={item.nameHi} en={item.nameEn} />
                        {portionLabel(p.name) && <small className="portion">{portionLabel(p.name)}</small>}
                      </span>
                      <span className="price">{rupees(p.ratesPaise[area] ?? 0)}</span>
                      <span className="plus" aria-hidden>+</span>
                    </button>
                  </li>
                )),
              )}
            </ul>
          </section>

          <aside className="cart" aria-label="Order">
            <h2>ऑर्डर <span>Order</span> {count > 0 && <b className="count">{count}</b>}</h2>
            {lines.size === 0 && <p className="muted">आइटम चुनें · Tap items to add</p>}
            <ul className="cart-lines">
              {[...lines.entries()].map(([key, l]) => (
                <li key={key}>
                  <div className="cart-row">
                    <Names hi={l.item.nameHi} en={l.item.nameEn} />
                    <span className="qty">
                      <button aria-label="Less" onClick={() => step(key, -1)}>−</button>
                      <b>{l.quantity}</b>
                      <button aria-label="More" onClick={() => step(key, 1)}>+</button>
                    </span>
                  </div>
                  <input className="note" placeholder="नोट · note (जैसे मक्खन)" value={l.note} maxLength={200} onChange={(e) => setNote(key, e.target.value)} />
                </li>
              ))}
            </ul>
            <p className="total">
              <span>कुल · Total <small>(GST शामिल · incl. GST)</small></span>
              <b>{rupees(total)}</b>
            </p>
            <p className="muted small">कीमत की पुष्टि सर्वर करता है · The server confirms the price.</p>
            {sendError && <p role="alert" className="error">{sendError}</p>}
            <button className="btn primary big" disabled={lines.size === 0 || sending} onClick={send}>
              {sending ? "भेज रहे हैं…" : "किचन को भेजें · Send to kitchen"}
            </button>
          </aside>
        </div>
      )}
      {!sent && menu && outletId && (session.user.role === "MANAGER" || session.user.role === "ADMIN") && (
        <StockPanel menu={menu} outletId={outletId} onChanged={loadMenu} />
      )}
    </div>
  );
}
