import { useState } from 'react';
import { AppShell } from './components/AppShell';
import { ToastProvider } from './components/Toast';
import { ProductsPage } from './features/products/ProductsPage';

// Halaman contoh Fase 6: kerangka app dan halaman Produk dengan data palsu.
// Router, login, dan data dari API dipasang di Fase 7.
export function App() {
  const [addRequest, setAddRequest] = useState(0);

  return (
    <ToastProvider>
      <AppShell
        activeHref="/produk"
        plan={{ name: 'Gratis', linkedProducts: 6, maxLinkedProducts: 10 }}
        primaryAction={{ label: 'Tambah produk', onClick: () => setAddRequest((n) => n + 1) }}
      >
        <ProductsPage addRequest={addRequest} />
      </AppShell>
    </ToastProvider>
  );
}
