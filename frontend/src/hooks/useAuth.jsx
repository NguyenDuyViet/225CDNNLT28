import { createContext, useContext, useMemo, useState } from "react";

import { authService } from "../services/authService";

const AuthContext = createContext(null);

function parseStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("auth_user"));
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(parseStoredUser);
  const [token, setToken] = useState(localStorage.getItem("access_token"));

  const persistSession = (authData, fallbackUser = null) => {
    localStorage.setItem("access_token", authData.access_token);
    setToken(authData.access_token);

    if (authData.user || fallbackUser) {
      const nextUser = authData.user || fallbackUser;
      localStorage.setItem("auth_user", JSON.stringify(nextUser));
      setUser(nextUser);
    }
  };

  const login = async (payload) => {
    const data = await authService.login(payload);
    persistSession(data, {
      email: payload.email,
      full_name: payload.email.split("@")[0],
      role: "candidate",
    });
    return data;
  };

  // const login = async (payload) => {
  //   // DEV MODE - fake API
  //   const fakeData = {
  //     access_token: "dev-token",
  //     user: {
  //       id: 1,
  //       email: payload.email,
  //       full_name: payload.email.split("@")[0],
  //       role: "recruiter",// Change role as needed for testing: admin, user, candiate, recruiter
  //     },
  //   };

  //   persistSession(fakeData);
  //   return fakeData;
  // };

  const register = async (payload) => {
    const data = await authService.register(payload);
    persistSession(data);
    return data;
  };

  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("auth_user");
    setUser(null);
    setToken(null);
  };

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token || user),
      login,
      register,
      logout,
    }),
    [user, token]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
