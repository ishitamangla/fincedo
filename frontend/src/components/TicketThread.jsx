import { fmtDateTime } from "../utils/format";

function TicketThread({ messages }) {
  return (
    <div className="thread">
      {messages.map((m, i) => (
        <div key={i} className={"msg msg-" + m.authorRole}>
          <div className="msg-head">
            <strong>{m.authorName}</strong>
            <span className="app-meta">{m.authorRole === "agent" ? "Support" : "Customer"} · {fmtDateTime(m.at)}</span>
          </div>
          <p>{m.text}</p>
        </div>
      ))}
    </div>
  );
}

export default TicketThread;
