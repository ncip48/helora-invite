# Helora Invite

```bash
cp .env.example .env
docker compose up -d                 # PostgreSQL 16
npm install
npx prisma migrate dev --name init   # buat tabel
npm run db:seed                      # permission, role, akun awal
npm run dev                          # http://localhost:3000
```
- Alur MVP: daftar/login → Buat Undangan → isi Mempelai, Acara, Galeri, … → Publish → buka `/i/<slug>` (undangan demo: `/i/andika-dan-sarah`)
- Login UI: `/login` · Halaman dev (hanya development): `/dev/design-system`, `/dev/templates`, `/dev/public` · Health: `/api/health`
- Akun seed dev: `admin@helora.test` / `admin12345`, `demo@helora.test` / `demo12345` (password hanya diset saat akun pertama dibuat). Di production isi `SEED_*_PASSWORD`.
- Dokumen: `ARCHITECTURE.md`, `TODO.md`

## Storage media
Default `local` (file di `.data/uploads`, tidak perlu setup). Untuk production isi `NUXT_STORAGE_DRIVER=s3` dan variabel `NUXT_S3_*` (lihat `.env.example`); bucket harus publik-baca (atau di belakang CDN) pada `NUXT_S3_PUBLIC_URL`.
