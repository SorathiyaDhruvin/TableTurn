
import type { MenuTimeSlot } from "../../types/menu.types";

interface Props {
  timeSlots: MenuTimeSlot[];
  onChange: (slots: MenuTimeSlot[]) => void;
}

export default function TimeSlotEditor({
  timeSlots,
  onChange,
}: Props) {
  function addSlot() {
    onChange([
      ...timeSlots,
      {
        name: "",
        startTime: "",
        endTime: "",
        isAvailable: true,
      },
    ]);
  }

  function updateSlot(
    index: number,
    field: keyof MenuTimeSlot,
    value: string | boolean
  ) {
    onChange(
      timeSlots.map((slot, i) =>
        i === index ? { ...slot, [field]: value } : slot
      )
    );
  }

  return (
    <section className="space-y-3 rounded-xl border bg-white p-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Time Slots</h3>

        <button
          type="button"
          onClick={addSlot}
          className="rounded-lg bg-blue-600 px-3 py-2 text-sm text-white"
        >
          + Add Time Slot
        </button>
      </div>

      {timeSlots.map((slot, index) => (
        <div key={index} className="grid gap-3 rounded-lg bg-gray-50 p-3 md:grid-cols-5">
          <input
            value={slot.name}
            onChange={(e) =>
              updateSlot(index, "name", e.target.value)
            }
            placeholder="e.g. Breakfast"
            className="rounded-lg border p-2"
          />

          <label className="text-sm">
            Start
            <input
              type="time"
              value={slot.startTime}
              onChange={(e) =>
                updateSlot(index, "startTime", e.target.value)
              }
              className="mt-1 w-full rounded-lg border p-2"
            />
          </label>

          <label className="text-sm">
            End
            <input
              type="time"
              value={slot.endTime}
              onChange={(e) =>
                updateSlot(index, "endTime", e.target.value)
              }
              className="mt-1 w-full rounded-lg border p-2"
            />
          </label>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={slot.isAvailable}
              onChange={(e) =>
                updateSlot(index, "isAvailable", e.target.checked)
              }
            />
            Available
          </label>

          <button
            type="button"
            onClick={() =>
              onChange(timeSlots.filter((_, i) => i !== index))
            }
            className="text-sm text-red-600"
          >
            Remove
          </button>
        </div>
      ))}
    </section>
  );
}
