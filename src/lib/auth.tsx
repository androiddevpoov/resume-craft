import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import type { Session, User } from "@supabase/supabase-js";
import { getSupabaseClient } from "@/lib/browser-supabase";

type AuthCtx = {
  user: User | null;
  session: Session | null;
  isAdmin: boolean;
  loading: boolean;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthCtx>({
  user: null, session: null, isAdmin: false, loading: true,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [supabase, setSupabase] = useState<Awaited<ReturnType<typeof getSupabaseClient>> | null>(null);

  useEffect(() => {
    let mounted = true;
    let unsubscribe = () => {};

    (async () => {
      const client = await getSupabaseClient();
      if (!mounted) return;

      setSupabase(client);

      const { data: sub } = client.auth.onAuthStateChange((_e, s) => {
        setSession(s);
        if (s?.user) {
          setTimeout(async () => {
            const { data } = await client
              .from("user_roles")
              .select("role")
              .eq("user_id", s.user.id)
              .eq("role", "admin")
              .maybeSingle();
            if (mounted) setIsAdmin(!!data);
          }, 0);
        } else {
          setIsAdmin(false);
        }
      });

      unsubscribe = () => sub.subscription.unsubscribe();

      const { data } = await client.auth.getSession();
      if (!mounted) return;
      setSession(data.session);
      setLoading(false);
    })();

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  return (
    <Ctx.Provider value={{
      user: session?.user ?? null,
      session,
      isAdmin,
      loading,
      signOut: async () => {
        if (!supabase) return;
        await supabase.auth.signOut();
      },
    }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);

export function useRequireAuth() {
  const auth = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (!auth.loading && !auth.user) navigate({ to: "/auth" });
  }, [auth.loading, auth.user, navigate]);
  return auth;
}

export function useRequireAdmin() {
  const auth = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (!auth.loading) {
      if (!auth.user) navigate({ to: "/auth" });
      else if (!auth.isAdmin) navigate({ to: "/" });
    }
  }, [auth.loading, auth.user, auth.isAdmin, navigate]);
  return auth;
}
