import ErrorText from "./ErrorText";

function Field({ label, error, hint, children }) {
  return (
    <div className={"field" + (error ? " field-invalid" : "")}>
      {label && <label className="field-label">{label}</label>}
      {children}
      {hint && !error && <p className="field-hint">{hint}</p>}
      <ErrorText message={error} />
    </div>
  );
}

export default Field;
