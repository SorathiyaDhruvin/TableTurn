import type { MenuItem } from "../../types/menu.types";

type Props = {
  items: MenuItem[];
  onEdit: (item: MenuItem) => void;
};

export default function MenuTable({ items, onEdit }: Props) {
  return (
    <div className="overflow-x-auto rounded-xl border bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-gray-100">
          <tr>
            <th className="p-3">Item</th>
            <th className="p-3">Station</th>
            <th className="p-3">Portions</th>
            <th className="p-3">Choices</th>
            <th className="p-3">Status</th>
            <th className="p-3">Action</th>
          </tr>
        </thead>

        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-t">
              <td className="p-3">
                <strong>{item.name}</strong>
                {item.hindiName && (
                  <p className="text-gray-500">
                    {item.hindiName}
                  </p>
                )}
              </td>

              <td className="p-3">
                {item.station?.name ?? "Not assigned"}
              </td>

              <td className="p-3">
                {item.portions.map((p) => p.name).join(", ")}
              </td>

              <td className="p-3">{item.choices.length}</td>

              <td className="p-3">
                {item.isAvailable ? "Available" : "Unavailable"}
              </td>

              <td className="p-3">
                <button
                  onClick={() => onEdit(item)}
                  className="rounded bg-blue-600 px-3 py-1 text-white"
                >
                  Edit
                </button>
              </td>
            </tr>
          ))}

          {items.length === 0 && (
            <tr>
              <td colSpan={6} className="p-6 text-center text-gray-500">
                No menu items found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
