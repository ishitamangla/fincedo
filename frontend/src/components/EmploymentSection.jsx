import Field from "./Field";

function EmploymentSection({ form, errors, onChange, showDesignation = false, showExperience = false }) {
  return (
    <section className="form-section">
      <h3>Employment and Income</h3>
      <div className="grid-2">
        <Field label="Employment type" error={errors.employmentType}>
          <select name="employmentType" value={form.employmentType} onChange={onChange}>
            <option value="">Select employment type</option>
            <option value="Salaried">Salaried</option>
            <option value="Self-employed">Self-employed</option>
          </select>
        </Field>

        <Field label="Employer or business name" error={errors.employerName}>
          <input type="text" name="employerName" value={form.employerName} onChange={onChange} />
        </Field>

        {showDesignation && (
          <Field label="Designation" error={errors.designation}>
            <input type="text" name="designation" value={form.designation} onChange={onChange} />
          </Field>
        )}

        <Field label="Monthly income (₹)" error={errors.monthlyIncome}>
          <input type="number" name="monthlyIncome" min="0" value={form.monthlyIncome} onChange={onChange} />
        </Field>

        {showExperience && (
          <Field label="Total work experience (years)" error={errors.workExperience}>
            <input type="number" name="workExperience" min="0" value={form.workExperience} onChange={onChange} />
          </Field>
        )}
      </div>
    </section>
  );
}

export default EmploymentSection;
