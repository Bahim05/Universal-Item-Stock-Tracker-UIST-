import { QUOTA_EXCEEDED } from '@uist/shared';
import { Link } from 'react-router';
import { Alert } from '../../components/Alert';
import { ApiError } from '../../lib/api';

// Error dari API. Kalau kuota paket habis (403 QUOTA_EXCEEDED), pesannya
// disertai tautan ke halaman Paket.
export function ActionError({ error }: { error: unknown }) {
  const message = error instanceof Error ? error.message : 'Terjadi kesalahan. Coba lagi.';
  const quota = error instanceof ApiError && error.code === QUOTA_EXCEEDED;
  return (
    <Alert tone="error">
      {message}
      {quota && (
        <>
          {' '}
          <Link to="/paket" className="font-medium text-green-700 underline">
            Lihat paket
          </Link>
        </>
      )}
    </Alert>
  );
}
