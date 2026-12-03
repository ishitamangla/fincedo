import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ticketApi } from "../services/api";
import StatusBadge from "../components/StatusBadge";
import TicketThread from "../components/TicketThread";
import Field from "../components/Field";

function SupportTicket() {
  const { id } = useParams();
  const [ticket, setTicket] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    ticketApi.get(id).then(setTicket).catch((e) => setLoadError(e.message));
  }, [id]);

  const send = async (e) => {
    e.preventDefault();
    if (text.trim() === "") {
      setError("Write a message first");
      return;
    }
    setBusy(true);
    setError("");
    try {
      setTicket(await ticketApi.addMessage(id, text));
      setText("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loadError) {
    return (
      <div className="card empty">
        <h3>{loadError}</h3>
        <Link to="/support" className="btn">Back to support</Link>
      </div>
    );
  }
  if (!ticket) return <div className="loading">Loading...</div>;

  return (
    <div>
      <Link to="/support" className="back-link">← Back to support</Link>
      <div className="card app-card">
        <div className="app-head">
          <div>
            <h2>{ticket.subject}</h2>
            <div className="app-meta">{ticket.id}{ticket.applicationId ? ` · Application ${ticket.applicationId}` : ""}</div>
          </div>
          <StatusBadge status={ticket.status} />
        </div>
        <TicketThread messages={ticket.messages} />
      </div>

      {ticket.status === "Resolved" ? (
        <div className="card app-card"><p>This ticket has been resolved. Raise a new ticket if you need more help.</p></div>
      ) : (
        <form className="card app-card" onSubmit={send} noValidate>
          <Field label="Add a message" error={error}>
            <textarea rows={4} value={text} maxLength={2000}
              onChange={(e) => { setText(e.target.value); setError(""); }} />
          </Field>
          <button className="btn" disabled={busy}>{busy ? "Sending..." : "Send"}</button>
        </form>
      )}
    </div>
  );
}

export default SupportTicket;
