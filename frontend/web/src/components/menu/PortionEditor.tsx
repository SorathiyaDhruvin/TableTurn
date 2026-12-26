import type { MenuPortion, PortionType } from "../../types/menu.types";

interface PortionEditorProps {
  portions: MenuPortion[];
  onChange: (portions: MenuPortion[]) => void;
}

const availablePortions: PortionType[] = [
  "HALF",
  "FULL",
  "REGULAR",
];

export default function PortionEditor({
  portions,
  onChange,
}: PortionEditorProps) {
  const handleToggle = (portionName: PortionType) => {
    const exists = portions.some(
      (portion) => portion.name === portionName
    );

    if (exists) {
      onChange(
        portions.filter(
          (portion) => portion.name !== portionName
        )
      );
    } else {
      onChange([
        ...portions,
        {
          name: portionName,
          prices: [],
        },
      ]);
    }
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <h3 className="mb-1 text-lg font-semibold text-gray-800">
        Portions
      </h3>

      <p className="mb-4 text-sm text-gray-500">
        Select the portions available for this menu item.
      </p>

      <div className="flex flex-wrap gap-3">
        {availablePortions.map((portion) => {
          const selected = portions.some(
            (item) => item.name === portion
          );

          return (
            <label
              key={portion}
              className={`flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-3 ${
                selected
                  ? "border-orange-500 bg-orange-50 text-orange-700"
                  : "border-gray-200 bg-white text-gray-700"
              }`}
            >
              <input
                type="checkbox"
                checked={selected}
                onChange={() => handleToggle(portion)}
                className="h-4 w-4 accent-orange-600"
              />

              <span className="text-sm font-medium">
                {portion}
              </span>
            </label>
          );
        })}
      </div>

      {portions.length === 0 && (
        <p className="mt-3 text-sm text-red-500">
          Please select at least one portion.
        </p>
      )}
    </div>
  );
}