'use client';

import { useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useUserStore } from '@/store/useUserStore';
import { useFlightStore } from '@/store/useFlightStore';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setUser, setLoading, resetStore: resetUserStore } = useUserStore();
  const { resetStore: resetFlightStore } = useFlightStore();

  useEffect(() => {
    const supabase = createClient();

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);

      if (!session) {
        // Reset stores on logout
        resetUserStore();
        resetFlightStore();
      }
    });

    return () => subscription.unsubscribe();
  }, [setUser, setLoading, resetUserStore, resetFlightStore]);

  return <>{children}</>;
}
