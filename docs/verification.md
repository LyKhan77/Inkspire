# Verifikasi MVP Inkspire

Artefak lokal historis telah dibersihkan sebelum push repository. Hasil di bawah adalah catatan pemeriksaan pada saat pekerjaan dilakukan; nama artefak dicatat sebagai teks dan file tersebut tidak disertakan di GitHub.

7 Oktober 2026. Node 24.17.0, Chromium Playwright 1.63.0, companion/mock loopback 4183/4184. Seluruh integration test memakai mock; environment operator dan GPU nyata tidak dipakai.

## Gate akhir

| Pemeriksaan | Hasil aktual |
| --- | --- |
| `rtk npm run typecheck` | Exit 0; client, server, dan tests |
| `rtk npm test` | Exit 0; 41 tests, 10 files |
| `rtk npm run build` | Exit 0; frontend dan compiled companion |
| `rtk npm run test:e2e` | Exit 0; 20 tests, 37.4 detik |
| `rtk proxy env INKSPIRE_TEST_MODE=production npm run test:e2e` | Exit 0; 20 tests, 23.2 detik |
| `npm ci`, `npm ls --all`, audit instalasi | Instalasi/tree valid; audit 0 temuan |

Build terakhir juga dijalankan dengan `IMAGE_GENERATION_SERVICE_TOKEN` sentinel khusus tes. Scan seluruh file `dist/` dan file workspace unduhan di `output/workspaces/` tidak menemukan sentinel. Request browser tidak memiliki Authorization; companion→mock memiliki Bearer yang diharapkan. Token operator tidak dibaca untuk pemeriksaan ini.

Log build dan browser terakhir: build (`output/build.log`), dev (`output/dev-e2e.log`), production (`output/production-e2e.log`). Artifact lokal dikecualikan dari Git. Build tetap memberi warning chunk native di atas 500 kB; entry sekitar 1.37 MB dan chunk subset font sekitar 1.82 MB sebelum gzip.

## Cakupan penerimaan

| Kriteria | Evidence |
| --- | --- |
| Canvas langsung, restore, AI tertutup | `editor.e2e.ts`, `workspace.e2e.ts`, `lifecycle.e2e.ts` |
| Native tools, properti, undo/redo | Drawing rectangle/arrow/text; native PNG undo/redo; screenshot seleksi |
| Tema sistem/manual tanpa mutasi scene | `visual.e2e.ts` media change/override; `workspace.e2e.ts` serialized colors |
| File native beraset round trip | `ai-insertion.e2e.ts`, multi-image import/save/reload di `workspace.e2e.ts` |
| Storage dan import failures/races | `draft.test.ts`, `autosave.test.ts`, read/quota injections di `lifecycle.e2e.ts` |
| Guard replace dan export | Simpan/ganti/batal, shortcut/drop; PNG/SVG penuh/seleksi, embedded images/fonts |
| T2I/I2I, batas input dan error | `request.test.ts`, `images.test.ts`, `image-generation.test.ts`, `references.e2e.ts` |
| Tidak duplikasi/retry/progress palsu | Double-click counter 1; timeout/disconnect; explicit held mock dan 409 setelah reconnect |
| Preview/insertion/correct target | Scene sebelum/sesudah insertion; hash race guard; target confirmation dan Batal |
| Reload tanpa resubmit/recovery palsu | Held request tetap aktif di companion, draft pulih, preview tidak dipulihkan |
| Desktop/mobile dan akses file | 1280×800, 1440×1000, 390×844, light/dark; focus, sticky close, overflow/menu checks |
| Secret dan akses lokal | Host/Origin/media/body rejects, sensitive paths 404, sanitized malicious errors, sentinel scan |

Test browser menjalankan editor nyata dan companion; tidak mengganti API generation dengan `page.route`. Routing pada tes visual hanya memblokir request eksternal. Drawing teks dan export SVG font tetap bekerja offline tanpa error console.

## Review visual

Delapan screenshot berasal dari aplikasi production hasil build, dibandingkan dengan arah mockup yang disetujui:

- Desktop light (`output/playwright/1440-light-canvas.png`)
- Desktop dark/pending (`output/playwright/1440-dark-pending.png`)
- Seleksi dan properti native (`output/playwright/1280-dark-selection.png`)
- Mobile light (`output/playwright/390-light-canvas.png`)
- Mobile dark/pending (`output/playwright/390-dark-pending.png`)

Ikon tool aktif tetap terbaca; header drawer dan tombol tutup tetap terlihat saat scroll. Font UI/editor/worker disajikan lokal. Tidak ada horizontal overflow, request CDN, atau error console pada viewport yang diuji. Browser lain belum diuji.

## Perbaikan dan deviasi pelaksanaan

- Radix Tabs diperbarui lewat override untuk React 19. Override Nano ID, Sass, Lodash ES, dan KaTeX menutup temuan audit tanpa force/legacy-peer-deps.
- Guard `.vite` cache di development, stacking menu, recovery setelah IDB read failure, identity saat hash PNG, dan shortcut clear/drop diperbaiki berdasarkan regression.
- APNG ditolak eksplisit karena decoder dapat hanya melaporkan default frame.
- Worker font native dipisahkan dari graph UI setelah tes production membuktikan worker mengimpor browser entry. Dependency graph worker upstream disalin utuh; library tidak dimodifikasi.
- Timing tes 409 memakai held mock dan pelepasan eksplisit. Delay berbasis waktu sebelumnya dapat selesai sebelum tab kedua siap.
- Unit client AI ditambahkan setelah implementasi lalu diverifikasi green; urutan red→green untuk unit tersebut tidak dilakukan. Regression data/security/APNG dan kontras mempunyai failure yang direproduksi sebelum fix.

## Batas hasil

Integrasi Image Generation T2I/I2I terbukti melalui mock, bukan GPU nyata. Konfigurasi backend asli dan smoke GPU perlu langkah tersendiri. License repository belum dipilih; notice dependency/font disertakan. MCP, perubahan Image Generation, Git init/commit/push, subagent, dan publikasi tidak dilakukan.

## Review UI — 8 Oktober 2026

Scope: outline pilihan properti teks/guratan, pilihan Indonesia/English, setup Image Generation melalui `.env` yang diisi pengguna, dan preview tema dahulu. Tema header aplikasi menunggu pilihan A/B/C; prototype tersedia di `/previews/ink-theme.html`.

| Gate | Hasil aktual |
| --- | --- |
| Typecheck client/server/tests | Exit 0, log (`output/ui-review-typecheck.log`) |
| Unit/HTTP | Exit 0, 41 tests/10 files |
| Build frontend/companion | Exit 0, log (`output/ui-review-build.log`); warning chunk native besar tetap ada |
| E2E dev, source final | Exit 0, 24 tests/46.2 detik, log (`output/ui-review-dev.log`) |
| E2E compiled production, source final | Exit 0, 24 tests/29.1 detik, log (`output/ui-review-production.log`) |
| Scan sentinel tes pada build | 662 files, 0 matches |

`ui-review.e2e.ts` membuktikan pergantian bahasa tidak mereset scene, aset gambar, undo, nama workspace, atau prompt; preferensi bertahan setelah reload. Error AI diterjemahkan tanpa mengulang request. Scene dibandingkan utuh sebelum/sesudah pergantian; setelah reload hanya empty bindings `null`/`[]` dinormalisasi mengikuti native restore. Mobile English tidak overflow.

Outline native aktif mengikuti pilihan warna/font/ukuran/perataan/guratan, tampil ketika fokus berpindah, dan terbaca di light/dark. Audit screenshot menemukan hover shell menutupi swatch; CSS diperbaiki dan regression memeriksa warna asli saat hover. Outline swatch mengikuti filter native agar tetap terang di dark mode.

Preview SVG/CSS menguji ketiga animasi dua arah, klik cepat tanpa layer tertinggal, Space/fokus keyboard, reduced motion, dan mobile. Light (`output/playwright/ink-theme-preview-light.png`), dark (`output/playwright/ink-theme-preview-dark.png`), mobile (`output/playwright/ink-theme-preview-mobile.png`). Screenshot aplikasi final: properti light (`output/playwright/review-text-light.png`), properti dark (`output/playwright/review-text-dark.png`), English mobile (`output/playwright/review-english-mobile.png`).

Backend sudah memiliki alur companion→Image Generation. Template `.env` kosong dibuat secara eksklusif tanpa menimpa file yang ada; pengguna mengisi `IMAGE_GENERATION_BASE_URL` dan `IMAGE_GENERATION_SERVICE_TOKEN` sendiri, lalu restart dev. Nilai kredensial operator dan `temp/image-gen.txt` tidak dibaca. Semua generation tes memakai mock, tanpa GPU nyata. Red regression bahasa mereproduksi pilihan yang belum tersedia; outline direproduksi lewat audit browser sebelum CSS. Prototype mendapat regression setelah implementasi.

## Integrasi tema A — 8 Oktober 2026

Pengguna memilih A untuk header app. Ikon Ink berisi tinta menjadi tombol Light/Dark, dengan reveal organik 650 ms dan gerak tetes. Dropdown tema footer digantikan checkbox **Ikuti sistem**. Nama tombol bilingual menyebut tema tujuan; `aria-pressed` mengikuti mode dark dan guard menahan klik berulang.

Implementasi memakai snapshot View Transition browser serta commit React sinkron, tanpa clone/remount editor. `ink-theme.e2e.ts` memverifikasi scene dan aset utuh, undo tetap tersedia, AI pending dan prompt bertahan, satu request generation, override tersimpan setelah reload, serta kembali mengikuti perubahan OS. Tes juga membuktikan animasi polygon benar-benar berjalan pada desktop/mobile, klik cepat tidak berlipat, keyboard/fokus English, reduced motion, API tidak tersedia, dan transition skipped/interupsi melepas guard tanpa error browser.

| Gate terbaru | Hasil aktual |
| --- | --- |
| Typecheck client/server/tests | Exit 0 |
| Unit/HTTP | Exit 0, 41 tests/10 files |
| Build | Exit 0, log (`output/ink-theme-build.log`); warning chunk native besar tetap ada |
| E2E dev | Exit 0, 29 tests/1.0 menit, log (`output/ink-theme-dev.log`) |
| E2E compiled production | Exit 0, 29 tests/42.7 detik, log (`output/ink-theme-production.log`) |
| Scan sentinel build | 662 files, 0 matches |

Artifact aplikasi production: bloom desktop (`output/playwright/ink-header-1280-bloom.png`), bloom mobile (`output/playwright/ink-header-390-bloom.png`), mobile English/reduced motion (`output/playwright/ink-header-mobile.png`). Frame bloom diambil dengan animation dipause pada 100 ms, lalu dilanjutkan sampai cleanup; ini screenshot animasi aplikasi nyata.

Tiga regression header mula-mula gagal karena tombol belum tersedia, lalu lulus setelah integrasi. Pemeriksaan reduced motion dibatasi pada animasi Ink/View Transition karena editor memiliki animasi native lain. Chromium diuji; browser tanpa API memakai fallback instan, bukan klaim seluruh browser sudah diuji. Generation tetap memakai mock; kredensial operator, GPU nyata, Git/publikasi dan subagent tidak dipakai.

## Generation Image Generation nyata — 8 Oktober 2026

Pengguna mengizinkan generation GPU nyata hingga berhasil. Companion dan panggilan langsung awalnya ditolak HTTP401 (`Invalid service token`). Token `.env` Inkspire berbeda dari token runtime container backend Image Generation; nilainya disamakan melalui SSH read-only, tanpa dicetak atau mengubah server Image Generation. Companion dimulai kembali agar memuat konfigurasi baru.

Tes melalui tombol **Generate image** di app nyata menghasilkan HTTP200 dengan satu request,40steps/CFG1/resolusi1024, dalam **34,611detik**. Preview termuat1024×1024 dan **Unduh PNG** berhasil. PNG1.301.945bytes lolos validasi/decode penuh companion. Hasil PNG (`output/image-generation-live.png`), bukti UI (`output/playwright/image-generation-live-success.png`), metadata tersanitasi (`output/image-generation-live-check.json`).

Tidak ada perubahan source pada diagnosis ini, sehingga gate source sebelumnya tidak diulang. Verifikasi nyata ini mencakup T2I; I2I tetap memiliki bukti suite mock. Token hanya berada dalam konfigurasi backend lokal; tidak disalin ke artifact atau dokumen.

## Gate sebelum initial push — 8 Oktober 2026

Pengguna memilih Apache-2.0 dan meminta pembersihan artefak sebelum push. Pemeriksaan baru dijalankan pada source final dan metadata lisensi yang diperbarui.

| Gate | Hasil aktual |
| --- | --- |
| Typecheck client/server/tests | Exit 0 |
| Unit/HTTP | Exit 0, 41 tes/10 files |
| Build frontend/companion | Exit 0; warning ukuran chunk native tetap ada |
| E2E development | Exit 0, 29 tes/1,0 menit |
| E2E compiled production | Exit 0, 29 tes/41,4 detik |
| Scan credential pada build/fixture | 662 file build dan 82 fixture workspace; 0 matches |
| Scan staged files | 565 file; 0 token/URL operator dan 0 path yang harus dikecualikan |

Tes HTTP awal pada sandbox ditolak EPERM saat bind loopback; suite yang sama dijalankan kembali dengan izin loopback dan seluruh tes lulus. Whitespace source/dokumen first-party bersih; teks notice/aset upstream dipertahankan tanpa normalisasi. Semua artefak tes baru dibersihkan setelah pemeriksaan. Isi temp tetap utuh menurut inventaris path, ukuran, dan mtime. Suite otomatis memakai mock; tidak menjalankan generation GPU tambahan.

## Flowchart lokal — 8 Oktober 2026

Pemeriksaan ini dijalankan pada branch `feat/flowchart` setelah seluruh implementasi Flowchart tanpa AI selesai. Bagian sebelumnya tetap menjadi evidence historis sesi lama dan tidak dianggap hasil perubahan ini.

| Gate | Hasil aktual |
| --- | --- |
| `npm run typecheck` (client/server/tests) | Exit 0 |
| `npm test` | Exit 0 — 90 tes pada 14 files, durasi 1,07 detik |
| `npm run build` | Exit 0; frontend built in 1,50 detik, warning ukuran chunk native tetap ada |
| `npm run test:e2e` (development) | Exit 0 — 45 tes, 1,5 menit |
| `INKSPIRE_TEST_MODE=production npm run test:e2e` | Exit 0 — 44 lulus + 1 di-skip, 56,9 detik |

Angka pada tabel ini adalah hasil implementasi awal; hasil fresh setelah perbaikan review ada di bagian **Perbaikan review Flowchart** di bawah.

Tes unit: `tests/flowchart-model.test.ts` (8), `tests/flowchart-text.test.ts` (11), `tests/flowchart-mermaid.test.ts` (26 → 39 setelah review), `tests/flowchart-insert.test.ts` (4). E2E: `tests/flowchart.e2e.ts` (13, satu di antaranya ditulis ulang pada review) dan `tests/flowchart-security.e2e.ts` (3 → 4 setelah review).

Pada tahap ini hasil async yang masih pending saat dialog ditutup dan workspace diganti hanya dibuktikan di development. Penundaan dibentuk lewat `page.route` pada modul converter lazy, yang di production di-inline bundler sehingga tesnya di-skip; production saat itu hanya tertutup kasus invalidasi input dan penggantian workspace bernama sama memakai converter asli hasil build. Klaim itu kemudian dikoreksi — lihat bagian review di bawah.

### Cakupan penerimaan yang dibuktikan browser

Seluruhnya memakai converter/editor nyata pada harness mock `4183`/`4184`, tanpa `.env` operator dan tanpa GPU nyata.

- Preview tidak mengubah canvas: scene sebelum dan sesudah preview identik; dialog native `ttd` tidak pernah ter-mount (MutationObserver mencatat 0 mount pada kedua jalur entry).
- Insertion: elemen baru >5, bukan image, satu anchor `customData.inkspireFlowchart`, seluruh elemen memakai `groupIds` diagram, semua `startBinding`/`endBinding`/`containerId`/`boundElements` menunjuk ID yang ada, satu undo mengembalikan scene awal, redo menghasilkan ID yang sama, lalu draft/reload/import mempertahankan field persistent.
- Dua insertion terpisah: ID dan group berbeda, tidak ada elemen hilang, total elemen dua kali lipat.
- Edit native: menggeser satu node dengan keyboard mempertahankan konektor ke ID tersebut, teks bound ikut relatif, dan sumber pada metadata tetap snapshot.
- Aset lama: import fixture dua gambar, tambah flowchart, export/reload → dataURL file asli tidak berubah.
- Lifecycle: edit input membuang preview dan men-disable Tambahkan; Escape mengembalikan fokus ke pemicu More Tools dan input bertahan; workspace pengganti bernama sama memicu `STALE` dan menolak insertion; object URL preview (`image/png`) direvoke saat diganti, dibuang, dan unmount.
- Local-only: tidak ada request ke origin non-loopback dan tidak ada request `/api/*` selama seluruh alur Flowchart; 0 dialog JavaScript; console error 0.
- Batas: 51 node, label 121 karakter, input 8.001 karakter, cabang kurang, referensi tak dikenal, indentasi bertingkat, tab, dan label HTML menghasilkan error bernomor baris sebelum preview; 101 edge pada tab Mermaid ditolak batas.
- UI: keyboard tab ArrowLeft/ArrowRight/Home/End, shortcut workspace tetap ter-guard saat modal terbuka, mengetik `r` di textarea tidak mengaktifkan tool persegi, warning struktur nonblocking, salin kode dengan fallback, light/dark/mobile 390 px tanpa overflow horizontal, dan pergantian bahasa mempertahankan sumber/ID/canvas sementara grammar Indonesia tetap diterima.

Tiga klaim pada daftar di atas tidak didukung bukti yang cukup dan baru diperbaiki setelah review: preservation lintas restore diukur dengan toleransi geometri global 5 px tanpa merinci field mana yang boleh bergerak, tes "edit native" ternyata menggeser seluruh grup sehingga tidak membuktikan perubahan satu node, dan hasil converter yang masuk canvas belum tentu memenuhi invariant origin panah. Detail koreksinya ada di bagian **Perbaikan review Flowchart**.

### Review visual

Screenshot diperiksa manual, bukan hanya disimpan: `output/flowchart/flowchart-more-tools.png` (entri Flowchart tanpa badge AI; entri Mermaid native tetap terlihat sebagai jalur terpisah), `flowchart-light.png`, `flowchart-dark.png`, dan `flowchart-mobile.png`. Light menampilkan dialog dua kolom dengan preview dan kode kanonik; dark memakai adaptasi CSS pada preview light; mobile satu kolom tanpa overflow. Artefak berada di `output/` yang dikecualikan Git dan tidak di-commit.

### Deviasi dan batas yang dicatat

- Contoh plan mengimpor `ExcalidrawElementSkeleton` dari `@excalidraw/excalidraw/element/transform`; path tipe itu tidak ada pada 0.18.1 sehingga dipakai `@excalidraw/excalidraw/data/transform`.
- `convertGraph` tidak menerima parameter tema. Preview selalu PNG light dan tema ditangani CSS, sesuai aturan bahwa pergantian tema tidak mengulang parsing.
- Entri cabang di luar blok (`Ya -> ...` tanpa indentasi) ditolak sebagai `BRANCHES`, bukan dianggap proses bernama `Ya`, mengikuti aturan grammar pada spec.
- Wrapper 2.2.2 tidak mendeklarasikan `securityLevel`/`htmlLabels`; tidak ada field di luar tipe yang ditambahkan. Yang dikirim hanya `startOnLoad`, `maxEdges`, `maxTextSize`, `flowchart.curve`, dan `themeVariables.fontSize`. Pertahanan utama adalah boundary input kanonik, dan hasil adversarial dibuktikan lewat browser tests di atas.
- Perbandingan scene lintas restore pada tahap ini memakai pencocokan field persistent dengan toleransi geometri 5 px, karena Excalidraw mengukur ulang bound text setelah font siap. ID, tipe, teks, group, binding, dan metadata dibandingkan persis. Setelah review pendekatan ini digantikan oleh pengukuran per tahap dengan pengecualian yang dinyatakan eksplisit.
- Pemeriksaan struktur tidak membuktikan kebenaran logika engineering; nested indentation, jenis diagram lain, dan sinkronisasi sumber↔canvas tetap di luar scope.

## Perbaikan review Flowchart — 8 Oktober 2026

Review terhadap branch `feat/flowchart` menghasilkan REQUEST_CHANGES dengan dua bug (F1, F2) dan tiga permintaan regression (V1, V2, V3). Gate di bawah adalah hasil fresh pada HEAD setelah perbaikan, dijalankan ulang dari working tree bersih.

| Gate | Hasil aktual |
| --- | --- |
| `npm run typecheck` (client/server/tests) | Exit 0 |
| `npm test` | Exit 0 — 103 tes pada 14 files, durasi 966 ms |
| `npm run build` | Exit 0; frontend built in 1,48 detik; warning ukuran chunk native dan catatan dynamic-import inline tetap ada |
| `npm run test:e2e` (development) | Exit 0 — 46 tes, 1,5 menit |
| `INKSPIRE_TEST_MODE=production npm run test:e2e` | Exit 0 — 45 lulus + 1 di-skip, 57,0 detik |

Suite Flowchart sekarang: unit `model` 8, `text` 11, `mermaid` 39, `insert` 4; E2E `flowchart.e2e.ts` 13 dan `flowchart-security.e2e.ts` 4. Satu-satunya skip adalah tes yang membentuk penundaan **impor modul** converter, yang membutuhkan code-splitting dev; hasil async yang benar-benar pending kini dibuktikan pada kedua mode lewat penahan `canvas.toBlob`.

**F1 — arrow yang masuk ke canvas melanggar invariant `points[0] === [0, 0]`.** Converter Mermaid mengembalikan titik pertama pada offset kecil (terdokumentasi pada probe reviewer: `points: [[0, 0.5], [-0.5, 24.5], [-0.5, 45]]`), dan Excalidraw hanya menyentuh kembali field itu ketika user membuka editor garis, sehingga `new LinearElementEditor` mencatat `Linear element is not normalized`. Perbaikan: `normalizeLinearElements` pada `src/features/flowchart/convert.ts` menggeser origin ke `[0, 0]` sambil memindahkan `x`/`y` dan menghitung ulang `width`/`height` dari bbox titik; dipanggil baik pada jalur preview maupun pada payload insertion, dan `assertOutput(..., normalized)` kini menolak panah yang origin-nya bukan `[0, 0]` supaya kegagalan muncul sebelum scene disentuh, bukan sebagai console error di kemudian hari.

**F2 — token Mermaid dengan dua deklarasi pada satu baris diterima diam-diam.** `readToken` sebelumnya hanya menguji prefix/suffix wrapper, sehingga `A["One"] B["Two"]` terbaca sebagai satu node berlabel `One"] B["Two`. Perbaikan: satu regexp jangkar per bentuk (`([...])`, `[...]`, `{...}`, `(...)`) yang harus cocok dengan **seluruh** token, dan kutip hanya diterima bila membungkus seluruh isi. Token campuran seperti `A[One]]`, `A[One})`, `A{One?} extra` kini `MERMAID_SYNTAX` dengan nomor baris (divalidasi pada baris 3), sementara `A["a]b"]` dan `A["Yes -> No"]` tetap valid karena wrapper diperiksa lebih dulu, bukan karakter di dalamnya.

### Regression yang ditambahkan dan apa yang dibuktikannya

- **V1 — pembanding scene per tahap.** Setiap field persistent dibandingkan: `x`, `y`, `width`, `height`, setiap `points[i][j]`, style, `text`/`originalText`, `seed`, `groupIds`, `containerId`, `boundElements`, `startBinding`/`endBinding`, dan `customData`. Yang dikecualikan hanya `version`, `versionNonce`, `updated` (bookkeeping sejarah). Setiap tahap dibandingkan dengan snapshot pendahulunya sendiri, bukan dengan snapshot insertion, sehingga penurunan hasil tidak menular antar tahap.
- Tahap `settle` (dua snapshot berturut-turut tanpa interaksi), `mutation` (klik area kosong), `reload` (draft IndexedDB), `import` (file `.excalidraw`), `asset-preserve`, `asset-reload`, dan `language` lulus pada delta 0; toleransi 1e-9 hanya untuk noise bit terakhir IEEE-754. Satu-satunya pengecualian yang dinyatakan adalah `redo`: replay undo→redo lewat sejarah Excalidraw menghitung ulang ujung panah yang terikat node, dengan delta terukur arrow.width 3,01, arrow.points 2,50, arrow.x 0,97, arrow.height 1,42, arrow.y 0,50, text.x 1,1e-13, dan angka itu stabil diulang beberapa kali. Batasnya 4 px, hanya untuk geometry bertipe `arrow`, sehingga pergeseran bentuk atau posisi node tetap gagal.
- Setelah replay, keadaan canvas terbukti stabil lagi: tahap sesudahnya kembali delta 0, dan seluruh arrow tetap `points[0] === [0, 0]`.
- **V2 — edit native yang sebenarnya.** Menu konteks **Pisahkan pilihan** dipakai dan keberhasilannya dibuktikan: semua `groupIds` kosong pada scene tersimpan dan tidak satu field geometri pun berubah. Setelah itu satu node digeser dengan keyboard, dan himpunan elemen yang bergerak harus persis `{node, label bound, konektor yang terikat}` — semua elemen lain delta 0, node dan label bergerak 8 px seirama, binding konektor tetap menunjuk ID yang sama, dan `points` konektor benar-benar berubah. Sumber `customData.inkspireFlowchart` tetap snapshot.
- Jalur F1 dibuka lewat kontrol native **Edit arrow**, lalu satu vertex di-drag; tes menuntut titik itu benar-benar berpindah (>5 px) supaya interaksi tidak lolos tanpa membuktikannya, dan `console`/`pageerror` dijaring pada dua tahap. Tidak ada `Linear element is not normalized` pada tahap seleksi maupun setelah drag.
- **V3 — hasil async pada production.** `HTMLCanvasElement.prototype.toBlob` ditahan, preview dibiarkan menggantung (`expect.poll` memastikan ekspor memang tertunda), dialog ditutup, workspace diganti, dialog dibuka lagi, baru hasil dilepas. Tes lalu **menunggu controller benar-benar selesai** lewat tombol **Buat preview** yang kembali muncul dan enabled — sinyal yang hanya hadir setelah `generate()` melewati pengecekan `live()` dan `finally` mereset `busy`. Assertion negatif baru dijalankan sesudah itu: tidak ada preview yang muncul, **Tambahkan ke canvas** tetap disabled, dan canvas tetap kosong. Antrean hold yang kosong tidak dipakai sebagai sinyal, karena itu hanya berarti callback sudah dijadwalkan. Karena penahan berada di batas canvas dan bukan pada impor modul, tes ini berjalan sama di dev dan production.
- Unit: `tests/flowchart-mermaid.test.ts` menambah blok validasi token (7 bentuk campuran, termasuk verifikasi nomor baris) dan blok normalisasi elemen linear (pergeseran origin, perhitungan bbox, elemen yang sudah valid tidak disentuh, dan penolakan `assertOutput` untuk panah belum ternormalisasi).

### Batas yang diakui

- Pengecualian geometri `redo` adalah perilaku Excalidraw 0.18.1 pada jalur replay sejarah. Yang terukur: tiga siklus undo→redo pada scene yang sama, delta terbesar dari insertion `arrow.width` 3,002894287382631 px; siklus kedua dan ketiga tidak menambah delta di atas `1e-9` pada kasus itu, jadi tidak terlihat drift berakumulasi; keenam panah tetap `points[0] === [0, 0]` pada tiap replay dan geometri node tidak bergeser. Tahap mutation, reload, import, aset, dan bahasa tetap dibandingkan ketat. Batas ini menerima keterbatasan pada contoh dan versi saat ini: ini bukan bukti bahwa undo→redo identik dengan insertion, bukan jaminan untuk seluruh graph, dan bukan bukti bahwa penyesuaian tersebut mustahil diperbaiki di sisi aplikasi.
- Pada dua tes yang melakukan drag lalu download, satu log internal Chromium (`Blocked attempt to show a 'beforeunload' confirmation panel`) dikecualikan lewat pola eksplisit karena berasal dari browser saat download harness bertemu guard beforeunload aplikasi. `Linear element is not normalized` tidak termasuk yang dikecualikan dan tidak pernah muncul.
- `structuredClone` sebelum `convertToExcalidrawElements` dihapus karena 0.18.1 sudah melakukan `cloneJSON(elementsSkeleton)` di dalam fungsi tersebut, sehingga skeleton preview tidak pernah dimutasi dan salinan kita hanya biaya tambahan.

## Akses LAN HTTPS — 8 Oktober 2026

Implementasi pada branch `feat/network-access`. Hasil di bawah adalah gate otomatis yang benar-benar dijalankan pada sesi ini; sign-off perangkat nyata dicatat terpisah dan masih **pending**.

### Gate otomatis

| Gate | Hasil aktual |
| --- | --- |
| `rtk npm run typecheck` | Exit 0; client, server, dan tests |
| `rtk npm test` | Exit 0 — 118 tests pada 17 files, durasi 978 ms |
| `rtk npm run build` | Exit 0; frontend built in 1,53 detik; companion compiled |
| `rtk npm run test:e2e` (development) | Exit 0 — 46 tests, 1,6 menit |
| `rtk proxy env INKSPIRE_TEST_MODE=production npm run test:e2e` | Exit 0 — 45 lulus + 1 di-skip, 56,0 detik |
| `rtk git diff --check` | Exit 0; tanpa whitespace error |

Unit LAN tambahan: `tests/network-origin.test.ts` 4 tests, `tests/network-companion.test.ts` 4 tests, `tests/network-config.test.ts` 7 tests. Suite default tidak memerlukan executable Caddy.

### Gate Caddy nyata — belum dijalankan (8 Oktober 2026; catatan historis)

> Status ini adalah hasil sesi 8 Oktober dan tidak lagi menjadi status terkini. Gate Caddy nyata dijalankan pada 9 Oktober 2026 setelah perbaikan review; lihat bagian **Perbaikan review LAN HTTPS — 9 Oktober 2026** di bawah.

`rtk npm run test:lan` **tidak dapat dijalankan** pada mesin ini: executable `caddy` tidak ada di PATH (`which caddy` kosong). Gate gagal cepat dan eksplisit dengan pesan `Caddy executable required for test:lan` dan exit 1, sesuai kontrak plan; fixture dihapus bersih dan tidak ada listener tersisa. Script Inkspire tidak memasang binary global secara otomatis, sehingga instalasi Caddy adalah keputusan operator.

Karena binary belum ada, bukti berikut **belum** tersedia dan tidak boleh dianggap lulus: adaptasi/validasi config lewat Caddy, verifikasi rantai TLS dan hostname, penolakan CA salah dengan kode error TLS, asset frontend melalui TLS, dan shutdown child saat foreground. Harness `tests/network-caddy.ts` sudah ditulis lengkap dan typecheck lulus, tetapi belum dieksekusi sampai Caddy terpasang.

Versi Caddy yang dipakai gate: **belum tercatat** karena executable tidak tersedia.

### Negative control yang dijalankan

| Mutasi sementara | Hasil |
| --- | --- |
| `server/app.ts`: hapus preservasi origin HTTPS setelah `listen()` | `tests/network-companion.test.ts` gagal 2 tests (`preserve HTTPS origin…`, `two clients share one generation slot`) |
| `server/lan.ts`: `bind` diganti `0.0.0.0` | `tests/network-config.test.ts` gagal pada `explicit interface and no implicit localhost or wildcard fallback` |

Kedua mutasi hanya berlaku pada working diff, dijalankan pada working diff, lalu hunk dipulihkan tepat. Working tree kembali hijau setelah tiap mutasi dan tidak ada hasil mutasi yang di-commit.

### Bukti runtime lain

- Listener companion tetap `127.0.0.1` dengan origin HTTPS kanonis dipertahankan; origin default localhost memakai port ephemeral aktual dari `server.address()`.
- Guard: Host salah, Origin `http://` pada port sama, Origin IP berbeda, Origin `null`, dan kombinasi `X-Forwarded-Host`/`X-Forwarded-Proto`/`Forwarded` semuanya ditolak 403 tanpa menyentuh mock.
- Slot generation global per companion: request kedua 409 `REQUEST_ACTIVE` dan jumlah call mock tidak bertambah.
- Path privat `/.inkspire-lan/Caddyfile`, `/.inkspire-lan/data/pki/authorities/local/root.key`, dan `/.env` tetap 404.
- CLI: IP tidak terpasang keluar nonzero dengan `IP LAN tidak terpasang pada host.` dan tidak menulis folder `.inkspire-lan`; argument tak dikenal keluar nonzero; konfigurasi localhost keluar nonzero dengan `Konfigurasi LAN production diperlukan.`; tanpa Caddy di PATH, `lan:serve` keluar 1 dengan pesan ringkas; `--write-only` keluar 0 tanpa menjalankan Caddy. Folder `.inkspire-lan` ditulis mode `0700` dan Caddyfile mode `0600`.
- Child Caddy menerima environment whitelist: `IMAGE_GENERATION_BASE_URL`, `IMAGE_GENERATION_SERVICE_TOKEN`, dan secret lain tidak ikut; `XDG_DATA_HOME`/`XDG_CONFIG_HOME` diarahkan ke `.inkspire-lan`.
- `git check-ignore` mengonfirmasi `.inkspire-lan/Caddyfile` dan `.inkspire-lan/data/pki/authorities/local/root.key` tidak pernah masuk Git.

### Sign-off perangkat nyata — pending

Belum ada device/browsers yang menguji mode LAN. Skenario yang tersisa:

| Skenario manual | Expected |
| --- | --- |
| Buka URL LAN pada dua device setelah CA dipercaya | Tidak ada warning TLS; `window.isSecureContext === true` |
| `crypto.randomUUID()` dan `crypto.subtle.digest` pada origin LAN | Keduanya tersedia tanpa warning |
| Buat rectangle/teks, reload pada device A | Draft A restore; device B tetap punya draft sendiri |
| Export A → import B | Scene dan aset tetap editable; tidak ada auto-sync |
| Flowchart → preview → insertion → undo/redo | Bentuk dan konektor native normal |
| Upload PNG/JPEG lalu generate dengan mock | Referensi ter-hash, preview dan insertion benar |
| Dua browser generate saat mock di-hold | Request pertama tetap pending selama mock di-hold; request kedua menerima 409 `REQUEST_ACTIVE`; setelah release, request pertama menerima 200. Hanya satu call mock sebelum release |
| Bahasa dan ikon Ink | Pergantian bahasa/tema berfungsi; canvas tetap ada |
| Origin/IP salah dan URL sensitif | Ditolak; data privat tidak disajikan |
| Kembali ke localhost setelah stop | Runtime pulih; draft tiap origin tetap tersimpan |

Nilai IP interface, port companion, dan port proxy harus dipilih pengguna, begitu juga pemasangan trust certificate pada device. Harness `tests/start-lan-acceptance.ts` menyiapkan instance terisolasi dengan CA acceptance sendiri; CA acceptance berbeda dari CA production dan trust device tetap tindakan manual.

## Perbaikan review LAN HTTPS — 9 Oktober 2026

Review 8 Oktober menyatakan REQUEST CHANGES: gate Caddy nyata gagal karena HTTP Host non-canonical menerima respons kosong 200 dari Caddy (R1), dokumentasi mengklaim gate sudah terverifikasi (R2), dan WORKFLOW tidak memulai companion (R3). Catatan 8 Oktober di atas dipertahankan sebagai hasil historis; bagian ini mencatat state setelah perbaikan.

### Perilaku yang ditambahkan

`renderCaddyfile` menulis site fallback `https://:<port>` dengan `bind` IP LAN yang sama dan `respond 403`, di bawah site kanonis yang tetap `reverse_proxy`. Hasil `caddy adapt` untuk config operator: satu server `srv0` dengan `listen: ["<ip>:<port>"]`, route pertama matcher `host: [<ip>]` menuju `reverse_proxy`, route kedua tanpa matcher menuju `static_response` 403. Tidak ada wildcard bind, port tambahan, atau fallback HTTP.

### Root cause kegagalan gate, dan bukti pemisahan lapisan

- Tanpa fallback, Caddy menjawab Host non-kanonis dengan 200 kosong. Ini kegagalan proxy (bukan bypass generation): request tidak pernah mencapai Image Generation.
- Setelah fallback ditambahkan, harness sempat gagal dengan `write EPROTO ... tlsv1 alert internal error`. Probe terisolasi membuktikan penyebabnya ada di klien Node: `https.request` menurunkan SNI dari header Host ketika `servername` tidak di-pin (`sni="evil.example"` pada koneksi ke IP literal), sehingga handshake gagal karena Caddy tidak punya certificate untuk nama itu — bukan uji routing proxy. Koneksi dengan SNI kosong dan Host asing menerima 403, dan client independen `curl -H 'Host: evil.example'` juga menerima 403 (exit 0) dengan verifikasi CA dan hostname.
- Harness kini mem-pin SNI kosong (perilaku browser pada IP literal) dan menambahkan assertion terpisah: SNI asing harus gagal pada handshake (`rejects`, tanpa respons HTTP sama sekali). `rejectUnauthorized` tetap `true`, `checkServerIdentity` tetap memeriksa cert `127.0.0.1`, dan tidak ada assertion yang menerima 200 bebas.

### Gate Caddy nyata — lulus pada loopback (9 Oktober 2026)

| Gate | Hasil |
| --- | --- |
| `rtk proxy env PATH="<caddy-dir>:$PATH" npm run test:lan` | Exit 0 — `PASS: Caddy config, verified TLS, origin guards, private paths and mock generation`, 0,66 detik |
| Run berurutan pada harness akhir | Exit 0 semua (2x langsung, setelah perbaikan race CA dan guard child digabung); total 7 run exit 0 sepanjang putaran termasuk via `npm run test:lan` |
| Assert satu listener (`caddy adapt` config operator + fixture) | Lulus — `["<ip>:<port>"]` tunggal untuk site kanonis dan fallback |
| Assert 403 eksplisit untuk `Origin` asing, `Host` asing, `Origin` `http://` pada port HTTPS, dan `GET /` dengan `Host` asing | Lulus; frontend document tidak pernah disajikan ke Host asing |
| Assert CA tak-tepercaya dan SNI asing | Lulus — `UNABLE_TO_GET_ISSUER_CERT_LOCALLY` dan kegagalan handshake |
| Assert path privat 404, asset statis 200 melalui TLS, satu call mock generation | Lulus |
| Tanpa Caddy pada PATH (`rtk npm run test:lan`) | Exit 1 dengan `Caddy executable required for test:lan`; fixture dibersihkan |

Versi dan integritas runtime: Node `v24.17.0` (`<home>/.nvm/versions/node/v24.17.0/bin/node`), Caddy `v2.11.7 h1:yj0Y4fYZGPkSvibBJ1sTWE33xC0fxztVyXEW5iIdUT4=`. Binary sementara dipakai dari direktori kerja review (`/private/tmp/inkspire-caddy-tool/caddy`, SHA-256 `0d746e47f39d9706883b3633bf419feb25973e6caaa8eabbf5b44421d59e3973`); archive `caddy_2.11.7_mac_arm64.tar.gz` SHA-256 `cda3030e5d5b13eb9f0b6fb541037f633bddd958c070c5f561d7a5cccb581665` dan hasil ekstraksi byte-identik dengan binary yang dijalankan. Tidak ada instalasi global, tidak ada perubahan trust store OS, tidak ada firewall, tidak ada `.env` pengguna yang dibaca.

Harness juga memperbaiki dua kerentanan flake: pembacaan CA sekarang menunggu file muncul (sebelumnya bisa `ENOENT` karena Caddy membuat CA secara asinkron), dan guard `spawnError`/exit code digabung ke satu fungsi agar poll loop tidak balapan dengan state child.

### Negative control — 9 Oktober (working diff, dipulihkan byte-exact)

| Mutasi sementara | Hasil |
| --- | --- |
| Hapus blok fallback `https://:<port>` dari `server/lan.ts` | `test:lan` exit 1 — `invalid Host must be rejected explicitly, received 200`, tepat pada temuan review |
| `bind` fallback diganti `0.0.0.0` | `test:lan` exit 1 — `canonical site and fallback must share one LAN listener`, actual `["0.0.0.0:<port>", "<ip>:<port>"]` |
| Hapus blok fallback, jalankan unit | `tests/network-config.test.ts` gagal 1 test pada assertion `https://:8443 {` |

Setiap mutasi langsung dipulihkan; SHA-256 `server/lan.ts` dan `tests/network-caddy.ts` diverifikasi identik sebelum dan sesudah (RESTORE_EXACT), dan tidak ada hasil mutasi yang di-commit.

### Bukti runtime CLI foreground/shutdown — 9 Oktober

Sebelumnya klaim shutdown hanya bersandar pada cleanup child di harness TLS. Empat run CLI aktual kini tercatat, semuanya proses milik tes, environment eksplisit tanpa `.env` (kompanion dijalankan langsung dari `dist-server`), Image Generation diarahkan ke loopback tertutup atau mock repo:

| Run | Susunan | Hasil |
| --- | --- | --- |
| 1 | `lan:serve` tanpa companion, listener LAN `192.168.2.39:18443` | `GET /` → 502 dengan `server: Caddy`; membuktikan companion harus berjalan lebih dulu (R3). SIGINT → CLI exit 0 dalam 0,5 s; 0 proses Caddy tersisa; 0 listener |
| 2 | companion (terminal 1, cwd repo agar `dist` terbaca) + `lan:serve` (terminal 2, cwd fixture terisolasi) | `GET /` → 200 document; `Host: evil.example` → 403 `server: Caddy`; path privat → 404; font → 200; SIGINT kedua proses → exit 0, listener lepas |
| 3 | sama, endpoint API | `POST /api/ai/generate` Origin asing → 403 `LOCAL_ONLY`; Host asing → 403 kosong dari Caddy; `Origin http://` → 403 `LOCAL_ONLY`; token tidak muncul di log (0 occ) |
| 4 | companion + mock Image Generation repo (loopback) | `POST /api/ai/generate` origin kanonis → 200 dengan `b64_json`, satu call ke mock dengan `Authorization` Bearer, 0 kebocoran token ke client |

Seluruh run memakai port tinggi tidak baku (18443–18445) dan hanya mengirim sinyal ke PID yang dimulai run tersebut; setelah tiap run `lsof` dan `pgrep` menunjukkan 0 listener dan 0 proses Caddy. Listener LAN dibuka selama beberapa detik sesuai desain `lan:serve` yang diuji, tanpa trust OS dan tanpa Image Generation nyata. Run 2 juga mengoreksi asumsi test awal: companion melayani `dist` relatif terhadap direktori kerja, sehingga `npm start` memang harus dari root repo seperti ditulis di WORKFLOW.

### Suite regresi pada state ini

`rtk npm run typecheck` exit 0; `rtk npm test` exit 0 — 119 tests, 17 files (~1,0 detik); `rtk npm run build` exit 0; `rtk npm run test:lan` exit 0 (Caddy pada PATH); `rtk npm run test:e2e` exit 0 — 46 tests, 1,6 menit; `rtk proxy env INKSPIRE_TEST_MODE=production npm run test:e2e` exit 0 — 45 lulus + 1 di-skip, 57,1 detik. Kedua suite browser dijalankan ulang pada HEAD commit perubahan ini, setelah source tidak berubah sejak run sebelumnya; `rtk git diff --check` exit 0. Unit LAN kini 8 tests di `tests/network-config.test.ts`; positive CLI test memakai klasifikasi RFC 1918 (`10/8`, `172.16/12`, `192.168/16`) dan `test.skipIf` agar tidak tercatat lulus tanpa assertion ketika tidak ada interface privat.

### Masih pending

- Sign-off perangkat nyata: belum ada device/browser yang mempercayai CA dan menguji skenario manual di tabel sebelumnya. Status ini tidak berubah pada putaran ini.
- `npm run test:lan` dan `lan:serve` tetap memerlukan executable Caddy pada PATH milik operator; suite default sengaja tidak bergantung padanya.


## Packaging Docker LAN — 9 Oktober 2026

Implementasi berada pada branch `feat/docker-deployment`. Target runtime adalah native Linux/rootful Docker Engine, berbeda dari device verifikasi macOS arm64. Source backend existing tidak diubah selain entry CLI healthcheck; deployment server belum dilakukan.

| Pemeriksaan baru | Hasil aktual |
| --- | --- |
| Baseline `npm test` | 119 lulus, 17 files (0,974 detik) |
| Red healthcheck | Lima assertion gagal karena entry belum tersedia; satu invalid-mode test sudah lulus; tidak dicatat sebagai suite berhasil |
| Green healthcheck | Enam lulus (3,62 detik), termasuk timeout HTTP stalled |
| `npm run typecheck` | Client/server/tests exit 0; tests diulang setelah runtime probe harness ditambahkan, exit 0 |
| `npm test` final | 125 lulus, 18 files (3,94 detik) |
| `npm run build` | Exit 0, frontend dan compiled companion/healthcheck dihasilkan |
| Compose fixture | v2.40.3-desktop.1, `config --quiet` exit 0; resolved JSON diperiksa dalam memori, tidak dicetak |
| Compose boundary | Ketiga service host network, UID 1000/read-only/init/cap drop; hanya app menerima token sentinel; origin kosong ditolak; proxy menunggu config/app readiness |
| `npm run test:lan` | Exit 0, Caddy 2.11.7, verified TLS/hostname, guards, assets/private paths dan mock generation |
| Production `test:e2e` | 45 lulus + satu skip existing, 57,7 detik; mock terisolasi |
| `npm run test:docker` pada macOS | Exit 1 yang diharapkan: native Linux diperlukan, sebelum Docker/listener/fixture; bukan bukti Linux gate berhasil |
| Dokumen dan Git ignore | Links/fences/headings valid, runtime .env.docker dan export root certificate ignored; plan tetap ignored |

Compose validation memakai env fixture dengan sentinel saja dan override `INKSPIRE_ENV_FILE`; tidak membaca `.env`/`.env.docker` operator. Fixture syntax dibersihkan setelah selesai. Tidak ada generation GPU nyata, trust-store installation, server mutation, push/merge, atau startup Docker daemon dalam sesi ini. Build hanya memiliki warning chunk native besar dan ineffective dynamic import existing; browser harness memiliki warning NO_COLOR/FORCE_COLOR existing.

### Checkpoint yang masih pending

Build image Linux dan probe Node 24/non-root/Sharp/compiled paths belum dijalankan. `npm run test:docker` telah dibuat untuk menguji actual host interface, volume UID bootstrap, HTTPS/CA, mock T2I/I2I, satu slot, token isolation, stop dan CA retention, tetapi belum mendapat runtime Linux yang diotorisasi. Test container tidak dapat diganti oleh syntax Compose atau gate Caddy loopback macOS. Deployment server dan sign-off browser/device nyata juga pending; Image Generation nyata memerlukan instruksi terpisah.

Operasi dan rollback: [deployment Docker](docker-deployment.md). Native execution report: `temp/prompt/inkspire-docker-deployment-execution-report.md` (ignored). Historical spec/plan tetap dipertahankan; checkpoint ini mencatat progres tanpa mengubah catatan perencanaan.


## Docker quickstart — 9 Oktober 2026

README sekarang memuat langkah langsung melalui `scripts/docker.sh`: init private, edit `.env.docker`, up; status/down/export-ca dan help tersedia. Helper Bash tidak mengubah arsitektur Compose, API, persistence atau token ownership.

| Pemeriksaan | Hasil aktual |
| --- | --- |
| Red regression helper | 15 gagal karena script belum tersedia |
| Green regression helper | 15 lulus (3,66 detik) setelah normalize realpath fixture macOS |
| `bash -n scripts/docker.sh` | Exit 0 |
| `./scripts/docker.sh help` | Exit 0, tanpa init file atau Docker calls |
| `npm run typecheck` | Client/server/tests exit 0 |
| `npm test` | 140 lulus, 19 files, 3,91 detik |

Fixtures menjalankan Bash dengan Docker/uname palsu pada PATH terisolasi dan temp directory berspasi. Tes membuktikan private mode 0600 dan existing config retained, extra-arg/OS/context/rootless/Desktop rejection, config error tidak membocorkan sentinel, env tidak dieksekusi sebagai shell, root checkout dan project konsisten, ambient Inkspire overrides diabaikan, build/recreate/status sequence, stop tanpa --volumes dan export hanya root.crt. Path macOS /var vs /private/var dinormalisasi pada fixture agar assertion menggunakan physical path yang sama dengan script.

Tidak ada Docker daemon startup, container/listener LAN, env operator, generation GPU nyata, deployment, trust installation, push atau merge pada tugas ini. Regression aplikasi/browser sebelumnya tidak diulang karena helper tidak mengubah source aplikasi/build; hasil lama tetap historis. Gate image/container Linux dan server/device acceptance belum dijalankan.


## Docker universal dan hostname `.local` — 20 Desember 2026

Branch `feat/docker-universal`. Implementasi dan spesifikasi ada pada `docs/superpowers/specs/2026-12-20-universal-docker-lan-hostname-design.md` (plan tetap ignored). Perubahan: origin `.local` canonical, `INKSPIRE_BIND_HOST=0.0.0.0` hanya untuk production HTTPS container, Caddy container mode tanpa `bind` host, Compose bridge network dengan hanya `proxy` yang mem-publish HTTPS, helper Bash/PowerShell dengan origin hostname `.local` otomatis dari host, serta pembaruan kontrak/dokumentasi.

Verifikasi dijalankan pada Windows 10.0.26300 dengan Node `v26.15.0` (di luar requirement `node >=24 <25` proyek; hasil ini bukan pengganti gate Node 24 pada macOS/Linux), Windows PowerShell 5.1/PowerShell 7, Git Bash, dan Docker CLI/Compose yang dapat memvalidasi config. Daemon Docker Desktop tidak aktif; Caddy tidak terpasang. Tidak ada generation Image Generation nyata, perubahan trust store, firewall, atau startup Docker daemon.

| Pemeriksaan | Hasil aktual |
| --- | --- |
| `rtk npm run typecheck` | Client/server/tests exit 0 |
| `rtk npm test` | Exit 0 — 20 files, 149 tests lulus (~5,6 detik), termasuk origin `.local`, bind host, renderer/CLI container mode, helper Bash, dan helper PowerShell |
| `rtk npm run build` | Exit 0; warning chunk besar/ineffective dynamic import existing. Build Windows menulis ulang notice platform-specific di `public/notices`; working tree `public/` dipulihkan ke HEAD setelah run (tidak ada artefak platform ikut perubahan) |
| `bash -n scripts/docker.sh`; `bash scripts/docker.sh help` | Exit 0; script dinormalisasi LF dan `.gitattributes` menetapkan `*.sh text eol=lf` |
| `tests/docker-script.test.ts` | Lulus dalam suite penuh; fixture fake Docker membuktikan init origin `.local` otomatis (termasuk deteksi `scutil` macOS), origin kosong untuk label invalid, existing config retained, macOS/Docker Desktop/rootless/remote context diterima di mode universal, daemon failure sanitized, config failure tidak membocorkan sentinel, env tidak dieksekusi, urutan build/recreate, stop retained, status, export hanya `root.crt` |
| `tests/docker-script-powershell.test.ts` | 4 lulus memakai Windows PowerShell (`powershell`) hasil deteksi; help, init origin `.local`, argumen invalid, dan urutan Compose |
| Parser PowerShell | `docker.ps1` lolos parser AST; `powershell.exe -ExecutionPolicy Bypass -File scripts/docker.ps1 help` exit 0 |
| `docker compose config --quiet` | Exit 0 memakai env fixture sentinel dan `INKSPIRE_ENV_FILE` fixture (tidak membaca `.env.docker` operator) |
| Resolved Compose (diparse di memori) | Tiga service bridge; hanya `proxy` mem-publish `8443->8443`; `app` tanpa published ports; `lan-config`/`proxy` tanpa `IMAGE_GENERATION_*`; semua non-root/read-only; tidak ada `network_mode: host` |
| Spec dan Git ignore | Spec baru ditambahkan; plan berada di direktori ignored; `.env.docker`, `dist`, `dist-server`, dan `node_modules` tetap ignored |

### Masih pending

- `npm run test:docker` belum dijalankan karena daemon Docker tidak aktif; gate bridge TLS/CA/mock/stop/CA retention pada container nyata tetap pending.
- `npm run test:lan` belum dijalankan karena executable Caddy tidak tersedia pada host verifikasi; Caddyfile container mode hanya diverifikasi lewat renderer/CLI unit tests dan tidak dijalankan dengan Caddy nyata.
- Resolusi mDNS lintas device, trust root CA manual, firewall TCP/UDP 5353, serta acceptance browser LAN nyata belum diuji. Origin `<label>.local` bergantung pada responder mDNS OS; fallback origin IPv4 privat tetap tersedia.
- E2E browser tidak diulang pada putaran ini; source frontend tidak diubah, sedangkan perubahan backend dicakup unit/HTTP suite.

## Verifikasi Docker Desktop nyata — 20 Desember 2026

Host: Windows 10.0.26300, Docker Desktop `28.4.0` (Linux engine, context `desktop-linux`), Docker Compose `v2.39.4-desktop.1`, Windows PowerShell 5.1, Node `v26.15.0` (di luar requirement proyek `>=24 <25`). Spec: `docs/superpowers/specs/2026-12-20-universal-docker-lan-hostname-design.md`.

### Startup dan bug runtime yang ditemukan

1. `.\scripts\docker.ps1 init` membuat `.env.docker` private (ignored) dengan origin otomatis `https://workstation.local:8443` dari `%COMPUTERNAME%`.
2. `up` pertama: `app` healthy dan `lan-config` exit 0, tetapi `proxy` restart dengan `[FATAL tini (7)] exec caddy failed: Operation not permitted`. Penyebab: binary resmi `/usr/bin/caddy` memiliki file capability `cap_net_bind_service=ep`; `cap_drop: ALL` membuat exec gagal `EPERM` (dibuktikan dengan `docker run` variasi). Perbaikan: `cap_add: [NET_BIND_SERVICE]` khusus `proxy`; `cap_drop: ALL` dan `no-new-privileges` tetap aktif.
3. `up` ulang: `app` healthy, `lan-config` exit 0, `proxy` Up dan mem-publish `0.0.0.0:8443->8443/tcp, [::]:8443->8443/tcp`; `docker inspect` ports `app` = `{}` (tidak dipublikasikan). Caddy log menunjukkan sertifikat `workstation.local` diperoleh dari issuer `local`.
4. `export-ca` menghasilkan `inkspire-lan-root.crt` (ignored), subject `CN=Caddy Local Authority - 2026 ECC Root`. Di container, berkas PKI `600` milik UID 1000.
5. Verifikasi HTTPS dengan CA (via Node `https`, `rejectUnauthorized: true`): `https://workstation.local:8443/` HTTP 200 (SAN `DNS:workstation.local`, issuer Caddy Local Authority - ECC Intermediate, title `Inkspire — Canvas lokal`); aset JS HTTP 200; akses lewat LAN IP `192.168.1.20` (SNI `workstation.local`) dan loopback juga HTTP 200; tanpa CA gagal `UNABLE_TO_GET_ISSUER_CERT_LOCALLY` seperti diharapkan.

### Gate `test:docker` dan bug tambahan

- Run pertama menghasilkan TLS alert internal (`EPROTO`) untuk origin IP literal: Caddy dengan dua site block (`origin` + fallback `https://:port`) membutuhkan `default_sni` untuk client tanpa SNI. Perbaikan: `default_sni ${host}` di global options Caddyfile; unit test renderer diperbarui.
- Run kedua mencapai companion tetapi POST mock generation mengembalikan `502`: container `app` tidak dapat menjangkau mock di `127.0.0.1` host. Perbaikan: `extra_hosts: ["host.docker.internal:host-gateway"]` pada `app`, mock harness bind `0.0.0.0`, dan `IMAGE_GENERATION_BASE_URL` fixture memakai `host.docker.internal`.
- Run ketiga dengan `INKSPIRE_DOCKER_TEST_IP=192.168.1.20 INKSPIRE_DOCKER_TEST_IMAGE=inkspire:docker-local npm run test:docker` lulus (18,5 detik): `PASS: Docker bridge TLS, guards, mock T2I/I2I, slot, retained CA and stop`.
- Setelah perbaikan: `npm run typecheck` exit 0; `npm run build` exit 0; `npm test` 20 files/149 tests lulus (5,8 detik). Build Windows kembali menulis `public/notices` platform-specific; direktori dipulihkan ke HEAD setelah verifikasi.
- `up` ulang untuk menerapkan `extra_hosts`: tiga service berjalan seperti di atas; `https://workstation.local:8443/` dan via `192.168.1.20` tetap HTTP 200 dengan CA.
- Headless Chromium (Playwright, `ignoreHTTPSErrors`) membuka `https://workstation.local:8443/`: HTTP 200, title `Inkspire — Canvas lokal`, `isSecureContext=true`, 2 canvas, tanpa error console. Trust CA browser normal tetap manual; ini hanya membuktikan UI termuat.

### Keterbatasan

- Trust CA ke Windows/browser belum dipasang (tindakan manual operator); browser GUI normal dengan CA tepercaya dan reload draft belum diverifikasi pada origin ini (headless Chromium di atas memakai `ignoreHTTPSErrors`).
- mDNS lintas device dan firewall Windows belum diverifikasi. `workstation.local` me-resolve IPv6 link-local, `172.24.16.1` (WSL), dan `192.168.1.20` (Wi-Fi); jika device LAN gagal resolve/connect, gunakan origin IPv4 privat eksplisit.
- `npm run test:lan` (Caddy host mode), E2E browser, Image Generation nyata, dan gate host Linux native belum dijalankan.

## Verifikasi port 8445 dan trust browser — 20 Desember 2026

- `certutil -user -addstore Root` yang dijalankan operator terverifikasi lewat `CurrentUser\Root`: sertifikat `CN=Caddy Local Authority - 2026 ECC Root` cocok dengan `inkspire-lan-root.crt`.
- Chrome `159.0.8154.108` dan Brave `159.1.101.66` (executable terpasang, Playwright tanpa `ignoreHTTPSErrors`) membuka `https://workstation.local:8445/`: HTTP 200, title `Inkspire — Canvas lokal`, `isSecureContext=true`, 2 elemen canvas, tanpa error console. Keduanya memakai Windows Current User Root store, jadi sertifikat Caddy sudah dipercaya browser tersebut.
- Port HTTPS default deployment LAN/Docker diubah dari `8443` menjadi `8445` pada `compose.yaml`, `deploy/docker.env.example`, `server/lan-cli.ts`, `scripts/docker.sh`, `scripts/docker.ps1`, dokumentasi aktif, dan test helper. `.env.docker` lokal diperbarui ke `INKSPIRE_HTTPS_PORT=8445` dan `INKSPIRE_PUBLIC_ORIGIN=https://workstation.local:8445`.
- `.\scripts\docker.ps1 up` recreate: `app` healthy, `lan-config` exit 0, `proxy` Up dengan publish `0.0.0.0:8445->8445/tcp, [::]:8445->8445/tcp`; Caddyfile berisi `https://workstation.local:8445` dan `default_sni workstation.local`. Verifikasi Node HTTPS dengan CA: HTTP 200 via hostname dan LAN IP `192.168.1.20`; port lama `8443` menolak koneksi (`ECONNREFUSED`); listener hanya `8445`.
- `npm run typecheck`, `npm run build`, dan `npm test` (20 files, 149 tests) lulus setelah perubahan port.
- Origin berubah berarti storage browser baru: draft yang tersimpan di origin lama `https://workstation.local:8443` tidak muncul otomatis di origin `8445` (perlu export/import `.excalidraw` bila ada). Tidak ada rule firewall eksplisit untuk port 8443/8445 di host; akses dari perangkat LAN fisik lain tetap perlu diverifikasi.

### Keterbatasan setelah port 8445

- Kredensial Image Generation belum tersedia di mesin/repo: `IMAGE_GENERATION_BASE_URL` dan `IMAGE_GENERATION_SERVICE_TOKEN` di `.env.docker` masih kosong, jadi panel AI belum dapat generation nyata. Canvas, Flowchart lokal, dan workspace tetap berjalan.
- Firewall Windows (shell bukan admin), resolusi mDNS dari device LAN lain, dan `npm run test:lan`/E2E/Linux native gate belum diverifikasi.

## Rename Image Generation dan mode Inkspire mandiri — 20 Desember 2026

- Nama layanan internal dihapus dari kode, konfigurasi, test, dan dokumentasi tracked; diganti istilah generik **Image Generation**. Variabel `IMAGE_GENERATION_BASE_URL` dan `IMAGE_GENERATION_SERVICE_TOKEN` menggantikan nama lama; modul menjadi `server/image-generation.ts`, helper mock `tests/mock-image-generation.ts`, test `tests/image-generation.test.ts`, dan kontrak `docs/image-generation-contract.md`. Detail infrastruktur internal layanan eksternal dihapus dari kontrak/arsitektur/workflow.
- Konfigurasi kosong tetap sah: `readConfig`/`startApp` berjalan tanpa kredensial Image Generation, dan request generation mengembalikan `SERVICE_UNCONFIGURED` dengan pesan bahwa canvas dan file tetap dapat dipakai. `.env.docker` lokal tetap kosong untuk kedua variabel baru.
- Verifikasi setelah rename: `npm run typecheck` exit 0; `npm run build` exit 0; `npm test` 20 files/149 tests lulus. `.\scripts\docker.ps1 up` recreate sukses (`app` healthy, `lan-config` exit 0, `proxy` publish `8445`).
- Chrome dan Brave (executable terpasang, tanpa bypass sertifikat) membuka `https://workstation.local:8445/`: canvas termuat, panel AI dibuka, lalu klik **Generate image** dengan kredensial kosong menampilkan pesan `Konfigurasi Image Generation belum tersedia di backend. Canvas dan file tetap dapat dipakai.`; `isSecureContext=true`, 2 canvas, tanpa error console.
- `npm run test:docker` lulus kembali dengan env fixture `IMAGE_GENERATION_*` dan mock Image Generation: `PASS: Docker bridge TLS, guards, mock T2I/I2I, slot, retained CA and stop`.
- Tidak ada layanan Image Generation nyata yang dikonfigurasi/diuji pada putaran ini; kredensial layanan tetap diisi operator lewat `.env` atau `.env.docker` di luar Git.

## Kesiapan repository publik — 20 Desember 2026

- Audit lisensi: [LICENSE](LICENSE) tetap Apache-2.0 lengkap dan metadata `package.json` konsisten; tautan notice di [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) yang diperiksa (`Excalidraw.txt`, folder Mermaid, lisensi Tabler, OFL Space Grotesk/IBM Plex Mono) tersedia. Tidak ada perubahan lisensi atau dependency pada putaran ini.
- Dokumen kolaborasi dan keamanan ditambahkan: `SECURITY.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, template issue/PR, dan `.github/dependabot.yml`. Workflow CI tidak disertakan sesuai keputusan pemilik; gate dijalankan lokal. YAML empat file GitHub tervalidasi dengan PyYAML; tautan Markdown lokal tervalidasi nol tautan hilang.
- Detail host pribadi (hostname `.local`, IP LAN, path home) pada evidence verifikasi disanitasi ke placeholder generik.
- Perbaikan test cross-platform: test E2E yang memakai `Meta+` diganti `ControlOrMeta+`. Sebelum perbaikan, suite E2E Windows gagal 4 test karena shortcut macOS tidak memicu undo/select-all; setelah perbaikan, 21 E2E pada empat file terkait lulus (`PASS (21) FAIL (0)`, 96,5 detik).
- Verifikasi akhir setelah edit: `npm run typecheck` exit 0; `npm test` 20 files/149 tests lulus; `npm run build` exit 0 (artefak `public` platform-specific dikembalikan ke HEAD).
- Workflow GitHub sederhana ditambahkan: `verify` (build, test, smoke E2E) dan `release` (parsing `x.y.z` dari `CHANGELOG.md` → tag/GitHub Release), dengan pull request author/owner dilewati. Versi package/CHANGELOG dinaikkan ke `0.2.0` untuk rilis pertama workflow.
