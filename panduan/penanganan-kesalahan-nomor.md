# Alur Penanganan Jika Terjadi Kesalahan Nomor Surat

Berikut langkah-langkah penanganan kesalahan nomor surat pada sistem persuratan:

## 1. Jika Surat Masih Berstatus **Draf**
- Nomor surat resmi **belum diterbitkan** dan penghitung nomor urut (`number_counters`) **belum bertambah**.
- Buka draf surat di menu **Surat Keluar → Buka**.
- Ubah **Jenis Surat**, **Kode Bagian**, atau **Tanggal Surat** sesuai kebutuhan.
- **Pratinjau Nomor** akan menyesuaikan otomatis sebelum Anda menekan **Simpan Final & Terbitkan Nomor**.

---

## 2. Jika Surat Sudah **Final** (Nomor Sudah Terlanjur Terbit)

### A. Salah Isi / Perihal / Tujuan (Nomor Sudah Benar)
- Tidak perlu membatalkan nomor.
- Buka detail surat di **Surat Keluar → Buka**, perbaiki isi/perihal/tujuan yang keliru, lalu simpan kembali. Nomor surat tetap sama.

### B. Salah Nomor (Misalnya Salah Kode Bagian atau Jenis Surat)
1. **Batalkan surat/nomor yang salah:**
   - Buka detail surat tersebut di menu **Surat Keluar → Buka**.
   - Klik tombol **Batalkan Nomor**, lalu konfirmasi.
   - Status surat berubah menjadi **Dibatalkan**, **tidak dihapus**, dan nomor lama tetap tercatat di arsip serta **Log Aktivitas** agar riwayat penomoran tetap utuh.
2. **Buat surat pengganti yang benar:**
   - Klik **+ Buat Surat Keluar**, pilih **Jenis Surat** dan **Kode Bagian** yang benar, lalu lengkapi isi surat.
   - **Cara normal:** klik **Simpan Final & Terbitkan Nomor** untuk mendapatkan nomor urut berikutnya secara otomatis.
   - **Jika ingin memakai nomor tertentu (mis. surat lama/susulan):** centang **Pakai nomor tertentu** dan ketik nomor lengkapnya secara manual (sistem akan menolak jika nomor persis tersebut sudah terdaftar di database).

---

## Catatan Audit
- Nomor yang sudah diterbitkan dan dibatalkan **tidak dihapus** dan **tidak otomatis mengembalikan counter mundur**, guna menjaga keutuhan buku agenda dan mencegah nomor ganda.
