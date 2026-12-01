import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { applicationApi } from "../services/api";
import StatusBadge from "../components/StatusBadge";

const fmtDate = (iso) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric" });

const TABS = [
  { key: "pending", label: "Needs action", match: (a) => a.status === "Submitted" || a.status === "Under Review" },
  { key: "approved", label: "Approved", match: (a) => a.status === "Approved" },
  { key: "rejected", label: "Rejected", match: (a) => a.status === "Rejected" },
  { key: "all", label: "All", match: () => true },
];

function AgentQueue() {
  const [apps, setApps] = useState(null);
  const [tab, setTab] = useState("pending");

  useEffect(() => { applicationApi.listAll().then(setApps); }, []);

  const current = TABS.find((t) => t.key === tab);
  const rows = apps
    ? apps.filter(current.match).sort((a, b) =>
        tab === "pending" ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt))
    : [];

  return (
    <div>
      <div className="page-header">
        <h2>Applications Queue</h2>
        <p>Review customer applications and approve or reject them.</p>
      </div>

      <div className="tabs">
        {TABS.map((t) => (
          <button key={t.key} className={"tab" + (tab === t.key ? " active" : "")} onClick={() => setTab(t.key)}>
            {t.label}
            {apps && <span className="tab-count">{apps.filter(t.match).length}</span>}
          </button>
        ))}
      </div>

      <div className="card table-card">
        {apps === null && <div className="loading">Loading...</div>}

        {apps && rows.length === 0 && (
          <div className="empty">
            <h3>Nothing here</h3>
            <p>No applications in this list.</p>
          </div>
        )}

        {rows.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Application</th>
                  <th>Applicant</th>
                  <th>Product</th>
                  <th>Applied</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id}>
                    <td className="mono">{a.id}</td>
                    <td>{a.applicantName}</td>
                    <td>{a.product}</td>
                    <td>{fmtDate(a.createdAt)}</td>
                    <td><StatusBadge status={a.status} /></td>
                    <td>
                      <Link to={`/agent/applications/${a.id}`} className="btn btn-outline btn-sm">
                        {a.status === "Approved" || a.status === "Rejected" ? "View" : "Review"}
                      </Link>
                    </td>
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

export default AgentQueue;
