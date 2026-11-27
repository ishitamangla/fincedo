const BASE = import.meta.env.VITE_API_URL || "http://localhost:5080/api";

const token = () => {
  try { return JSON.parse(sessionStorage.getItem("fincedo_session"))?.token || ""; } catch { return ""; }
};

async function request(path, { method = "GET", body, form } = {}) {
  const headers = {};
  const t = token();
  if (t) headers.Authorization = `Bearer ${t}`;
  if (body) headers["Content-Type"] = "application/json";

  let res;
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: form ?? (body ? JSON.stringify(body) : undefined) });
  } catch {
    throw new Error("Cannot reach the server. Please try again in a moment.");
  }
  if (res.status === 204) return null;
  if (res.status === 429) throw new Error("Too many attempts. Please wait a minute and try again.");

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const firstValidation = data?.errors && Object.values(data.errors)[0]?.[0];
    throw new Error(data?.message || firstValidation || `Request failed (${res.status})`);
  }
  return data;
}

export const authApi = {
  register: ({ name, email, password }) => request("/auth/register", { method: "POST", body: { name, email, password } }),
  login: ({ email, password }) => request("/auth/login", { method: "POST", body: { email, password } }),
  updateProfile: (_userId, changes) => request("/auth/profile", { method: "PUT", body: changes }),
};

export const notificationApi = {
  list: () => request("/notifications"),
  markAllRead: () => request("/notifications/read-all", { method: "POST" }),
};

export const applicationApi = {
  create(_userId, { product, summary, documents }) {
    const form = new FormData();
    form.append("product", product);
    form.append("summary", JSON.stringify(summary));
    for (const [key, files] of Object.entries(documents)) files.forEach((f) => form.append(key, f));
    return request("/applications", { method: "POST", form });
  },
  list: () => request("/applications"),
  listAll: () => request("/applications/all"),
  get: (appId) => request(`/applications/${appId}`),
  decide: (appId, status, remark) =>
    request(`/applications/${appId}/decision`, { method: "POST", body: { status, remark } }),

  async openDocument(appId, docId) {
    const res = await fetch(`${BASE}/applications/${appId}/documents/${docId}`, {
      headers: { Authorization: `Bearer ${token()}` },
    });
    if (!res.ok) throw new Error("Could not download the file");
    window.open(URL.createObjectURL(await res.blob()), "_blank");
  },
};

export const ticketApi = {
  create: ({ subject, message, applicationId }) =>
    request("/tickets", { method: "POST", body: { subject, message, applicationId } }),
  list: () => request("/tickets"),
  get: (id) => request(`/tickets/${id}`),
  addMessage: (id, text) => request(`/tickets/${id}/messages`, { method: "POST", body: { text } }),
  analyze: (id) => request(`/tickets/${id}/analyze`, { method: "POST" }),
  resolve: (id) => request(`/tickets/${id}/resolve`, { method: "POST" }),
};
