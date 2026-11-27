import { ALLOWED_FILE_TYPES, MAX_FILE_SIZE_MB } from "./constants";

const EMAIL_RE = /^\S+@\S+\.\S+$/;
const PHONE_RE = /^[6-9][0-9]{9}$/;
const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

export const calculateAge = (dobString) => {
  const dob = new Date(dobString);
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age;
};

export const validateEmail = (email) => {
  if (email.trim() === "") return "Email is required";
  if (!EMAIL_RE.test(email)) return "Enter a valid email address";
  return "";
};

export const validatePhone = (phone) => {
  if (phone.trim() === "") return "Mobile number is required";
  if (!PHONE_RE.test(phone)) return "Enter a valid 10-digit mobile number";
  return "";
};

export const validatePassword = (password) => {
  if (password === "") return "Password is required";
  if (password.length < 8) return "Password must be at least 8 characters";
  if (!/[A-Z]/.test(password)) return "Include at least one uppercase letter";
  if (!/[a-z]/.test(password)) return "Include at least one lowercase letter";
  if (!/[0-9]/.test(password)) return "Include at least one number";
  return "";
};

export const validateLogin = ({ email, password }) => {
  const errors = {};
  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;
  if (password === "") errors.password = "Password is required";
  return errors;
};

export const validateSignup = ({ name, email, password, confirmPassword }) => {
  const errors = {};
  if (name.trim() === "") errors.name = "Full name is required";
  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;
  const passwordError = validatePassword(password);
  if (passwordError) errors.password = passwordError;
  if (confirmPassword === "") errors.confirmPassword = "Confirm your password";
  else if (confirmPassword !== password) errors.confirmPassword = "Passwords do not match";
  return errors;
};

export const validatePersonalDetails = (form) => {
  const errors = {};

  if (form.fullName.trim() === "") errors.fullName = "Full name is required";

  if (form.dob === "") errors.dob = "Date of birth is required";
  else if (calculateAge(form.dob) < 18) errors.dob = "You must be at least 18 years old";

  const phoneError = validatePhone(form.phone);
  if (phoneError) errors.phone = phoneError;

  const emailError = validateEmail(form.email);
  if (emailError) errors.email = emailError;

  if (form.pan.trim() === "") errors.pan = "PAN number is required";
  else if (!PAN_RE.test(form.pan.toUpperCase())) {
    errors.pan = "Enter a valid PAN (example: ABCDE1234F)";
  }

  if (form.address.trim() === "") errors.address = "Address is required";

  return errors;
};

export const validateDocuments = (documents, requiredDocs) => {
  const errors = {};
  for (const name in requiredDocs) {
    const files = documents[name] || [];
    if (files.length === 0) {
      errors[name] = requiredDocs[name];
      continue;
    }
    const bad = files.find(
      (f) => !ALLOWED_FILE_TYPES.includes(f.type) || f.size > MAX_FILE_SIZE_MB * 1024 * 1024
    );
    if (bad) {
      errors[name] = `${bad.name}: only PDF, JPG or PNG up to ${MAX_FILE_SIZE_MB} MB allowed`;
    }
  }
  return errors;
};

export const validateEmployment = (form, { needsDesignation = false } = {}) => {
  const e = {};
  if (form.employmentType === "") e.employmentType = "Select your employment type";
  if (form.employerName.trim() === "") e.employerName = "Employer or business name is required";
  if (needsDesignation && form.designation.trim() === "") e.designation = "Designation is required";
  if (form.monthlyIncome === "" || Number(form.monthlyIncome) <= 0) {
    e.monthlyIncome = "Enter a monthly income greater than 0";
  }
  return e;
};

export const maskPan = (pan) => (pan ? pan.toUpperCase().slice(0, 2) + "XXXXX" + pan.toUpperCase().slice(-3) : "");

export const formatINR = (n) => "₹" + Number(n).toLocaleString("en-IN");
