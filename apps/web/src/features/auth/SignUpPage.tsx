import { LockKeyhole, Mail, UserRound } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link } from 'react-router';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { TextField } from '../../components/Field';
import { type FieldErrors, fieldErrors, readForm, withoutField } from '../../lib/form';
import { supabase } from '../../lib/supabase';
import { AuthLayout } from './AuthLayout';
import { authErrorMessage } from './auth-errors';
import { signUpSchema } from './schemas';

export function SignUpPage() {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Diisi kalau Supabase meminta konfirmasi email sebelum bisa masuk.
  const [confirmEmail, setConfirmEmail] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = signUpSchema.safeParse(readForm(event));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error.issues));
      return;
    }
    const { fullName, email, password } = parsed.data;
    setErrors({});
    setFormError(null);
    setSubmitting(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      // full_name dibaca backend dari token saat membuat profil pertama kali.
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/dasbor`,
      },
    });
    setSubmitting(false);
    if (error) {
      setFormError(authErrorMessage(error));
      return;
    }
    // Ada sesi berarti akun langsung aktif, dan AuthLayout mengarahkan ke
    // Dasbor. Tanpa sesi berarti email harus dikonfirmasi dulu.
    if (!data.session) setConfirmEmail(email);
  }

  if (confirmEmail) {
    return (
      <AuthLayout
        title="Cek email kamu"
        description="Satu langkah lagi sebelum bisa masuk."
        footer={
          <Link to="/masuk" className="font-medium text-green-700 underline">
            Kembali ke halaman Masuk
          </Link>
        }
      >
        <Alert tone="success">
          Tautan konfirmasi sudah dikirim ke <strong className="font-medium">{confirmEmail}</strong>
          . Buka tautan itu, lalu kamu akan langsung masuk ke UIST.
        </Alert>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Daftar gratis"
      description="Paket Gratis bisa menautkan 10 produk ke 2 marketplace. Tanpa kartu kredit."
      footer={
        <>
          Sudah punya akun?{' '}
          <Link to="/masuk" className="font-medium text-green-700 underline">
            Masuk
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
          label="Nama"
          name="fullName"
          icon={UserRound}
          autoComplete="name"
          placeholder="Nama lengkap"
          error={errors.fullName}
          autoFocus
        />
        <TextField
          label="Email"
          name="email"
          type="email"
          icon={Mail}
          autoComplete="email"
          placeholder="nama@email.com"
          error={errors.email}
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          icon={LockKeyhole}
          autoComplete="new-password"
          hint="Minimal 8 karakter."
          error={errors.password}
        />
        <Button type="submit" loading={submitting} className="mt-2 w-full">
          Buat akun
        </Button>
      </form>
    </AuthLayout>
  );
}
