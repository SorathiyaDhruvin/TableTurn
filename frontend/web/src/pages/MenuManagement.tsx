
import { useEffect, useState } from "react";
import MenuTable from "../components/menu/MenuTable";
import { getMenuItems } from "../services/menuService";
import type { MenuItem } from "../types/menu.types";

export default function MenuManagement() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadMenu();
  }, []);

  async function loadMenu() {
    try {
      setLoading(true);
      setError("");
      const data = await getMenuItems();
      setItems(data);
    } catch {
      setError("Unable to load menu items.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Menu Management</h1>
          <p className="text-gray-500">
            Manage menu items, prices and configurations.
          </p>
        </div>

        <button
          onClick={loadMenu}
          className="rounded-lg bg-blue-600 px-4 py-2 text-white"
        >
          Refresh Menu
        </button>
      </div>

      <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border bg-white p-4">
          <p className="text-gray-500">Total Items</p>
          <h2 className="text-2xl font-bold">{items.length}</h2>
        </div>

        <div className="rounded-xl border bg-white p-4">
          <p className="text-gray-500">Available Items</p>
          <h2 className="text-2xl font-bold">
            {items.filter((item) => item.isAvailable).length}
          </h2>
        </div>

        <div className="rounded-xl border bg-white p-4">
          <p className="text-gray-500">Unavailable Items</p>
          <h2 className="text-2xl font-bold">
            {items.filter((item) => !item.isAvailable).length}
          </h2>
        </div>
      </div>

      {loading ? (
        <p>Loading menu...</p>
      ) : error ? (
        <p className="text-red-600">{error}</p>
      ) : (
        <MenuTable items={items} onEdit={(item) => {
          console.log("Selected menu item:", item);
        }} />
      )}
    </main>
  );
}
