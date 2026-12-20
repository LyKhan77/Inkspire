# Universal Docker LAN dan Hostname Otomatis

Tanggal: 2026-12-20. Branch: `feat/docker-universal`.

## Tujuan

Deployment Docker Inkspire berjalan sama di Linux, macOS, dan Windows (Docker Engine, Docker Desktop, maupun rootless) tanpa host networking. Browser LAN membuka aplikasi memakai hostname `.local` otomatis, tetap satu origin HTTPS, token Image Generation tetap hanya di service `app`.

## Keputusan arsitektur

```text
Browser LAN --HTTPS <hostname>.local:<port>--> proxy (published port)
                                                └─ HTTP app:<INKSPIRE_PORT> --> app (internal network)
```

- Semua service memakai bridge network Compose default. Hanya `proxy` yang mem-publish port HTTPS; `app` tidak pernah di-publish.
- `app` bind `0.0.0.0` di dalam container melalui `INKSPIRE_BIND_HOST=0.0.0.0`; nilai ini hanya sah untuk production dengan `INKSPIRE_PUBLIC_ORIGIN` HTTPS. Default host tetap `127.0.0.1`.
- `lan-config` berjalan sekali dengan `--write-only --container`: validasi interface host dilewati, Caddyfile tanpa `bind`, upstream `app:<INKSPIRE_PORT>`. Mode host (`npm run lan:config`/`lan:serve`) tetap IPv4 eksplisit dengan bind interface.
- `INKSPIRE_HTTPS_PORT` (default `8445`) harus sama dengan port di `INKSPIRE_PUBLIC_ORIGIN`; Compose mem-publish port tersebut. `lan-config` gagal dengan pesan aman bila tidak cocok.

## Origin dan hostname otomatis

- `INKSPIRE_PUBLIC_ORIGIN` menerima canonical origin HTTPS dengan port eksplisit `1024..65535`:
  - IPv4 privat RFC 1918 (perilaku existing), atau
  - hostname lowercase `.local` dengan label DNS valid (mis. `https://nama-host.local:8445`).
- Hostname, uppercase, trailing dot, domain publik, IPv6, path, credential, query, dan fragment ditolak dengan pesan tetap.
- Quickstart (`scripts/docker.sh` dan `scripts/docker.ps1`) mendeteksi label host lokal OS (`hostname -s`/`scutil`/`%COMPUTERNAME`), menormalkan ke lowercase, lalu `init` menulis `INKSPIRE_PUBLIC_ORIGIN=https://<label>.local:<INKSPIRE_HTTPS_PORT>`. User tetap dapat mengisi origin eksplisit (IP LAN atau hostname lain) di `.env.docker`.
- Resolusi `<label>.local` memakai mDNS milik OS (Windows 10 1703+/macOS; Linux membutuhkan Avahi/systemd-resolved mDNS). Ini lokal LAN tanpa internet; trust root CA Caddy tetap manual di setiap device. Jika hostname tidak resolve, operator dapat memakai origin IPv4 eksplisit.

## Helper lintas OS

- `scripts/docker.sh`: Bash untuk Linux/macOS; tidak lagi menolak macOS/Docker Desktop/rootless/remote context. Perintah: `init`, `up`, `status`, `down`, `export-ca`, `help`.
- `scripts/docker.ps1`: padanan PowerShell untuk Windows dengan perilaku dan urutan Compose yang sama.
- `up` membangun image (`build lan-config`), recreate semua service (`up -d --force-recreate`), menampilkan status. `down` tanpa `--volumes`; `export-ca` hanya root certificate publik.

## Keamanan dan batasan

- Host/Origin guard companion tidak berubah; forwarded header tidak menyelamatkan Host/Origin salah.
- Caddy tetap `tls internal`, admin/persist/redirect mati, environment child tanpa kredensial, storage PKI di volume retained.
- mDNS dan firewall port HTTPS adalah perilaku OS/jaringan; aplikasi tidak memasang trust store, membuka firewall, atau mengubah konfigurasi OS.

## Verifikasi

- Unit/HTTP: parser origin hostname/IP, bind-host guard, renderer container/host, `lan-cli --container` dan validasi port, healthcheck tetap loopback.
- Helper: regression fixture `docker.sh` (lintas platform, tidak ada penolakan OS/Desktop) dan `docker.ps1` (jika PowerShell tersedia).
- Build/typecheck dan seluruh unit/HTTP test; smoke Linux/Docker dan gate Caddy nyata tetap opt-in dan dicatat terpisah di `docs/verification.md`.
