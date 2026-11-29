import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { personalDetailsFor } from "../utils/formDefaults";
import { CARD_TIERS, PRODUCTS } from "../utils/constants";
import {
  validatePersonalDetails, validateDocuments, validateEmployment, formatINR, maskPan,
} from "../utils/validators";
import useDocuments from "../hooks/useDocuments";
import useSubmitApplication from "../hooks/useSubmitApplication";
import PersonalDetailsSection from "../components/PersonalDetailsSection";
import EmploymentSection from "../components/EmploymentSection";
import DocumentUpload from "../components/DocumentUpload";
import Field from "../components/Field";

function ApplyCreditCard() {
  const { user } = useAuth();
  const { submit, submitting, serverError } = useSubmitApplication(PRODUCTS.CREDIT_CARD);

  const [form, setForm] = useState({
    ...personalDetailsFor(user),
    employmentType: "",
    employerName: "",
    designation: "",
    monthlyIncome: "",
    workExperience: "",
    cardType: "",
    hasExistingCard: "",
    consent: false,
  });

  const { documents, handleFileChange, handleRemoveFile } = useDocuments({
    panCard: [],
    idAddressProof: [],
    incomeProof: [],
  });

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  };

  const validateCardFields = () => {
    const e = {};

    if (form.workExperience === "") e.workExperience = "Work experience is required";
    else if (Number(form.workExperience) < 0) e.workExperience = "Work experience cannot be negative";

    if (form.cardType === "") {
      e.cardType = "Select a card type";
    } else if (form.monthlyIncome !== "" && Number(form.monthlyIncome) < CARD_TIERS[form.cardType]) {
      e.cardType = `Minimum monthly income for ${form.cardType} card is ${formatINR(CARD_TIERS[form.cardType])}`;
    }

    if (form.hasExistingCard === "") e.hasExistingCard = "Please select Yes or No";
    if (!form.consent) e.consent = "You must allow the credit history check to continue";
    return e;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const newErrors = {
      ...validatePersonalDetails(form),
      ...validateEmployment(form, { needsDesignation: true }),
      ...validateCardFields(),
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
        "Card type": form.cardType,
        "Monthly income": formatINR(form.monthlyIncome),
        Employer: form.employerName,
        "Existing card": form.hasExistingCard,
      },
      documents
    );
  };

  return (
    <div>
      <Link to="/dashboard" className="back-link">← Back to products</Link>
      <div className="page-header">
        <h2>Credit Card Application</h2>
        <p>Pick a card that fits your income and upload your KYC documents.</p>
      </div>

      <form className="card" onSubmit={handleSubmit} noValidate>
        {serverError && <div className="form-error">{serverError}</div>}

        <PersonalDetailsSection form={form} errors={errors} onChange={handleChange} />
        <EmploymentSection form={form} errors={errors} onChange={handleChange}
          showDesignation showExperience />

        <section className="form-section">
          <h3>Card Details</h3>
          <div className="grid-2">
            <Field label="Card type" error={errors.cardType}>
              <select name="cardType" value={form.cardType} onChange={handleChange}>
                <option value="">Select card type</option>
                {Object.keys(CARD_TIERS).map((tier) => (
                  <option key={tier} value={tier}>
                    {tier} (min income {formatINR(CARD_TIERS[tier])}/month)
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Do you already have a credit card?" error={errors.hasExistingCard}>
              <select name="hasExistingCard" value={form.hasExistingCard} onChange={handleChange}>
                <option value="">Select</option>
                <option value="Yes">Yes</option>
                <option value="No">No</option>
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
          <DocumentUpload label="Salary slips or income proof" name="incomeProof" multiple
            files={documents.incomeProof} error={errors.incomeProof}
            onChange={handleFileChange} onRemove={handleRemoveFile} />
        </section>

        <Field error={errors.consent}>
          <label className="checkbox">
            <input type="checkbox" name="consent" checked={form.consent} onChange={handleChange} />
            <span>I allow the bank to check my credit history</span>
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

export default ApplyCreditCard;
