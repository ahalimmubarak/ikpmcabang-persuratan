---
name: tata-persuratan-oppm
description: Aturan tata persuratan organisasi gaya OPPM/Gontor untuk membangun dan merawat aplikasi persuratan (SvelteKit, MySQL, Coolify). Mencakup format nomor surat, kode bagian dan kode jenis, anatomi surat resmi (kop, meta, tujuan, isi, pengesahan, tembusan), tipografi, ukuran kertas, tanggal Hijriyah/Masehi, tanda tangan dan stempel, ekspor PDF/Word/Excel, log aktivitas, serta checklist QA. Gunakan skill ini setiap kali pengguna menyebut surat, nomor surat, surat masuk/keluar, nota dinas, surat tugas, SK, undangan, memo, kop surat, template surat, arsip surat, agenda surat, disposisi/lapor ke Ketua, atau aplikasi persuratan, walaupun tidak menyebut kata "pedoman" atau "OPPM".
---

# Tata Persuratan Organisasi (Pedoman OPPM/Gontor)

Skill ini adalah sumber kebenaran untuk aturan surat dan konvensi teknis aplikasi persuratan milik seorang sekretaris organisasi tingkat cabang. Ikuti aturan di sini sebelum membuat keputusan sendiri. Jika ada yang ambigu, pilih opsi paling sederhana dan catat asumsinya di README.

## Konteks tetap

- Pengguna: satu orang (sekretaris), satu akun login, tanpa multi-role.
- Alur surat masuk: sekretaris mencatat, lalu melaporkan ke Ketua Pimpinan Cabang.
- Bahasa antarmuka dan pesan error: Bahasa Indonesia saja.
- Zona waktu: Asia/Jakarta (WIB).
- Tampilan: sederhana, formal, satu warna aksen (biru tua), UI sans-serif, pratinjau surat serif.

## Stack dan deployment

- SvelteKit (TypeScript, Svelte 5) dengan adapter-node.
- MySQL 8 (utf8mb4, utf8mb4_unicode_ci, InnoDB) dengan Drizzle ORM (driver mysql2) dan connection pool.
- Validasi Zod, styling Tailwind CSS.
- Ekspor: pdfmake (PDF, jangan pakai Puppeteer), `docx` (Word), `exceljs` (Excel).
- Berkas upload di folder `UPLOAD_DIR` (default `/app/data/uploads`) yang harus bisa dipasang sebagai persistent volume. Metadata di database.
- Deploy lewat Coolify (Docker, build pack Dockerfile). Detail ada di bagian "Coolify" di bawah.

Utamakan kode sederhana, sedikit dependensi, dan komentar singkat dalam Bahasa Indonesia.

## Format nomor surat

Pola:

```text
[Nomor Urut]/[Kode Lembaga]/[Kode Bagian]-[Kode Jenis]/[Bulan Romawi]/[Tahun]
```

Contoh: `33/IKPM-Jambi/B-g/V/2021`

Aturan:

- Tidak boleh ada spasi di sekitar garis miring atau tanda hubung.
- Kode Lembaga diatur di Pengaturan (contoh `IKPM-Jambi`).
- Bulan ditulis angka Romawi (I sampai XII), tahun empat digit.
- Nomor urut reset setiap tahun. Default: urutan gabungan semua jenis. Opsi di Pengaturan: urutan per jenis.
- Cegah nomor ganda: ambil nomor di dalam transaksi MySQL dengan `SELECT ... FOR UPDATE` pada tabel `number_counters`, ditambah unique constraint pada kolom nomor surat. Uji dengan permintaan paralel.
- Nomor yang dibatalkan tetap tercatat dengan status `Dibatalkan`, tidak pernah dihapus.
- Sediakan "pakai nomor tertentu" untuk surat lama, dan tampilkan pratinjau nomor sebelum disimpan.

### Kode Bagian (huruf kapital)

| Kode | Bagian |
| :--- | :--- |
| A | Pimpinan / Ketua |
| B | Sekretariat / Sekretaris |
| C | Bendahara |

### Kode Jenis (huruf kecil)

| Kode | Jenis | Kode | Jenis |
| :--- | :--- | :--- | :--- |
| a | Surat Izin | e | Surat Pemberitahuan |
| b | Surat Keterangan Jalan | f | Surat Permohonan |
| c | Surat Instruksi | g | Surat Mohon Pinjaman |
| d | Surat Keputusan (SK) | h | Surat Undangan |

Kode `i` sampai `z` dipakai untuk jenis tambahan (Nota Dinas, Surat Tugas, Memo, dan lainnya). Kode ini harus bisa diedit di Pengaturan. Jangan menebak pemetaan akhir: minta pengguna menetapkannya agar sesuai arsip lama, dan sebelum itu pakai nilai awal yang jelas ditandai "sementara".

Semua kode bagian dan kode jenis disimpan di database (`sections`, `letter_types`), bukan ditulis mati di kode.

## Kertas, margin, dan tipografi

Kertas:

| Token | Ukuran | Frame (px, 72 DPI) | Penggunaan |
| :--- | :--- | :--- | :--- |
| A4 | 210 x 297 mm | 595 x 842 | Surat umum, undangan, permohonan |
| F4 | 215 x 330 mm | 610 x 935 | SK, berita acara, lampiran panjang |

Margin: atas 15 mm (42 px), bawah 20 mm (56 px), kiri 25 mm (70 px, ruang jilid), kanan 20 mm (56 px). Jarak antarblok 16 sampai 20 px. Konversi: 1 mm ≈ 2,83 px.

Tipografi (serif, Times New Roman/Cambria; di pdfmake pakai Tinos atau Liberation Serif yang metriknya setara dan sematkan berkas font di repo):

| Gaya | Bobot | Ukuran | Line height |
| :--- | :--- | :--- | :--- |
| Kop/Organisasi | Bold, kapital | 14 pt | 120% |
| Kop/Sub-Lembaga | Bold, kapital | 12 pt | 120% |
| Kop/Alamat | Regular | 9 pt | 130% |
| Isi/Regular | Regular | 12 pt (default, bisa diatur 11 sampai 12 pt) | 150% |
| Isi/Bold | Bold | sama dengan Isi/Regular | 150% |
| Meta/Kecil | Regular atau italic | 9 sampai 10 pt | 130% |

Warna:

- Teks dan garis kop: `#000000` (wajib hitam pekat untuk cetak laser/fotokopi).
- Alamat di kop dan tembusan: `#333333`.
- Stempel digital: `#1E3A8A` (biru) atau `#4C1D95` (ungu), hanya pada versi PDF.

## Panduan font-size

Bagian ini menetapkan angka tunggal per elemen. Jika berbeda dengan tabel tipografi di atas, bagian ini yang dipakai.

### A. Ukuran pada dokumen surat (satuan pt)

Ukuran isi surat adalah **12 pt secara default** dan bisa diubah di Pengaturan (`body_font_size_pt`, pilihan 11, 11.5, atau 12). Elemen bertanda "ikut isi" otomatis mengikuti nilai itu. Elemen bertanda "tetap" tidak berubah.

| Elemen | Ukuran | Gaya | Keterangan |
| :--- | :--- | :--- | :--- |
| Nama lembaga di kop | 14 pt | Bold, kapital | Tetap |
| Sub-lembaga di kop | 12 pt | Bold, kapital | Tetap |
| Alamat, email, website, kontak di kop | 9 pt | Regular, `#333333` | Tetap |
| Judul surat (judul SK, "SURAT KEPUTUSAN", "SURAT TUGAS") | 14 pt | Bold, kapital, rata tengah | Tetap |
| Nomor di bawah judul surat | 12 pt | Regular, rata tengah | Ikut isi |
| Meta surat (Nomor, Lamp., Hal) | 12 pt | Regular, Hal/perihal bold | Ikut isi |
| Tanggal surat (Hijriyah/Masehi) | 12 pt | Regular | Ikut isi |
| Tujuan surat | 12 pt | Nama/jabatan penerima bold | Ikut isi |
| Salam pembuka dan penutup | 12 pt | Italic | Ikut isi |
| Paragraf isi | 12 pt | Regular, justify | Ikut isi |
| Detail acara | 12 pt | Regular | Ikut isi |
| Konsiderans/dasar SK ("Menimbang", "Mengingat", "Memutuskan") | 12 pt | Kata kunci bold | Ikut isi |
| Jabatan penandatangan | 12 pt | Regular | Ikut isi |
| Nama penandatangan | 12 pt | Bold, garis bawah | Ikut isi |
| Tembusan | 10 pt | Regular, `#333333` | Tetap |
| Kode arsip, catatan kaki, nomor halaman | 9 pt | Regular atau italic | Tetap |

Aturan tambahan:

- Line height: isi 150%, kop 120% (nama lembaga dan sub-lembaga) dan 130% (alamat), meta kecil 130%.
- Jangan mengecilkan font di bawah 11 pt untuk membuat isi muat satu halaman. Jika kepanjangan, biarkan mengalir ke halaman kedua dan beri nomor halaman.
- Jangan memakai ukuran di luar tabel ini pada template surat.
- Simpan semua angka di satu berkas token (misalnya `src/lib/letter/typography.ts`) dan pakai berkas itu untuk pratinjau, PDF, dan Word, supaya ketiganya selalu konsisten.

### B. Konversi satuan per keluaran

| Keluaran | Satuan | Contoh untuk 12 pt |
| :--- | :--- | :--- |
| pdfmake (PDF) | pt langsung | `fontSize: 12` |
| docx (Word) | half-point | `size: 24` |
| Pratinjau layar (frame 595 px) | px, 1 pt = 1 px pada 72 DPI | `font-size: 12px` |

Untuk pratinjau, jangan mengubah font-size agar muat di layar. Skalakan seluruh kertas dengan CSS `transform: scale(...)` supaya pemecahan baris sama persis dengan hasil PDF.

### C. Ukuran antarmuka aplikasi (satuan px, Tailwind)

UI memakai font sans-serif. Dipilih agar nyaman di laptop dan tablet.

| Elemen | Ukuran | Kelas Tailwind |
| :--- | :--- | :--- |
| Teks dasar halaman | 16 px | `text-base` |
| Judul halaman (H1) | 24 px, semibold | `text-2xl font-semibold` |
| Judul bagian (H2) | 20 px, semibold | `text-xl font-semibold` |
| Judul kartu/sub-bagian (H3) | 16 px, semibold | `text-base font-semibold` |
| Menu sidebar | 14 px | `text-sm` |
| Isi tabel dan daftar surat | 14 px | `text-sm` |
| Header tabel | 12 px, uppercase, semibold | `text-xs uppercase font-semibold` |
| Label form | 14 px, medium | `text-sm font-medium` |
| Isi input, select, textarea | 16 px | `text-base` |
| Tombol | 14 px, medium | `text-sm font-medium` |
| Teks bantuan dan pesan validasi | 12 px | `text-xs` |
| Badge status | 12 px, medium | `text-xs font-medium` |
| Nomor surat yang ditonjolkan | 14 px, monospace | `text-sm font-mono` |

Alasan angka: input 16 px mencegah browser tablet (terutama iPad) memperbesar layar otomatis saat form difokuskan. Tabel dan sidebar 14 px agar banyak baris surat muat tanpa terasa sempit. Jangan memakai ukuran di bawah 12 px.

## Anatomi surat (komponen)

Surat dibuat dari editor berbasis form, bukan editor bebas. Urutan komponen:

1. **Kop Surat.** Logo di kiri, teks (lembaga, sub-lembaga, alamat, email, website, kontak) di tengah, lalu garis ganda: garis atas tebal 2 px, jarak 2 px, garis bawah tipis 0,75 px. Varian `Berwarna` (PDF/digital) dan `Hitam-Putih` (cetak).
2. **Meta Surat.** Kiri: `Nomor`, `Lamp.`, `Hal` dengan lebar label tetap (55 px) lalu titik dua agar rata vertikal. Kanan: tanggal surat dalam format ganda Hijriyah/Masehi.
3. **Tujuan Surat.** Tersusun vertikal, jarak 4 px: `Kepada Yang Terhormat,` lalu `[Nama/Jabatan Penerima]` (bold), `di -`, `Tempat` (indentasi kiri 16 px).
4. **Salam dan Isi.** Salam pembuka: *Assalamu'alaikum Warahmatullahi Wabarakatuh* (italic). Paragraf rata kanan-kiri dengan opsi indent baris pertama 24 px atau blok rata kiri.
5. **Detail Acara** (undangan/permohonan). Indentasi kiri 24 px: `Hari, Tanggal`, `Waktu`, `Tempat`, `Acara`.
6. **Blok Pengesahan.** Varian `2 kolom` (Ketua dan Sekretaris, ruang tanda tangan 56 sampai 64 px; pada tradisi OPPM Ketua biasanya di kanan dan Sekretaris di kiri) dan `3 kolom` (baris atas Ketua dan Sekretaris, baris bawah tengah `Mengetahui, [Pimpinan/Dewan Penasehat]`).
7. **Tembusan.** Di kiri bawah, dengan toggle `Tampilkan Tembusan` (on/off).

Tanggal ganda: contoh `17 Jumadil Akhir 1448 / 17 Desember 2026`. Hitung Hijriyah otomatis, tetapi sediakan koreksi manual -1/0/+1 hari karena penetapan Kemenag atau organisasi bisa berbeda satu hari dari hitungan.

## Tanda tangan dan stempel

- Tanda tangan: unggahan scan (PNG transparan) per penandatangan, ditempel otomatis di blok pengesahan.
- Stempel: layer di atas tanda tangan Ketua/tengah, warna biru atau ungu, bisa digeser dan diubah ukurannya, bisa dipasang atau dilepas.
- pdfmake tidak punya blend mode multiply. Gunakan PNG stempel berlatar transparan dengan opacity, dan pastikan tidak menutupi teks nama.
- Untuk Word (`docx`), taruh stempel sebagai gambar mengambang di belakang atau di atas teks sesuai kemampuan library.

## Surat masuk

- Nomor agenda otomatis, nomor dan tanggal surat asal, pengirim, perihal, lampiran, upload scan (PDF/gambar).
- Alur status: `Diterima` → `Sudah Dilaporkan ke Ketua` → `Ditindaklanjuti` → `Selesai`.
- Kolom `Catatan/Arahan Ketua` dan `Tanggal Pelaporan`.
- Dashboard menampilkan surat yang belum dilaporkan ke Ketua.

## Checklist QA sebelum ekspor PDF

Jalankan otomatis dan tampilkan peringatan (jangan memblokir keras kecuali diminta):

- [ ] Tidak ada spasi pada nomor surat (`33/IKPM-Jambi/B-g/V/2021`).
- [ ] Tanggal Hijriyah dan Masehi sinkron.
- [ ] Nama dan gelar penandatangan terisi dan sesuai SK terbaru.
- [ ] Tidak ada teks atau elemen tanda tangan yang melewati safe area margin bawah.

## Log aktivitas

Catat login, buat/ubah/hapus surat, ubah status, ekspor, upload, dan ubah pengaturan, dengan waktu, jenis aksi, objek, dan ringkasan perubahan. Log tidak bisa diedit atau dihapus dari UI. Sediakan filter dan ekspor log. Jangan menulis password, token, atau isi surat lengkap ke log.

## Coolify

1. Dockerfile multi-stage (node:20-slim), jalan sebagai user non-root, sertakan `.dockerignore`, dan pasang `mariadb-client` di image runtime untuk `mysqldump`/`mysql`.
2. Semua konfigurasi lewat environment variable. `.env.example` berisi: `DATABASE_URL`, `ORIGIN`, `UPLOAD_DIR`, `SESSION_SECRET`, `TZ=Asia/Jakarta`, `PORT=3000`, `HOST=0.0.0.0`, `BODY_SIZE_LIMIT`, `ADDRESS_HEADER=X-Forwarded-For`, `XFF_DEPTH=1`, `PROTOCOL_HEADER=x-forwarded-proto`, `HOST_HEADER=x-forwarded-host`.
3. `ORIGIN` wajib sama dengan domain publik (contoh `https://surat.domainanda.org`). Tanpa itu, proteksi CSRF SvelteKit menolak form di belakang proxy.
4. Migrasi otomatis saat container start dan idempotent. Seed akun pertama dari `ADMIN_USERNAME` dan `ADMIN_PASSWORD` hanya jika tabel `users` kosong, lalu wajibkan ganti password saat login pertama.
5. Endpoint `GET /health` yang memeriksa koneksi DB, untuk health check Coolify.
6. Aplikasi stateless kecuali database dan `UPLOAD_DIR`. Log ke stdout/stderr.
7. Persistent Storage Coolify harus dipasang ke `/app/data/uploads`. Tanpa itu, semua scan hilang saat redeploy.
8. Port MySQL tidak boleh dibuka ke publik. Gunakan connection string internal Coolify dan user MySQL khusus aplikasi.
9. Backup di aplikasi: ZIP berisi hasil `mysqldump` dan folder uploads, dengan pengingat jika sudah lebih dari 7 hari. Scheduled Backup Coolify menjadi lapisan tambahan untuk database (idealnya ke S3 di luar VPS).

## Keamanan

- Password di-hash (`@node-rs/argon2` atau `bcryptjs`), cookie sesi httpOnly, secure, sameSite.
- Validasi dan sanitasi semua input, batasi ukuran dan tipe upload (periksa magic bytes), cegah path traversal.
- Berkas dilayani lewat endpoint yang memeriksa login, bukan folder publik.
- Rate limit login berdasarkan IP dari `X-Forwarded-For`, header keamanan dasar (CSP, X-Content-Type-Options).
- Jangan menyimpan rahasia di repo.

## Cara bekerja

1. Sebelum menulis kode, buat rencana implementasi dan struktur proyek.
2. Kerjakan per fase: (1) setup, skema, auth, Pengaturan, Docker, health check; (2) penomoran dan surat keluar dengan template dan live preview; (3) surat masuk dan arsip; (4) tanda tangan/stempel, ekspor PDF dan Word, checklist QA; (5) pencarian, agenda, rekap Excel, log; (6) backup/restore, impor Excel, pengujian, README.
3. Di akhir tiap fase: jalankan aplikasi, uji alur utama, ringkas yang selesai, baru lanjut.
4. Uji khusus yang wajib ada: penomoran paralel tanpa duplikat, ekspor PDF sesuai margin dan tipografi, pembatalan nomor, upload berkas di volume yang persisten.
5. Pesan error dan konfirmasi harus berbahasa Indonesia yang jelas, dan aksi destruktif selalu meminta konfirmasi.
