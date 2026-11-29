import Field from "./Field";

function PersonalDetailsSection({ form, errors, onChange }) {
  return (
    <section className="form-section">
      <h3>Personal Details</h3>
      <div className="grid-2">
        <Field label="Full name" error={errors.fullName}>
          <input type="text" name="fullName" placeholder="As per PAN card"
            value={form.fullName} onChange={onChange} />
        </Field>

        <Field label="Date of birth" error={errors.dob}>
          <input type="date" name="dob" value={form.dob} onChange={onChange} />
        </Field>

        <Field label="Mobile number" error={errors.phone}>
          <input type="text" name="phone" placeholder="10-digit mobile number" maxLength={10}
            inputMode="numeric" value={form.phone} onChange={onChange} />
        </Field>

        <Field label="Email address" error={errors.email}>
          <input type="email" name="email" placeholder="you@example.com"
            value={form.email} onChange={onChange} />
        </Field>

        <Field label="PAN number" error={errors.pan}>
          <input type="text" name="pan" placeholder="ABCDE1234F" maxLength={10}
            value={form.pan} onChange={onChange} style={{ textTransform: "uppercase" }} />
        </Field>
      </div>

      <Field label="Residential address" error={errors.address}>
        <textarea name="address" rows={3} placeholder="House no., street, city, state, PIN"
          value={form.address} onChange={onChange} />
      </Field>
    </section>
  );
}

export default PersonalDetailsSection;
