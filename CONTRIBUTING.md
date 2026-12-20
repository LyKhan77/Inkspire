# Contributing

Terima kasih atas minat untuk berkontribusi pada Inkspire. Panduan ini menjelaskan alur kerja minimum; detail arsitektur ada di [ARCHITECTURE.md](ARCHITECTURE.md) dan alur operasional di [WORKFLOW.md](WORKFLOW.md).

## Prasyarat

- Node.js **24.x** dan npm.
- Docker Engine, Docker Desktop, atau rootless (opsional, untuk deployment/gate Docker).
- Chromium Playwright untuk E2E (`npx playwright install chromium`).

## Setup

```sh
npm ci
npm run dev
```

Buka `http://127.0.0.1:4173`. Jangan gunakan server Vite terpisah untuk workspace normal; companion menyajikan frontend, draft, dan API pada origin yang sama.

Untuk hasil production:

```sh
npm run build
npm start
```

## Pemeriksaan sebelum PR

```sh
npm run typecheck
npm run build
npm test
npx playwright install chromium
npm run test:e2e
```

`npm test` menjalankan beberapa pemeriksaan terhadap `dist-server`, jadi build harus ada sebelum test pada checkout baru.

Untuk perubahan deployment, jalankan juga gate yang relevan:

```sh
# Docker bridge/TLS/mock/stop; butuh IP LAN dan image eksplisit
INKSPIRE_DOCKER_TEST_IP=192.168.1.20 INKSPIRE_DOCKER_TEST_IMAGE=inkspire:docker-local npm run test:docker

# Caddy host mode; butuh executable caddy di PATH
npm run test:lan
```

Harness tes memakai port `4183`/`4184`, mock Image Generation, dan environment fixture; jangan mengarahkannya ke layanan produksi atau GPU nyata. Detail gate ada di [WORKFLOW.md](WORKFLOW.md) dan [docs/verification.md](docs/verification.md).

## Konvensi perubahan

- Ikuti struktur fitur yang ada: `src/features/editor`, `src/features/workspace`, `src/features/ai`, `src/features/flowchart`, dan `server`.
- Gunakan TypeScript strict dan ESM. Validasi input di boundary backend; jangan meneruskan raw error, stack, token, atau URL operator ke frontend/log.
- Pertahankan transaksi IndexedDB atomik, penulisan serial, guard revision/epoch, satu request generation aktif, dan perilaku tanpa retry otomatis.
- Jangan menambahkan kredensial, URL operator privat, data mesin pribadi, atau artefak tes ke repository. `.env`, `.env.docker`, sertifikat, dan `output/` sudah diabaikan Git.
- Perubahan perilaku perlu test yang bermakna untuk data loss, keamanan, race, atau lifecycle. Perubahan dokumentasi cukup diverifikasi tautan dan kesesuaiannya dengan implementasi.
- Perbarui dokumentasi inti (README, ARCHITECTURE, WORKFLOW, CHANGELOG) bila fitur atau workflow berubah. Untuk perubahan yang belum dirilis, tambahkan bagian **Unreleased** di atas heading versi CHANGELOG; saat rilis, pindahkan ke heading `## x.y.z — tanggal` dan samakan versi `package.json`/`package-lock.json`. Plan baru tidak di-commit; spesifikasi disimpan di `docs/superpowers/specs/`.
- Commit dan PR harus terfokus. Jangan menambahkan trailer atribusi AI/assistant atas nama siapa pun; kontribusi dicatat atas nama kontributor.
- Pull request ditujukan untuk kontributor non-author; author/maintainer repository push langsung ke `main`. Workflow GitHub menjalankan build, tests, smoke E2E untuk PR non-author, lalu membuat tag/GitHub Release dari heading versi `x.y.z` di `CHANGELOG.md` saat push `main`.

## Lisensi kontribusi

Dengan mengirim kontribusi melalui pull request atau issue, kamu setuju kontribusi diproses di bawah [Apache License 2.0](LICENSE), sesuai Section 5 lisensi tersebut. Jangan menambahkan dependency atau aset yang lisensinya tidak kompatibel dengan distribusi Apache-2.0 tanpa memperbarui [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) dan menyertakan teks lisensinya.

## Keamanan

Jangan melaporkan kerentanan melalui issue publik. Ikuti [SECURITY.md](SECURITY.md).

## Perilaku komunitas

Semua partisipan diharapkan mengikuti [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
