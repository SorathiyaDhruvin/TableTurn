import { useState } from "react";
import { ApiError, api } from "../api";
import type { Menu, SoldOutItem } from "../types";

export const soldLabel = (i: Pick<SoldOutItem, "nameHi" | "nameEn" | "code">) =>
  [i.nameHi, i.nameEn].filter(Boolean).join(" / ") || i.code;

// Shown on every till and kitchen screen of the dhaba.
export function SoldOutStrip({ items }: { items: SoldOutItem[] }) {
  if (items.length === 0) return null;
  return (
    <p className="soldout-strip" role="status">
      <b>बिक गया · Sold out:</b> {items.map(soldLabel).join(" · ")}
    </p>
  );
}

// The sold-out switch, for the shift manager.
export function StockPanel({ menu, outletId, onChanged }: { menu: Menu; outletId: string; onChanged: () => Promise<void> }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function flip(id: string, soldOut: boolean) {
    setBusy(id);
    setError(null);
    try {
      await api(`/outlets/${outletId}/menu/${id}/availability`, { method: "PUT", body: { soldOut } });
      await onChanged();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not change it.");
    } finally {
      setBusy(null);
    }
  }

  const onSale = menu.categories.flatMap((c) => c.items);
  return (
    <details className="stock">
      <summary>बिक गया स्विच · Sold-out switch</summary>
      {error && <p role="alert" className="error">{error}</p>}
      <ul>
        {menu.soldOut.map((i) => (
          <li key={i.id} className="is-out">
            <span>{soldLabel(i)}</span>
            <button className="btn" disabled={busy === i.id} onClick={() => void flip(i.id, false)}>फिर से बिक्री · Back on sale</button>
          </li>
        ))}
        {onSale.map((i) => (
          <li key={i.id}>
            <span>{soldLabel(i)}</span>
            <button className="btn" disabled={busy === i.id} onClick={() => void flip(i.id, true)}>बिक गया · Sold out</button>
          </li>
        ))}
      </ul>
    </details>
  );
}
