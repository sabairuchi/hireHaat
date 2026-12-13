import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  getCurrentUser,
  loginAdmin,
  loginCustomer,
  loginProvider,
  logoutUser,
  refreshSession,
} from "../services/authService";
import { setAccessToken, setOnSessionExpired } from "../services/apiClient";

const AuthContext = createContext(null);
const SESSION_HINT_KEY = "hirehaat_session_active";
let inFlightBootstrap = null;

function hasSessionHint() {
  try {
    return window.localStorage.getItem(SESSION_HINT_KEY) === "1";
  } catch {
    return false;
  }
}

function setSessionHint(enabled) {
  try {
    if (enabled) {
      window.localStorage.setItem(SESSION_HINT_KEY, "1");
    } else {
      window.localStorage.removeItem(SESSION_HINT_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isBootstrapping, setIsBootstrapping] = useState(() => hasSessionHint());
  const [sessionNotice, setSessionNotice] = useState("");

  // Clear state if an access token refresh fails mid-session
  useEffect(() => {
    setOnSessionExpired(() => {
      setSessionHint(false);
      setUser(null);
      setAccessToken(null);
      setSessionNotice("Your session expired. Please log in again.");
    });
    return () => setOnSessionExpired(null);
  }, []);

  // Attempt silent session restore only when a previous login hint exists
  useEffect(() => {
    if (!hasSessionHint()) {
      return;
    }

    let active = true;

    async function restoreSession() {
      try {
        if (!inFlightBootstrap) {
          inFlightBootstrap = (async () => {
            await refreshSession();
            return getCurrentUser();
          })().finally(() => {
            inFlightBootstrap = null;
          });
        }
        const me = await inFlightBootstrap;
        if (
          active &&
          (me?.role === "customer" || me?.role === "provider" || me?.role === "admin")
        ) {
          setUser(me);
        } else if (active) {
          setSessionHint(false);
          setAccessToken(null);
          setUser(null);
        }
      } catch {
        setSessionHint(false);
        if (active) {
          setAccessToken(null);
          setUser(null);
        }
      } finally {
        if (active) {
          setIsBootstrapping(false);
        }
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    setSessionNotice("");
    const result = await loginCustomer(credentials);
    setSessionHint(true);
    setUser(result.user);
    return result;
  }, []);

  const loginAsProvider = useCallback(async (credentials) => {
    setSessionNotice("");
    const result = await loginProvider(credentials);
    setSessionHint(true);
    setUser(result.user);
    return result;
  }, []);

  const loginAsAdmin = useCallback(async (credentials) => {
    setSessionNotice("");
    const result = await loginAdmin(credentials);
    setSessionHint(true);
    setUser(result.user);
    return result;
  }, []);

  const logout = useCallback(async () => {
    setSessionHint(false);
    await logoutUser();
    setUser(null);
    setSessionNotice("");
  }, []);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice("");
  }, []);

  const syncUser = useCallback((updates) => {
    setUser((prev) => (prev ? { ...prev, ...updates } : updates));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(
          user &&
            (user.role === "customer" ||
              user.role === "provider" ||
              user.role === "admin")
        ),
        isCustomer: user?.role === "customer",
        isProvider: user?.role === "provider",
        isAdmin: user?.role === "admin",
        isBootstrapping,
        sessionNotice,
        clearSessionNotice,
        syncUser,
        login,
        loginAsProvider,
        loginAsAdmin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return ctx;
}
