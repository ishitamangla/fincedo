import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ticketApi } from "../services/api";
import { fmtDateTime } from "../utils/format";
import StatusBadge from "../components/StatusBadge";
import TicketThread from "../components/TicketThread";
import Field from "../components/Field";

function AgentTicket() {
  const { id } = useParams();
  const [ticket, setTicket] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [reply, setReply] = useState("");
  const [replyError, setReplyError] = useState("");
  const [actionError, setActionError] = useState("");
  const [analysing, setAnalysing] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    ticketApi.get(id).then(setTicket).catch((e) => setLoadError(e.message));
  }, [id]);

  const analyse = async () => {
    setAnalysing(true);
    setActionError("");
    try {
      setTicket(await ticketApi.analyze(id));
    } catch (err) {
      setActionError(err.message);
    } finally {
      setAnalysing(false);
    }
  };

  const send = async () => {
    if (reply.trim() === "") {
      setReplyError("Write a reply first");
      return;
    }
    setBusy(true);
    setActionError("");
    try {
      setTicket(await ticketApi.addMessage(id, reply));
      setReply("");
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const resolve = async () => {
    setBusy(true);
    setActionError("");
    try {
      setTicket(await ticketApi.resolve(id));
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
        <Link to="/agent/tickets" className="btn">Back to tickets</Link>
      </div>
    );
  }
  if (!ticket) return <div className="loading">Loading...</div>;

  const ai = ticket.ai;
  const resolved = ticket.status === "Resolved";

  return (
    <div>
      <Link to="/agent/tickets" className="back-link">← Back to tickets</Link>

      <div className="card app-card">
        <div className="app-head">
          <div>
            <h2>{ticket.subject}</h2>
            <div className="app-meta">
              {ticket.id} · {ticket.customerName}
              {ticket.applicationId && <> · <Link to={`/agent/applications/${ticket.applicationId}`}>Application {ticket.applicationId}</Link></>}
            </div>
          </div>
          <StatusBadge status={ticket.status} />
        </div>
        <TicketThread messages={ticket.messages} />
      </div>

      <div className="card app-card ai-panel">
        <div className="row-between">
          <h3 style={{ margin: 0 }}>AI assistant</h3>
          <button className="btn btn-outline btn-sm" onClick={analyse} disabled={analysing}>
            {analysing ? "Analysing..." : ai ? "Re-analyse" : "Analyse ticket"}
          </button>
        </div>

        {!ai && !analysing && <p className="field-hint">Run the analysis to get a summary, sentiment, a suggested reply and next actions.</p>}

        {ai && (
          <>
            <div className="ai-block">
              <div className="ai-label">Sentiment</div>
              <span className={"badge badge-s-" + ai.sentiment.toLowerCase()}>{ai.sentiment}</span>
              <span className="app-meta"> score {ai.sentimentScore.toFixed(2)}</span>
            </div>
            <div className="ai-block">
              <div className="ai-label">Summary</div>
              <p>{ai.summary}</p>
            </div>
            <div className="ai-block">
              <div className="ai-label">Next best actions</div>
              <ul className="ai-actions">
                {ai.nextBestActions.map((a, i) => <li key={i}>{a}</li>)}
              </ul>
            </div>
            <div className="ai-block">
              <div className="ai-label">Suggested reply</div>
              <pre className="ai-reply">{ai.suggestedReply}</pre>
              {!resolved && (
                <button className="btn btn-sm" onClick={() => { setReply(ai.suggestedReply); setReplyError(""); }}>
                  Use this reply
                </button>
              )}
            </div>
            {ai.analyzedAt && <div className="app-meta">Analysed {fmtDateTime(ai.analyzedAt)}</div>}
          </>
        )}
      </div>

      <div className="card app-card">
        <h3 style={{ marginTop: 0 }}>Reply</h3>
        {actionError && <div className="form-error">{actionError}</div>}
        {resolved ? (
          <p>This ticket is resolved.</p>
        ) : (
          <>
            <Field label="Message to the customer" error={replyError}>
              <textarea rows={6} value={reply} maxLength={2000}
                onChange={(e) => { setReply(e.target.value); setReplyError(""); }} />
            </Field>
            <div className="submit-row">
              <button className="btn" onClick={send} disabled={busy}>Send reply</button>
              <button className="btn btn-success" onClick={resolve} disabled={busy}>Mark resolved</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default AgentTicket;
