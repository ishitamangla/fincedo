import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { personalDetailsFor } from "../utils/formDefaults";
import { PRODUCTS, SAVINGS_TIERS } from "../utils/constants";
import { validatePersonalDetails, validateDocuments, formatINR, maskPan } from "../utils/validators";
import useDocuments from "../hooks/useDocuments";
import useSubmitApplication from "../hooks/useSubmitApplication";
import PersonalDetailsSection from "../components/PersonalDetailsSection";
import DocumentUpload from "../components/DocumentUpload";
import Field from "../components/Field";

function ApplySavings() {
  const { user } = useAuth();
  const { submit, submitting, serverError } = useSubmitApplication(PRODUCTS.SAVINGS);

  const [form, setForm] = useState({
    ...personalDetailsFor(user),
    accountType: "",
    initialDeposit: "",
    nomineeName: "",
    nomineeRelation: "",
    consent: false,
  });

  const { documents, handleFileChange, handleRemoveFile } = useDocuments({
    panCard: [],
    idAddressProof: [],
  });

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  };

  const validateAccountFields = () => {
    const e = {};
    if (form.accountType === "") {
      e.accountType = "Select an account type";
    }

    if (form.initialDeposit === "") {
      e.initialDeposit = "Enter the opening deposit";
    } else if (Number(form.initialDeposit) < 0) {
      e.initialDeposit = "Deposit cannot be negative";
    } else if (form.accountType && Number(form.initialDeposit) < SAVINGS_TIERS[form.accountType]) {
      e.initialDeposit = `Minimum opening deposit for ${form.accountType} account is ${formatINR(SAVINGS_TIERS[form.accountType])}`;
    }

    if (form.nomineeName.trim() === "") e.nomineeName = "Nominee name is required";
    if (form.nomineeRelation === "") e.nomineeRelation = "Select the nominee's relationship";
    if (!form.consent) e.consent = "You must accept the terms to continue";
    return e;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const newErrors = {
      ...validatePersonalDetails(form),
      ...validateAccountFields(),
      ...validateDocuments(documents, {
        panCard: "Upload your PAN card",
        idAddressProof: "Upload an identity and address proof",
      }),
    };

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      document.querySelector(".field-invalid")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    submit(
      {
        Applicant: form.fullName,
        PAN: maskPan(form.pan),
        "Account type": form.accountType,
        "Opening deposit": formatINR(form.initialDeposit),
        Nominee: `${form.nomineeName} (${form.nomineeRelation})`,
      },
      documents
    );
  };

  return (
    <div>
      <Link to="/dashboard" className="back-link">← Back to products</Link>
      <div className="page-header">
        <h2>Savings Account Application</h2>
        <p>Open a new account in a few simple steps.</p>
      </div>

      <form className="card" onSubmit={handleSubmit} noValidate>
        {serverError && <div className="form-error">{serverError}</div>}

        <PersonalDetailsSection form={form} errors={errors} onChange={handleChange} />

        <section className="form-section">
          <h3>Account Details</h3>
          <div className="grid-2">
            <Field label="Account type" error={errors.accountType}>
              <select name="accountType" value={form.accountType} onChange={handleChange}>
                <option value="">Select account type</option>
                {Object.keys(SAVINGS_TIERS).map((t) => (
                  <option key={t} value={t}>
                    {t} (min deposit {formatINR(SAVINGS_TIERS[t])})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Opening deposit (₹)" error={errors.initialDeposit}>
              <input type="number" name="initialDeposit" min="0"
                value={form.initialDeposit} onChange={handleChange} />
            </Field>
            <Field label="Nominee name" error={errors.nomineeName}>
              <input type="text" name="nomineeName" value={form.nomineeName} onChange={handleChange} />
            </Field>
            <Field label="Nominee relationship" error={errors.nomineeRelation}>
              <select name="nomineeRelation" value={form.nomineeRelation} onChange={handleChange}>
                <option value="">Select</option>
                {["Spouse", "Parent", "Child", "Sibling", "Other"].map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </Field>
          </div>
        </section>

        <section className="form-section">
          <h3>KYC Documents</h3>
          <DocumentUpload label="PAN card" name="panCard"
            files={documents.panCard} error={errors.panCard}
            onChange={handleFileChange} onRemove={handleRemoveFile} />
          <DocumentUpload label="Identity and address proof" name="idAddressProof" multiple
            files={documents.idAddressProof} error={errors.idAddressProof}
            onChange={handleFileChange} onRemove={handleRemoveFile} />
        </section>

        <Field error={errors.consent}>
          <label className="checkbox">
            <input type="checkbox" name="consent" checked={form.consent} onChange={handleChange} />
            <span>I confirm the details are correct and accept the account terms and conditions</span>
          </label>
        </Field>

        <div className="submit-row">
          <button type="submit" className="btn" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit Application"}
          </button>
          <Link to="/dashboard" className="btn btn-outline">Cancel</Link>
        </div>
      </form>
    </div>
  );
}

export default ApplySavings;
