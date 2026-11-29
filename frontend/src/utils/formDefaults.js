export const personalDetailsInitial = {
  fullName: "",
  dob: "",
  phone: "",
  email: "",
  pan: "",
  address: "",
};

export const personalDetailsFor = (user) => ({
  ...personalDetailsInitial,
  fullName: user?.name || "",
  email: user?.email || "",
  phone: user?.phone || "",
  address: user?.address || "",
});
