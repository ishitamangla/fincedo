import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { applicationApi } from "../services/api";
import StatusBadge from "../components/StatusBadge";
import Field from "../components/Field";

const DOC_LABELS = {
  panCard: "PAN card",
  idAddressProof: "Identity and address proof",
  incomeProof: "Salary slips or income proof",
};

const fmtDate = (iso) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

function AgentReview() {
  const { id } = useParams();
  const { user } = useAuth();
  const [app, setApp] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [remark, setRemark] = useState("");
  const [remarkError, setRemarkError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => applicationApi.get(id).then(setApp).catch((e) => setLoadError(e.message));
  useEffect(() => { load(); }, [id]);

  const act = async (status) => {
    setActionError("");
    if (status === "Rejected" && remark.trim() === "") {
      setRemarkError("Give the customer a reason for rejecting");
      return;
    }
    setRemarkError("");
    setBusy(true);
    try {
      await applicationApi.decide(app.id, status, remark, user.name);
      setRemark("");
      await load();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loadError) {
    return (
      <div className="card empty">
        <h3>{loadError}</h3>
        <Link to="/agent" className="btn">Back to queue</Link>
      </div>
    );
  }
  if (!app) return <div className="loading">Loading...</div>;

  const finished = app.status === "Approved" || app.status === "Rejected";

  return (
    <div>
      <Link to="/agent" className="back-link">← Back to queue</Link>

      <div className="card app-card">
        <div className="app-head">
          <div>
            <h2>{app.product}</h2>
            <div className="app-meta">{app.id} · Applied {fmtDate(app.createdAt)}</div>
          </div>
          <StatusBadge status={app.status} />
        </div>

        <h3 className="section-title">Application details</h3>
        <dl className="app-summary">
          {Object.entries(app.summary).map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>

        <h3 className="section-title">KYC documents</h3>
        <ul className="file-list">
          {app.files.map((f) => (
            <li key={f.id}>
              <span className="file-name"><strong>{DOC_LABELS[f.key] || f.key}:</strong> {f.name}</span>
              <button className="btn-link" onClick={() => applicationApi.openDocument(app.id, f.id).catch((e) => setActionError(e.message))}>
                View
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="card app-card">
        <h3 className="section-title" style={{ marginTop: 0 }}>Decision</h3>

        {actionError && <div className="form-error">{actionError}</div>}

        {app.status === "Submitted" && (
          <>
            <p>This application has not been picked up yet. Starting the review lets the customer know it is being looked at.</p>
            <button className="btn" onClick={() => act("Under Review")} disabled={busy}>
              {busy ? "Please wait..." : "Start review"}
            </button>
          </>
        )}

        {app.status === "Under Review" && (
          <>
            <Field label="Remarks for the customer" error={remarkError}
              hint="Required when rejecting. Shown to the customer in their notification.">
              <textarea rows={3} value={remark}
                onChange={(e) => { setRemark(e.target.value); setRemarkError(""); }} />
            </Field>
            <div className="submit-row">
              <button className="btn btn-success" onClick={() => act("Approved")} disabled={busy}>Approve</button>
              <button className="btn btn-danger" onClick={() => act("Rejected")} disabled={busy}>Reject</button>
            </div>
          </>
        )}

        {finished && <p>This application has been <strong>{app.status.toLowerCase()}</strong>. No further action is needed.</p>}
      </div>

      <div className="card app-card">
        <h3 className="section-title" style={{ marginTop: 0 }}>History</h3>
        <ul className="history">
          {[...app.history].reverse().map((h, i) => (
            <li key={i}>
              <StatusBadge status={h.status} />
              <span className="app-meta">
                {fmtDate(h.at)}{h.by ? ` · by ${h.by}` : ""}
              </span>
              {h.remark && <p className="history-remark">“{h.remark}”</p>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default AgentReview;
