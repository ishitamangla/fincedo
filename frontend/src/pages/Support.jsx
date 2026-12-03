import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { applicationApi, ticketApi } from "../services/api";
import { fmtDate } from "../utils/format";
import Field from "../components/Field";
import StatusBadge from "../components/StatusBadge";

function Support() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState(null);
  const [apps, setApps] = useState([]);
  const [form, setForm] = useState({ subject: "", message: "", applicationId: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    ticketApi.list().then(setTickets);
    applicationApi.list().then(setApps);
  }, []);

  const change = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = {};
    if (form.subject.trim().length < 4) found.subject = "Enter a short subject";
    if (form.message.trim().length < 10) found.message = "Describe your issue in at least 10 characters";
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    setServerError("");
    try {
      const t = await ticketApi.create({
        subject: form.subject,
        message: form.message,
        applicationId: form.applicationId || null,
      });
      navigate(`/support/${t.id}`);
    } catch (err) {
      setServerError(err.message);
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Support</h2>
        <p>Raise a question or problem and our team will reply here.</p>
      </div>

      <form className="card app-card" onSubmit={submit} noValidate>
        <h3>New ticket</h3>
        {serverError && <div className="form-error">{serverError}</div>}
        <Field label="Subject" error={errors.subject}>
          <input type="text" name="subject" value={form.subject} onChange={change} maxLength={120} />
        </Field>
        <Field label="Related application (optional)">
          <select name="applicationId" value={form.applicationId} onChange={change}>
            <option value="">Not about a specific application</option>
            {apps.map((a) => (
              <option key={a.id} value={a.id}>{a.product} · {a.id}</option>
            ))}
          </select>
        </Field>
        <Field label="Message" error={errors.message}>
          <textarea name="message" rows={5} value={form.message} onChange={change} maxLength={2000} />
        </Field>
        <button className="btn" disabled={busy}>{busy ? "Sending..." : "Submit ticket"}</button>
      </form>

      <h3 className="section-title">Your tickets</h3>
      {tickets === null && <div className="loading">Loading...</div>}
      {tickets && tickets.length === 0 && (
        <div className="card empty"><p>You have not raised any tickets yet.</p></div>
      )}
      {tickets && tickets.map((t) => (
        <Link key={t.id} to={`/support/${t.id}`} className="card app-card ticket-row">
          <div>
            <h3>{t.subject}</h3>
            <div className="app-meta">{t.id} · {fmtDate(t.createdAt)} · {t.messages.length} message(s)</div>
          </div>
          <StatusBadge status={t.status} />
        </Link>
      ))}
    </div>
  );
}

export default Support;
