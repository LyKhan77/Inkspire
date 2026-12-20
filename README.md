<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="public/brand/readme-header-static.svg" />
  <img src="public/brand/readme-header.svg" alt="Inkspire — Your ideas. Your canvas. Animated Ink branding." width="1280" />
</picture>

<p align="center">
  <strong>Draw freely. Imagine further.</strong><br />
  Canvas pribadi · Native Excalidraw · Gambar AI melalui Image Generation<br />
  <a href="WORKFLOW.md">Mulai menggunakan</a> ·
  <a href="ARCHITECTURE.md">Arsitektur</a> ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: Apache-2.0" src="https://img.shields.io/badge/license-Apache--2.0-blue.svg" /></a>
  <a href="https://github.com/LyKhan77/Inkspire/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/LyKhan77/Inkspire/actions/workflows/ci.yml/badge.svg?branch=main" /></a>
  <img alt="Node.js 24.x" src="https://img.shields.io/badge/node.js-24.x-5FA04E.svg" />
</p>

# Inkspire

Canvas pribadi, diagram native Excalidraw, dan gambar AI melalui layanan Image Generation yang dapat dikonfigurasi (opsional). Workspace disimpan lokal; aplikasi langsung membuka canvas tanpa akun.

Repository: [LyKhan77/Inkspire](https://github.com/LyKhan77/Inkspire).

## Fitur utama

- **Canvas native Excalidraw** untuk drawing, teks, konektor, gambar, seleksi, zoom/pan, dan undo/redo.
- **Local-first**: draft aktif di IndexedDB, preferensi tema/bahasa di localStorage, tanpa akun atau cloud sync wajib.
- **Workspace portable**: simpan/buka file `.excalidraw` editable dengan gambar tertanam, plus export PNG/SVG scene atau seleksi.
- **AI image opsional**: text-to-image dan image-to-image hingga 10 referensi PNG/JPEG melalui layanan Image Generation yang mengikuti kontrak HTTP; tanpa kredensial, canvas tetap berfungsi penuh.
- **Flowchart lokal tanpa AI**: teks langkah/kondisi atau subset Mermaid menjadi elemen native editable dengan satu langkah undo.
- **Self-hosted LAN**: HTTPS melalui Caddy dengan CA internal dan hostname `.local`, termasuk deployment Docker universal untuk Linux, macOS, dan Windows.
- **Indonesia/English** dan tema terang/gelap dengan animasi tinta, keyboard, serta reduced motion.

## Dokumentasi

| Dokumen | Isi |
| --- | --- |
| [WORKFLOW.md](WORKFLOW.md) | Penggunaan, development, pengujian, troubleshooting, dan persiapan repository |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Desain sistem, ownership state, persistence, dan deployment |
| [docs/docker-deployment.md](docs/docker-deployment.md) | Quickstart Docker universal, konfigurasi, sertifikat, dan rollback |
| [docs/network-access.md](docs/network-access.md) | Akses LAN HTTPS mode host, trust CA, dan batas origin |
| [docs/image-generation-contract.md](docs/image-generation-contract.md) | Kontrak layanan Image Generation opsional |
| [docs/verification.md](docs/verification.md) | Evidence pemeriksaan historis dan keterbatasannya |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Setup kontributor, pemeriksaan wajib, dan konvensi perubahan |
| [SECURITY.md](SECURITY.md) | Pelaporan kerentanan dan model keamanan self-hosted |
| [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) | Perilaku komunitas |
| [CHANGELOG.md](CHANGELOG.md) · [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) | Riwayat perubahan dan notice pihak ketiga |
| [AGENTS.md](AGENTS.md) | Konteks teknis dan aturan kerja coding agent |

Branding SVG mandiri: [banner README](public/brand/readme-header.svg), [fallback statis](public/brand/readme-header-static.svg), dan [ikon Ink animasi](public/brand/ink-animated.svg). Warna mengikuti light/dark browser; header memilih versi statis saat reduced motion aktif. Animasi dekoratif memakai CSS tanpa JavaScript atau resource eksternal.

## Menjalankan

Gunakan Node **24.x**. Jalankan dari direktori proyek:

```sh
npm ci
npm run build
npm start
```

Buka **http://127.0.0.1:4173**. Companion hanya menerima koneksi loopback. Gunakan alamat ini secara konsisten: IndexedDB berbeda untuk setiap origin, termasuk port dan hostname berbeda.

Pengembangan memakai companion yang sama:

```sh
npm run dev
```

Vite berjalan sebagai middleware pada companion, sehingga canvas, draft, dan API berada pada satu origin. Jangan memakai server Vite terpisah untuk workspace normal.

## Akses LAN opsional

Device lain pada Wi-Fi/LAN yang sama dapat membuka Inkspire production melalui HTTPS. Mode host memakai `https://<IP-LAN-host>:8445` dengan Caddy bind ke IP interface eksplisit; mode [Docker universal](docs/docker-deployment.md) memakai bridge network dan hostname `.local` otomatis. Companion tetap tidak dipublikasikan langsung; Caddy memegang listener HTTPS dengan CA internal lokal yang trust device dipasang manual. Ikuti [panduan LAN HTTPS](docs/network-access.md) untuk setup, sertifikat, troubleshooting, dan rollback.

## Server Docker LAN

Packaging production tersedia untuk **semua OS** (Linux, macOS, Windows; Docker Engine, Docker Desktop, atau rootless) selama container Linux dapat berjalan. Compose memakai bridge network: companion hanya dapat dijangkau `proxy` di jaringan internal, sedangkan `proxy` Caddy mem-publish satu port HTTPS ke LAN. Konfigurasi runtime memakai `.env.docker`; token Image Generation hanya masuk service `app`. Draft tetap per browser, dan trust CA internal tetap dipasang manual pada device.

Ikuti [panduan deployment Docker](docs/docker-deployment.md) untuk transfer source, build, start/stop, sertifikat, hostname, dan rollback. Gate `test:docker` sudah lulus pada Docker Desktop Windows (20 Des 2026); gate host Linux native serta acceptance browser/perangkat LAN nyata masih pending. Development tetap memakai `npm run dev`.

### Quickstart Docker

Pada Linux/macOS dengan Bash (atau WSL) jalankan:

```sh
./scripts/docker.sh init
$EDITOR .env.docker
./scripts/docker.sh up
```

Pada Windows PowerShell:

```powershell
.\scripts\docker.ps1 init
notepad .env.docker
.\scripts\docker.ps1 up
```

`init` membuat `.env.docker` private dan mendeteksi hostname LAN otomatis menjadi `INKSPIRE_PUBLIC_ORIGIN=https://<nama-host>.local:8445` (port dari `INKSPIRE_HTTPS_PORT`). Isi `IMAGE_GENERATION_BASE_URL` dan `IMAGE_GENERATION_SERVICE_TOKEN` bila perlu. Resolusi `<nama-host>.local` memakai mDNS OS; jika tidak tersedia, isi origin IPv4 privat eksplisit seperti `https://192.168.1.20:8445` dan sesuaikan `INKSPIRE_HTTPS_PORT`. `init` mempertahankan konfigurasi existing; `up` membangun image dan recreate semua service.

Operasi berikut memakai script yang sama (`docker.sh` atau `docker.ps1`):

```sh
./scripts/docker.sh status
./scripts/docker.sh export-ca
./scripts/docker.sh down
```

`export-ca` menghasilkan `inkspire-lan-root.crt`; verifikasi fingerprint dan pasang trust CA secara manual pada device, lalu buka origin HTTPS yang diisi. `down` mempertahankan volume PKI. Menjalankan `up` kembali dapat memutus request generation aktif; tidak ada replay otomatis. Bantuan: `./scripts/docker.sh help` atau `.\scripts\docker.ps1 help`.

## Konfigurasi Image Generation

Canvas, draft, file, dan export dapat dipakai tanpa konfigurasi Image Generation. Untuk mengaktifkan generation, salin `.env.example` menjadi `.env` lalu isi konfigurasi backend sendiri:

| Variable | Kegunaan |
| --- | --- |
| `INKSPIRE_PORT` | Port lokal, default `4173` |
| `INKSPIRE_PUBLIC_ORIGIN` | Opsional, origin HTTPS LAN production; kosong berarti localhost |
| `IMAGE_GENERATION_BASE_URL` | URL backend Image Generation HTTP/HTTPS |
| `IMAGE_GENERATION_SERVICE_TOKEN` | Kredensial mesin Image Generation |

Setelah `.env` diisi atau diubah, hentikan dev dengan `Ctrl+C` lalu jalankan `npm run dev` kembali. Companion membaca konfigurasi saat startup; refresh browser saja tidak memuat nilai baru. `IMAGE_GENERATION_BASE_URL` menunjuk backend Image Generation, bukan URL frontend. Token berupa nilai service token, tanpa prefix `Bearer`.

`.env` dikecualikan dari Git. Token hanya dibaca companion. Jangan memakai prefix `VITE_`, memasukkan token ke browser, atau membawanya dalam workspace. HTTP LAN tidak mengenkripsi Bearer; gunakan HTTPS atau transport terlindungi pada jaringan yang tidak dipercaya.

## Workspace dan file

- **Draft tersimpan di browser** berarti transaksi IndexedDB selesai. Satu draft aktif dipulihkan saat aplikasi dibuka kembali. Draft lama tetap dipertahankan jika read/write gagal; halaman menyediakan tindakan pemulihan atau Simpan file.
- **Simpan file** mengunduh `.excalidraw` yang editable dan membawa aset gambar. Autosave tidak memperbarui file unduhan. Simpan file secara berkala sebagai backup.
- **Canvas baru / Buka file** meminta pilihan Simpan file dahulu, Ganti canvas, atau Batal. Simpan file dahulu mengunduh salinan dan mempertahankan canvas. Import yang gagal mempertahankan workspace aktif.
- **Export PNG/SVG** menghasilkan gambar dari scene atau seleksi. File ini berbeda dari workspace editable.
- Menghapus data browser, memakai mode privat, mengganti browser/origin, atau batas kuota storage dapat menghilangkan akses draft. File unduhan menyediakan salinan yang dapat dipindahkan.

Shortcut `Ctrl/Cmd+S` menyimpan file, `Ctrl/Cmd+O` membuka file, dan `Ctrl/Cmd+Backspace/Delete` melalui konfirmasi penggantian. Shortcut command palette membuka menu Workspace Inkspire agar tindakan file/clear memakai guard yang sama. Drawing, seleksi, zoom, pan, konektor, dan undo/redo tetap native Excalidraw.

Tema mengikuti sistem secara default. **Klik ikon Ink kiri header** untuk berganti Light/Dark dengan animasi tinta mengembang 650 ms. Override disimpan lokal. Centang **Ikuti sistem** di footer untuk memakai preferensi OS kembali. Tema shell tidak mengubah warna elemen atau PNG scene; scene, aset, undo, dan request AI tetap berjalan. Keyboard Enter/Space didukung. Reduced motion atau browser tanpa View Transition API mengganti tema langsung.

Pilihan **Bahasa** di footer menyediakan Indonesia dan English, termasuk label editor native, dialog, status, dan pesan error aplikasi. Preferensi disimpan lokal. Mengganti bahasa mempertahankan canvas, undo, nama workspace, dan input AI. Pilihan properti aktif memiliki outline yang tetap terlihat di light/dark; hover swatch mempertahankan warna aslinya.

Preview perbandingan tema tinta tetap tersedia di **http://127.0.0.1:4173/previews/ink-theme.html**. Pengguna memilih **A — tinta mengembang**, yang sudah dipasang pada header aplikasi. B/C tetap berupa alternatif prototype.

## AI image

Panel kanan tertutup saat startup. Prompt wajib diisi, maksimum **2000 Unicode code points**. Tambahkan sampai **10 PNG/JPEG** dari file atau snapshot seleksi. Preprocessing membuat salinan referensi; aset sumber canvas tetap utuh.

Default: resolusi **1024**, **40 steps**, **CFG 1**. Lanjutan menyediakan steps 20–75, CFG 1–3, dan negative prompt. CFG di atas 1 membutuhkan negative prompt untuk guidance.

Hasil muncul sebagai preview. **Tambahkan ke canvas** membuat gambar native yang bisa di-undo, ikut draft, dan masuk file workspace. Jika workspace berubah, penambahan meminta konfirmasi target. **Unduh PNG** menyimpan gambar hasil secara terpisah.

Canvas dapat diedit, disimpan, dan diexport selama menunggu. Menutup panel mempertahankan form/request. Tidak ada retry otomatis, progress persen, cancel GPU, gallery, atau pemulihan hasil lintas reload. Preview yang belum ditambahkan tidak masuk file scene. Reload/disconnect tidak membatalkan GPU; hasil ambigu membutuhkan konfirmasi sebelum percobaan baru karena ada risiko job ganda. Browser dapat memberi peringatan sebelum keluar, tetapi tidak menjamin recovery setelah crash.

Kontrak lengkap: [docs/image-generation-contract.md](docs/image-generation-contract.md).

## Flowchart

Flowchart lokal: buka More Tools → Flowchart, tulis langkah/kondisi terstruktur atau subset Mermaid, lalu Buat preview dan Tambahkan ke canvas. Bentuk, teks, dan konektor dapat diedit; fitur tidak memakai AI atau API key. Mermaid yang disimpan pada metadata adalah snapshot saat insertion, bukan sinkronisasi otomatis dengan edit canvas.

```text
Mulai
Terima request
Jika input valid?:
  Ya -> Simpan data -> Selesai
  Tidak -> Tampilkan error -> Selesai
```

Cabang memakai tepat dua spasi dan kata kunci Indonesia/English (`Jika`/`If`, `Ya`/`Yes`, `Tidak`/`No`). Label identik digabung, `@label` merujuk node lain untuk merge atau loop, dan `->` atau `→` menyusun urutan. Tab Mermaid menerima subset `flowchart`/`graph` TD/TB/LR dengan bentuk proses, kondisi, dan terminal. Input yang tidak didukung ditolak dengan pesan bernomor baris sebelum preview dibuat; tidak ada teks mentah yang diteruskan ke renderer.

Flowchart bekerja tanpa `.env` atau Image Generation. Entri **Mermaid to Excalidraw** bawaan editor dialihkan ke validator yang sama, sehingga tidak ada jalur yang melewati pemeriksaan. Preview hanya gambar: canvas tidak berubah sampai **Tambahkan ke canvas** ditekan, dan satu undo mengembalikan seluruh diagram. Input bertahan di memori halaman selama tab terbuka; salin kode Mermaid sebelum menutup tab atau reload jika ingin menyimpan sumbernya.

## Pemeriksaan lokal

```sh
npm run typecheck
npm run build
npm test
npx playwright install chromium
npm run test:e2e
INKSPIRE_TEST_MODE=production npm run test:e2e
```

Harness memakai companion `4183`, mock Image Generation `4184`, dan token sentinel khusus tes. Port yang terpakai menyebabkan kegagalan; server pengguna tidak dipakai ulang. Tes tidak membaca `.env` operator dan tidak memiliki fallback ke GPU nyata. Production smoke menjalankan entry hasil compilation dengan environment tes eksplisit.

Browser yang diuji: Chromium Playwright, viewport 1280×800, 1440×1000, dan 390×844, light/dark. Tes menghasilkan artefak lokal di `output/playwright/`; artefak historis telah dibersihkan dan tidak disertakan dalam repository. Suite otomatis memakai mock. T2I Image Generation nyata juga berhasil pada 8 Oktober 2026: HTTP200, PNG1024×1024, 40 steps/CFG1, 34,611 detik; I2I tetap diverifikasi melalui mock.

Workflow GitHub [.github/workflows/ci.yml](.github/workflows/ci.yml) menjalankan build, unit/HTTP tests, dan smoke test E2E (`npm run test:smoke`) pada push `main` dan pull request non-author. Job release membaca versi `x.y.z` dari heading `CHANGELOG.md`, mencocokkannya dengan `package.json`, lalu membuat tag/GitHub Release `vX.Y.Z` bila belum ada. Pull request dari author/owner dilewati; author push langsung ke `main`. Gate Docker dan Caddy host bersifat opt-in dan dijalankan lokal.

Hasil gate, matrix kriteria, dan artifact: [docs/verification.md](docs/verification.md).

## Lisensi dan batas saat ini

Source Inkspire berlisensi [Apache-2.0](LICENSE). Kontribusi tunduk pada ketentuan lisensi yang sama; lihat [CONTRIBUTING.md](CONTRIBUTING.md). Notice dependency/font: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), teks font di `public/fonts/` dan `public/excalidraw/licenses/`. Font UI serta font editor disajikan lokal. Komponen pihak ketiga tetap mengikuti lisensinya masing-masing; jangan menambahkan aset atau dependency yang tidak kompatibel tanpa memperbarui notice.

Laporan keamanan: [SECURITY.md](SECURITY.md). Perilaku komunitas: [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

Ruang lingkup saat ini adalah individu dan tim kecil local-first/self-hosted. MCP belum menjadi bagian dari rilis ini. Build membawa engine Excalidraw beserta chunk native yang cukup besar; tidak ada klaim ukuran bundle minimal atau browser lain sudah diuji.
