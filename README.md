# Sistem Persuratan Organisasi

Aplikasi persuratan berbasis web untuk sekretaris organisasi tingkat cabang (SvelteKit + Svelte 5 + MySQL 8 + Drizzle ORM).

## Menjalankan Secara Lokal (Docker Compose)

1. Salin `.env.example` menjadi `.env` jika ingin menjalankan di luar Docker Compose:
   ```bash
   cp .env.example .env
   ```
2. Jalankan aplikasi dan database MySQL 8 dengan Docker Compose (meniru kondisi Coolify):
   ```bash
   docker compose up -d --build
   ```
3. Buka `http://localhost:3000`.
4. Login dengan akun awal (`ADMIN_USERNAME=sekretaris`, `ADMIN_PASSWORD=sekretaris_awal_123`). Anda akan diminta mengganti password pada login pertama.
5. Cek status kesehatan layanan di `http://localhost:3000/health`.

---

## Panduan Deployment di Coolify (VPS)

1. **Buat Resource MySQL 8 di Coolify**
   - Masuk ke proyek di Coolify → **+ New Resource** → **Databases** → **MySQL**.
   - Catat **Internal Connection String** (`mysql://user:password@container-name:3306/dbname`).
   - **PERINGATAN KEAMANAN:** Jangan aktifkan *Make it publicly available* / jangan buka port `3306` ke publik. Cukup gunakan jaringan internal Coolify.

2. **Buat Aplikasi dari Repository Git**
   - Pilih **+ New Resource** → **Application** → hubungkan repository Git Anda.
   - Pilih Build Pack: **Dockerfile**.

3. **Isi Environment Variables**
   Masukkan variabel berikut di tab **Environment Variables** Coolify:
   - `DATABASE_URL`: connection string internal MySQL dari langkah 1.
   - `ORIGIN`: domain lengkap aplikasi dengan `https://` (contoh: `https://surat.ikpm-jambi.or.id`). **Penting:** `ORIGIN` wajib diisi persis sesuai domain agar proteksi CSRF bawaan SvelteKit bekerja di belakang reverse proxy Coolify.
   - `UPLOAD_DIR`: `/app/data/uploads`
   - `SESSION_SECRET`: string acak minimal 32 karakter.
   - `TZ`: `Asia/Jakarta`
   - `PORT`: `3000`
   - `HOST`: `0.0.0.0`
   - `BODY_SIZE_LIMIT`: `20M`
   - `ADDRESS_HEADER`: `X-Forwarded-For`
   - `XFF_DEPTH`: `1`
   - `PROTOCOL_HEADER`: `x-forwarded-proto`
   - `HOST_HEADER`: `x-forwarded-host`
   - `ADMIN_USERNAME` & `ADMIN_PASSWORD`: akun awal (hanya dipakai saat tabel `users` masih kosong).

4. **Tambah Persistent Storage**
   - Buka tab **Storages** pada aplikasi di Coolify.
   - Tambahkan Volume Mount ke path container: `/app/data/uploads`.
   - Semua file scan surat, logo, TTD, dan stempel disimpan di folder ini.

5. **Atur Domain, HTTPS & Health Check**
   - Masukkan domain Anda di **Domains** (Coolify otomatis menerbitkan sertifikat SSL/HTTPS via Let's Encrypt).
   - Pada bagian **Health Check**, atur path ke `/health`, method `GET`, port `3000`.

6. **Aktifkan Scheduled Backup Database di Coolify**
   - Buka resource MySQL di Coolify → tab **Backups** → aktifkan **Scheduled Backup** harian (simpan ke S3/lokal VPS).
   - Fitur Backup ZIP di dalam aplikasi merupakan cadangan tambahan (database + folder `uploads`).

7. **Update / Redeploy**
   - Push perubahan ke branch Git utama, lalu klik **Deploy** di Coolify (atau aktifkan auto-deploy webhook). Migrasi database berjalan otomatis dan idempotent sebelum server menerima request.

---

## Asumsi Desain

- Karena file `pedoman_design_system_persuratan_gaya_canvas_figma.md` tidak terlampir pada direktori proyek saat pembuatan, seluruh format penomoran, margin kertas (A4/F4), tipografi serif, dan komponen surat mengikuti spesifikasi pada instruksi proyek.
- Aplikasi menggunakan satu akun sekretaris aktif tanpa pembagian multi-role.
