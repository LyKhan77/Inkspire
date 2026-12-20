# Security Policy

## Versi yang didukung

Inkspire saat ini berada pada seri `0.1.x` dan hanya branch `main` yang menerima perbaikan keamanan. Versi yang lebih lama tidak dijamin menerima patch.

## Melaporkan kerentanan

Jangan membuka issue publik untuk kerentanan keamanan.

Gunakan [GitHub Security Advisories](https://github.com/LyKhan77/Inkspire/security/advisories/new) untuk laporan privat. Sertakan:

- dampak dan jalur serangan yang mungkin;
- langkah reproduksi atau bukti minimum, tanpa token nyata, data pribadi, atau isi workspace pribadi;
- versi/komit, OS, dan mode deployment (local, LAN host, atau Docker).

Jika private vulnerability reporting sedang tidak tersedia, hubungi maintainer melalui profil GitHub repository dan minta kanal privat sebelum mengirim detail sensitif. Jangan menempelkan kredensial atau evidence mentah di issue publik.

## Model keamanan

Inkspire dirancang untuk penggunaan pribadi atau tim kecil pada mesin/jaringan yang dipercaya:

- Companion default hanya bind ke `127.0.0.1`; jangan membuka port companion langsung ke jaringan publik.
- Akses LAN hanya melalui proxy HTTPS dengan canonical origin dan CA internal yang dipasang manual pada perangkat. Jangan menganggap sertifikat internal sebagai trust otomatis.
- Token layanan Image Generation hanya dibaca companion dari `.env` atau environment container. Jangan pernah memberi prefix `VITE_`, mengirim token ke browser, atau menyimpannya di workspace.
- `.env`, `.env.docker`, CA private key, data PKI, dan artefak tes lokal tidak boleh di-commit. Hanya `.env.example`/template tanpa nilai operator yang disertakan.
- Request generation dibatasi satu request aktif dan tidak memiliki retry otomatis. Batas ini adalah bagian dari desain; jangan menambah endpoint admin, job queue, atau bypass tanpa review keamanan.
- Jangan mengekspos Inkspire langsung ke internet publik. Jika membutuhkan akses jarak jauh, gunakan VPN atau tunnel yang dikelola operator.

## Ruang lingkup

Laporan yang relevan mencakup validasi input backend, kebocoran token/URL downstream, origin/Host guard, sanitasi error, path traversal, serta penanganan file/gambar. Masalah pada layanan Image Generation pihak ketiga atau dependency upstream sebaiknya dilaporkan juga ke maintainer masing-masing.

Kami berusaha mengonfirmasi laporan dalam beberapa hari kerja, tetapi proyek ini dikelola secara sukarela dan tidak menawarkan SLA atau bug bounty.
