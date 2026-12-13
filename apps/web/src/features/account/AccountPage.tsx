import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type Me, profileUpdateSchema } from '@uist/shared';
import { LogOut } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { TextField } from '../../components/Field';
import { LoadError } from '../../components/LoadError';
import { Skeleton } from '../../components/Skeleton';
import { useToast } from '../../components/Toast';
import { api } from '../../lib/api';
import { type FieldErrors, fieldErrors, readForm, withoutField } from '../../lib/form';
import { useAuth } from '../auth/AuthProvider';
import { useSignOut } from '../auth/useSignOut';

export function AccountPage() {
  const me = useQuery({ queryKey: ['me'], queryFn: () => api<Me>('/api/me') });
  const signOut = useSignOut();

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-heading font-semibold">Akun</h1>
        <p className="text-small text-ink-500">Data diri dan usaha yang tampil di UIST.</p>
      </header>

      {me.isPending ? (
        <Skeleton className="h-72" />
      ) : me.isError ? (
        <LoadError error={me.error} onRetry={() => me.refetch()} />
      ) : (
        // key: form diisi ulang dari data terbaru setelah disimpan.
        <ProfileForm key={`${me.data.fullName}|${me.data.businessName}`} me={me.data} />
      )}

      <section
        aria-labelledby="signout-title"
        className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-paper p-5 shadow-card"
      >
        <div>
          <h2 id="signout-title" className="text-title font-semibold">
            Keluar dari UIST
          </h2>
          <p className="text-small text-ink-500">
            Sinkronisasi stok tetap berjalan walaupun kamu keluar.
          </p>
        </div>
        <Button variant="outline" icon={LogOut} onClick={signOut}>
          Keluar
        </Button>
      </section>
    </div>
  );
}

function ProfileForm({ me }: { me: Me }) {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const showToast = useToast();
  const [errors, setErrors] = useState<FieldErrors>({});
  // Tombol Simpan baru aktif kalau ada yang diubah.
  const [dirty, setDirty] = useState(false);

  const save = useMutation({
    mutationFn: (input: { fullName: string; businessName: string }) =>
      api<Me>('/api/me', { method: 'PATCH', body: JSON.stringify(input) }),
    onSuccess: (updated) => queryClient.setQueryData(['me'], updated),
  });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = profileUpdateSchema.required().safeParse(readForm(event));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    try {
      await save.mutateAsync(parsed.data);
      showToast('success', 'Data akun disimpan.');
    } catch {
      // Pesan error dari server ditampilkan di atas form lewat save.error.
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      // Pesan error sebuah kolom hilang begitu kolom itu diubah lagi.
      onChange={(e) => {
        const target = e.target;
        if (target instanceof HTMLInputElement) {
          setErrors((current) => withoutField(current, target.name));
        }
        const data = new FormData(e.currentTarget);
        setDirty(
          data.get('fullName') !== me.fullName || data.get('businessName') !== me.businessName,
        );
      }}
      className="flex flex-col gap-5 rounded-lg border border-line bg-paper p-5 shadow-card"
    >
      <h2 className="text-title font-semibold">Profil</h2>
      {save.isError && <Alert tone="error">{save.error.message}</Alert>}
      <TextField
        label="Email"
        value={session?.user.email ?? ''}
        disabled
        hint="Email dipakai untuk masuk dan tidak bisa diubah di sini."
      />
      <TextField
        label="Nama"
        name="fullName"
        autoComplete="name"
        defaultValue={me.fullName}
        error={errors.fullName}
      />
      <TextField
        label="Nama usaha"
        name="businessName"
        autoComplete="organization"
        defaultValue={me.businessName}
        error={errors.businessName}
        hint="Dipakai sebagai nama toko saat menghubungkan toko marketplace berikutnya."
      />
      <div>
        <Button type="submit" loading={save.isPending} disabled={!dirty}>
          Simpan
        </Button>
      </div>
    </form>
  );
}
