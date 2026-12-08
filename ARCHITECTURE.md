# Helora Invite — Arsitektur & Roadmap

## 1. Analisis HTML referensi
Token (`--ink #0d1b2a`, `--paper #f5f3ee`, `--accent #ff5a1f`, dst.) diport ke `@theme` di `app/assets/css/main.css`
sehingga menjadi CSS variable sekaligus utility Tailwind (`bg-ink`, `text-muted`, `border-line`). Penamaan: `--color-fg` = teks (`--text` di referensi).

| Pola referensi | Implementasi Helora |
|---|---|
| Login split-screen 5fr/6fr, angka outline raksasa | `layouts/auth.vue` + kelas `.login-*`; angka "10" diganti **&** |
| Topbar sticky, blur, role-badge, user-chip | `AppTopbar.vue`, `.topbar` |
| Sidebar 264px sticky → baris scroll horizontal ≤900px | `AppSidebar.vue`, `.sidebar/.sb-*` |
| Tabel → kartu ≤720px (`data-label`) | `.table` + `data-label` per `<td>` |
| Dialog native `<dialog>`, toast, empty state, tabs, filter, seg | `UiConfirmDialog`, `UiToastHost`, `UiEmptyState`, `.tab`, `.filter`, `.seg` |
| Focus-visible biru, input 48px radius 10, tombol 50px radius 12 | base layer + `.input`, `.btn` |

Catatan teknis: Tailwind v4 tidak mengizinkan `@apply` pada kelas dari `@layer components`, jadi tiap kelas berdiri sendiri; varian dibuat sebagai modifier (`btn btn-primary`).

## 2. Struktur proyek
Nuxt 4 (`app/` = srcDir). `server/modules/<modul>/{schema,service,repository}.ts` ditambahkan per modul; handler di `server/api/**` hanya
validasi → panggil service → kembalikan DTO. `shared/` berisi konstanta, skema Zod, dan tipe yang dipakai client dan server.

## 3. Relasi database (ERD ringkas)
```
User ─< UserRole >─ Role ─< RolePermission >─ Permission      (RBAC level-sistem, banyak role per user)
User ─< UserPermission(ALLOW|DENY) >─ Permission              (override opsional; DENY menang)
User ─< Session (tokenHash, activeRoleId→Role)                (cookie sesi server-side)
User ─< Invitation(owner) ─< InvitationMember >─ User         (akses level-undangan: OWNER/EDITOR/GUEST_MANAGER/VIEWER)
Template >─ TemplateCategory ;  Template ─< Invitation
Invitation ─1 Couple ─< Partner(GROOM|BRIDE)
Invitation ─< WeddingEvent | GalleryImage | LoveStory | WeddingGift | Guest | Rsvp | Wish
Invitation ─1 Music ;  Guest ─0..1 Rsvp
```
Keputusan: `Invitation.ownerId` adalah sumber kepemilikan; baris `InvitationMember(OWNER)` dibuat dalam transaksi yang sama agar query "undangan saya" cukup lewat `InvitationMember`.
`publishedSnapshot` (JSONB) menyimpan konten saat publish → edit draft tidak mengubah undangan tayang. JSONB hanya untuk `Template.config` dan `themeConfig`.

## 4. Arsitektur RBAC (3 lapis, semuanya di server)
1. **Autentikasi** – cookie `HttpOnly; SameSite=Lax; Secure(prod)` berisi token acak; DB menyimpan SHA-256-nya.
2. **Permission sistem** – efektif = ∪ permission dari **role aktif** ± `UserPermission`. Role aktif dibaca dari `Session.activeRoleId` dan
   divalidasi ulang terhadap `UserRole` di setiap request (tidak pernah dari body/localStorage). Super Administrator = semua permission.
3. **Akses resource** – untuk `/api/invitations/:id/**`: user harus owner atau punya `InvitationMember` yang `accessLevel`-nya cukup,
   atau memiliki `invitation.manage-all`. Permission saja tidak cukup (editor di undangan X tidak bisa menyentuh undangan Y).

Helper yang akan dibuat di Phase 2: `requireUser(event)`, `requirePermission(event, slug)`, `requireInvitationAccess(event, id, minLevel)`.
Menu sidebar difilter dari permission (`app/utils/navigation.ts`); itu hanya UX — server tetap memeriksa.
Role-switch: >1 role → `/select-role` setelah login; 1 role → langsung dashboard.

## 5. Peta dependensi modul
```
Foundation → 01 Auth ─→ 02 RBAC ─→ 03 Invitation ─┬→ 04 Couple ─┐
                                                   ├→ 05 Events  ├→ 13 Public Renderer
                                                   ├→ 06 Gallery ┤      ↑
                                                   ├→ 07 Story   │      │
                                                   ├→ 08 Gifts   │  10 Templates (registry)
                                                   ├→ 09 Music ──┘
                                                   └→ 11 Guests → 12 RSVP & Wishes ─┘
```

## 6. Roadmap
| Phase | Isi | Status |
|---|---|---|
| 1 Foundation | Nuxt, Tailwind design system, layout, login UI, skema DB, seed RBAC | **Selesai** |
| 2 Auth & RBAC | Modul 01–02 | **Selesai** |
| 3 Core Invitation | Modul 03–05 | **Selesai** |
| 4 Content | Modul 06–09 | **Selesai** |
| 5 Templates | Modul 10 (≥2 template) | **Selesai** |
| 6 Guest ecosystem | Modul 11–12 | **Selesai** |
| 7 Public invitation | Modul 13, SEO/OG, share | **Selesai** |
| 7b Template builder | Ornamen + builder susunan bagian (admin) | **Selesai** |
| 7c Ornamen kustom (CRUD admin) | Pustaka ornamen di database | **Selesai** |
| 8 Finalisasi | Uji integrasi, otorisasi, responsif, review keamanan | Berikutnya |

## 7. Dependensi
`nuxt`, `tailwindcss`+`@tailwindcss/vite`, `@vueuse/nuxt`, `lucide-vue-next`, `zod`, `date-fns`, `@prisma/client`+`prisma`, `argon2`, `tsx` (seed).
Ditunda sampai dibutuhkan: `@nuxt/image` (Phase 4/7), `@aws-sdk/client-s3` (Phase 4), `resend` (reset password), `@nuxtjs/seo` (Phase 7).
Pinia tidak dipakai: `useState` cukup untuk state bersama saat ini.

## 8. Risiko & keputusan penting
- **Rate limiting**: Nitro tidak punya bawaan. Phase 2 (login) memakai limiter berbasis tabel/Redis-ready interface; publik RSVP/wishes di Phase 6.
- **CSRF**: cookie SameSite=Lax + cek header `Origin` pada semua request mutasi.
- **Upload**: validasi MIME dengan magic bytes (bukan hanya ekstensi), batas ukuran, nama file di-generate server, abstraksi storage S3-compatible.
- **Audio autoplay**: browser memblokir; ada tombol play/pause dan cover "Buka Undangan" sebagai gesture pengguna.
- **Template**: registry kode + `config` JSONB divalidasi Zod; admin tidak bisa memasukkan kode.
- **SSR**: `/dashboard/**` memakai SPA (`ssr:false`); `/i/**` SSR penuh untuk SEO/OG.
- **Zona waktu**: acara disimpan UTC + IANA timezone.
- **lucide-vue-next** kini ditandai deprecated oleh npm (penggantinya `@lucide/vue`); dipertahankan sesuai spesifikasi, mudah diganti nanti.

## 9. Keputusan Phase 3
- **Hapus undangan = hard delete** (cascade). Soft delete akan mengunci slug unik selamanya; kolom `deletedAt` tetap ada tetapi belum dipakai. Saat Phase 4, penghapusan harus ikut membersihkan objek storage.
- **Waktu acara**: disimpan `startsAt/endsAt` (UTC) + `timezone`. Hanya WIB/WITA/WIT (tanpa DST) sehingga konversi memakai offset tetap (`shared/utils/datetime.ts`); API mengirim kembali tanggal/jam lokal.
- **Otorisasi 3 lapis** untuk `/api/invitations/:id/**` lewat `guardInvitation(event, permission, ACCESS.x)`; tanpa akses → 404 (tidak membocorkan keberadaan). Semua query anak menyertakan `invitationId` (anti-IDOR).
- **Publish**: butuh kedua mempelai + ≥1 acara + template aktif. `publishedSnapshot` baru dibuat di Phase 7 (sementara renderer akan membaca data langsung).
- **Template** di-seed (`classic-elegant`, `modern-minimalist`, status PUBLISHED) agar undangan bisa dibuat; renderer-nya menyusul di Phase 5.
- **Akses tim** (`InvitationMember`): pemilik menambah pengguna terdaftar sebagai Editor / Pengelola tamu / Pembaca; level OWNER tidak bisa diberikan lewat API.
- **Duplicate** menyalin pengaturan, mempelai, dan acara. Phase 4 harus menambah galeri/story/gift/music ke fungsi `duplicateInvitation`.

## 10. Keputusan Phase 4
- **Storage**: `server/utils/storage.ts` — driver `local` (`.data/uploads`, disajikan lewat `/media/**`) atau `s3` (AWS S3/R2/MinIO via `@aws-sdk/client-s3`). DB hanya menyimpan **key**; URL dihitung saat dibaca, jadi pindah ke S3/CDN tidak perlu migrasi data. Key acak 96-bit: `invitations/<id>/<folder>/<hex>.webp`.
- **Pipeline gambar** (`server/utils/image.ts`, sharp): decode sungguhan (bukan percaya MIME/ekstensi), hanya JPEG/PNG/WebP (SVG/GIF ditolak), batas 50 MP, putar sesuai EXIF lalu **buang metadata (termasuk GPS)**, resize (galeri 1800px, cerita 1400px, foto mempelai 800px persegi), keluaran WebP.
- **Upload**: satu file per request (memori terbatas), ≤10 MB, `Content-Length` wajib, rate limit 120/jam/user, objek dihapus bila insert DB gagal.
- **Sampul** = `GalleryImage.isCover` (satu per undangan; foto pertama otomatis; dipindah otomatis saat sampul dihapus). Kolom `Couple.coverImageId` tidak dipakai.
- **Duplicate** kini menyalin galeri, cerita, hadiah, musik, dan **menyalin file** ke key baru; gagal di tengah → seluruh salinan dibatalkan. **Hapus undangan** membersihkan objek storage (best-effort).
- **Hadiah**: izin `gift.update` mencakup tambah/ubah/hapus (katalog permission hanya `view`/`update`). Nomor hanya angka/spasi/tanda hubung; tidak ada field PIN/kartu.
- **Musik**: hanya URL `https://` (mixed-content). Upload audio ditunda (opsional di spesifikasi; butuh validasi hak pakai).
- Migrasi: `LoveStory.imageUrl` → `imageKey`. Jalankan `prisma migrate dev` lagi.

## 11. Keputusan Phase 5
- **Registry berbasis kode** (`shared/templates/registry.ts`): satu entri per *renderer* (nama, deskripsi, section yang didukung, config default, skema Zod). Tabel `Template` menyimpan *varian*: `key` unik + `renderer` + `config` (JSONB). Jadi admin bisa membuat "classic-rose" dari renderer `classic-elegant` dengan palet berbeda, tanpa kode baru. Renderer baru = entri registry + komponen di `app/components/invitation/templates/` + satu baris di `InvitationRenderer.vue`.
- **Tidak ada kode arbitrer**: config hanya berisi hex `#RRGGBB`, font dari allowlist, dan flag boolean — divalidasi di server (`updateTemplateSchema`) dan lagi saat dibaca (`resolveConfig` jatuh ke default jika rusak). Nilai ini dipasang sebagai CSS variable `--tpl-*`; itulah satu-satunya `style` dinamis (design token, bukan styling komponen).
- **Container query** (`@md:`, `@2xl:`) memakai lebar kontainer, sehingga pratinjau ponsel di layar desktop akurat.
- **Ketersediaan** = status `PUBLISHED` **dan** `isActive`. Mengarsipkan/menonaktifkan template tidak merusak undangan yang sudah memakainya; template yang dipakai undangan tidak bisa dihapus (409).
- **`buildRenderPayload`** (`server/modules/render`) merakit seluruh data renderer. Preview pemilik memakainya sekarang lewat `/api/invitations/:id/render` (butuh akses anggota); endpoint publik Phase 7 akan memanggil fungsi yang sama setelah memeriksa status PUBLISHED.
- **Gerbang "Buka Undangan"**: klik tombol = gesture pengguna yang memungkinkan musik diputar; di mode preview gerbang terbuka otomatis. Slot `rsvp` dan `wishes` disediakan untuk Phase 6/7.
- **Hak akses**: daftar template admin butuh salah satu `template.create/update/delete/publish/archive`; `template.view` (Invitation Owner) hanya untuk memilih template. Menu Templates di sidebar memakai `template.update`.
- Migrasi: kolom baru `Template.renderer`.

## 12. Keputusan Phase 6
- **Endpoint publik** (`/api/public/invitations/:slug/{rsvp,wishes}`) tanpa login, dengan lapisan: rate limit (RSVP 8 & ucapan 5 per 10 menit per slug+IP, baca 120/menit) → validasi Zod (nama/ucapan dibersihkan dari karakter kontrol, panjang dibatasi) → **honeypot** (field `website` terisi = dibuang diam-diam dengan respons sukses) → hanya undangan `PUBLISHED` (selain itu 404) → kuota per undangan (1000 RSVP, 2000 ucapan) → deduplikasi (ucapan kembar 24 jam, RSVP nama sama). Origin dicek oleh middleware CSRF yang sama.
- **Token tamu** (`Guest.token`, 72-bit acak, bukan ID yang bisa ditebak) mengikat RSVP ke tamu: satu RSVP per tamu, kirim ulang = ubah jawaban. Token tak dikenal diperlakukan sebagai tamu umum (tidak membocorkan valid/tidaknya token). Pemilik dapat membuat token baru bila tautan bocor.
- **Ucapan disimpan sebagai teks mentah**; keamanan XSS dijamin di tampilan: seluruh render memakai interpolasi Vue (di-escape) dan tidak ada `v-html` di kodebase. Ucapan tidak pantas bisa **disembunyikan** (mudah dipulihkan) atau **dihapus**; hanya ucapan tidak tersembunyi yang keluar di API publik, hanya dengan field `id, name, message, createdAt`, dipaginasi berbasis cursor.
- **Hak akses**: tamu/RSVP/ucapan untuk mutasi memerlukan akses undangan `OWNER` atau `GUEST_MANAGER` (`ACCESS.guests`) + permission; editor konten tidak otomatis boleh mengelola tamu. Menyembunyikan ucapan memakai `wish.delete`.
- **Statistik**: konfirmasi hadir/tidak/ragu, total orang hadir (jumlah `guestCount` ATTENDING; 0 untuk non-hadir), dan tamu terdaftar yang sudah menjawab; dashboard utama menjumlahkan lintas undangan sesuai izin.
- **Renderer**: template memuat `TplRsvp` & `TplWishes` bawaan (honeypot tersembunyi, validasi sisi klien memakai skema yang sama). Di mode preview formulir dinonaktifkan dengan keterangan.
- **Proxy**: `NUXT_TRUST_PROXY=true` hanya bila di belakang reverse proxy tepercaya; tanpa itu semua pengunjung di balik proxy berbagi satu bucket rate limit.
- `DeliveryStatus.OPENED` baru diisi otomatis oleh halaman publik (Phase 7); sementara pemilik mengubah NOT_SENT/SENT secara manual.

## 13. Keputusan Phase 7
- **Rute publik** `/i/[slug]` (SSR) memuat `GET /api/public/invitations/:slug[?to=token]`. Hanya `PUBLISHED`; draft/arsip/slug asing = 404 yang sama. Gangguan lain (mis. DB mati) tampil 503, bukan 404 palsu. Pemilik meninjau draft lewat tab Preview / `/preview/:id` (otorisasi server `/api/invitations/:id/render`).
- **`publishedSnapshot`**: saat publish, isi undangan (data + renderer + config template) dibekukan. Tamu membaca snapshot, jadi edit draft tidak langsung mengubah undangan tayang. Dashboard menandai **"Ada perubahan yang belum tayang"** (membandingkan snapshot dengan data terkini secara deterministik) dengan tombol **Perbarui undangan tayang**. Undangan yang tayang sebelum fitur ini dibuatkan snapshot saat pertama dibuka. Snapshot tidak pernah memuat data tamu.
- **Konsekuensi snapshot**: perubahan template oleh admin, foto yang dihapus, atau perpindahan driver storage baru terlihat setelah undangan dipublikasikan ulang. Setelah mengganti driver storage jalankan `UPDATE "Invitation" SET "publishedSnapshot" = NULL;` agar snapshot dibangun ulang dengan URL baru.
- **Tamu bertoken** (`?to=`): nama tampil di cover dan RSVP terikat ke tamu. Token tak dikenal diabaikan (halaman tetap tampil tanpa nama). Status **"Dibuka"** ditandai dari browser setelah hidrasi (`POST …/opened`), bukan saat SSR, agar bot pratinjau tautan (WhatsApp dsb.) tidak menandainya.
- **Privasi pratinjau tautan**: OG/Twitter meta selalu generik (tanpa nama tamu) karena di-cache pihak ketiga; URL ber-token diberi `noindex, nofollow`; tombol bagikan selalu membagikan URL umum tanpa token.
- **SEO**: title/description dinamis, canonical, Open Graph + Twitter card (gambar sampul atau `/og-default.png`), JSON-LD `Event` (teks di-escape agar tidak bisa menutup tag script), `robots.txt` (izinkan `/i/`, blokir dashboard/preview/api/media).
- **CSP untuk `/i/**`**: membatasi sumber muat (gambar/audio https, font Google; `script-src 'self' 'unsafe-inline'` karena payload hidrasi Nuxt) + `frame-ancestors 'self'`. Dashboard & preview tidak boleh di-embed (`X-Frame-Options: DENY`).
- **Cover penuh layar** + gerbang "Buka Undangan": klik = gesture pengguna sehingga musik bisa diputar; bagian lain baru dirender setelah dibuka.
- **Tanpa cache** (`no-store`) pada payload publik karena bergantung pada token tamu; SWR/CDN untuk halaman umum bisa ditambahkan di Phase 8 bila perlu.

## 14. Keputusan Phase 7b — Template builder (Level 1+2, hanya admin)
- **Model desain = data, bukan kode.** `Template.config` (JSONB) kini memuat `order` (urutan 8 bagian) dan `blocks` (10 blok: cover, 8 bagian, penutup), tiap blok berisi `variant`, `background` (none/color/gradient/image), `tone` (default/light), dan `ornaments` (maks 6). Seluruhnya divalidasi Zod di server (`templateConfigSchema`) dan lagi saat dibaca. Config lama (Phase 5) otomatis memakai desain default baru lewat `resolveConfig` (bertingkat: penuh → palet kustom + blok default → default).
- **Ornamen**: `shared/ornaments/library.ts` — 10 motif vektor (mawar sudut, peony, ranting bunga liar, eukaliptus, untaian daun, bingkai sudut, 2 pembatas, bintang, cincin) disusun prosedural sebagai **node SVG**, bukan string markup. `OrnamentNode.vue` merender dengan allowlist tag/atribut → tidak ada `v-html`, tidak ada upload SVG. Penempatan hanya di **8 slot tetap** per blok; ornamen sudut dicerminkan otomatis sesuai slot; ukuran/transparansi/warna (token tema)/gerak (sway, float, fade; nonaktif saat `prefers-reduced-motion`).
- **Varian layout nyata** (bukan label): cover (tengah/rata kiri/berbingkai), mempelai (bertumpuk/berdampingan), hitung mundur (kotak/satu baris), acara & love story (kartu/linimasa), galeri (grid/masonry/geser). Dua renderer kini tipis: keduanya memakai `TplDocument.vue` dengan "rasa" (`classic`/`modern`) yang hanya mengubah teks dan gaya.
- **Latar gambar** diunggah lewat pipeline gambar yang sama (WebP, EXIF dibuang) ke `templates/<id>/bg/…`; config hanya menyimpan **key** yang wajib berpola dan berawalan id template tersebut (tak bisa merujuk file undangan/template lain). URL dihitung server (`config.assets`) dan ikut **dibekukan di snapshot**. Aset tidak dihapus saat config diganti (snapshot undangan tayang bisa masih memakainya); aset yatim terhapus bersama template.
- **Style dinamis tetap aman**: hanya nilai hex tervalidasi, sudut dari daftar, dan URL yang lolos regex `/media/…` atau `https://…` (tanpa kutip/kurung/spasi) yang menjadi `style`.
- **Builder UI** `/dashboard/admin/templates/:id/builder`: daftar bagian (seret atau panah, toggle tampil), editor blok (varian, latar, tone, ornamen), pratinjau langsung yang menggulir ke blok terpilih, "kembalikan bawaan", peringatan perubahan belum disimpan. Izin: `template.update` (admin/template admin). Pemilik undangan tidak mendapat akses builder (keputusan produk).
- **Efek ke undangan tayang**: desain template ikut snapshot; perubahan baru tampil setelah undangan dipublikasikan ulang (banner "perubahan belum tayang" muncul otomatis).

## 15. Keputusan Phase 7c — CRUD ornamen kustom
- **Dua jalur, keduanya aman.** (1) **SVG**: tidak pernah disimpan atau dirender sebagai markup. `server/utils/svg-sanitize.ts` mem-parse XML dan memindahkan hanya bentuk dasar (`g, path, circle, ellipse, line, rect, polygon, polyline`) beratribut tervalidasi ke pohon node (JSON). Ditolak dengan pesan jelas: `<script>`, `<style>`, `<foreignObject>`, `<image>`, `<use>`, `<a>`, `<text>`, animasi, `<defs>`/gradasi/clip/mask/filter, DOCTYPE/ENTITY/CDATA (anti-XXE), warna `url(...)`, persen/satuan, transform/path berkarakter asing. Event handler, `href`, `class`, `id`, `data-*` dibuang tanpa jejak; `style="…"` diterjemahkan hanya untuk properti yang diizinkan. Batas: 300 KB, 2000 elemen, kedalaman 10, 200 KB data path. (2) **Gambar** PNG/WebP/JPG lewat pipeline yang sama (decode sungguhan, EXIF dibuang, maks 1200 px, WebP dengan transparansi).
- **Mode warna SVG**: *ikut tema* (semua warna → `currentColor`, mengikuti warna penempatan) atau *warna asli* (hex tervalidasi). Gambar raster tidak bisa diwarnai ulang.
- **Model**: tabel `Ornament` (`key` unik, `kind` SVG/IMAGE, `nodes` JSON, `imageKey`). Ornamen bawaan tetap di kode dan tidak bisa diubah/dihapus; key kustom tidak boleh sama dengan bawaan.
- **Config merujuk key** (`/^[a-z0-9][a-z0-9-]{1,40}$/`); saat menyimpan template, server memastikan setiap ornamen kustom yang dirujuk ada. Untuk render, server menyisipkan `customOrnaments` (definisi lengkap) ke config — ikut **dibekukan di snapshot**, jadi menghapus/mengganti ornamen tidak merusak undangan yang sudah tayang. Kunci tak dikenal dilewati renderer (tidak error).
- **Hapus** diblokir bila template masih memakainya (pesan menyebut nama template); file gambar hanya dihapus bila tidak dirujuk snapshot undangan tayang mana pun. **Nonaktifkan** = hilang dari picker, desain lama tetap tampil. **Ganti berkas** mempertahankan key.
- **Izin baru** `ornament.{view,create,update,delete}` → Administrator & Template Administrator (Super Admin otomatis). Owner/Editor/Guest Manager tidak punya. Daftar ornamen juga terbaca oleh pemegang `template.update` (untuk picker builder).
- **Migrasi & seed**: tabel baru `Ornament` → `prisma migrate dev`; jalankan `db:seed` agar izin baru terpasang pada role yang sudah ada.
