import { createContext, useContext, useState } from "react";
import { authApi } from "../services/api";

const AuthContext = createContext(null);

const loadUser = () => {
  try {
    return JSON.parse(sessionStorage.getItem("fincedo_session"));
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadUser);

  const saveSession = (u) => {
    setUser(u);
    if (u) sessionStorage.setItem("fincedo_session", JSON.stringify(u));
    else sessionStorage.removeItem("fincedo_session");
  };

  const signup = async (data) => {
    const u = await authApi.register(data);
    saveSession(u);
    return u;
  };

  const login = async (data) => {
    const u = await authApi.login(data);
    saveSession(u);
    return u;
  };

  const logout = () => saveSession(null);

  const updateProfile = async (changes) => {
    const u = await authApi.updateProfile(user.id, changes);
    saveSession(u);
  };

  return (
    <AuthContext.Provider value={{ user, signup, login, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
