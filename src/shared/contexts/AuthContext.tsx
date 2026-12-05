import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { User } from "@supabase/supabase-js";
import { UserService } from "@shared/services/UserService";
import { supabaseWithAbort } from "@shared/services/SupabaseWithAbort";

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  authHasBeenChecked: boolean;
}

const JOIN_RETRY_MS = 60_000;

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authHasBeenChecked, setAuthHasBeenChecked] = useState(false);

  useEffect(() => {
    const checkUser = async () => {
      const session = await UserService.getSession();
      setUser(session?.user || null);
      setAuthHasBeenChecked(true);
    };

    checkUser();

    // Listen to auth state changes
    const authListener = supabaseWithAbort.request(
      "onAuthStateChange",
      async (client) => {
        return client.auth.onAuthStateChange((_event, session) => {
          setUser(session?.user || null);
        });
      }
    );

    return () => {
      authListener.then(
        (listener) => listener && listener.data.subscription?.unsubscribe()
      );
    };
  }, []);

  useEffect(() => {
    setIsAuthenticated(!!user);
  }, [user]);

  // Logins are shared with other apps, so an account only joins Elysia by opening it.
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let active = true;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const join = () => {
      UserService.joinElysia().catch((error) => {
        console.error(error);
        if (active) retry = setTimeout(join, JOIN_RETRY_MS);
      });
    };
    join();
    return () => {
      active = false;
      clearTimeout(retry);
    };
  }, [userId]);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, authHasBeenChecked }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
