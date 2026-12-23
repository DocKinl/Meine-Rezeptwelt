import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { AUTH_ENABLED, AUTH_MODE } from '../config/appConfig';

export interface AuthUser {
  id: string;
  email: string;
  displayName?: string;
  provider: 'local-demo' | 'email' | 'google';
}

export interface AuthResult {
  ok: boolean;
  message?: string;
  user?: AuthUser;
}

export interface AuthContextValue {
  authEnabled: boolean;
  authMode: 'local-demo' | 'firebase';
  currentUser: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<AuthResult>;
  register: (email: string, password: string, displayName?: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const PREPARATION_MESSAGE =
  'Die Benutzeranmeldung befindet sich aktuell in Vorbereitung. Deine Favoriten, Kommentare und Bewertungen werden bis dahin lokal auf diesem Gerät gespeichert.';

/**
 * Gekapseltes Auth-Grundgerüst.
 * Später kann hier direkt Firebase Authentication (E-Mail/Passwort oder Google Sign-In)
 * eingebunden werden, ohne andere UI-Komponenten umbauen zu müssen.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const login = useCallback(async (_email: string, _password: string): Promise<AuthResult> => {
    if (!AUTH_ENABLED || AUTH_MODE === 'local-demo') {
      return { ok: false, message: PREPARATION_MESSAGE };
    }

    setIsLoading(true);
    try {
      // TODO: Hier später echten Auth-Provider (z. B. signInWithEmailAndPassword) anbinden.
      return { ok: false, message: PREPARATION_MESSAGE };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(
    async (_email: string, _password: string, _displayName?: string): Promise<AuthResult> => {
      if (!AUTH_ENABLED || AUTH_MODE === 'local-demo') {
        return { ok: false, message: PREPARATION_MESSAGE };
      }

      setIsLoading(true);
      try {
        // TODO: Hier später echten Auth-Provider (z. B. createUserWithEmailAndPassword) anbinden.
        return { ok: false, message: PREPARATION_MESSAGE };
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const logout = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    try {
      // TODO: Hier später echten Auth-Provider (z. B. signOut) anbinden.
      setCurrentUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        authEnabled: AUTH_ENABLED,
        authMode: AUTH_MODE,
        currentUser,
        isLoading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth muss innerhalb von <AuthProvider> verwendet werden.');
  }
  return ctx;
}
