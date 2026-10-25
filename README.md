# Buku Sketsa — Portofolio Irkham Daffa Fahrezi (v2.1.0)

Portofolio interaktif bertema buku sketsa: kertas, tinta, coretan, dan sedikit tinta digital.
Dibangun dengan **HTML, CSS, dan JavaScript vanilla** — tanpa framework, tanpa bundler, tanpa database wajib.

> **Live:** https://ikanbunterl.github.io/portofolioo/
> **Rilis:** v2.1.0 “Tinta yang Hidup” — di atas baseline v2.0.1.

---

## Ringkasan

- 6 studi kasus proyek dalam buku 3D yang bisa dibalik.
- Foto asli di hero, tentang, dan meja karya.
- Bilingual **ID / EN** (tersimpan di browser, bisa dibagikan lewat `?lang=en`).
- Tema terang/gelap (bisa dibagikan lewat `?theme=dark`).
- Kanvas coretan: undo/redo, 5 tinta klasik, 3 alat lukis, penghapus klik kanan, ink bleed, ekspor PNG, dan **mode Zen**.
- 16 achievement, termasuk easter egg **TINTA**.
- Kontak via form (Formspree siap pakai) + buku tamu (lokal atau Supabase).
- PWA: bisa dipasang, jalan offline, punya halaman fallback.
- **105 pemeriksaan otomatis lulus** di headless Chrome (desktop, mobile, offline, reduced-motion).

---

## v2.1 — “Tinta yang Hidup”

Rilis ini menuntaskan wishlist `Visual & Tema Kertas.txt` yang belum ada di v2.0.
Semua **Must Have** dan **Should Have** sudah diimplementasikan.

### Must Have
- [x] **M1 Undo / Redo kanvas** — `Ctrl+Z`, `Ctrl+Shift+Z`, `Ctrl+Y`, tombol toolbar; 20 snapshot; tidak aktif saat fokus di input/textarea; disabled state benar.
- [x] **M2 Palet tinta klasik** — hitam, merah bata, biru dongker, hijau lumut, ungu tua; tersimpan; warna aman di light/dark; PNG mempertahankan warna.
- [x] **M3 Penghapus klik kanan** — radius 20px, toggle via toolbar untuk sentuh, auto-off 6 detik, undo tetap bekerja.
- [x] **M4 Auto-hide toolbar** — toolbar doodle, audio dock, dan aksi header meredup setelah 5 detik idle; kembali saat pointer/keyboard/fokus.
- [x] **M5 Haptik konfirmasi** — `navigator.vibrate(12)` saat simpan, kirim form, buku tamu, dan achievement; toggle di panel audio; disimpan di `prefs-haptics`.
- [x] **M6 Audio penutupan amplop** — “thud” kartu tebal, hanya saat menutup, ikut master SFX.
- [x] **M7 Vignette Zen** — radial gradient statis, `pointer-events: none`, lebih kuat di dark mode; teks Zen bar tetap kontras AAA.
- [x] **M8 Pitch coretan dinamis** — bandpass 700–1400Hz mengikuti kecepatan, throttled agar tidak clipping.
- [x] **M9 Focus outline pensil** — outline putus-putus konsisten, termasuk kontrol di area `overflow: hidden`.
- [x] **M10 Audit `prefers-reduced-motion`** — parallax, typewriter, ink bleed, auto-hide, ribbon, progress stretch, dan dynamic shadow mati.

### Should Have
- [x] **S1 Ink bleed** — tahan >420ms membuat tinta meresap; dimatikan saat reduced motion; undo mencakup efeknya.
- [x] **S2 Pilihan alat lukis** — Arang, Spidol, Kuas air; efek ekspor dipertahankan; tersimpan di `doodle-tool-v1`.
- [x] **S3 Dynamic shadow elevation** — bayangan polaroid memanjang/memudar saat drag cepat, kembali dalam 300ms.
- [x] **S4 Shutter audio** — noise burst + click saat lightbox dibuka.
- [x] **S5 Typewriter caption** — 30ms/huruf, sekali per elemen, teks SR tetap utuh, langsung tampil saat reduced motion.
- [x] **S6 Noda kertas** — 1–2 noda acak, `pointer-events: none`, di belakang konten, tidak tercetak.
- [x] **S7 Grid adaptif waktu** — grid hero lebih redup 18:00–06:00.
- [x] **S8 Lipatan pratinjau halaman** — sudut terlipat saat hover (desktop), tidak mengganggu nomor halaman.
- [x] **S9 Pita pembatas dinamis** — merespons momentum scroll, clamp ±18°, kembali halus.
- [x] **S10 Indikator tetesan tinta** — progress bar dengan tetesan yang meregang saat scroll cepat.
- [x] **S11 Toast selotip kertas** — selotip miring di atas toast, teks tetap `role="status"`.
- [x] **S12 Audio low-pass saat modal** — BGM tetap berjalan, filter 20kHz → 800Hz selama 250ms; fallback tanpa filter bila Web Audio gagal.

### Catatan teknis v2.1
- **Kanvas:** raw color mengikuti tema (light/dark), lalu `mapTheme()` mewarnai ulang stroke saat tema berganti; riwayat undo dibuang setelah recolor. Warna tersimpan di `doodle-color-v1`, tema kanvas di `doodle-theme-v1`.
- **Audio:** BGM dirutekan lewat `MediaElementAudioSourceNode` → low-pass → gain → destination saat pertama diputar. Jika `AudioContext`/MediaElementSource gagal, BGM tetap diputar lewat jalur bawaan.
- **Haptik:** hanya berjalan di perangkat yang mendukung `navigator.vibrate`; toggle ada di panel audio.
- **Aset baru:** `assets/img/stain-1.png`, `stain-2.png` (<5KB), `assets/cursors/eraser.png`.
- **Cache:** `CACHE_VERSION = 'buku-sketsa-v2.1.0'`; aset baru sudah masuk `CORE_ASSETS`.
- **Test:** suite headless diperluas dari 58 → 105 pemeriksaan.

---

## Checklist PRD v2.0 (baseline)

### Fase 1 — UI/UX & visual polish
- [x] **Custom cursor** pensil (default) dan kuas (saat hover elemen interaktif), dengan hotspot yang pas.
- [x] **Gambar asli di polaroid** Meja Karya: screenshot Mafia, Food Gacha, DoodleLeap, RNG, Bot Kelas + foto pribadi.
- [x] **Parallax shadow**: kertas Tentang dan polaroid miring mengikuti kursor, bayangan ikut bergeser.
- [x] **Kontras dark mode** diperbaiki (teks sekunder terang, highlight tetap terbaca).
- [x] **Tooltip keahlian** berupa sticky note berisi level dan catatan singkat.
- [x] **Active state navigasi** berupa garis bawah bergelombang ala coretan.
- [x] **Touch target** utama minimal 48×48 px (ikon header, nav, filter, toolbar, tombol modal).
- [x] **Tipografi dinamis** dengan `clamp()` pada `.chapter-title` dan `.hero-ink`.

### Fase 2 — Performa, SEO & aksesibilitas
- [x] Foto & screenshot dikonversi ke **WebP** (thumbnail terpisah untuk meja karya).
- [x] `loading="lazy"` + `decoding="async"` pada gambar di bawah lipatan; gambar hero di-preload.
- [x] Font **self-hosted** dengan `font-display: swap` (lebih cepat & tetap jalan offline).
- [x] **Open Graph + Twitter Card** lengkap dengan gambar 1200×630.
- [x] `:focus-visible` garis putus-putus, `aria-label` pada canvas, dialog, dan tombol ikon.
- [x] `<meta name="theme-color">` berubah otomatis saat tema diganti.
- [x] **Service worker + manifest** (PWA installable, offline fallback, cache aset).

### Fase 3 — Fitur & interaktivitas
- [x] **Form kontak nyata** (Formspree endpoint di `data.js`), dengan validasi, status, honeypot, dan fallback `mailto` + salin pesan.
- [x] **Modal studi kasus** untuk setiap proyek: latar belakang, tantangan, solusi, hasil, peran, teknologi, link.
- [x] **Ekspor canvas** ke PNG (kertas + garis + watermark), di samping tombol Coret.
- [x] **Bilingual ID/EN** untuk seluruh antarmuka dan studi kasus.
- [x] **Mode Zen**: sembunyikan UI, kanvas penuh layar, keluar dengan Esc.
- [x] **Coretan tersimpan di localStorage** dan dipulihkan saat halaman dibuka lagi.
- [x] **Easter egg TINTA**: ketik `TINTA` untuk palet warna acak.
- [x] **Sistem achievement** dengan toast, koleksi, progres, dan reset.

### Fase 4 — Konten & personal branding
- [x] Foto wajah asli di frame Tentang (Katedral) + foto kolaborasi.
- [x] Studi kasus detail untuk Mafia, DoodleLeap, Food Gacha, RNG, Bot Kelas, dan situs ini.
- [x] Foto tim & es krim di Meja Karya dengan caption soft skill (komunikasi, kolaborasi, rasa ingin tahu).
- [x] CTA status: “Terbuka untuk proyek freelance & magang” di hero dan kontak.
- [x] **Unduh CV** dengan tombol stempel, PDF satu halaman hasil desain HTML.

### Fase 5 — Fitur lanjutan
- [x] **BGM lo-fi** orisinal (disintesis dengan numpy), play/pause/volume + toggle efek suara.
- [x] **Filter kategori** Web / Game / UI/UX pada buku proyek.
- [x] **GitHub API**: jumlah repo dan tanggal update tiap repo (cache 30 menit, gagal = sembunyi).
- [x] **Timeline perjalanan** dengan garis coretan.
- [x] **Buku tamu** (localStorage default, adapter Supabase untuk cloud).

**Tambahan:** halaman offline, deep link `?theme=` / `?lang=`, dukungan `prefers-reduced-motion`, fallback tanpa JS, tombol kembali ke atas, dan halaman cetak CV.

---

## Struktur file

```
00portofolio/
├─ index.html                 # halaman utama (ID default + hook i18n)
├─ style.css                  # design system & seluruh layout
├─ script.js                  # interaksi, canvas, modal, form, PWA, dll.
├─ data.js                    # CONFIG, kamus ID/EN, studi kasus, achievement
├─ manifest.webmanifest       # PWA
├─ sw.js                      # service worker (precache + offline)
├─ offline.html               # fallback offline
├─ robots.txt · sitemap.xml
├─ cv/
│  ├─ cv.html                 # sumber CV (print A4)
│  └─ Irkham-Daffa-Fahrezi-CV.pdf
├─ assets/
│  ├─ img/                    # WebP, thumbnail, hero/cover responsif, OG, noise, noda
│  ├─ icons/                  # favicon & ikon PWA
│  ├─ cursors/                # pensil, kuas, titik tinta, penghapus
│  ├─ fonts/                  # 4 WOFF2 subset + fonts.css
│  ├─ audio/                  # loop lo-fi orisinal
│  └─ foto-*.jpg/png          # foto sumber (tidak dipakai langsung oleh situs)
└─ tools/
   ├─ build_assets.py         # WebP, varian responsif, ikon, cursor, noda, OG
   ├─ build_audio.py          # loop lo-fi (numpy + ffmpeg)
   ├─ build_cv.ps1            # cetak cv.html → PDF via Chrome
   ├─ fetch_fonts.py          # unduh font OFL untuk self-host
   └─ subset_fonts.py         # subset glyph UI (157 karakter)
```

---

## Menjalankan lokal

Service worker dan beberapa API butuh `http://`, bukan `file://`.

```powershell
cd "D:\Users\dwi.susilowati\Documents\acoding\01html\01main project\00portofolio"
python -m http.server 8099 --bind 127.0.0.1
# buka http://127.0.0.1:8099/
```

Atau pakai ekstensi Live Server di VS Code.

---

## Konfigurasi layanan

Semua pengaturan ada di bagian atas **`data.js`** (`const CONFIG`).

### 1. Form kontak — Formspree (gratis)

1. Buat form di <https://formspree.io>.
2. Salin endpoint, misalnya `https://formspree.io/f/abcdwxyz`.
3. Isi:

```js
formEndpoint: 'https://formspree.io/f/abcdwxyz'
```

Selama endpoint masih kosong, form tetap berfungsi dalam **mode demo**:
pesan divalidasi, disalin ke clipboard, lalu aplikasi email dibuka (`mailto`).
Halaman tidak mengklaim terkirim ke server.

### 2. Buku tamu — Supabase (opsional)

Jalankan SQL ini di Supabase SQL Editor:

```sql
create table if not exists public.guestbook (
  id bigint generated by default as identity primary key,
  name text not null check (char_length(name) between 2 and 40),
  message text not null check (char_length(message) between 3 and 280),
  created_at timestamptz not null default now()
);

alter table public.guestbook enable row level security;

create policy "guestbook read"
  on public.guestbook for select
  using (true);

create policy "guestbook insert"
  on public.guestbook for insert
  with check (true);
```

Lalu isi `supabaseUrl` dan **anon public key** (jangan service key):

```js
supabaseUrl: 'https://xxxx.supabase.co',
supabaseKey: 'eyJhbGciOi...',
supabaseTable: 'guestbook'
```

Tanpa kredensial, buku tamu berjalan **lokal** (localStorage) dan menampilkan
badge “Mode lokal”. Rate limit 12 detik dan honeypot aktif di sisi klien.
Untuk produksi publik, tambahkan captcha/edge function agar tidak dibanjiri bot.

### 3. GitHub API

```js
githubUser: 'ikanbunterl'
```

Dipakai untuk jumlah repo publik dan tanggal update tiap proyek.
API tanpa token dibatasi 60 request/jam; hasilnya di-cache 30 menit di
`sessionStorage`/`localStorage`. Jika gagal, metadata disembunyikan (tidak error).

### 4. Preferensi lokal (v2.1)

| Key | Isi |
|---|---|
| `theme` | `light` / `dark` |
| `lang` | `id` / `en` |
| `sound-fx` | efek suara on/off |
| `bgm-volume` | volume 0–100 |
| `prefs-haptics` | getaran on/off |
| `doodle-v1` | PNG coretan terakhir (data URL) |
| `doodle-color-v1` | warna tinta terakhir |
| `doodle-tool-v1` | alat lukis terakhir |
| `doodle-theme-v1` | tema saat coretan terakhir disimpan |
| `achievements-v1` | daftar achievement terbuka |
| `guestbook-v1` / `guestbook-last` | buku tamu lokal & rate limit |

Undo/redo **tidak** disimpan setelah reload (sesuai PRD); hanya kanvas final.
Riwayat 20 langkah disimpan di memori dan dibersihkan ketika tema berganti
karena warna tinta dihitung ulang untuk tema baru.

---

## Ganti konten

### Email & identitas
Email saat ini **`email@irkhamdaffa74.com`** (placeholder dari versi sebelumnya).
Ganti di:
- `index.html` (link `mailto:`)
- `data.js` (`CONFIG.contactEmail`)
- `cv/cv.html`
- lalu buat ulang PDF.

Nama, bio, dan tautan sosial ada di `index.html` + `data.js`.

### Foto
1. Simpan foto baru di `assets/` dengan nama yang sama seperti `foto-*.jpg/png`.
2. Jalankan:

```powershell
python tools/build_assets.py
```

Script menghasilkan `assets/img/*.webp`, thumbnail `-sm.webp`, varian hero
400/600/800, cover 800, ikon PWA, cursor, noda kertas, dan `og-image.jpg`.
Edit `build_assets.py` bila rasio crop ingin diubah.

### CV
1. Edit `cv/cv.html` (ukuran A4, CSS print).
2. Jalankan:

```powershell
powershell -ExecutionPolicy Bypass -File tools/build_cv.ps1
```

PDF ditulis ke `cv/Irkham-Daffa-Fahrezi-CV.pdf` (saat ini 1 halaman).
Butuh Chrome/Edge. Script otomatis memilih yang terpasang.

### Font
Font di-`self-host` di `assets/fonts/` (Caveat, Kalam, Patrick Hand).
Untuk mengunduh ulang:

```powershell
python tools/fetch_fonts.py
python tools/subset_fonts.py
```

`fetch_fonts.py` mengunduh file penuh; `subset_fonts.py` memangkas ke 157 glyph
yang benar-benar dipakai UI (teks pengguna di luar set memakai fallback sistem).
Caveat 400 memakai file Kalam 400 agar tidak mengunduh Caveat 400 (71 KB);
selisih tipografinya tetap konsisten dengan catatan tangan Kalam. Lisensi:
SIL Open Font License (file OFL disertakan).

### Musik
Loop 26,7 detik disintesis dari nol (numpy), bukan sampel berhak cipta:

```powershell
python tools/build_audio.py   # butuh numpy + ffmpeg
```

### OG image / ikon / cursor
Semua dibuat oleh `tools/build_assets.py` (Pillow). OG tetap JPG dan ikon tetap
PNG karena crawler/PWA lebih kompatibel dengan format tersebut; foto situs memakai WebP.

---

## Deploy (GitHub Pages)

1. Push folder ini ke repo `portofolioo` (branch `main`).
2. GitHub → **Settings → Pages** → Source: `Deploy from a branch` → `main` / `/ (root)`.
3. Situs: `https://<username>.github.io/portofolioo/`.

Jika username/repo berubah, ganti URL absolut di:
`index.html` (canonical, OG, Twitter, JSON-LD), `robots.txt`, `sitemap.xml`,
dan `CONFIG.siteUrl` di `data.js`.

**Setiap deploy:** naikkan `CACHE_VERSION` di `sw.js` agar cache lama dibersihkan.
Versi saat ini: **`buku-sketsa-v2.1.0`** (aset baru: stain, eraser, fonts, audio).
Service worker hanya aktif di HTTPS atau `localhost`.

---

## Aksesibilitas & performa

- Struktur heading, skip link, landmark, dan `aria-*` pada kontrol kustom.
- Semua tombol punya nama aksesibel; gambar punya `alt`; dialog punya label.
- Fokus keyboard terlihat (outline pensil putus-putus), termasuk di area
  `overflow: hidden`; drawer & dialog bisa ditutup Esc.
- Haptik punya toggle; tidak error di perangkat tanpa `navigator.vibrate`.
- `prefers-reduced-motion` mematikan parallax, typewriter, ink bleed, auto-hide,
  pita buku, progress stretch, dan dynamic shadow.
- Tanpa JavaScript: konten tetap terbaca (loader & reveal disembunyikan via `<noscript>`).
- Font lokal + WebP + lazy loading + preload hero; tanpa iframe.
- Halaman offline, cache PWA, dan mode reduced-motion sudah diuji.
- Target sentuh 48 px; layout responsif 320 px–ultrawide.
- Suite headless: **105 pemeriksaan** (termasuk offline, mobile, undo/redo,
  palet, eraser, reduced-motion).
- Lighthouse 12 mobile (server gzip lokal): **Performance 90, Accessibility 100,
  Best Practices 100, SEO 100**.
- Core HTML/CSS/JS/data: **±65 KB gzip** (274 KB raw); gambar tetap WebP dan lazy.
- Cache PWA inti: shell, font, hero, dan noda; gambar proyek/audio/PDF
  di-cache runtime saat dibuka pada kunjungan berikutnya.

**Catatan kompatibilitas:** `color-mix()`, properti `translate`/`rotate`, `dialog`,
dan `ctx.filter` membutuhkan browser modern (Chrome/Edge 111+, Firefox 113+,
Safari 16.4+). Kuas air otomatis fallback ke alpha lebih rendah bila
`ctx.filter` tidak didukung. Audio low-pass fallback ke BGM normal bila
Web Audio tidak tersedia.

---

## Batasan yang perlu diketahui

- **Email masih placeholder** — wajib diganti sebelum dipakai melamar.
- **Form kontak** butuh endpoint Formspree agar benar-benar mengirim ke server.
- **Buku tamu cloud** butuh kredensial Supabase; tanpa itu hanya lokal.
- **Audio** tidak autoplay (kebijakan browser); pengguna menekan tombol putar.
- **Haptik** hanya terasa di perangkat yang mendukung `navigator.vibrate`
  (umumnya Android); desktop tidak bergetar.
- **Audio low-pass** memakai Web Audio; Safari lama bisa memutar BGM tanpa filter.
- **Undo/redo** maksimal 20 langkah, tidak lintas reload, dan dibersihkan saat
  tema berganti (warna tinta dihitung ulang).
- **Typewriter** hanya sekali per kartu; bahasa baru langsung ditampilkan utuh.
- **Offline** menjamin shell, font, hero, dan noda; foto proyek/audio/PDF
  tersedia dari cache runtime setelah dibuka pada kunjungan sebelumnya.
- **Font pengguna** di luar 157 glyph UI memakai fallback sistem (bukan font tulis tangan).
- Angka skill adalah penilaian jujur pemilik, bukan sertifikasi.
- Foto asli `assets/foto-*` tidak dipakai langsung; boleh dihapus dari deployment
  setelah `assets/img` dan CV sudah final (script build membutuhkannya).

---

## Kredit

- Desain, kode, dan tulisan: Irkham Daffa Fahrezi.
- Foto: milik Irkham.
- Font: Caveat, Kalam, Patrick Hand — SIL Open Font License.
- Musik: disintesis sendiri dengan numpy.
- Noda kertas, cursor, ikon: dibuat sendiri dengan Pillow/SVG.
- Ikon antarmuka: emoji sistem + SVG buatan sendiri.
