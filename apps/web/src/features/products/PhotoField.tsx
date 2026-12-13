import { ImagePlus, Trash2 } from 'lucide-react';
import { type ChangeEvent, useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../components/Button';
import { imageSrc, prepareImage } from '../../lib/image';

// Perubahan foto yang dipilih di form; baru dikirim setelah produk disimpan.
export type PhotoChange = { kind: 'keep' } | { kind: 'new'; blob: Blob } | { kind: 'remove' };

type PhotoFieldProps = {
  // Foto yang tersimpan sekarang, null kalau belum ada.
  current: string | null;
  change: PhotoChange;
  onChange: (change: PhotoChange) => void;
};

// Batas file asli sebelum dikecilkan.
const MAX_SOURCE_BYTES = 15 * 1024 * 1024;

export function PhotoField({ current, change, onChange }: PhotoFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Alamat sementara untuk menampilkan foto yang belum diunggah, dilepas
  // lagi saat tidak dipakai supaya memorinya dibebaskan.
  useEffect(() => {
    if (change.kind !== 'new') {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(change.blob);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [change]);

  const shown = change.kind === 'keep' && current ? imageSrc(current) : preview;

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Dikosongkan supaya memilih file yang sama lagi tetap terbaca.
    event.target.value = '';
    if (!file) return;
    if (file.size > MAX_SOURCE_BYTES) {
      setError('Ukuran file terlalu besar, maksimal 15 MB.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      onChange({ kind: 'new', blob: await prepareImage(file) });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Foto gagal diolah.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        aria-label={shown ? 'Ganti foto produk' : 'Pilih foto produk'}
        className="flex size-24 shrink-0 items-center justify-center overflow-hidden bg-shell-mid text-ink-500 transition-colors duration-150 hover:bg-line hover:text-ink-900"
      >
        {shown ? (
          <img src={shown} alt="" className="size-full object-contain p-1.5" />
        ) : (
          <ImagePlus size={24} aria-hidden />
        )}
      </button>
      <div className="flex min-w-0 flex-col items-start gap-2">
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            loading={busy}
            aria-describedby={hintId}
            onClick={() => inputRef.current?.click()}
          >
            {shown ? 'Ganti foto' : 'Pilih foto'}
          </Button>
          {shown && (
            <Button
              size="sm"
              variant="ghost"
              icon={Trash2}
              onClick={() => onChange(current ? { kind: 'remove' } : { kind: 'keep' })}
            >
              Hapus
            </Button>
          )}
        </div>
        <p id={hintId} className={error ? 'text-small text-danger' : 'text-small text-ink-500'}>
          {error ?? 'PNG, JPG, atau WebP. Foto dikecilkan otomatis.'}
        </p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleFile}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
      />
    </div>
  );
}
