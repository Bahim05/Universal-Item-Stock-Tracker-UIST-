import { Mail } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link } from 'react-router';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { TextField } from '../../components/Field';
import { type FieldErrors, fieldErrors, readForm, withoutField } from '../../lib/form';
import { supabase } from '../../lib/supabase';
import { AuthLayout } from './AuthLayout';
import { authErrorMessage } from './auth-errors';
import { forgotPasswordSchema } from './schemas';

export function ForgotPasswordPage() {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = forgotPasswordSchema.safeParse(readForm(event));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    setFormError(null);
    setSubmitting(true);
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${window.location.origin}/atur-password`,
    });
    setSubmitting(false);
    if (error) {
      setFormError(authErrorMessage(error));
      return;
    }
    setSentTo(parsed.data.email);
  }

  return (
    <AuthLayout
      title="Lupa password"
      description="Masukkan email akunmu. Kami kirim tautan untuk membuat password baru."
      footer={
        <Link to="/masuk" className="font-medium text-green-700 underline">
          Kembali ke halaman Masuk
        </Link>
      }
    >
      {sentTo ? (
        // Pesannya sama untuk email terdaftar maupun tidak, supaya halaman
        // ini tidak bisa dipakai menebak email siapa yang punya akun.
        <Alert tone="success">
          Kalau <strong className="font-medium">{sentTo}</strong> terdaftar, tautan untuk membuat
          password baru sudah dikirim. Cek juga folder spam.
        </Alert>
      ) : (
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
          <Button type="submit" loading={submitting} className="mt-2 w-full">
            Kirim tautan
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
