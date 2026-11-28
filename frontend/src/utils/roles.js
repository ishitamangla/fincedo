export const homeFor = (user) => (user?.role === "agent" ? "/agent" : "/dashboard");
