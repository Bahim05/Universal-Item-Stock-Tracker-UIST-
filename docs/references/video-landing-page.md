# Video Landing Page (`Referensi UI/LandingPage/LandingPage.mp4`)

Rekaman 30 detik, 720×1280, 60 fps. Isinya satu halaman landing perusahaan IT yang digulir dari atas sampai bawah. Ini acuan utama tata letak landing page dan gaya dasar app.

## Urutan seksi

| No | Seksi di video | Latar | Di UIST |
|---|---|---|---|
| 1 | Bar kontak tipis + header (logo, menu, tombol pil) | Biru tua / putih | Header saja, bar kontak dihapus |
| 2 | Pembuka: foto dengan lapisan gelap, judul 3 baris, dua tombol | Gelap | Pembuka hijau tua dengan tangkapan layar app |
| 3 | Pita teks berjalan dengan pemisah bintang | Biru | Pita fitur dan marketplace |
| 4 | About: kolase foto bersudut sangat bulat, angka 150+ dan lainnya | Putih | Masalah oversell, angka hanya fakta produk |
| 5 | Services: 3 kartu ikon + judul + teks + tautan | Abu-abu muda | Fitur utama |
| 6 | Work Process: 4 ikon bulat bernomor dihubungkan garis | Putih | Cara kerja |
| 7 | Pita teks berjalan | Biru | Sama |
| 8 | Why Choose Us: foto kiri, 4 keunggulan berikon di kanan | Biru tua | Kenapa UIST |
| 9 | Pita teks berjalan | Biru | Sama |
| 10 | Featured Works: grid 2×2 kartu gambar, judul di atas gambar, label pil, tombol panah | Putih | Galeri tangkapan layar app |
| 11 | Awards, Contact form | | Dihapus, diganti Paket |
| 12 | Testimoni, Tim, pita statistik, Blog, Newsletter | | Dihapus |
| 13 | FAQ: daftar buka-tutup di kiri, kartu gelap "punya pertanyaan lain" di kanan | Abu-abu muda | FAQ dengan kartu "Coba gratis" |
| 14 | Penutup "Let's Connect" + footer 4 kolom + bar hak cipta | Biru tua | Penutup + footer |

Seksi berlatar terang dan gelap bergantian, dan pita biru dipakai sebagai pembatas sebelum dan sesudah seksi gelap.

## Warna (diambil per piksel)

| Peran di video | Nilai | Padanan UIST |
|---|---|---|
| Aksen utama (tombol, pita, ikon, kata aksen di judul) | `#3A70FD` | Hijau limau untuk isian, hijau sedang untuk teks |
| Latar seksi gelap dan footer | `#000B35` | Hijau tua |
| Teks judul | `#000023` | Tinta hijau-hitam |
| Latar seksi abu-abu | `#F4F4F4` | Putih gading |
| Kartu | `#FFFFFF` | Putih |
| Lapisan gelap di foto pembuka | `#32344D` (foto + overlay) | Tidak dipakai, pembuka memakai latar hijau tua polos |

## Tipografi

Font di video sans-serif geometris (mirip Inter atau Poppins). UIST memakai Poppins.

| Elemen | Perkiraan ukuran desain asli | Ketebalan | Catatan |
|---|---|---|---|
| Judul pembuka (H1) | 52–56 px, tinggi baris ~1,2 | Semibold | 3 baris, putih di atas gelap |
| Judul seksi (H2) | 40–48 px, tinggi baris ~1,2 | Semibold | Dua warna: bagian awal gelap, bagian akhir warna aksen |
| Label kecil di atas judul (eyebrow) | 15–16 px | Regular | Diawali `//` berwarna aksen |
| Judul kartu | 18–20 px | Semibold | |
| Teks isi | 16–18 px, tinggi baris ~1,6 | Regular | Abu-abu |
| Teks pita berjalan | 26–28 px | Semibold | Putih |
| Angka statistik | 28–32 px | Semibold | Warna aksen |

Ada teks samar berukuran sangat besar di belakang beberapa judul seksi (misalnya "WHY CHOOSE US"), berwarna hampir sama dengan latar.

## Jarak dan ukuran

| Hal | Perkiraan |
|---|---|
| Lebar isi | ~1200 px di tengah |
| Jarak atas-bawah per seksi | 100–130 px |
| Jarak antarkartu | ~32 px |
| Isi kartu | ~24 px |
| Tinggi tombol | ~48–52 px, bentuk pil |
| Tinggi pita berjalan | ~80 px |
| Jarak judul seksi ke isi | ~48 px |

## Radius dan bayangan

- Tombol dan label: pil penuh.
- Kartu layanan, kartu blog, item FAQ: sekitar 12–16 px.
- Gambar di galeri: sekitar 12 px.
- Kolase foto About: satu sudut sangat bulat (~60 px) sebagai aksen bentuk.
- Kartu di atas latar abu-abu memakai bayangan yang sangat tipis, hampir hanya pemisah.

## Gerak yang terlihat

- **Seksi tidak punya animasi masuk.** Saat digulir, seksi langsung tampil. Dicek dengan 12 cuplikan per 2 detik di detik ke-4 sampai ke-6.
- **Pita teks bergerak horizontal sangat pelan**, terus-menerus. Posisi teks hanya bergeser beberapa piksel per detik.
- **Keadaan aktif atau hover yang terekam (statis):**
  - Kartu pertama di Services, Tim, dan Blog punya garis bawah berwarna aksen, tanda kartu yang disorot.
  - Item FAQ yang terbuka berubah menjadi latar aksen penuh dengan teks putih dan ikon `−`. Item lain putih dengan ikon `+`.
  - Tombol panah di kartu galeri berganti warna (biru di satu kartu, gelap di kartu lain).
- Tidak ada parallax.
