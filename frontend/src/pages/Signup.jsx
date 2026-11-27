import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { validateSignup } from "../utils/validators";
import { homeFor } from "../utils/roles";
import Field from "../components/Field";

function Signup() {
  const { user, signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={homeFor(user)} replace />;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = validateSignup(form);
    setErrors(newErrors);
    setServerError("");
    if (Object.keys(newErrors).length > 0) return;

    setLoading(true);
    try {
      await signup({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      navigate("/dashboard", { replace: true });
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
        <h2>Create your account</h2>
        <p className="auth-sub">Takes less than a minute</p>

        {serverError && <div className="form-error">{serverError}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <Field label="Full name" error={errors.name}>
            <input type="text" name="name" placeholder="Your full name"
              value={form.name} onChange={handleChange} autoComplete="name" />
          </Field>
          <Field label="Email" error={errors.email}>
            <input type="email" name="email" placeholder="you@example.com"
              value={form.email} onChange={handleChange} autoComplete="email" />
          </Field>
          <Field label="Password" error={errors.password}
            hint="At least 8 characters with uppercase, lowercase and a number">
            <input type="password" name="password" value={form.password}
              onChange={handleChange} autoComplete="new-password" />
          </Field>
          <Field label="Confirm password" error={errors.confirmPassword}>
            <input type="password" name="confirmPassword" value={form.confirmPassword}
              onChange={handleChange} autoComplete="new-password" />
          </Field>
          <button type="submit" className="btn btn-block" disabled={loading}>
            {loading ? "Creating account..." : "Sign Up"}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/">Login</Link>
        </p>
      </div>
    </div>
  );
}

export default Signup;
