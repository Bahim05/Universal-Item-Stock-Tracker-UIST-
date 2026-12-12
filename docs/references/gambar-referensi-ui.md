# Gambar di `Referensi UI/`

Yang diambil struktur dan polanya. Warna diabaikan, kecuali gambar yang sudah sesuai palet UIST (ditandai).

## Navigasi

- **`NavBarDesktop(1).jpg` (sesuai palet).**
  - Versi gelap: latar sidebar `#012B21`, item aktif berlatar abu-abu `#606060`, tombol Upgrade limau `#D9EC44` di pojok kanan bawah, di samping avatar dan nama paket ("Free").
  - Struktur: logo dan tombol ciutkan, kotak cari, tombol aksi utama (lingkaran limau + "Log"), label seksi huruf kapital kecil (OVERVIEW, CONNECTIONS, MORE), item ikon 16 px + teks sekitar 14 px.
  - Tinggi item sekitar 28 px di gambar (sekitar 40 px ukuran asli). Item aktif bersudut sekitar 8 px.
  - **Diambil:** susunan dan label seksi, warna latar gelap (hampir sama dengan hijau tua UIST), paket aktif dan tombol Upgrade limau di bawah. Item aktif tidak memakai abu-abu, tapi hijau yang sedikit lebih terang.
- `NavBarDesktop.png`: sidebar bisa diciutkan jadi ikon saja. **Tidak dibuat di prototype**, karena menu UIST hanya enam.
- `NavBarDesktop(2)`, `(3)`, `(4)`: pengelompokan dengan label seksi. Sama dengan pola di atas.
- **`NavBarPhone(2).jpg`:** enam variasi menu bawah. Yang cocok variasi 5: ikon aktif terisi, label berwarna, garis penanda di bawah. Semua item tetap berlabel.
- **`NavBarPhone.png`:** tombol tengah berbentuk pil limau yang lebih besar dengan ikon `+`. Dipakai untuk "Tambah produk".
- `NavBarPhone(1).png`: menu pil gelap. Tidak dipakai.

## Dasbor

- **`DektopDashboard.jpg`:** empat kartu ringkasan berjajar. Kartu pertama gelap untuk sorotan, sisanya putih. Isinya label kecil, angka besar, dan perubahan kecil berikon panah. Sudut kartu sekitar 16–20 px, latar halaman abu-abu muda. Ada tombol segmen (Day, Week, Month, Year) berbentuk pil.
- `DektopDashboard(1).jpg`: angka besar dengan perubahan kecil di sampingnya.
- `PhoneDashboard.jpg`: kartu ringkasan ditumpuk 2 kolom di HP.
- `PhoneDashboard(1).png`: hanya tombol segmen.

## Produk (tabel)

- **`InventoryList(4).jpg` (acuan utama):**
  - Tabel di dalam kartu putih bersudut sekitar 12 px dengan garis tipis.
  - Kolom: gambar 40 px bersudut, nama, kategori, harga, jumlah, aksi.
  - Aksi berupa dua tombol ikon kecil bergaris di kanan (ubah, hapus merah).
  - Tinggi baris sekitar 75 px di gambar. Pemisah baris berupa garis tipis.
  - Judul halaman besar di kiri atas, kotak cari pil di kanan.
  - Di bawah tabel: "Showing 1-09 of 78" dan tombol halaman.
- **`InventoryList(3).jpg`:**
  - Kartu statistik di atas tabel: angka besar dengan label pil "+12 product".
  - Status berbentuk pil bergaris dengan ikon: In Stock hijau, Out of Stock merah, Restock oranye.
  - Kotak centang dan menu titik tiga di kanan. Baris terpilih diberi latar berwarna lembut.
  - Tombol utama gelap "Add New Product" bersudut sekitar 8 px.
- `InventoryList.jpg`: ringkasan statistik di atas daftar dan kolom stok per baris.

## Form tambah produk

- **`DesktopAddProduct.jpg`:**
  - Field dikelompokkan per seksi berjudul (Description, Category, Inventory, Pricing).
  - Setiap seksi ada di kotak bergaris tipis. Label kecil di atas input.
  - Input setinggi sekitar 40 px bersudut sekitar 6 px. Field Quantity dan SKU bersebelahan.
  - Tombol di bawah: Discard bergaris, aksi utama terisi.
  - UIST memakai panel samping, jadi yang diambil hanya pengelompokannya.
- `DesktopAddProduct (1).jpg` dan `PhoneAddProduct.jpg`: struktur seksi yang sama dalam satu kolom untuk HP.

## Riwayat Stok

- **`DesktopTransactionHistory(1).jpg` (acuan utama):**
  - Daftar padat tanpa garis vertikal: tanggal, nama, status pil kecil dengan titik berwarna (Success hijau, Failed merah), kategori dalam pil bergaris, jumlah Rupiah rata kanan bertanda + atau -.
  - Ringkasan di kartu kanan.
  - Filter dalam pil kecil di kepala tabel.
  - Penomoran halaman dengan halaman aktif berupa lingkaran gelap.
- `DesktopTransactionHistory.jpg`: filter dan kolom yang padat.
- **`PhoneTransactionHistory.jpg`:**
  - Setiap transaksi kartu putih bersudut sekitar 24 px di atas latar abu-abu muda.
  - Ikon arah (naik atau turun) di lingkaran berwarna lembut di kiri. Angka di kanan: plus hijau, minus gelap, dengan tanggal di bawahnya.
  - Chip filter pil, yang aktif berlatar hijau tua.
  - **Dipakai juga untuk tabel produk versi HP.**

## Paket

- **`DesktopPricing.jpg` (sesuai palet):** tiga kartu putih bersudut sekitar 16 px. Kartu unggulan gelap `#111526` dengan tombol limau `#ADFE13` dan label "Popular" limau. Harga besar, tombol utama dan tombol bergaris, lalu daftar fitur dengan ikon centang. UIST punya empat kartu.
- `MobilePricing.png`: paket sebagai pilihan radio. Dipakai di HP.

## Masuk dan daftar

- `DesktopSignIn.jpg`: dua sisi, visual di kiri dan form di kanan. Visual diganti tampilan produk UIST.

## Tampilan kosong

- `DesktopEmptyState.jpg`: ilustrasi kecil di tengah, judul pendek, satu kalimat penjelasan, satu tombol bergaris dan satu tombol utama.
