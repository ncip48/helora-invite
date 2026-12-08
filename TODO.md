# TODO

## Phase 1 — Foundation ✅
- [x] Nuxt 4, Tailwind v4, design system, layout, login UI, skema Prisma, seed
- [x] Perbaikan: enum Prisma satu-baris tidak valid → dipecah per baris (skema kini lolos `prisma validate`)

## Phase 2 — Auth & RBAC ✅
- [x] Register, login, logout, sesi cookie server-side (token di-hash), remember me
- [x] Forgot/reset password (token hash, 1 jam; pengiriman email = TODO Resend)
- [x] Profil, ganti password (sesi lain dicabut), pilih/ganti role, validasi ulang role aktif di server
- [x] User management, role CRUD, permission CRUD, matriks permission per role, assign multi-role
- [x] Anti privilege-escalation, perlindungan Super Administrator terakhir, rate limit, CSRF (Origin)
- [x] Helper `requireAuth / requirePermission / requireInvitationAccess` (dipakai mulai Phase 3)
- [ ] Upload avatar → menunggu abstraksi storage (Phase 4)
- [ ] Jalankan `prisma migrate dev --name init` + `db:seed` + uji manual alur login di mesin lokal

## Phase 3 — Core Invitation ✅
- [x] Invitation: list (filter status), buat (template, slug otomatis/cek ketersediaan), ubah, hapus, duplikat, publish/unpublish/archive
- [x] Informasi mempelai (upsert transaksi), acara (CRUD, urutan, zona waktu), akses tim per undangan
- [x] Dashboard dengan statistik nyata, halaman pilih undangan untuk menu konteks-undangan
- [ ] Preview undangan (menunggu renderer Phase 5/7) · foto mempelai & sampul (menunggu storage Phase 4)
- [ ] Menu sidebar Galeri/Love Story/Hadiah/Musik/Tamu/RSVP disembunyikan (`hidden: true` di `app/utils/navigation.ts`) — hapus flag saat modulnya rilis
- [ ] Uji manual di lokal: register → buat undangan → isi mempelai & acara → publish; login sebagai demo user untuk melihat undangan demo

## Phase 4 — Content ✅
- [x] Storage abstraction (local + S3), pipeline gambar, galeri (unggah, urut, sampul, alt text, hapus)
- [x] Foto mempelai, Love Story (CRUD, urut, foto), Hadiah (bank/e-wallet/alamat + salin), Musik
- [x] Duplicate + hapus undangan ikut menyalin/membersihkan file
- [ ] Upload audio (opsional) · drag-and-drop pada galeri (saat ini tombol geser) · HEAD /media belum ditangani
- [ ] Uji manual di lokal: `prisma migrate dev` (ada kolom baru `LoveStory.imageKey`), unggah foto asli (HP/EXIF), duplikat undangan, hapus undangan lalu cek `.data/uploads`

## Phase 5 — Templates ✅
- [x] Registry renderer + config tervalidasi, 2 template fungsional (Classic Elegant, Modern Minimalist)
- [x] Admin: daftar, buat varian, atur warna/font/section dengan pratinjau langsung, thumbnail, publish/draft/arsip, hapus (diblokir jika dipakai), kategori
- [x] Preview undangan pemilik (tab Preview, ponsel/desktop) · galeri renderer dev di `/dev/templates`
- [ ] Renderer ketiga (mis. `floral-romantic`) bila diperlukan · slot RSVP/Ucapan diisi Phase 6/7
- [ ] Uji manual di lokal: `prisma migrate dev` (kolom `renderer`), login admin → Templates → ubah warna → publish; buat undangan dan lihat tab Preview di layar HP sungguhan

## Phase 6 — Guest ecosystem ✅
- [x] Daftar tamu: tambah, tambah banyak (tempel nama), ubah, hapus, cari/filter grup, tautan personal bertoken (+buat ulang), status pengiriman
- [x] RSVP & ucapan publik (rate limit, honeypot, validasi, kuota, dedup) + formulir di kedua template
- [x] Dashboard owner: statistik kehadiran, tabel RSVP (filter), moderasi ucapan (sembunyikan/hapus); ringkasan di dashboard utama
- [ ] Ekspor RSVP ke CSV · notifikasi RSVP baru (butuh email/Resend)
- [ ] Uji manual di lokal (butuh Phase 7 agar halaman publik bisa dibuka): publish → buka `/i/<slug>?to=<token>` → kirim RSVP & ucapan → cek dashboard

## Phase 7 — Public invitation ✅
- [x] `/i/[slug]` SSR (hanya PUBLISHED), tamu bertoken (`?to=`) → nama di cover, RSVP terikat, status "Dibuka" otomatis
- [x] `publishedSnapshot` + penanda "perubahan belum tayang" + perbarui undangan tayang
- [x] SEO + Open Graph + Twitter card + JSON-LD Event + robots.txt, tombol bagikan (Web Share / WhatsApp / salin), CSP halaman publik
- [x] Pratinjau layar penuh untuk anggota (`/preview/:id`), galeri dev `/dev/public`
- [ ] Uji manual end-to-end di lokal: register → buat undangan → mempelai/acara/galeri → publish → buka `/i/<slug>` di HP (termasuk `?to=`) → RSVP & ucapan → cek dashboard
- [ ] Caching halaman publik (SWR/CDN) bila trafik tinggi

## Phase 7b — Template builder ✅ (Level 1+2, admin saja)
- [x] Pustaka 10 ornamen + 8 slot posisi + ukuran/warna/transparansi/gerak, varian layout per bagian, latar warna/gradasi/gambar, tone terang, urutan & toggle bagian
- [x] UI builder admin dengan pratinjau langsung · renderer disatukan (`TplDocument`) · aset latar template
- [x] Diverifikasi dengan Chromium headless (cover, mempelai, penutup, tone terang, varian) — 3 bug tampilan ditemukan & diperbaiki
- [ ] Uji manual UI builder di lokal (butuh login admin + DB): seret urutan, unggah latar, tambah/hapus ornamen, simpan, publish ulang undangan, cek halaman publik di HP
- [ ] Ide lanjutan: lebih banyak ornamen (ilustrasi berlisensi jelas), kanvas bebas untuk cover (Level 3), builder untuk pemilik undangan (override `themeConfig`)

## Phase 7c — CRUD ornamen kustom ✅
- [x] Halaman admin **Ornamen**: tambah (SVG / PNG-WebP-JPG), ubah nama/kategori/aktif, ganti berkas, hapus (diblokir bila dipakai), pratinjau, penanda pemakaian
- [x] Sanitizer SVG ber-allowlist + 14 kelompok tes serangan (XXE, script, event handler, url(), clip/mask/filter, bom ukuran, …) + uji kesetiaan konversi (selisih piksel)
- [x] Picker builder menyertakan ornamen kustom; renderer & snapshot membawa definisi ornamen
- [ ] Uji manual di lokal: `prisma migrate dev` + `db:seed`, unggah SVG buatan Illustrator/Inkscape/Figma dan PNG transparan, pasang di builder, cek halaman publik di HP
- [ ] Ide lanjutan: dukungan gradasi/clipPath sederhana di sanitizer, impor banyak berkas sekaligus, kategori kustom

## Phase 8 — Finalisasi (berikutnya)
- [ ] Tes integrasi alur MVP penuh dengan PostgreSQL nyata (Vitest + DB uji) · tes otorisasi (IDOR antar undangan, role, privilege escalation)
- [ ] Review keamanan (header, cookie, rate limit di multi-instance → Redis, dependensi), uji responsif/aksesibilitas, perbaikan bug
- [ ] Hapus tautan sementara/dev yang tidak diperlukan, dokumentasi deploy (Docker, env produksi)
