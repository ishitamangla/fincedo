import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ticketApi } from "../services/api";
import { fmtDate } from "../utils/format";
import StatusBadge from "../components/StatusBadge";

const TABS = [
  { key: "open", label: "Open", match: (t) => t.status !== "Resolved" },
  { key: "resolved", label: "Resolved", match: (t) => t.status === "Resolved" },
  { key: "all", label: "All", match: () => true },
];

function AgentTickets() {
  const [tickets, setTickets] = useState(null);
  const [tab, setTab] = useState("open");

  useEffect(() => { ticketApi.list().then(setTickets); }, []);

  const current = TABS.find((t) => t.key === tab);
  const rows = tickets ? tickets.filter(current.match) : [];

  return (
    <div>
      <div className="page-header">
        <h2>Support Tickets</h2>
        <p>Open a ticket to see the AI summary, sentiment and a suggested reply.</p>
      </div>

      <div className="tabs">
        {TABS.map((t) => (
          <button key={t.key} className={"tab" + (tab === t.key ? " active" : "")} onClick={() => setTab(t.key)}>
            {t.label}
            {tickets && <span className="tab-count">{tickets.filter(t.match).length}</span>}
          </button>
        ))}
      </div>

      <div className="card table-card">
        {tickets === null && <div className="loading">Loading...</div>}
        {tickets && rows.length === 0 && (
          <div className="empty"><h3>Nothing here</h3><p>No tickets in this list.</p></div>
        )}
        {rows.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Customer</th>
                  <th>Subject</th>
                  <th>Raised</th>
                  <th>Sentiment</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t.id}>
                    <td className="mono">{t.id}</td>
                    <td>{t.customerName}</td>
                    <td className="cell-wrap">{t.subject}</td>
                    <td>{fmtDate(t.createdAt)}</td>
                    <td>
                      {t.ai
                        ? <span className={"badge badge-s-" + t.ai.sentiment.toLowerCase()}>{t.ai.sentiment}</span>
                        : <span className="app-meta">Not analysed</span>}
                    </td>
                    <td><StatusBadge status={t.status} /></td>
                    <td><Link to={`/agent/tickets/${t.id}`} className="btn btn-outline btn-sm">Open</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default AgentTickets;
