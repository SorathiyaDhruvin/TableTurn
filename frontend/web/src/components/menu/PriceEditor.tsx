import type {
  MenuPortion,
  Outlet,
  SeatingArea,
} from "../../types/menu.types";

interface PriceEditorProps {
  portions: MenuPortion[];
  outlets: Outlet[];
  onChange: (portions: MenuPortion[]) => void;
}

const areas: SeatingArea[] = ["OPEN", "AC"];

export default function PriceEditor({
  portions,
  outlets,
  onChange,
}: PriceEditorProps) {
  const updatePrice = (
    portionIndex: number,
    outletId: string,
    area: SeatingArea,
    value: string
  ) => {
    const updatedPortions = portions.map((portion, index) => {
      if (index !== portionIndex) return portion;

      const existingPrice = portion.prices.find(
        (price) =>
          price.outletId === outletId &&
          price.area === area
      );

      const newPrice = Number(value);

      const updatedPrices = existingPrice
        ? portion.prices.map((price) =>
            price.outletId === outletId &&
            price.area === area
              ? { ...price, price: newPrice }
              : price
          )
        : [
            ...portion.prices,
            {
              outletId,
              area,
              price: newPrice,
            },
          ];

      return {
        ...portion,
        prices: updatedPrices,
      };
    });

    onChange(updatedPortions);
  };

  if (portions.length === 0) {
    return (
      <div className="rounded-xl border bg-white p-5">
        <p className="text-sm text-gray-500">
          Select portions first to add prices.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5 rounded-xl border border-gray-200 bg-white p-5">
      <div>
        <h3 className="text-lg font-semibold text-gray-800">
          Outlet Pricing
        </h3>

        <p className="mt-1 text-sm text-gray-500">
          Enter OPEN and AC prices for each outlet.
        </p>
      </div>

      {portions.map((portion, portionIndex) => (
        <div
          key={portion.name}
          className="rounded-lg border border-gray-200 p-4"
        >
          <h4 className="mb-4 font-semibold text-orange-600">
            {portion.name} Portion
          </h4>

          <div className="space-y-4">
            {outlets.map((outlet) => (
              <div
                key={outlet.id}
                className="rounded-lg bg-gray-50 p-3"
              >
                <h5 className="mb-3 font-medium text-gray-800">
                  {outlet.name}
                </h5>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {areas.map((area) => {
                    const price = portion.prices.find(
                      (item) =>
                        item.outletId === outlet.id &&
                        item.area === area
                    );

                    return (
                      <div key={area}>
                        <label className="mb-1 block text-sm text-gray-600">
                          {area} Price (₹)
                        </label>

                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={price?.price ?? ""}
                          onChange={(event) =>
                            updatePrice(
                              portionIndex,
                              outlet.id,
                              area,
                              event.target.value
                            )
                          }
                          placeholder="Enter price"
                          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}