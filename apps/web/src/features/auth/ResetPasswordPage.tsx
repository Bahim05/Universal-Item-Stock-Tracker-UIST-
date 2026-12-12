import { LockKeyhole } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { TextField } from '../../components/Field';
import { useToast } from '../../components/Toast';
import { type FieldErrors, fieldErrors, readForm, withoutField } from '../../lib/form';
import { supabase } from '../../lib/supabase';
import { AuthLayout } from './AuthLayout';
import { useAuth } from './AuthProvider';
import { authErrorMessage } from './auth-errors';
import { newPasswordSchema } from './schemas';

/*
 * Tujuan tautan di email "lupa password". Saat halaman dibuka dari tautan
 * itu, supabase-js membaca kode di alamat halaman dan membuat sesi
 * sementara. Dengan sesi itu pengguna boleh mengganti password.
 */
export function ResetPasswordPage() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const showToast = useToast();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = newPasswordSchema.safeParse(readForm(event));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    setFormError(null);
    setSubmitting(true);
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    setSubmitting(false);
    if (error) {
      setFormError(authErrorMessage(error));
      return;
    }
    showToast('success', 'Password baru disimpan.');
    navigate('/dasbor', { replace: true });
  }

  return (
    <AuthLayout
      allowSignedIn
      title="Buat password baru"
      description="Pakai password yang belum pernah dipakai di akun ini."
    >
      {!session ? (
        <div className="flex flex-col gap-4">
          <Alert tone="error">
            Tautan ini tidak berlaku atau sudah kedaluwarsa. Minta tautan baru lewat halaman Lupa
            password.
          </Alert>
          <Link
            to="/lupa-password"
            className="text-center text-small font-medium text-green-700 underline"
          >
            Minta tautan baru
          </Link>
        </div>
      ) : (
        <form
          noValidate
          onSubmit={handleSubmit}
          onInput={(e) => setErrors((c) => withoutField(c, (e.target as HTMLInputElement).name))}
          className="flex flex-col gap-4"
        >
          {formError && <Alert tone="error">{formError}</Alert>}
          <TextField
            label="Password baru"
            name="password"
            type="password"
            icon={LockKeyhole}
            autoComplete="new-password"
            hint="Minimal 8 karakter."
            error={errors.password}
            autoFocus
          />
          <TextField
            label="Ulangi password baru"
            name="confirm"
            type="password"
            icon={LockKeyhole}
            autoComplete="new-password"
            error={errors.confirm}
          />
          <Button type="submit" loading={submitting} className="mt-2 w-full">
            Simpan password
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
