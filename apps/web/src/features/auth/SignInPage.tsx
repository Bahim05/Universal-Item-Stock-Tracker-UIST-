import { LockKeyhole, Mail } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link } from 'react-router';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { TextField } from '../../components/Field';
import { type FieldErrors, fieldErrors, readForm, withoutField } from '../../lib/form';
import { supabase } from '../../lib/supabase';
import { AuthLayout } from './AuthLayout';
import { authErrorMessage } from './auth-errors';
import { signInSchema } from './schemas';

export function SignInPage() {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = signInSchema.safeParse(readForm(event));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    setFormError(null);
    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    setSubmitting(false);
    // Kalau berhasil tidak perlu pindah halaman di sini: AuthProvider
    // menerima sesi baru, lalu AuthLayout mengarahkan ke Dasbor atau ke
    // halaman yang tadi dituju.
    if (error) setFormError(authErrorMessage(error));
  }

  return (
    <AuthLayout
      title="Masuk ke UIST"
      description="Kelola stok semua toko marketplace dari satu tempat."
      footer={
        <>
          Belum punya akun?{' '}
          <Link to="/daftar" className="font-medium text-green-700 underline">
            Daftar gratis
          </Link>
        </>
      }
    >
      <form
        noValidate
        onSubmit={handleSubmit}
        onInput={(e) => setErrors((c) => withoutField(c, (e.target as HTMLInputElement).name))}
        className="flex flex-col gap-4"
      >
        {formError && <Alert tone="error">{formError}</Alert>}
        <TextField
          label="Email"
          name="email"
          type="email"
          icon={Mail}
          autoComplete="email"
          placeholder="nama@email.com"
          error={errors.email}
          autoFocus
        />
        <div className="flex flex-col gap-2">
          <TextField
            label="Password"
            name="password"
            type="password"
            icon={LockKeyhole}
            autoComplete="current-password"
            error={errors.password}
          />
          <Link
            to="/lupa-password"
            className="self-end text-small font-medium text-green-700 underline"
          >
            Lupa password?
          </Link>
        </div>
        <Button type="submit" loading={submitting} className="mt-2 w-full">
          Masuk
        </Button>
      </form>
    </AuthLayout>
  );
}
