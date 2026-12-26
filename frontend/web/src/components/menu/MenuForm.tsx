import { useState } from "react";
import type { FormEvent } from "react";

import type {
  KitchenStation,
  MenuCategory,
  MenuChoice,
  MenuItem,
  MenuPortion,
  MenuTimeSlot,
  Outlet,
} from "../../types/menu.types";

import PortionEditor from "./PortionEditor";
import PriceEditor from "./PriceEditor";

interface MenuFormProps {
  outlets: Outlet[];
  categories: MenuCategory[];
  stations: KitchenStation[];
  initialData?: MenuItem;
  onSubmit: (data: MenuItem) => Promise<void>;
  onCancel: () => void;
}

export default function MenuForm({
  outlets,
  categories,
  stations,
  initialData,
  onSubmit,
  onCancel,
}: MenuFormProps) {
  const [name, setName] = useState(initialData?.name ?? "");
  const [hindiName, setHindiName] = useState(
    initialData?.hindiName ?? ""
  );
  const [description, setDescription] = useState(
    initialData?.description ?? ""
  );

  const [categoryId, setCategoryId] = useState(
    initialData?.categoryId ?? ""
  );

  const [stationId, setStationId] = useState(
    initialData?.stationId ?? ""
  );

  const [isAvailable, setIsAvailable] = useState(
    initialData?.isAvailable ?? true
  );

  const [isMRP, setIsMRP] = useState(
    initialData?.isMRP ?? false
  );

  const [mrpValue, setMrpValue] = useState(
    initialData?.mrpValue?.toString() ?? ""
  );

  const [portions, setPortions] = useState<MenuPortion[]>(
    initialData?.portions ?? []
  );

  const [choices, setChoices] = useState<MenuChoice[]>(
    initialData?.choices ?? []
  );

  const [timeSlots, setTimeSlots] = useState<MenuTimeSlot[]>(
    initialData?.timeSlots ?? []
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Menu item name is required.");
      return;
    }

    if (!categoryId || !stationId) {
      setError("Please select category and kitchen station.");
      return;
    }

    if (portions.length === 0) {
      setError("Please select at least one portion.");
      return;
    }

    if (
      portions.some((portion) =>
        outlets.some((outlet) =>
          ["OPEN", "AC"].some(
            (area) =>
              !portion.prices.some(
                (price) =>
                  price.outletId === outlet.id &&
                  price.area === area &&
                  Number.isFinite(price.price) &&
                  price.price >= 0
              )
          )
        )
      )
    ) {
      setError("Please enter valid prices for every outlet and area.");
      return;
    }

    if (isMRP && (!mrpValue || Number(mrpValue) <= 0)) {
      setError("Please enter a valid MRP value.");
      return;
    }

    const payload: MenuItem = {
      id: initialData?.id ?? "",
      name: name.trim(),
      hindiName: hindiName.trim() || null,
      description: description.trim() || null,
      categoryId,
      stationId,
      isAvailable,
      isMRP,
      mrpValue: isMRP ? Number(mrpValue) : null,
      portions,
      choices,
      timeSlots,
    };

    try {
      setLoading(true);
      await onSubmit(payload);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save menu item."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
    >
      <div>
        <h2 className="text-xl font-bold text-gray-800">
          {initialData ? "Edit Menu Item" : "Add Menu Item"}
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Configure menu details, portions and outlet prices.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Basic details */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Item Name *
          </label>

          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Paneer Butter Masala"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-orange-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Hindi Name
          </label>

          <input
            value={hindiName}
            onChange={(e) => setHindiName(e.target.value)}
            placeholder="Hindi item name"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-orange-500"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">
          Description
        </label>

        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          placeholder="Enter item description"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-orange-500"
        />
      </div>

      {/* Category and station */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Category *
          </label>

          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2"
          >
            <option value="">Select category</option>

            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Kitchen Station *
          </label>

          <select
            value={stationId}
            onChange={(e) => setStationId(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2"
          >
            <option value="">Select station</option>

            {stations.map((station) => (
              <option key={station.id} value={station.id}>
                {station.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Availability and MRP */}
      <div className="flex flex-wrap gap-6">
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={isAvailable}
            onChange={(e) => setIsAvailable(e.target.checked)}
            className="h-4 w-4 accent-orange-600"
          />
          Available
        </label>

        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={isMRP}
            onChange={(e) => setIsMRP(e.target.checked)}
            className="h-4 w-4 accent-orange-600"
          />
          MRP Item
        </label>
      </div>

      {isMRP && (
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Maximum Retail Price (₹) *
          </label>

          <input
            type="number"
            min="0"
            step="0.01"
            value={mrpValue}
            onChange={(e) => setMrpValue(e.target.value)}
            placeholder="Enter MRP"
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
          />

          <p className="mt-1 text-xs text-gray-500">
            MRP items par AC extra charge nahi lagna chahiye.
          </p>
        </div>
      )}

      {/* Portions */}
      <PortionEditor
        portions={portions}
        onChange={setPortions}
      />

      {/* Prices */}
      <PriceEditor
        portions={portions}
        outlets={outlets}
        onChange={setPortions}
      />

      {/* Save buttons */}
      <div className="flex justify-end gap-3 border-t border-gray-200 pt-5">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-gray-300 px-5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-orange-600 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading
            ? "Saving..."
            : initialData
              ? "Update Menu Item"
              : "Save Menu Item"}
        </button>
      </div>
    </form>
  );
}