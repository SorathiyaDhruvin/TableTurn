const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

export async function recoverKitchenTickets(
  outletId: string,
  stationId: string
) {
  const response = await fetch(
    `${API_URL}/api/kitchen/tickets/recover?stationId=${stationId}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "x-outlet-id": outletId,
      },
    }
  );

  if (!response.ok) {
    throw new Error("Failed to recover kitchen tickets");
  }

  return response.json();
}