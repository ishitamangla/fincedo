import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { validatePhone } from "../utils/validators";
import Field from "../components/Field";

function Profile() {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({
    name: user.name,
    phone: user.phone || "",
    address: user.address || "",
  });
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    setSaved(false);
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (form.name.trim() === "") newErrors.name = "Full name is required";
    if (form.phone.trim() !== "") {
      const phoneError = validatePhone(form.phone);
      if (phoneError) newErrors.phone = phoneError;
    }
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSaving(true);
    await updateProfile({ name: form.name.trim(), phone: form.phone.trim(), address: form.address.trim() });
    setSaving(false);
    setSaved(true);
  };

  return (
    <div>
      <div className="page-header">
        <h2>My Profile</h2>
        <p>These details pre-fill your application forms.</p>
      </div>

      <form className="card" onSubmit={handleSubmit} noValidate>
        {saved && <div className="form-success">Profile updated.</div>}

        <div className="grid-2">
          <Field label="Full name" error={errors.name}>
            <input type="text" name="name" value={form.name} onChange={handleChange} />
          </Field>
          <Field label="Email" hint="Email cannot be changed">
            <input type="email" value={user.email} disabled />
          </Field>
          <Field label="Mobile number" error={errors.phone}>
            <input type="text" name="phone" maxLength={10} inputMode="numeric"
              value={form.phone} onChange={handleChange} />
          </Field>
        </div>

        <Field label="Address" error={errors.address}>
          <textarea name="address" rows={3} value={form.address} onChange={handleChange} />
        </Field>

        <button type="submit" className="btn" disabled={saving}>
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </form>
    </div>
  );
}

export default Profile;
