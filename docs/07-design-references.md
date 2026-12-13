# 07. Referensi Desain

Referensi dipakai untuk belajar, bukan disalin. Nilai dari beberapa referensi digabung menjadi desain UIST sendiri.

## Arah visual yang sudah disepakati

- **Karakter "buku stok"**: tenang, rapi, dan bisa dipercaya, seperti buku catatan stok yang tertata. Bukan dashboard startup yang ramai.
- **Warna utama hijau pinus kebiruan** (rombak setelah 7d). Hijau tua, limau, dan latar gading sebelumnya dinilai terlalu mirip app lain, jadi limau dan gading tidak dipakai lagi kecuali di logo. Sidebar pinus tua dengan menu aktif berbentuk pil putih, area utama abu muda bergradasi.
- **Satu kartu, dipisah garis:** angka ringkasan, pencarian dan filter beserta tabelnya, dan ringkasan yang berkaitan digabung dalam satu kartu. Sekat garisnya tidak menyentuh tepi kartu.
- **Sumber gaya (keputusan Fase 6):** landing page dan layar di dalam app sama-sama mengikuti gambar di folder `Referensi UI/` dan video `LandingPage.mp4` untuk tata letak, tipografi, jarak, radius, dan animasi dasar. Warnanya diganti palet UIST. Wise dan pin Pinterest tidak dipakai.
- **Angka stok adalah elemen utama**: besar, rata kanan di tabel, dan memakai angka tabular (lebar tiap digit sama).
- **Desktop dulu**, lalu setiap layar disesuaikan dan dicek di lebar HP (375 px) sebelum dianggap selesai. App ini PWA dan pengguna UMKM sering memakai HP.
- Pola yang berubah bentuk di HP:
  - Sidebar menjadi menu bawah (bottom nav) berlabel.
  - Tabel produk menjadi daftar kartu.
  - Panel samping (form) menjadi bottom sheet atau layar penuh.

## Arah animasi

Animasi hanya sebagai umpan balik kecil, bukan pertunjukan. Target pengguna UMKM ingin cepat, jadi tidak ada animasi panjang atau dekoratif.

| Momen | Animasi |
|---|---|
| Angka stok berubah | Digit berputar ke angka baru (lihat NumberFlow), warnanya berkedip, dan selisihnya ("-2") melayang sebentar |
| Layar atau panel baru muncul | Pudar dan geser singkat, sekitar 200 ms, cepat di awal lalu melambat |
| Baris baru di Riwayat Stok | Sorotan tipis pinus muda yang hilang dalam sekitar 2 detik |
| Grafik Dasbor | Garis tergambar saat dibuka, bergerak halus saat angkanya berubah, dan hari yang naik berdenyut |
| Hover | Rincian di grafik garis dan pie, baris bergeser halus, angka ringkasan dan ikon membesar sedikit |
| Tombol ditekan | Sedikit mengecil sesaat |

Semua animasi wajib menghormati pengaturan reduce motion. Aturan di atas berlaku untuk app. Landing page sejak revisi 13 Des jauh lebih ramai, lihat bagian Landing page di bawah.

## Font

**Poppins** (Google Fonts, lisensi OFL) untuk landing page dan app. Dipilih pemilik proyek di Fase 6 karena paling dekat dengan font sans-serif di video `LandingPage.mp4`.

Kandidat lama dicoret: ~~Fraunces + IBM Plex Sans + IBM Plex Mono~~, ~~Instrument Serif + Geist + Geist Mono~~. Judul serif tidak cocok dengan referensi landing page yang dipilih.

**Outfit** (Google Fonts, OFL) khusus untuk angka stok dan angka ringkasan, dengan `tabular-nums`. Poppins dari Google Fonts tidak punya angka tabular, dan Outfit paling mirip bentuknya (lihat [references/font-angka.md](references/font-angka.md)). Kedua font dipasang lewat paket `@fontsource`, jadi file font ikut ter-bundle dan tetap jalan saat PWA offline.

## Referensi dari situs (bisa dibuka dan diekstrak)

| No | Nama | URL | Login | Yang diambil | Untuk layar UIST |
|---|---|---|---|---|---|
| 1 | ~~Wise~~ | https://wise.com/id/ | Tidak | Tidak dipakai (keputusan Fase 6) | - |
| 2 | ~~Landing page keuangan (Pinterest)~~ | https://id.pinterest.com/pin/894175701048674446/ | Tidak | Tidak dipakai (keputusan Fase 6) | - |
| 3 | NumberFlow | https://number-flow.barvian.me/ | Tidak | Animasi digit berputar, angka tabular, durasi dan easing | Angka stok di Dasbor, Produk, Detail Produk |
| 4 | GitHub Actions (contoh repo publik) | https://github.com/vercel/next.js/actions | Tidak | Ikon status berhasil, gagal, berjalan yang kecil dan jelas | Badge status sinkron |
| 5 | Linear Integrations | https://linear.app/integrations | Tidak | Kartu integrasi layanan pihak ketiga | Halaman Marketplace (kartu Shopee dan Tokopedia) |
| 6 | shadcn/ui Charts (izin pemilik proyek, rombak Dasbor) | https://ui.shadcn.com/charts | Tidak | Garis bantu vertikal dan kartu rincian saat hover di grafik garis, tooltip irisan pie | Grafik Dasbor |

Referensi nomor 3 sampai 5 hanya dipakai untuk komponen yang disebut di kolom terakhir, karena komponen itu tidak ada di video maupun gambar folder. Kalau URL nomor 4 atau 5 tidak bisa dibuka atau isinya tidak relevan, cari padanan publik yang setara dan catat penggantinya.

## Referensi gambar (folder `docs/references/Referensi UI/`)

Sebagian besar gambar ini adalah konsep desain dengan warna yang tidak sesuai arah UIST (ungu, oranye, biru, tema gelap). **Ambil struktur dan polanya saja, abaikan warnanya**, kecuali disebut lain.

### Navigasi
- `Nav Bar/NavBarDesktop(1).jpg`: **paling sesuai palet.** Sidebar hijau tua (versi gelap) dengan tombol Upgrade hijau limau di bagian bawah. Ada juga versi terang.
- `Nav Bar/NavBarDesktop.png`: sidebar yang bisa diciutkan menjadi ikon saja.
- `Nav Bar/NavBarDesktop(2).jpg`, `(3).jpg`, `(4).jpg`: pengelompokan menu dengan label seksi. Abaikan foto latar.
- `Nav Bar/NavBarPhone(2).jpg`: menu bawah dengan ikon dan label. Pilih versi berlabel, karena lebih mudah dipahami pengguna UMKM.
- `Nav Bar/NavBarPhone.png`: tombol tengah menonjol berwarna limau. Bisa dipakai untuk aksi "Tambah produk".
- `Nav Bar/NavBarPhone(1).png`: menu pil gelap. Tidak dipakai.

### Dasbor
- `Dashboard/DektopDashboard.jpg`: grid kartu ringkasan, satu kartu disorot dengan latar gelap. Acuan utama.
- `Dashboard/DektopDashboard(1).jpg`: angka besar dengan perubahan kecil di sampingnya. Abaikan tema gelap.
- `Dashboard/PhoneDashboard.jpg`: susunan kartu ringkasan di HP. Abaikan warna oranye dan grafik.
- `Dashboard/PhoneDashboard(1).png`: hanya tombol segmen (pilihan rentang waktu). Abaikan sisanya.

### Produk (tabel)
- `Inventory List/InventoryList(4).jpg`: tabel bersih dengan thumbnail dan aksi ikon di kanan. Acuan utama tabel.
- `Inventory List/InventoryList(3).jpg`: kartu statistik di atas tabel dan status berbentuk pil.
- `Inventory List/InventoryList.jpg`: ringkasan statistik di atas daftar produk dan kolom stok per baris.

### Form tambah produk
- `Add Product/DesktopAddProduct.jpg`: pengelompokan field per seksi. UIST memakai panel samping, jadi ambil pengelompokannya saja, bukan tata letak satu halaman penuh.
- `Add Product/DesktopAddProduct (1).jpg`: struktur seksi form. Abaikan oranye.
- `Add Product/PhoneAddProduct.jpg`: form satu kolom berseksi untuk HP.

### Riwayat Stok
- `Transaction History/DesktopTransactionHistory(1).jpg`: acuan utama. Daftar transaksi dengan status berbentuk pil, format Rupiah, ringkasan di sisi kanan.
- `Transaction History/DesktopTransactionHistory.jpg`: filter dan kolom yang padat.
- `Transaction History/PhoneTransactionHistory.jpg`: daftar di HP dengan angka plus atau minus berwarna di kanan.

### Paket
- `Pricing Plans/DesktopPricing.jpg`: **sesuai palet.** Kartu paket unggulan gelap dengan tombol limau. UIST punya empat paket.
- `Pricing Plans/MobilePricing.png`: paket sebagai pilihan radio. Cocok untuk HP.

### Masuk dan daftar
- `Sign Log in/DesktopSignIn.jpg`: dua sisi, visual hangat di kiri dan form di kanan, tombol hijau. Ganti foto dengan visual produk UIST.
  - **Diterapkan (rombak halaman Masuk):** panel kiri pinus tua bergaris tipis seperti buku stok dengan judul besar dan peragaan sinkron stok (satu produk dengan foto, stok UIST, lalu kartu Shopee dan Tokopedia). Form di kartu putih bersudut 24 px di kanan, kolom password punya tombol mata. Di bawah 1024 px panel menjadi pita pendek berisi logo dan satu kalimat, tanpa peragaan.

### Tampilan kosong
- `TampilanKosong/DesktopEmptyState.jpg`: ilustrasi kecil, satu kalimat penjelasan, dan dua tombol aksi.

### Landing page
- `LandingPage/LandingPage.mp4`: **acuan utama tata letak landing page.** Pemilik proyek ingin landing page UIST dibuat sangat mirip dengan susunan dan nuansa video ini: urutan seksi, komposisi tiap seksi, pita teks berjalan, kartu, dan langkah "cara kerja" bernomor.
- Yang **wajib diganti**:
  - Warna biru diganti palet UIST. Sejak revisi 13 Des tidak ada seksi berlatar putih polos: latarnya selang-seling pinus tua, aqua bergradasi, mint bertitik, dan krem bergaris, dengan aksen kuning dan limau, plus gradasi dan bayangan lembut supaya warnanya menyatu (lihat Palet). Limau dipakai di landing atas permintaan pemilik proyek; di app tetap hanya di logo. Koral hanya untuk tanda keadaan buruk.
  - **Sedikit kartu dan sudut tajam** (revisi kedua 13 Des): sudut 4 px (tombol tetap pil), tidak ada kartu di dalam kartu, daftar dipisah garis, dan isi ditaruh langsung di latar kalau bisa.
  - Semua teks dan gambar diganti dengan konteks UIST: masalah oversell, sinkronisasi stok antarmarketplace, tangkapan layar app UIST, dan empat paket harga.
- Label `//` di atas judul seksi (ada di video) tidak dipakai. Gantinya judul dua warna: kata terakhir berwarna pinus.
- Galeri berisi tangkapan layar asli akun demo, bukan gambar tiruan.
- Penyesuaian seksi:
  - Seksi layanan menjadi fitur utama UIST.
  - Seksi portofolio atau "featured works" menjadi galeri tangkapan layar app UIST (Dasbor, Produk, Riwayat Stok, Marketplace).
  - Pita teks berjalan berisi nama fitur atau marketplace, misalnya "Sinkron stok, Shopee, Tokopedia, Riwayat stok".
  - Seksi penghargaan dihapus. Seksi tim dipakai (permintaan pemilik proyek). Susunannya mengikuti referensi grid tim dari pemilik proyek: foto tanpa latar di atas blok abu-abu bergradasi setinggi 3/4 foto sehingga kepala menyembul, lalu nama dan jabatan rata kiri. Saat diarahkan, blok jadi kuning dan nama disorot.
  - Foto suasana jualan (gudang, kemas pesanan) dari Unsplash, dicatat di [references/foto-landing.md](references/foto-landing.md).
  - Formulir kontak diganti tombol "Coba gratis" dan FAQ.
- **Teks landing page tanpa tanda titik** (permintaan pemilik proyek), termasuk elipsis dan titik tengah. Titik pemisah ribuan tetap. Kalimat majemuk dipecah jadi baris terpisah atau disambung koma.
- **Dilarang mengarang data:** jangan menulis testimoni palsu, jumlah pengguna, atau statistik yang belum ada (seperti "2000+ klien"). Testimoni hanya boleh dari hasil survei atau wawancara sungguhan dengan izin, dan kalau belum ada, seksi testimoni dihapus. Angka di landing page hanya boleh fakta produk, misalnya jumlah paket atau marketplace yang didukung.
- Animasi landing page sengaja banyak (revisi 13 Des, masukan pemilik proyek bahwa versi pertama terasa sepi):
  - Isi muncul bergiliran saat seksinya pertama terlihat, **satu kali**, lalu diam. Tidak ada efek parallax berat.
  - Peragaan yang berjalan sendiri (kartu fitur, pita, notifikasi contoh, jalur pesanan) berhenti saat tidak terlihat di layar.
  - Gerak posisi hanya memakai `transform`/`translate`, `rotate`, `scale`, dan `opacity`.
  - Hover: kartu terangkat atau miring mengikuti kursor, foto membesar, dan ada kilau yang menyapu.
  - Pita teks bergerak pelan dan berhenti saat diarahkan kursor.
  - Tetap menghormati reduce motion: semua gerak mati dan peragaan diam di keadaan sinkron.
  - Cukup CSS dan IntersectionObserver, tanpa library animasi (angka berputar memakai NumberFlow yang sudah ada).
- Tipografi, jarak, dan radius mengikuti video. Warna dan isinya diganti.

## Yang belum ada referensinya

Versi HP untuk tampilan kosong, masuk/daftar, dan landing page tidak punya referensi khusus. Turunkan dari versi desktop: satu kolom, elemen ditumpuk, tombol selebar layar.

## Keputusan arah visual (Fase 6, disetujui pemilik proyek)

Nilai di bawah menjadi design token di `apps/web/src/styles/tokens.css`. Catatan ekstraksi dan alasannya ada di [docs/references/](references/README.md).

### Palet

Peran warna di video dipetakan ke UIST: navy menjadi pinus tua, biru isian dan biru teks menjadi pinus.

| Token | Nilai | Dipakai untuk |
|---|---|---|
| `green-950` | `#052725` | Footer, bar paling bawah |
| `green-900` | `#0B3B39` | Sidebar, seksi gelap landing, kartu paket unggulan |
| `green-800` | `#12514D` | Hover di atas pinus tua |
| `green-700` | `#0F6E68` | Tombol utama, tautan, cincin fokus |
| `chart-1` | `#D9603A` | Seri grafik Shopee |
| `chart-2` | `#0F6E68` | Seri grafik Tokopedia |
| `green-300` | `#9FD0CA` | Ikon dan penanda di atas pinus tua |
| `green-100` | `#E0F0EE` | Latar lingkaran ikon, sorotan baris baru |
| `ink-900` | `#102124` | Teks utama |
| `ink-600` | `#3F5155` | Teks sekunder |
| `ink-500` | `#56676B` | Teks redup |
| `line` | `#D8E0E2` | Garis pemisah |
| `line-strong` | `#7F8B8E` | Garis input (kontras 3,5:1) |
| `mist-50` | `#F3F6F7` | Pita judul tabel, hover baris |
| `shell-top/mid/bottom` | `#F6F8F9` / `#E9EEF0` / `#DCEAE8` | Gradasi latar area utama |
| `tile-1` sampai `tile-4` | teal, biru abu, pasir, lila | Kotak inisial produk per kategori |
| `paper` | `#FFFFFF` | Kartu, tabel, panel |

Warna status (teks / latar), masing-masing dengan ikon berbentuk berbeda (pola GitHub Actions):

| Status | Warna | Ikon |
|---|---|---|
| Tersinkron | `#1E7B3E` / `#E7F4EA` | Lingkaran dengan centang |
| Gagal sinkron | `#B42318` / `#FDECEA` | Lingkaran dengan silang |
| Menunggu | `#2F5A86` / `#E8F0F8` | Lingkaran berputar |
| Stok menipis | `#8A5A00` / `#FFF3D6` | Segitiga peringatan |
| Stok habis atau minus | Warna gagal, angka tebal | Lingkaran dengan garis minus |

Semua pasangan teks dan latar lolos WCAG AA (paling rendah 4,68:1).

Warna khusus landing page (revisi 13 Des):

| Token | Nilai | Dipakai untuk |
|---|---|---|
| `cream-100`, `cream-200` | `#FBF0DD`, `#F3DDB6` | Seksi krem bergaris seperti buku stok, garis penghubung |
| `mint-100`, `mint-200` | `#DAF3E7`, `#BCE6D2` | Seksi mint bertitik, kotak kecil |
| `aqua-200` sampai `aqua-500` | `#BAF1E8`, `#86E3D4`, `#33C3B0` | Seksi aqua bergradasi, aksen |
| `coral-200` sampai `coral-700` | `#FFD6C9`, `#FFAB90`, `#F5764F`, `#AB3A18` | Aksen hangat. `coral-700` untuk teks koral di latar terang |
| `sun-200` sampai `sun-400` | `#FFE9AC`, `#FFD56B`, `#FFBF36` | Aksen kuning, sorotan judul di atas aqua, kata akhir judul di atas pinus |
| `lime-100` sampai `lime-400` | `#EFF8CF`, `#DEF29C`, `#C6E760`, `#ACD43B` | Kartu fakta, tombol Restok, sorotan buku stok, kolom paket disarankan |
| `danger-deep` | `#7A150D` | Ujung gelap kartu "gagal sinkron" |
| `stone-200`, `stone-400` | `#E9E6E0`, `#BDB8AE` | Gradasi blok di belakang foto tim |

Teks di atas aqua, koral, kuning, dan limau memakai `green-950` atau `ink-900`. `ink-600` tidak dipakai di atas aqua karena kontrasnya kurang.

### Skala teks

App, ukuran tetap: `caption` 13/18, `small` 14/20, `body` 16/24, `title` 18/26 (600), `heading` 24/32 (600), `stat` 32/36 (Outfit 600).

Landing, mengecil di HP: `lead` 18/30, `card-title` 20/28 (600), `h2` 32 sampai 48 px (tinggi baris 1,2, 600), `h1` 40 sampai 60 px (tinggi baris 1,15, 600), `marquee` 22 sampai 28 px (600). Judul pembuka dan panel halaman Masuk memakai token `text-hero` (36 sampai 56 px).

### Jarak, radius, bayangan

- Skala jarak 4 px: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 120.
- App: sidebar 256 px, jarak tepi isi 32 px (HP 16 px), isi kartu 20–24 px, baris tabel 64 px.
- Landing: lebar isi 1200 px, jarak per seksi 120 px (HP 72 px), jarak antarkartu 32 px, pita berjalan 80 px.
- Radius: 8 px (kotak centang, tombol ikon), foto produk tanpa sudut bulat (persegi, acuan daftar produk dari pemilik proyek), 12 px (input, item FAQ, gambar galeri), 16 px (kartu, tabel), 24 px (bottom sheet, kartu daftar di HP), pil penuh (tombol, badge, chip).
- Bayangan kartu sangat tipis (`0 1px 2px` dan `0 8px 24px`, 6%). Panel, bottom sheet, dan notifikasi `0 16px 48px`, 16%.

### Animasi

Easing: masuk `cubic-bezier(0.16, 1, 0.3, 1)`, keluar `cubic-bezier(0.7, 0, 0.84, 0)`, umum `cubic-bezier(0.2, 0, 0, 1)`. Keluar selalu lebih cepat dari masuk.

| Momen | Animasi |
|---|---|
| Tombol ditekan | Skala 0,97, 100 ms |
| Hover dan fokus | Warna 150 ms |
| Panel samping | Geser 24 px dan pudar, masuk 240 ms, keluar 180 ms |
| Bottom sheet di HP | Naik dari bawah, masuk 280 ms, keluar 200 ms, latar gelap pudar 200 ms |
| Notifikasi | Naik 12 px dan pudar 240 ms, keluar 160 ms, tutup sendiri setelah 5 detik |
| Baris baru di Riwayat Stok | Latar `green-100` memudar selama 1800 ms |
| Peragaan sinkron (Masuk, landing) | Pesanan di satu toko, aliran garis ke UIST lalu ke toko lain (700 ms per garis), satu pesanan sekitar 4 detik, berulang. Ada tombol jeda, dan diam saat reduce motion |
| Angka stok berubah | `@number-flow/react`, digit berputar 900 ms dengan kurva pegas bawaannya. Warna angka berkedip hijau atau merah dan selisihnya melayang 3,2 detik |
| Pesanan baru | Notifikasi di halaman mana pun dengan cincin warna tokonya, tutup setelah 5 detik |
| Grafik garis | Tergambar 1100 ms, perubahan angka digerakkan 900 ms, titik hari ini berdenyut dua kali |
| Pie chart | Irisan yang diarahkan terangkat 8 px dan yang lain meredup, 300 ms |
| Landing: bar gulir | Garis tipis kuning ke aqua di atas layar, mengikuti posisi gulir |
| Landing: pembuka | Foto latar mengendap dari 108% (1,8 detik), judul muncul per kata (selang 110 ms), dua cahaya latar bergerak pelan, tiga notifikasi contoh melayang bergiliran (putaran 9 detik) |
| Landing: seksi muncul | Isi naik dan pudar bergiliran (selang 90 ms), satu kali |
| Landing: angka | Harga dan fakta produk berputar naik saat terlihat (1,4 detik) |
| Landing: pita berjalan | Dua pita miring koral dan aqua, arahnya berlawanan, satu putaran 40 detik, berhenti saat diarahkan kursor |
| Landing: cerita oversell | Satu panggung dengan tiga adegan per cerita (0,7, 1,05, dan 2,8 detik, mulai setelah panggungnya benar-benar terlihat): angka stok dua pembeli berubah, garis waktu terisi, lalu cap "Dibatalkan" atau "Aman". Habis satu cerita pindah ke cerita lain, ada tombol jeda. Reduce motion langsung ke adegan akhir tanpa berputar |
| Landing: kartu fitur | Buku stok tiga baris dengan sorotan yang turun mengikuti pesanan, angka restok, baris riwayat masuk, dan kartu status yang langsung memerah, bergetar, dan berkilat saat gagal (gagal pertama 0,5 detik setelah kartunya terlihat) |
| Landing: galeri | Video layar asli akun demo, satu per tab, lanjut otomatis; garis bawah tab terisi mengikuti video, ada tombol jeda, diam saat reduce motion |
| Landing: coba sendiri | Tombol pesan dan restok. Toko asal, UIST, lalu toko lain berubah berselang 550 ms |
| Landing: cara kerja | Garis penghubung terisi mengikuti gulir, tiap langkah menyala saat garisnya sampai |
| Landing: di balik layar | Titik berjalan melewati empat tahap, lalu kiriman ganda ditolak di tahap webhook |
| Landing: hover | Kartu terangkat, foto membesar, ikon berputar, kilau menyapu tombol, tumpukan foto produk menyebar, blok foto tim jadi kuning |
| Landing: FAQ | Buka-tutup 240 ms, item terbuka berlatar hijau tua |

Reduce motion: gerakan posisi dan skala dimatikan, perubahan warna dan pudar yang membawa arti tetap 150 ms, angka stok langsung berganti, pita berjalan berhenti, notifikasi contoh tidak tampil, peragaan diam di keadaan sinkron, dan isi seksi landing langsung tampil.

### Pola komponen

- Sidebar: susunan `NavBarDesktop(1)` versi gelap, item aktif pil putih, paket aktif dan tombol Upgrade di bawah.
- Kartu tabel (Produk, Riwayat Stok, Marketplace): pencarian atau filter, sekat garis, pita judul abu, lalu baris. Acuan: bagian tabel dashboard "Course Track" yang ditandai pemilik proyek.
- Menu bawah HP: berlabel (variasi 5 di `NavBarPhone(2)`), tombol "Tambah produk" pil pinus di tengah (`NavBarPhone.png`), item kelima "Lainnya".
- Tabel produk: `InventoryList(4)`. Di HP menjadi kartu seperti `PhoneTransactionHistory`.
- Status sinkron: ikon 16 px dan teks berwarna tanpa latar (revisi setelah halaman contoh Fase 6, mengikuti referensi daftar produk yang memakai "✓ Published").
- Grafik Dasbor: grafik garis dua seri tanpa titik per hari (titik hanya saat hover), legenda teks dengan cincin warna, dan pie chart porsi per toko. Digambar sendiri dengan SVG, tanpa library grafik.
- Kartu marketplace: pola Linear.
- Ikon: `lucide-react`.
- Foto produk: kotak persegi berlatar abu muda dengan foto PNG transparan. 64 px di Produk dan Marketplace (48 px di bawah 1280 px), 48 px di Riwayat, Dasbor, dan halaman pembeli, 96 px di Detail Produk. Sumbernya di [references/foto-produk.md](references/foto-produk.md). Produk tanpa foto memakai inisial namanya.
