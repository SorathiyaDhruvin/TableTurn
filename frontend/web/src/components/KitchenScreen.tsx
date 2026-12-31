
import { useKitchenTickets } from "../hooks/useKitchenTickets";
import "../index.css";

interface Props {
  outletId: string;
  stationId: string;
}

export default function KitchenScreen({
  outletId,
  stationId,
}: Props) {
  const { tickets, connected, loading, error } =
    useKitchenTickets(outletId, stationId);

  return (
    <main className="kitchen-dashboard">
      <header className="kitchen-header">
        <div>
          <span className="kitchen-label">TABLETURN • KITCHEN</span>
          <h1>Kitchen Dashboard</h1>
          <p className="kitchen-subtitle">
            Manage and monitor incoming orders
          </p>
        </div>

        <div className={`connection-status ${connected ? "online" : "offline"}`}>
          <span className="status-dot"></span>
          {connected ? "Connected" : "Disconnected"}
        </div>
      </header>

      <section className="kitchen-stats">
        <div className="stat-card">
          <span>Total Tickets</span>
          <strong>{tickets.length}</strong>
        </div>

        <div className="stat-card">
          <span>Waiting</span>
          <strong>
            {tickets.filter((ticket) => ticket.status === "WAITING").length}
          </strong>
        </div>

        <div className="stat-card">
          <span>Preparing</span>
          <strong>
            {tickets.filter((ticket) => ticket.status === "PREPARING").length}
          </strong>
        </div>

        <div className="stat-card">
          <span>Ready</span>
          <strong>
            {tickets.filter((ticket) => ticket.status === "READY").length}
          </strong>
        </div>
      </section>

      <section className="tickets-section">
        <div className="tickets-heading">
          <div>
            <h2>Active Kitchen Tickets</h2>
            <p>Orders assigned to your kitchen station</p>
          </div>

          <span className="ticket-count">
            {tickets.length} Tickets
          </span>
        </div>

        {loading && (
          <div className="dashboard-message">
            <span className="loader"></span>
            Loading tickets...
          </div>
        )}

        {error && (
          <div className="dashboard-message error-message">
            {error}
          </div>
        )}

        {!loading && !error && tickets.length === 0 && (
          <div className="empty-state">
            <div className="empty-icon">🍽️</div>
            <h3>No active tickets</h3>
            <p>New kitchen orders will appear here automatically.</p>
          </div>
        )}

        {!loading && tickets.length > 0 && (
          <div className="tickets-grid">
            {tickets.map((ticket) => (
              <article className="ticket-card" key={ticket.id}>
                <div className="ticket-top">
                  <div>
                    <span className="ticket-label">ORDER ID</span>
                    <h3>{ticket.orderId}</h3>
                  </div>

                  <span className={`ticket-status ${ticket.status.toLowerCase()}`}>
                    {ticket.status}
                  </span>
                </div>

                <div className="ticket-divider"></div>

                <div className="ticket-details">
                  <div>
                    <span>Ticket ID</span>
                    <strong>{ticket.id}</strong>
                  </div>
                </div>

                <div className="ticket-footer">
                  <span>Kitchen Ticket</span>
                  <span className="ticket-indicator">●</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
