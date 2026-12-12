import { RotateCw } from 'lucide-react';
import { Alert } from './Alert';
import { Button } from './Button';

// Tampil kalau data gagal dimuat, dengan pesan dari API dan tombol untuk
// mencoba lagi.
export function LoadError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const message = error instanceof Error ? error.message : 'Data gagal dimuat.';
  return (
    <div className="flex flex-col items-start gap-3">
      <Alert tone="error">{message}</Alert>
      <Button variant="outline" size="sm" icon={RotateCw} onClick={onRetry}>
        Coba lagi
      </Button>
    </div>
  );
}
