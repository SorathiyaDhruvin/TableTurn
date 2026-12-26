
import type { KitchenStation } from "../../types/menu.types";

interface Props {
  stations: KitchenStation[];
  value: string;
  onChange: (value: string) => void;
}

export default function StationSelector({
  stations,
  value,
  onChange,
}: Props) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium">
        Kitchen Station *
      </label>

      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        className="w-full rounded-lg border p-3"
      >
        <option value="">Select station</option>

        {stations.map((station) => (
          <option key={station.id} value={station.id}>
            {station.name}
          </option>
        ))}
      </select>
    </div>
  );
}
