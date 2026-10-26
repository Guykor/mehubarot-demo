import { createContext, useContext, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { demoAuth } from "@/demo/supabaseStub";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const demoError = new Error("לא זמין בגרסת הדמו");

// Demo: a static, always-signed-in user. No accounts can be created.
const value: AuthContextType = {
  user: demoAuth.user as unknown as User,
  session: demoAuth.session as unknown as Session,
  loading: false,
  signUp: async () => ({ error: demoError }),
  signIn: async () => ({ error: demoError }),
  signOut: async () => {},
};

const AuthContext = createContext<AuthContextType>(value);

export function AuthProvider({ children }: { children: ReactNode }) {
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
