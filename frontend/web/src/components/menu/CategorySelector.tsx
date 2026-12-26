
import type { MenuCategory } from "../../types/menu.types";

interface Props {
  categories: MenuCategory[];
  value: string;
  onChange: (value: string) => void;
}

export default function CategorySelector({
  categories,
  value,
  onChange,
}: Props) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium">
        Menu Category *
      </label>

      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        className="w-full rounded-lg border p-3"
      >
        <option value="">Select category</option>

        {categories.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </select>
    </div>
  );
}
