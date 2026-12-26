
import type { MenuChoice } from "../../types/menu.types";

interface Props {
  choices: MenuChoice[];
  onChange: (choices: MenuChoice[]) => void;
}

export default function ChoiceEditor({ choices, onChange }: Props) {
  function addChoice() {
    onChange([
      ...choices,
      {
        name: "",
        extraPrice: 0,
        isAvailable: true,
      },
    ]);
  }

  function updateChoice(
    index: number,
    field: keyof MenuChoice,
    value: string | number | boolean
  ) {
    onChange(
      choices.map((choice, i) =>
        i === index ? { ...choice, [field]: value } : choice
      )
    );
  }

  return (
    <section className="space-y-3 rounded-xl border bg-white p-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Choices & Add-ons</h3>
        <button
          type="button"
          onClick={addChoice}
          className="rounded-lg bg-blue-600 px-3 py-2 text-sm text-white"
        >
          + Add Choice
        </button>
      </div>

      {choices.map((choice, index) => (
        <div key={index} className="grid gap-3 rounded-lg bg-gray-50 p-3 md:grid-cols-4">
          <input
            value={choice.name}
            onChange={(e) =>
              updateChoice(index, "name", e.target.value)
            }
            placeholder="Choice name"
            className="rounded-lg border p-2"
          />

          <input
            value={choice.hindiName ?? ""}
            onChange={(e) =>
              updateChoice(index, "hindiName", e.target.value)
            }
            placeholder="Hindi name"
            className="rounded-lg border p-2"
          />

          <input
            type="number"
            min="0"
            step="0.01"
            value={choice.extraPrice}
            onChange={(e) =>
              updateChoice(index, "extraPrice", Number(e.target.value))
            }
            placeholder="Extra price"
            className="rounded-lg border p-2"
          />

          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={choice.isAvailable}
                onChange={(e) =>
                  updateChoice(index, "isAvailable", e.target.checked)
                }
              />
              Available
            </label>

            <button
              type="button"
              onClick={() =>
                onChange(choices.filter((_, i) => i !== index))
              }
              className="text-sm text-red-600"
            >
              Remove
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}
