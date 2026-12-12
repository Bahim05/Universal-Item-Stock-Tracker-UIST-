import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ConfigError } from './features/layout/ConfigError';
import { envResult } from './lib/env';
import './styles/index.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Elemen #root tidak ditemukan di index.html');
}
const root = createRoot(rootElement);

// Kalau apps/web/.env belum lengkap, tampilkan apa yang kurang. App baru
// dimuat setelah env valid, karena klien Supabase dan API butuh nilainya
// saat file-nya dibaca.
if (!envResult.success) {
  root.render(<ConfigError issues={envResult.error.issues.map((i) => i.message)} />);
} else {
  const { App } = await import('./App');
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
