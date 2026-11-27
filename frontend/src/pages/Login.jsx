import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { validateLogin } from "../utils/validators";
import { homeFor } from "../utils/roles";
import Field from "../components/Field";

function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={homeFor(user)} replace />;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = validateLogin(form);
    setErrors(newErrors);
    setServerError("");
    if (Object.keys(newErrors).length > 0) return;

    setLoading(true);
    try {
      const u = await login(form);
      navigate(u.role === "agent" ? "/agent" : location.state?.from || "/dashboard", { replace: true });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="card auth-card">
        <div className="brand"><span className="brand-mark">Fincedo</span> Bank</div>
        <h2>Welcome back</h2>
        <p className="auth-sub">Log in to manage your applications</p>

        {serverError && <div className="form-error">{serverError}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <Field label="Email" error={errors.email}>
            <input type="email" name="email" placeholder="you@example.com"
              value={form.email} onChange={handleChange} autoComplete="email" />
          </Field>
          <Field label="Password" error={errors.password}>
            <input type="password" name="password" placeholder="Your password"
              value={form.password} onChange={handleChange} autoComplete="current-password" />
          </Field>
          <button type="submit" className="btn btn-block" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="auth-switch">
          No account? <Link to="/signup">Sign up</Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
