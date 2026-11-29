import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { applicationApi } from "../services/api";

function useSubmitApplication(product) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  const submit = async (summary, documents) => {
    setSubmitting(true);
    setServerError("");
    try {
      await applicationApi.create(user.id, { product, summary, documents });
      navigate("/applications", { state: { justSubmitted: product } });
    } catch (err) {
      setServerError(err.message || "Something went wrong. Please try again.");
      setSubmitting(false);
    }
  };

  return { submit, submitting, serverError };
}

export default useSubmitApplication;
