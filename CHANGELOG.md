# Changelog

Perubahan penting Inkspire dicatat di sini. Versi package saat ini `0.2.0`; versi release dibaca dari heading `## x.y.z` di dokumen ini dan dipakai workflow GitHub untuk membuat tag/release. Tanggal mencatat pekerjaan yang dilakukan.

## 0.2.0 — 2026-12-20

### Added

- Workflow GitHub sederhana `.github/workflows/ci.yml`: job `verify` menjalankan build, unit/HTTP tests, dan smoke test E2E (`npm run test:smoke`) pada push `main` dan pull request non-author; job `release` membaca versi `x.y.z` dari heading `CHANGELOG.md`, memverifikasi kecocokan `package.json`, lalu membuat tag dan GitHub Release `vX.Y.Z` bila belum ada. Pull request dari author/owner repository dilewati; author push langsung ke `main`.
- Kesiapan repository publik: Dependabot untuk npm/Actions, `SECURITY.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, template issue/PR, README dengan badge/fitur/tabel dokumentasi, serta sanitasi detail host pribadi dari evidence verifikasi. Lisensi Apache-2.0 dan third-party notices dipertahankan.
- Quickstart Docker universal untuk semua OS: helper Bash `scripts/docker.sh` (Linux/macOS) dan PowerShell `scripts/docker.ps1` (Windows) menyediakan init private/idempotent, preflight Docker/Compose/daemon, build/recreate, status, stop retained volume, dan export root CA publik. Env file tidak dieksekusi sebagai shell; command memakai root checkout dan project konsisten. Trust device tetap manual.

- Packaging Docker LAN universal: image Node 24 Linux multi-stage, build context allowlist, runtime non-root, dan Compose bridge network `lan-config`/`app`/`proxy` tanpa host networking. Hanya `proxy` yang mem-publish port HTTPS; `app` bind `0.0.0.0` di jaringan internal pada production HTTPS (`INKSPIRE_BIND_HOST=0.0.0.0`, ditolak di luar itu), companion host tetap default loopback. Token Image Generation hanya pada environment runtime `app`, dan PKI berada pada volume retained. Quickstart `init` mendeteksi host lokal dan mengisi origin hostname `.local` otomatis (`https://<label>.local:<INKSPIRE_HTTPS_PORT>`), dengan `INKSPIRE_HTTPS_PORT` default `8445` dan validasi kecocokan port origin.

- Perbaikan runtime Docker hasil verifikasi nyata: `proxy` mengembalikan `NET_BIND_SERVICE` di atas `cap_drop: ALL` agar binary Caddy resmi (file capability `cap_net_bind_service=ep`) dapat dieksekusi; Caddyfile memakai `default_sni` untuk origin IP literal tanpa SNI; service `app` memetakan `host.docker.internal:host-gateway` untuk Image Generation di host; harness `test:docker` memakai mock yang reachable dari bridge container.
- CLI healthcheck companion dengan Host kanonis, timeout terbatas dan error generik tanpa endpoint/generation baru; enam regression mencakup readiness, Host, mode, config dan stalled request.
- Harness opt-in `npm run test:docker` untuk TLS, guard, mock T2I/I2I, satu slot, isolasi token, stop dan CA retention pada container Linux dengan bridge network. Gate lulus pada Docker Desktop Windows 20 Des 2026; host Linux native serta deployment/acceptance perangkat tetap pending. Operasi dan rollback: [panduan Docker](docs/docker-deployment.md).

- **Akses LAN HTTPS opsional** pada mode production: `INKSPIRE_PUBLIC_ORIGIN` menerima satu canonical origin HTTPS dengan IPv4 privat RFC 1918 atau hostname lowercase `.local` (label DNS valid) dan port eksplisit `1024..65535`; bentuk noncanonical, hostname lain, IPv6, alamat publik, HTTP, credential, query/fragment, dan path ditolak. Origin tersebut dipakai sebagai canonical origin tunggal companion; companion host tetap bind loopback dan digabung dengan `--dev` gagal saat startup. Mode container Docker memakai origin hostname `.local` dengan Caddy tanpa `bind` host; mode host `lan:config`/`lan:serve` tetap membutuhkan IPv4 privat eksplisit.
- CLI proxy opsional `npm run lan:config` dan `npm run lan:serve` menuliskan Caddyfile dari konfigurasi backend yang sama lalu menjalankan `caddy run` di foreground dengan bind IP interface eksplisit, CA internal, admin/persist/redirect otomatis mati, dan environment child tanpa kredensial Image Generation. Config dan PKI lokal tinggal pada `.inkspire-lan/` yang dikecualikan dari Git.
- Panduan operator [docs/network-access.md](docs/network-access.md) untuk setup, trust sertifikat manual, storage draft per origin, slot generation bersama, troubleshooting, dan rollback.
- Gate `npm run test:lan` untuk Caddy HTTPS terisolasi pada loopback memakai mock Image Generation, dan harness sign-off `tests/start-lan-acceptance.ts` dengan CA acceptance terpisah. Suite default tidak bergantung pada executable Caddy.
- **Flowchart lokal tanpa AI** di More Tools: langkah/kondisi terstruktur atau subset Mermaid → `FlowGraph` bounded → Mermaid kanonik → converter lokal → preview → elemen native editable. Mendukung keyword Indonesia/English, cabang dua spasi, merge label identik, `@label` untuk referensi maju/loop, arah TD/LR, batas 8.000 karakter / 200 baris / 50 node / 100 konektor / label 120 karakter / 350 elemen, error bernomor baris, dan warning struktur nonblocking. Bekerja tanpa `.env` atau Image Generation.
- Insertion aditif memakai API native editor: ID dan binding baru, satu group per diagram, posisi pusat viewport, satu langkah undo, tanpa reset scene/history atau mengubah diagram dan aset lama. Sumber disimpan sebagai snapshot `customData.inkspireFlowchart` pada satu anchor dan ikut draft/file `.excalidraw`.
- Dialog modal dengan tab Teks/Mermaid, arah, contoh, preview, daftar warning, salin kode dengan fallback seleksi manual, keyboard tab/fokus/Escape, light/dark, Indonesia/English, dan layout satu kolom di mobile.
- Adapter editor mengalihkan kedua jalur native (`ttd/text-to-diagram` dan `ttd/mermaid`) ke validator yang sama, sehingga entri Mermaid bawaan tidak lagi menjadi jalur bypass. Badge AI tetap pada item Flowchart disembunyikan lewat selector CSS yang diskop pada marker entry tersebut; tidak ada patch vendor atau manipulasi DOM.
- `useWorkspace` mengekspos `workspaceId` reaktif sebagai mirror observable identitas, sehingga penggantian file bernama sama tetap menginvalidasi preview.
- Spec MVP Flowchart pada `docs/superpowers/specs/2026-10-08-flowchart-design.md`.
- Header README dengan banner SVG editorial, wordmark Space Grotesk berbentuk path, serta ikon Ink animasi mandiri. Loop tetes/ripple memiliki jeda; elemen picture memilih banner statis untuk reduced motion. Warna mengikuti light/dark browser tanpa font atau resource eksternal.
- Pilihan Indonesia/English di footer, tersimpan lokal. Shell, label editor, dialog, status, dan pesan error berganti tanpa mereset canvas, aset, nama workspace, prompt, atau undo.
- Outline persisten pada pilihan properti teks/guratan aktif, termasuk font, ukuran, perataan, warna, dan stroke; mendukung light/dark.
- Tema **tinta mengembang** dari ikon Ink kiri header: View Transition organik 650 ms dan animasi tetes, keyboard, guard klik cepat, serta cleanup interupsi. Reduced motion dan browser tanpa API memakai pergantian langsung.
- Kontrol **Ikuti sistem** di footer untuk memulihkan tema OS setelah pilihan manual.
- Preview alternatif animasi SVG/CSS di `/previews/ink-theme.html`.
- [Architecture](ARCHITECTURE.md) dan [Workflow](WORKFLOW.md): struktur sistem, ownership state, persistence, lifecycle AI, setup, pengujian, troubleshooting, dan persiapan repository.
- [AGENTS.md](AGENTS.md): konteks proyek, commands, conventions, workflow, current state, dan aturan kontribusi owner, dokumentasi, branch, serta plan yang tidak di-commit.

### Changed

- Variabel, modul, kontrak, dan teks UI layanan AI digeneralisasi dari nama layanan internal menjadi **Image Generation**: `IMAGE_GENERATION_BASE_URL`, `IMAGE_GENERATION_SERVICE_TOKEN`, `server/image-generation.ts`, `tests/mock-image-generation.ts`, dan `docs/image-generation-contract.md`. Operator dapat memasukkan kredensial layanan Image Generation miliknya sendiri; tanpa kredensial, Inkspire tetap berjalan penuh sebagai canvas lokal dan panel AI melaporkan layanan belum dikonfigurasi.
- Port HTTPS default deployment LAN/Docker diganti dari `8443` menjadi `8445` untuk menghindari port publik yang terlalu umum; nilai tetap dapat dioverride lewat `INKSPIRE_HTTPS_PORT` dan origin harus memakai port yang sama. Origin baru membuat storage browser terpisah dari origin lama.
- `@excalidraw/mermaid-to-excalidraw` 2.2.2 dan `mermaid` 11.17.2 dinyatakan sebagai dependency langsung dengan pin persis seperti versi transitif yang sudah terpasang; Excalidraw tetap 0.18.1 dan tidak ada dependency lain yang naik versi.
- Kontrol tema footer sebelumnya diganti dengan interaksi ikon Ink dan pilihan mengikuti sistem.
- Petunjuk konfigurasi Image Generation menjelaskan pemuatan `.env` saat startup, token service, restart companion, dan perbedaan draft/preview/file lokal.
- Dokumentasi verifikasi mencatat cakupan mock dan T2I Image Generation nyata secara terpisah.
- Remote repository GitHub dicatat pada panduan proyek; direktori plan lama dan `docs/superpowers/plans/` dikecualikan dalam `.gitignore`.
- Lisensi source Inkspire ditetapkan menjadi Apache-2.0 sesuai pilihan pengguna, dengan teks LICENSE resmi dan metadata package yang konsisten.
- Artefak tes/preview sementara, log, screenshot, dan unduhan uji dibersihkan; isi `temp/` dipertahankan. Dokumentasi verifikasi mempertahankan hasil historis tanpa tautan ke artefak yang telah dihapus.

### Fixed

- E2E Playwright kini memakai modifier `ControlOrMeta` untuk shortcut undo/redo/select-all/backspace/command-palette, sehingga suite tidak lagi bergantung pada `Meta` macOS dan dapat berjalan di CI Linux serta Windows.
- Flowchart: arrow yang dihasilkan converter Mermaid bisa masuk canvas dengan `points[0]` bukan `[0, 0]`, sehingga Excalidraw mencatat `Linear element is not normalized` saat konektor dibuka di editor garis. Hasil conversion dinormalisasi (origin digeser, `x`/`y` dan `width`/`height` dihitung ulang) sebelum preview maupun insertion, dan boundary output kini menolak panah yang belum ternormalisasi alih-alih mengirimnya ke scene.
- Flowchart: token Mermaid dengan dua deklarasi bentuk pada satu baris (`A["One"] B["Two"]`) diterima diam-diam sebagai satu node berlabel cacat. Wrapper bentuk sekarang harus cocok dengan seluruh token, kutip hanya boleh membungkus seluruh isi, dan token campuran ditolak `MERMAID_SYNTAX` dengan nomor baris; label berkurung siku di dalam kutip tetap diterima.
- Hover swatch mempertahankan warna elemen; outline mengikuti filter warna native pada dark mode.
- Konfigurasi lingkungan lokal yang menyebabkan `SERVICE_UNCONFIGURED` diperbaiki dengan reload companion setelah perubahan `.env`.
- Ketidaksesuaian token lokal dengan token runtime Image Generation yang menyebabkan HTTP401 diperbaiki dengan menyamakan konfigurasi backend dan restart companion. Ini perbaikan konfigurasi operator, bukan perubahan autentikasi source.

### Verified — 2026-10-08

- Setelah integrasi tema/bahasa: typecheck dan build lulus; 41 tes unit/HTTP serta 29 E2E pada masing-masing mode dev dan compiled production lulus.
- Satu T2I nyata dari UI berhasil HTTP200, 40 steps/CFG1/resolusi1024, dalam 34,611 detik. Preview dan unduhan PNG1024×1024 berhasil; hasil lolos validasi decode penuh. I2I tetap memiliki verifikasi mock.
- Evidence lengkap serta keterbatasan pemeriksaan tersedia di [verifikasi](docs/verification.md). Gate sebelum initial push dijalankan kembali: typecheck/build, 41 tes unit/HTTP, 29 E2E dev dan 29 E2E compiled production lulus.

### Verified — 2026-10-08 (Flowchart lokal)

- Gate fresh pada branch `feat/flowchart`: typecheck exit 0; 90 tes unit/HTTP pada 14 files (1,07 detik); build exit 0; 45 E2E development lulus (1,5 menit); 44 E2E compiled production lulus dengan 1 skip khusus dev (56,9 detik).
- Bukti browser mencakup preview tanpa mutasi canvas, insertion bergrup dengan binding tertutup dan satu undo, dua insertion tanpa collision, edit native yang mempertahankan konektor, aset gambar lama utuh, guard workspace bernama sama dan hasil async basi, revoke object URL, serta nol request non-loopback dan nol `/api/*` pada alur Flowchart.
- Review visual screenshot light, dark, mobile 390 px, dan dropdown More Tools dilakukan manual; entri Flowchart tidak menampilkan badge AI. Detail pada [verifikasi](docs/verification.md).

### Verified — 2026-10-08 (Perbaikan review Flowchart)

- Gate fresh setelah perbaikan F1/F2 pada HEAD branch `feat/flowchart`: typecheck exit 0; 103 tes unit/HTTP pada 14 files (966 ms); build exit 0 (1,48 detik); 46 E2E development lulus (1,5 menit); 45 E2E compiled production lulus dengan 1 skip yang hanya membentuk penundaan impor modul dev (57,0 detik).
- Hasil async yang masih pending kini dibuktikan pada **kedua mode** dengan menahan callback `canvas.toBlob` lalu melepasnya setelah closing dan penggantian workspace; klaim coverage pada dokumentasi dikoreksi mengikuti itu.
- Preservasi geometri diukur per tahap: mutation, reload draft, dan import file `.excalidraw` dituntut delta 0 pada seluruh field persistent; hanya replay undo→redo yang diberi batas 4 px khusus geometry panah, dengan angka terukur dicatat. Drag vertex lewat **Edit arrow** dan penolakan token Mermaid cacat kini punya regression sendiri.

### Fixed — 2026-10-08 (Review Flowchart putaran 2)

- Regression hasil async basi kini menunggu controller selesai sebelum assertion negatif: `tests/flowchart-security.e2e.ts` menunggu tombol **Buat preview** kembali enabled setelah ekspor kanvas dilepas. Sebelumnya kedua assertion sudah benar selama `busy` masih aktif, sehingga tes bisa selesai sebelum hasil converter diterima.
- Sinyal antrean hold yang kosong tidak dipakai sebagai pengganti; itu hanya membuktikan callback sudah dijadwalkan, bukan controller selesai. Tidak ada perubahan source aplikasi pada putaran ini.
- Batas toleransi `redo` pada dokumentasi ditulis ulang sebagai fakta terukur (delta `arrow.width` 3,002894287382631 px pada siklus pertama, tanpa delta tambahan di atas `1e-9` pada siklus kedua dan ketiga, Keenam panah tetap `points[0] === [0, 0]`), bukan klaim bahwa penyesuaian mustahil dihilangkan dari sisi aplikasi.

### Fixed — 2026-10-09 (Review LAN HTTPS)

- Caddyfile hasil `renderCaddyfile` menambah site HTTPS fallback pada IP dan port yang sama dengan `respond 403`. Sebelumnya, request berauthentik dengan HTTP Host non-canonical tidak cocok dengan site kanonis dan menerima respons kosong 200 dari Caddy; kini host asing ditolak eksplisit oleh proxy tanpa mencapai companion. Site kanonis dan fallback tetap berbagi satu listener — tidak ada wildcard bind, port baru, atau fallback HTTP.
- Gate `npm run test:lan` memakai fixture IP literal `127.0.0.1` (bentuk yang dipakai device LAN) dan menegaskan satu listener dari `caddy adapt`, penolakan 403 untuk Origin/Host invalid termasuk rute frontend, penolakan handshake untuk SNI asing, penolakan CA tak-tepercaya, path privat, asset statis, dan satu call generation mock. Harness mem-pin SNI kosong karena Node menurunkan SNI dari header Host; tanpa pin, kasus Host berubah menjadi kegagalan nama sertifikat dan tidak menguji routing proxy.

### Verified — 2026-10-09 (Packaging Docker LAN)

- Typecheck client/server/tests dan build lulus; 125 unit/HTTP tests pada 18 files lulus, termasuk enam regression healthcheck dengan red/green terverifikasi.
- Compose v2.40.3 menerima fixture `config --quiet`; hasil resolved config diperiksa untuk runtime non-root/read-only, host networking, isolasi token, startup dependencies dan origin wajib. Tidak memakai env operator atau daemon startup.
- Gate Caddy 2.11.7 pada loopback dengan TLS/hostname terverifikasi dan mock generation lulus; production E2E 45 lulus, satu skip existing (57,7 detik).
- `test:docker` menolak macOS sebelum Docker/listener/fixture. Build image, Linux container gate, Image Generation nyata dan server/device acceptance belum dijalankan; tidak ada deployment/push atau service background baru.

### Verified — 2026-10-09 (Docker quickstart)

- Syntax Bash dan direct help invocation lulus; 15 regression helper memakai Docker/uname fixture tanpa daemon, listener, env operator atau GPU. Init/arg guards, native-host preflight, private/env isolation, safe config failure, build/recreate, status, stop retained volume dan certificate-only export terverifikasi.
- Typecheck client/server/tests lulus; seluruh unit/HTTP 140 tests pada 19 files lulus (3,91 detik). Gate container Linux/server/device tetap pending; tidak ada deployment/push atau local service startup.

### Verified — 2026-12-20 (Docker universal di Docker Desktop Windows)

- Docker Desktop 28.4.0 (Linux engine)/Compose 2.39.4 pada Windows: `docker.ps1 init` membuat `.env.docker` private dengan origin `https://workstation.local:8443`; `up` menjalankan `app` healthy, `lan-config` exit 0, dan `proxy` listening `0.0.0.0:8443`/`[::]:8443` hanya pada proxy; `app` tidak memiliki port published.
- Verifikasi pertama mengungkap `proxy` restart `exec caddy failed: Operation not permitted`: binary Caddy resmi memiliki file capability `cap_net_bind_service=ep`, sehingga `cap_drop: ALL` membuat exec gagal. Diperbaiki dengan `cap_add: [NET_BIND_SERVICE]` pada `proxy`; `cap_drop: ALL` dan `no-new-privileges` tetap aktif.
- Export CA (`inkspire-lan-root.crt`) dan verifikasi TLS dengan CA: `https://workstation.local:8443/` HTTP 200 (SAN `DNS:workstation.local`, title `Inkspire — Canvas lokal`), aset JS HTTP 200 via hostname, LAN IP `192.168.1.20`, dan loopback; tanpa CA gagal `UNABLE_TO_GET_ISSUER_CERT_LOCALLY` seperti diharapkan.
- Gate `test:docker` di Windows menemukan dua bug tambahan yang lalu diperbaiki: (1) origin IP literal tanpa SNI gagal handshake TLS (`EPROTO`) karena dua site block berbagi port; `default_sni <host origin>` ditambahkan ke Caddyfile; (2) mock di `127.0.0.1` host tidak reachable dari bridge container (`502`); `app` mendapat `host.docker.internal:host-gateway` dan harness memakai mock bind `0.0.0.0` dengan URL container `host.docker.internal`.
- Setelah perbaikan, `npm run test:docker` dengan `INKSPIRE_DOCKER_TEST_IP=192.168.1.20` dan `INKSPIRE_DOCKER_TEST_IMAGE=inkspire:docker-local` lulus: `PASS: Docker bridge TLS, guards, mock T2I/I2I, slot, retained CA and stop`.
- `npm run typecheck`, `npm run build`, dan `npm test` (20 files, 149 tests) lulus setelah perbaikan; `git restore`/clean mengembalikan artefak `public/notices` platform-specific hasil build Windows agar tidak ikut perubahan.

### Keterbatasan verifikasi Docker Desktop

- CA belum dipasang ke trust store OS/browser (tindakan manual operator); browser GUI dan secure context belum diverifikasi.
- Resolusi mDNS lintas device, firewall Windows, dan akses dari perangkat LAN fisik lain belum diverifikasi; origin `workstation.local` me-resolve IPv6 link-local, `172.24.16.1` (WSL), dan `192.168.1.20` (Wi-Fi), sehingga fallback IPv4 privat tetap disarankan bila device gagal resolve.
- `npm run test:lan` (Caddy host mode), E2E browser, Image Generation nyata, dan gate host Linux native tetap belum dijalankan. Node host verifikasi `v26.15.0` di luar requirement proyek (`>=24 <25`).

### Verified — 2026-12-20 (Port 8445 dan trust Chrome/Brave)

- Sertifikat root Caddy terpasang di `CurrentUser\Root` (SHA-1 `5675F04A00874EF086D77CFF3967584DBAAFB33E`) cocok dengan CA publik yang diexport.
- Chrome `159.0.8154.108` dan Brave `159.1.101.66` membuka `https://workstation.local:8445/` tanpa bypass sertifikat: HTTP 200, title `Inkspire — Canvas lokal`, `isSecureContext=true`, 2 canvas, tanpa error console.
- Default port HTTPS diubah ke `8445`; stack recreate dan publish hanya `8445`; verifikasi CA via hostname dan LAN IP HTTP 200; port lama `8443` menutup koneksi; typecheck/build/149 unit/HTTP tests lulus.
- Origin baru membuat draft lama di `8443` terpisah; kredensial layanan Image Generation belum tersedia sehingga AI nyata belum diverifikasi.

### Verified — 2026-12-20 (Image Generation generik dan mode mandiri)

- Rename tuntas ke `IMAGE_GENERATION_BASE_URL`/`IMAGE_GENERATION_SERVICE_TOKEN`; tidak ada nama layanan internal tersisa pada file tracked.
- Typecheck, build, 149 unit/HTTP tests, dan `test:docker` lulus; Chrome/Brave memuat canvas dan menampilkan pesan belum dikonfigurasi saat Generate tanpa kredensial.

## 0.1.0 — 2026-10-07

### Added

- Canvas native Excalidraw dengan shell tinta/neobrutalism, tema sistem/manual, font lokal, dan panel AI collapsible.
- Draft IndexedDB atomik dan autosave serial; restore mendahului perubahan editor. Kegagalan read/write mempertahankan record terakhir dan menyediakan pemulihan eksplisit.
- File `.excalidraw` editable beraset, konfirmasi new/import/shortcut/drop, serta export PNG/SVG penuh atau seleksi.
- Companion loopback satu origin, validasi akses/body/field/gambar, sanitasi error, dan guard satu request aktif termasuk saat browser disconnect.
- Integrasi Image Generation T2I/I2I: preprocessing referensi, preview sebelum insertion, rasio PNG, undo/redo, guard identitas workspace, dan unduh PNG. Verifikasi implementasi awal menggunakan mock.
- Font UI/editor lokal, worker font native terpisah, dan notice dependency/font.
- Harness unit/HTTP dan E2E dev/compiled production dengan mock terisolasi dari environment operator serta GPU nyata.

### Fixed

- Worker font native tidak mengimpor entry UI yang membutuhkan `document`, sehingga export teks offline dapat memakai aset lokal.
- Kontras tool aktif dan posisi tombol tutup drawer saat scroll diperbaiki setelah pemeriksaan visual.

### Verified

- Gate awal: typecheck/build lulus, 41 tes unit/HTTP, 20 E2E dev, dan 20 E2E compiled production lulus.
- Audit dependency instalasi pada saat pemeriksaan mencatat 0 temuan; credential sentinel tidak ditemukan dalam build atau workspace fixture.
- Tidak ada generation GPU nyata pada tahap implementasi awal. Status verifikasi terbaru dicatat pada bagian versi terbaru dan [verifikasi](docs/verification.md).
