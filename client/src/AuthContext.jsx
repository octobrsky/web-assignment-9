import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { setAuthToken, setUnauthorizedHandler } from "./api/request.js";
import { loginUser, registerUser } from "./api/auth.js";

const STORAGE_KEY = "readinglist_auth_session";

function readStoredSession() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { token: null, user: null };
    const parsed = JSON.parse(raw);
    if (typeof parsed?.token === "string" && parsed.token && parsed?.user && typeof parsed.user === "object") {
      return {
        token: parsed.token,
        user: {
          id: parsed.user.id,
          email: parsed.user.email,
          role: parsed.user.role
        }
      };
    }
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
  }
  return { token: null, user: null };
}

const initialSession = readStoredSession();
if (initialSession.token) {
  setAuthToken(initialSession.token);
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(initialSession.token);
  const [user, setUser] = useState(initialSession.user);
  const [sessionNotice, setSessionNotice] = useState("");

  const persistSession = useCallback((nextToken, nextUser) => {
    if (nextToken && nextUser) {
      const cleanUser = {
        id: nextUser.id,
        email: nextUser.email,
        role: nextUser.role
      };
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ token: nextToken, user: cleanUser })
      );
      setAuthToken(nextToken);
      setToken(nextToken);
      setUser(cleanUser);
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
      setAuthToken(null);
      setToken(null);
      setUser(null);
    }
  }, []);

  const logout = useCallback(() => {
    persistSession(null, null);
  }, [persistSession]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      persistSession(null, null);
      setSessionNotice("Your session has expired");
    });
    return () => {
      setUnauthorizedHandler(null);
    };
  }, [persistSession]);

  const login = useCallback(
    async (credentials) => {
      setSessionNotice("");
      const data = await loginUser(credentials);
      persistSession(data.token, data.user);
      return data.user;
    },
    [persistSession]
  );

  const register = useCallback(async (credentials) => {
    setSessionNotice("");
    const createdUser = await registerUser(credentials);
    return createdUser;
  }, []);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice("");
  }, []);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: Boolean(token && user),
        sessionNotice,
        login,
        register,
        logout,
        clearSessionNotice
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
