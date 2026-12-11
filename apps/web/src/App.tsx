import { APP_NAME } from '@uist/shared';

// Halaman sementara Fase 0, hanya untuk membuktikan web berjalan dan bisa
// memakai kode dari packages/shared. Diganti saat Fase 7.
export function App() {
  return (
    <main>
      <h1>{APP_NAME}</h1>
      <p>Universal Item Stock Tracker</p>
    </main>
  );
}
