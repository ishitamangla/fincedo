import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { applicationApi } from "../services/api";
import StatusBadge from "../components/StatusBadge";

const fmtDate = (iso) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

function Tracker({ app }) {
  const reached = (s) => app.history.some((h) => h.status === s);
  const finalLabel = app.status === "Rejected" ? "Rejected" : "Approved";
  const steps = [
    { label: "Submitted", done: reached("Submitted"), cls: "" },
    { label: "Under Review", done: reached("Under Review"), cls: "" },
    { label: finalLabel, done: reached(finalLabel), cls: finalLabel.toLowerCase() },
  ];
  return (
    <div className="tracker">
      {steps.map((s, i) => (
        <div key={s.label} className={`tracker-step ${s.done ? "done " + s.cls : ""}`}>
          <div className="tracker-dot">{s.done ? "✓" : i + 1}</div>
          {s.label}
        </div>
      ))}
    </div>
  );
}

function MyApplications() {
  const { user } = useAuth();
  const location = useLocation();
  const [apps, setApps] = useState(null);
  const justSubmitted = location.state?.justSubmitted;

  useEffect(() => { applicationApi.list(user.id).then(setApps); }, [user.id]);

  return (
    <div>
      <div className="page-header">
        <h2>My Applications</h2>
        <p>Track the status of everything you have applied for.</p>
      </div>

      {justSubmitted && (
        <div className="form-success">
          Your {justSubmitted} application was submitted successfully. A bank agent will review it and you will be notified.
        </div>
      )}

      {apps === null && <div className="loading">Loading...</div>}

      {apps && apps.length === 0 && (
        <div className="card empty">
          <h3>No applications yet</h3>
          <p>Apply for a loan, credit card or savings account to get started.</p>
          <Link to="/dashboard" className="btn">Browse products</Link>
        </div>
      )}

      {apps && apps.map((app) => {
        const decision = [...app.history].reverse()
          .find((h) => (h.status === "Approved" || h.status === "Rejected") && h.remark);

        return (
          <div key={app.id} className="card app-card">
            <div className="app-head">
              <div>
                <h3>{app.product}</h3>
                <div className="app-meta">{app.id} · Applied {fmtDate(app.createdAt)}</div>
              </div>
              <StatusBadge status={app.status} />
            </div>

            <Tracker app={app} />

            <dl className="app-summary">
              {Object.entries(app.summary).map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>

            {decision && (
              <div className={"remark " + (decision.status === "Rejected" ? "remark-bad" : "remark-good")}>
                <strong>{decision.status === "Rejected" ? "Reason for rejection" : "Note from the bank"}</strong>
                <p>{decision.remark}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default MyApplications;
