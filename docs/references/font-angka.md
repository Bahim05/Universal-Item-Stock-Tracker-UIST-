# Font untuk Angka Stok

## Masalah

docs/07 meminta angka stok memakai **angka tabular**, yaitu setiap digit selebar sama, supaya angka di kolom tabel rata dan tidak "bergoyang" saat berubah.

Poppins dari Google Fonts tidak punya fitur itu. Diukur di Chrome dengan `font-variant-numeric: tabular-nums` pada ukuran 40 px:

| Font | Lebar "111" | Lebar "000" | Tabular? |
|---|---|---|---|
| Poppins | 43,5 px | 77,5 px | Tidak |
| Outfit | 70,8 px | 70,8 px | Ya |
| Plus Jakarta Sans | 72 px | 72 px | Ya |
| Inter | 77,6 px | 77,6 px | Ya |
| Manrope, Figtree, Geist, Space Grotesk | sama | sama | Ya |
| DM Sans, Urbanist | berbeda | berbeda | Tidak |

## Perbandingan visual

`screenshots/perbandingan-font-angka.jpg` menampilkan nama produk dalam Poppins dengan angka stok dalam empat pilihan. Angka Poppins tanpa tabular terlihat tidak rata di kolom ("111" jauh lebih sempit dari "999").

## Kesimpulan

**Outfit** paling serasi dengan Poppins karena sama-sama geometris dengan lingkaran yang bulat. Perbedaannya hampir tidak terlihat, padahal digitnya rata. Outfit juga berlisensi OFL di Google Fonts. Keputusan akhir ada di usulan arah visual Fase 6.
