import { useNavigate } from 'react-router';
import { useToast } from '../../components/Toast';
import { supabase } from '../../lib/supabase';

// Keluar dipakai di sidebar desktop dan di halaman Lainnya (HP).
// Cache data dibersihkan oleh AuthProvider saat event SIGNED_OUT.
export function useSignOut() {
  const navigate = useNavigate();
  const showToast = useToast();

  return async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      showToast('error', 'Gagal keluar. Coba lagi.');
      return;
    }
    navigate('/masuk', { replace: true });
  };
}
