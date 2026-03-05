import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { getCurrentToken, signOut as cognitoSignOut } from "../lib/cognito";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface AuthContextType {
  /** Raw Cognito idToken JWT – null when not authenticated */
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  /** Called by AuthModal once sign-in succeeds */
  setToken: (token: string | null) => void;
  logout: () => void;
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------
const AuthContext = createContext<AuthContextType | null>(null);

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------
export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setTokenState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore session from Cognito local storage on mount
  useEffect(() => {
    getCurrentToken()
      .then((t) => setTokenState(t))
      .finally(() => setIsLoading(false));
  }, []);

  const setToken = (t: string | null) => setTokenState(t);

  const logout = () => {
    cognitoSignOut();
    setTokenState(null);
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        isLoading,
        isAuthenticated: !!token,
        setToken,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------
export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
