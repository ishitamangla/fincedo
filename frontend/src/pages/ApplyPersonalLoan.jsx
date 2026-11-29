import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { personalDetailsFor } from "../utils/formDefaults";
import { PRODUCTS } from "../utils/constants";
import {
  validatePersonalDetails, validateDocuments, validateEmployment, formatINR, maskPan,
} from "../utils/validators";
import useDocuments from "../hooks/useDocuments";
import useSubmitApplication from "../hooks/useSubmitApplication";
import PersonalDetailsSection from "../components/PersonalDetailsSection";
import EmploymentSection from "../components/EmploymentSection";
import DocumentUpload from "../components/DocumentUpload";
import Field from "../components/Field";

function ApplyPersonalLoan() {
  const { user } = useAuth();
  const { submit, submitting, serverError } = useSubmitApplication(PRODUCTS.PERSONAL_LOAN);

  const [form, setForm] = useState({
    ...personalDetailsFor(user),
    employmentType: "",
    employerName: "",
    monthlyIncome: "",
    loanAmount: "",
    tenure: "",
    purpose: "",
  });

  const { documents, handleFileChange, handleRemoveFile } = useDocuments({
    panCard: [],
    idAddressProof: [],
    incomeProof: [],
  });

  const [errors, setErrors] = useState({});

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const validateLoanFields = () => {
    const e = {};
    if (form.loanAmount === "" || Number(form.loanAmount) <= 0) {
      e.loanAmount = "Enter a loan amount greater than 0";
    }
    if (form.tenure === "") e.tenure = "Select a loan tenure";
    if (form.purpose.trim() === "") e.purpose = "Purpose of loan is required";
    return e;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const newErrors = {
      ...validatePersonalDetails(form),
      ...validateEmployment(form),
      ...validateLoanFields(),
      ...validateDocuments(documents, {
        panCard: "Upload your PAN card",
        idAddressProof: "Upload an identity and address proof",
        incomeProof: "Upload salary slips or income proof",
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
        "Loan amount": formatINR(form.loanAmount),
        Tenure: `${form.tenure} months`,
        Purpose: form.purpose,
        "Monthly income": formatINR(form.monthlyIncome),
      },
      documents
    );
  };

  return (
    <div>
      <Link to="/dashboard" className="back-link">← Back to products</Link>
      <div className="page-header">
        <h2>Personal Loan Application</h2>
        <p>Fill in your details and upload your KYC documents.</p>
      </div>

      <form className="card" onSubmit={handleSubmit} noValidate>
        {serverError && <div className="form-error">{serverError}</div>}

        <PersonalDetailsSection form={form} errors={errors} onChange={handleChange} />
        <EmploymentSection form={form} errors={errors} onChange={handleChange} />

        <section className="form-section">
          <h3>Loan Details</h3>
          <div className="grid-2">
            <Field label="Requested loan amount (₹)" error={errors.loanAmount}>
              <input type="number" name="loanAmount" min="0" value={form.loanAmount} onChange={handleChange} />
            </Field>
            <Field label="Loan tenure" error={errors.tenure}>
              <select name="tenure" value={form.tenure} onChange={handleChange}>
                <option value="">Select loan tenure</option>
                {[12, 24, 36, 48, 60].map((m) => (
                  <option key={m} value={m}>{m} months</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Purpose of loan" error={errors.purpose}>
            <input type="text" name="purpose" placeholder="e.g. Home renovation"
              value={form.purpose} onChange={handleChange} />
          </Field>
        </section>

        <section className="form-section">
          <h3>KYC Documents</h3>
          <DocumentUpload label="PAN card" name="panCard"
            files={documents.panCard} error={errors.panCard}
            onChange={handleFileChange} onRemove={handleRemoveFile} />
          <DocumentUpload label="Identity and address proof" name="idAddressProof" multiple
            files={documents.idAddressProof} error={errors.idAddressProof}
            onChange={handleFileChange} onRemove={handleRemoveFile} />
          <DocumentUpload label="Salary slips or income proof" name="incomeProof" multiple
            files={documents.incomeProof} error={errors.incomeProof}
            onChange={handleFileChange} onRemove={handleRemoveFile} />
        </section>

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

export default ApplyPersonalLoan;
