
import { useEffect, useState } from "react";

import {
  fetchMenu,
  fetchMenuItem,
  fetchOutlets,
} from "../services/menuApi";

import type { OutletOption } from "../services/menuApi";
import type { MenuItem } from "../types/menu";

import MenuItemDetails from "../components/MenuItemDetails";

export default function MenuManagement() {
  const [outlets, setOutlets] = useState<OutletOption[]>([]);
  const [outletId, setOutletId] = useState("");

  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [selectedItem, setSelectedItem] =
    useState<MenuItem | null>(null);

  const [loadingOutlets, setLoadingOutlets] = useState(true);
  const [loadingMenu, setLoadingMenu] = useState(false);
  const [loadingItem, setLoadingItem] = useState(false);

  const [error, setError] = useState("");

  // Load outlets from backend
  useEffect(() => {
    let cancelled = false;

    async function loadOutlets() {
      try {
        setLoadingOutlets(true);
        setError("");

        const result = await fetchOutlets();

        if (cancelled) return;

        setOutlets(result);

        if (result.length > 0) {
          setOutletId(result[0].id);
        } else {
          setError("No outlets found.");
        }
      } catch (err) {
        if (!cancelled) {
          setError("Unable to load outlets. Check backend connection.");
        }
      } finally {
        if (!cancelled) {
          setLoadingOutlets(false);
        }
      }
    }

    loadOutlets();

    return () => {
      cancelled = true;
    };
  }, []);

  // Load menu whenever selected outlet changes
  useEffect(() => {
    if (!outletId) {
      setMenu([]);
      return;
    }

    let cancelled = false;

    async function loadMenu() {
      try {
        setLoadingMenu(true);
        setError("");
        setMenu([]);
        setSelectedItem(null);

        const result = await fetchMenu(outletId);

        if (!cancelled) {
          setMenu(result.data);
        }
      } catch (err) {
        if (!cancelled) {
          setMenu([]);
          setError("Unable to load menu. Check backend connection.");
        }
      } finally {
        if (!cancelled) {
          setLoadingMenu(false);
        }
      }
    }

    loadMenu();

    return () => {
      cancelled = true;
    };
  }, [outletId]);

  // Open menu item details
  async function openItem(id: string) {
    try {
      setLoadingItem(true);
      setError("");

      const item = await fetchMenuItem(id);

      setSelectedItem(item);
    } catch (err) {
      setError("Unable to open menu item.");
    } finally {
      setLoadingItem(false);
    }
  }

  const categoryCount = new Set(
    menu.map((item) => item.category)
  ).size;

  const stationCount = new Set(
    menu.map((item) => item.station?.name).filter(Boolean)
  ).size;

  return (
    <div className="menu-container">

      <div className="menu-header">
        <div>
          <h1>Menu Management</h1>
          <p>Pind Rasoi - TableTurn</p>
        </div>

        <select
          value={outletId}
          onChange={(event) => setOutletId(event.target.value)}
          disabled={loadingOutlets || outlets.length === 0}
        >
          {outlets.map((outlet) => (
            <option key={outlet.id} value={outlet.id}>
              {outlet.name}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <div className="menu-summary">
        <div>
          <h3>{menu.length}</h3>
          <p>Menu Items</p>
        </div>

        <div>
          <h3>{categoryCount}</h3>
          <p>Categories</p>
        </div>

        <div>
          <h3>{stationCount}</h3>
          <p>Kitchen Stations</p>
        </div>
      </div>

      {loadingOutlets && <p>Loading outlets...</p>}

      {loadingMenu && <p>Loading menu...</p>}

      {!loadingOutlets &&
        !loadingMenu &&
        !error &&
        outletId &&
        menu.length === 0 && (
          <p>No menu items found for this outlet.</p>
        )}

      {!loadingMenu && menu.length > 0 && (
        <div className="menu-grid">
          {menu.map((item) => (
            <div className="menu-card" key={item.id}>
              <span className="category">
                {item.category}
              </span>

              <h3>{item.name}</h3>

              <p>
                Kitchen: {item.station?.name ?? "Not assigned"}
              </p>

              <p>
                Portions:{" "}
                {item.portions?.map((portion) => portion.name).join(", ") ||
                  "No portions"}
              </p>

              <p>
                Choices: {item.choices?.length ?? 0}
              </p>

              <p>
                Time:{" "}
                {item.timeSlots?.map((slot) => slot.name).join(", ") ||
                  "Not specified"}
              </p>

              <button
                type="button"
                onClick={() => openItem(item.id)}
                disabled={loadingItem}
              >
                {loadingItem ? "Loading..." : "View Details"}
              </button>
            </div>
          ))}
        </div>
      )}

      {selectedItem && (
        <MenuItemDetails
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
        />
      )}

    </div>
  );
}
