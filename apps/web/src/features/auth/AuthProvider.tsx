import type { Session } from '@supabase/supabase-js';
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import { queryClient } from '../../lib/query-client';
import { supabase } from '../../lib/supabase';

type AuthState = {
  session: Session | null;
  // true sampai sesi tersimpan selesai dibaca. Selama itu rute yang wajib
  // login belum boleh memutuskan untuk mengarahkan ke halaman Masuk.
  loading: boolean;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ session: null, loading: true });

  useEffect(() => {
    // onAuthStateChange langsung memanggil callback sekali dengan sesi yang
    // tersimpan (event INITIAL_SESSION), lalu setiap kali pengguna masuk,
    // keluar, atau tokennya diperbarui.
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      setState({ session, loading: false });
      // Data pengguna sebelumnya tidak boleh terlihat oleh pengguna berikutnya
      // di browser yang sama.
      if (event === 'SIGNED_OUT') queryClient.clear();
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return <AuthContext value={state}>{children}</AuthContext>;
}

export function useAuth(): AuthState {
  const state = useContext(AuthContext);
  if (!state) {
    throw new Error('useAuth harus dipakai di dalam <AuthProvider>');
  }
  return state;
}
