import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { notificationApi } from "../services/api";

const fmtDate = (iso) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function Notifications() {
  const { user } = useAuth();
  const [list, setList] = useState(null);

  const load = () => notificationApi.list(user.id).then(setList);
  useEffect(() => { load(); }, []);

  const markAllRead = async () => {
    await notificationApi.markAllRead(user.id);
    load();
  };

  const unread = list ? list.filter((n) => !n.read).length : 0;

  return (
    <div>
      <div className="row-between">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <h2>Notifications</h2>
          <p>{unread > 0 ? `${unread} unread` : "You are all caught up"}</p>
        </div>
        {unread > 0 && (
          <button className="btn btn-outline btn-sm" onClick={markAllRead}>Mark all as read</button>
        )}
      </div>

      <div className="card">
        {list === null && <div className="loading">Loading...</div>}
        {list && list.length === 0 && (
          <div className="empty">
            <h3>No notifications</h3>
            <p>Updates about your applications will appear here.</p>
          </div>
        )}
        {list && list.map((n) => (
          <div key={n.id} className={"notif" + (n.read ? "" : " unread")}>
            <span className="notif-dot" />
            <div>
              <p>{n.message}</p>
              <time>{fmtDate(n.createdAt)}</time>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Notifications;
