
import type { MenuItem } from "../types/menu";

interface Props {
  item: MenuItem;
  onClose: () => void;
}

export default function MenuItemDetails({
  item,
  onClose
}: Props) {
  return (
    <div className="modal-overlay">
      <div className="menu-modal">

        <button
          className="close-button"
          onClick={onClose}
        >
          ✕
        </button>

        <h2>{item.name}</h2>

        <p><strong>Item Code:</strong> {item.code}</p>

        <p><strong>Category:</strong> {item.category}</p>

        <p>
          <strong>Kitchen Station:</strong>{" "}
          {item.station.name}
        </p>

        <p>
          <strong>Status:</strong>{" "}
          {item.active ? "Available" : "Unavailable"}
        </p>

        <h3>Portions and Outlet Prices</h3>

        {item.portions.map((portion) => (
          <div key={portion.id} className="portion-box">

            <h4>{portion.name}</h4>

            {portion.prices.map((price) => (
              <div key={price.id} className="price-row">
                <span>{price.outlet.name}</span>

                <span>
                  Open: ₹{Number(price.seatingArea === "OPEN"
                    ? price.price : 0).toFixed(2)}
                </span>

                <span>
                  {price.seatingArea === "AC"
                    ? `AC: ₹${Number(price.price).toFixed(2)}`
                    : ""}
                </span>
              </div>
            ))}

          </div>
        ))}

        <h3>Choices / Add-ons</h3>

        {item.choices.length > 0 ? (
          item.choices.map((choice) => (
            <p key={choice.id}>
              {choice.name} - ₹{Number(choice.extraPrice)}
            </p>
          ))
        ) : (
          <p>No additional choices specified in source file.</p>
        )}

        <h3>Time Slots</h3>

        {item.timeSlots.map((slot) => (
          <p key={slot.id}>
            {slot.name}: {slot.startTime} - {slot.endTime}
          </p>
        ))}

        {item.sourceRemark && (
          <p>
            <strong>Source remark:</strong> {item.sourceRemark}
          </p>
        )}

        <button
          className="primary-button"
          onClick={onClose}
        >
          Close
        </button>

      </div>
    </div>
  );
}
