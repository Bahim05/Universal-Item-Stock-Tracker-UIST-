// Tampil saat apps/web/.env belum diisi. Hanya terlihat oleh developer.
export function ConfigError({ issues }: { issues: string[] }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 px-6">
      <h1 className="text-heading font-semibold">Pengaturan web belum lengkap</h1>
      <p className="text-small text-ink-600">
        Salin <code>apps/web/.env.example</code> menjadi <code>apps/web/.env</code>, isi nilainya,
        lalu jalankan ulang <code>pnpm dev</code>.
      </p>
      <ul className="list-disc pl-5 text-small text-danger">
        {issues.map((issue) => (
          <li key={issue}>{issue}</li>
        ))}
      </ul>
    </main>
  );
}
