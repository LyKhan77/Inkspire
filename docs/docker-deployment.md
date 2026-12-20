# Deployment Docker pada LAN

Mode Docker Inkspire berjalan pada Linux, macOS, dan Windows dengan Docker Engine, Docker Desktop, atau rootless, selama daemon dapat menjalankan Linux container dan Docker Compose v2 tersedia. Compose memakai bridge network: hanya service `proxy` yang mem-publish port HTTPS ke host; companion tidak pernah dipublikasikan langsung. Konfirmasi port HTTPS yang kosong, konektivitas mDNS/hostname atau IP LAN, serta endpoint Image Generation yang dapat dijangkau container jika generation gambar ingin diaktifkan. Tanpa kredensial Image Generation, Inkspire tetap berjalan sebagai canvas lokal.

Status saat ini: packaging, helper lintas OS, unit test, dan gate `test:docker` pada Docker Desktop Windows sudah lulus. Gate host Linux native, deployment server, serta acceptance browser/perangkat LAN nyata masih pending. Verifikasi aktual dicatat di [verification.md](verification.md).

## Quickstart dengan script

Linux dan macOS memakai [scripts/docker.sh](../scripts/docker.sh) (Bash); Windows memakai [scripts/docker.ps1](../scripts/docker.ps1) (PowerShell). Kedua script memakai Compose yang sama, dapat dipanggil dari direktori mana pun, dan tidak memerlukan npm/Node pada host production.

Linux/macOS:

```sh
./scripts/docker.sh init
$EDITOR .env.docker
./scripts/docker.sh up
```

Windows PowerShell:

```powershell
.\scripts\docker.ps1 init
notepad .env.docker
.\scripts\docker.ps1 up
```

Jika kebijakan eksekusi PowerShell memblokir script:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\docker.ps1 up
```

`init` membuat `.env.docker` private (mode `0600` pada POSIX), mempertahankan file existing, dan mendeteksi label host lokal untuk mengisi `INKSPIRE_PUBLIC_ORIGIN=https://<label>.local:<INKSPIRE_HTTPS_PORT>`. Deteksi memakai `hostname -s` di Linux, `scutil --get LocalHostName` di macOS, dan `%COMPUTERNAME%` di Windows. Jika label tidak valid sebagai DNS label, origin dibiarkan kosong untuk diisi manual. Edit `IMAGE_GENERATION_BASE_URL` dan `IMAGE_GENERATION_SERVICE_TOKEN` bila generation AI diperlukan.

`up` memeriksa Docker CLI/Compose/daemon, memvalidasi config tanpa mencetak environment, membangun image (`build lan-config`), recreate semua service, lalu menampilkan status. Script memakai project `inkspire`, membersihkan override `INKSPIRE_PORT`, `INKSPIRE_PUBLIC_ORIGIN`, `INKSPIRE_IMAGE`, dan `INKSPIRE_HTTPS_PORT` dalam proses script, serta menetapkan `INKSPIRE_ENV_FILE` secara eksplisit. File environment tidak di-source/eval.

| Perintah | Operasi |
| --- | --- |
| `status` | Status semua service project ini |
| `export-ca` | Export hanya root certificate publik ke `inkspire-lan-root.crt` |
| `down` | Stop project ini dengan volume PKI retained |
| `help` | Bantuan tanpa efek samping |

Trust certificate/fingerprint tetap manual. Status startup belum membuktikan TLS/Image Generation readiness. `up` kembali melakukan recreate; stop/recreate selama generation dapat meninggalkan outcome unknown. Perintah Compose manual tetap tersedia di bawah.

## Origin, hostname otomatis, dan mDNS

`INKSPIRE_PUBLIC_ORIGIN` menerima canonical origin HTTPS dengan port eksplisit `1024..65535`:

- Hostname LAN `.local` lowercase, misalnya `https://nama-host.local:8445` (label DNS valid, total maksimal 253 karakter).
- IPv4 privat RFC 1918, misalnya `https://192.168.1.20:8445`.

Origin harus cocok dengan port yang di-publish `INKSPIRE_HTTPS_PORT`; `lan-config` gagal dengan pesan `Port HTTPS tidak cocok.` bila berbeda. Untuk hostname `.local`, resolusi dilakukan oleh mDNS milik OS: Windows 10 1703+ dan macOS menyediakan responder bawaan; Linux membutuhkan Avahi atau `systemd-resolved` mDNS aktif. Semua tetap lokal LAN tanpa DNS internet. Aplikasi tidak memasang mDNS responder, trust store, atau aturan firewall.

Jika hostname tidak resolve di device LAN, host mengembalikan beberapa alamat (misalnya adapter WSL), atau jaringan memblokir multicast UDP 5353, gunakan origin IPv4 privat eksplisit dan sesuaikan `INKSPIRE_HTTPS_PORT`. Device yang mengakses tetap harus mempercayai root CA Caddy secara manual.

## Transfer dan konfigurasi

Pindahkan checkout atau arsip **tracked source pada commit yang disetujui**, bukan seluruh folder kerja. Jangan membawa `.env` device, `temp`, dependency/build lokal, file canvas pribadi, atau PKI lama tanpa keputusan operator. Image membangun frontend, companion, dan dependency native Linux dari lockfile.

Konfigurasi runtime berada pada `.env.docker`:

| Variable | Nilai operator |
| --- | --- |
| `INKSPIRE_HTTPS_PORT` | Opsional, default `8445`; port HTTPS yang di-publish ke host dan harus sama dengan port pada `INKSPIRE_PUBLIC_ORIGIN` |
| `INKSPIRE_PUBLIC_ORIGIN` | Wajib; `https://<hostname>.local>:<port>` atau `https://<IPv4-privat>:<port>`; port `1024..65535` |
| `INKSPIRE_PORT` | Port HTTP companion di jaringan internal container, default `4173`; tidak di-publish dan berbeda dari port HTTPS |
| `INKSPIRE_IMAGE` | Tag image deployment, misalnya `inkspire:docker-local`; gunakan tag unik untuk setiap update |
| `IMAGE_GENERATION_BASE_URL` | Endpoint backend Image Generation yang reachable dari container `app`; jika backend berjalan di host mesin yang sama, gunakan `http://host.docker.internal:<port>` (bukan `127.0.0.1`, yang menunjuk container `app`) |
| `IMAGE_GENERATION_SERVICE_TOKEN` | Service token aktif tanpa prefix `Bearer`; hanya service `app` menerimanya |

Format mengikuti env-file Compose. Jika nilai berisi `$` atau `#`, gunakan single quotes agar tetap literal; quotes pembungkus tidak menjadi bagian token. Jangan memakai prefix `VITE_` atau memasukkan token ke build ARG. `.env.docker` diabaikan Git dan build context. Jangan menjalankan `docker compose config` tanpa `--quiet` pada konfigurasi operator karena output memuat environment backend.

Canvas tetap bisa digunakan tanpa Image Generation. Status healthy companion tidak menguji autentikasi atau readiness Image Generation.

## Arsitektur bridge

Ketiga service memakai bridge network Compose default:

- `lan-config` berjalan sekali dengan `lan-cli.js --write-only --container`, menulis Caddyfile ke volume `lan-state` tanpa menerima kredensial Image Generation. Caddyfile memakai host/port dari origin, `tls internal`, upstream `app:<INKSPIRE_PORT>`, tanpa `bind` host.
- `app` menyajikan frontend/API pada port internal dan tidak memiliki `ports:` mapping. Di dalam container, `INKSPIRE_BIND_HOST=0.0.0.0` dipakai agar dapat dijangkau proxy; nilai ini hanya sah untuk production dengan origin HTTPS dan tidak pernah berlaku untuk companion host default (`127.0.0.1`). `extra_hosts: host.docker.internal:host-gateway` memungkinkan `IMAGE_GENERATION_BASE_URL` menunjuk layanan di host (misalnya Image Generation lokal) tanpa membuka port companion.
- `proxy` memakai image Caddy resmi, mount volume yang sama, dan mem-publish `${INKSPIRE_HTTPS_PORT:-8445}:${INKSPIRE_HTTPS_PORT:-8445}`. Proxy menunggu config selesai dan companion healthy. Caddyfile memakai `default_sni <host origin>` agar client tanpa SNI (umum untuk origin IP literal) mendapat sertifikat canonical; Host tidak dikenal tetap dijawab fallback 403.

Tidak ada host networking, wildcard bind Caddy di host, atau port companion yang dipublikasikan. Akses LAN hanya melalui port HTTPS proxy yang dipilih operator. Mode host `npm run lan:config`/`npm run lan:serve` tetap membutuhkan origin IPv4 privat eksplisit dan bind interface; origin hostname `.local` memerlukan mode container.

## Build dan start

Jalankan dari root repository. Pakai satu nama project yang konsisten; `-p inkspire` menghindari perubahan nama karena folder checkout dipindah.

```sh
docker compose -p inkspire --env-file .env.docker config --quiet
docker compose -p inkspire --env-file .env.docker build lan-config
docker compose -p inkspire --env-file .env.docker up -d
docker compose -p inkspire --env-file .env.docker ps --all
```

`lan-config` memakai image Inkspire dan keluar 0 setelah menulis Caddyfile. `app` menyajikan `dist` dan API; healthcheck melakukan HEAD loopback dengan Host kanonis tanpa generation. `proxy` menyajikan HTTPS pada port yang dipilih. Healthcheck bukan watchdog: status unhealthy tidak otomatis merestart proses yang masih hidup. Proxy running juga belum membuktikan TLS berhasil.

Ketiganya non-root, root filesystem read-only, `cap_drop: ALL`, `no-new-privileges`, tanpa privileged mode atau akses socket Docker. Khusus `proxy`, `cap_add: [NET_BIND_SERVICE]` mengembalikan satu capability ke bounding set karena binary Caddy resmi membawa file capability `cap_net_bind_service=ep`; tanpa itu exec gagal `Operation not permitted` di bawah `cap_drop: ALL`. Port HTTPS `>=1024`; capability tersebut tidak dipakai untuk bind port privileged. Volume `lan-state` diinisialisasi dari direktori image milik UID/GID `1000:1000`; config dan proxy memakai UID yang sama. Bila bootstrap volume gagal, periksa project tersebut; jangan menjalankan semua service root atau mengubah izin direktori host lain.

## Sertifikat dan verification HTTPS

Export **hanya root certificate publik**, bukan private key:

```sh
docker compose -p inkspire --env-file .env.docker cp proxy:/app/.inkspire-lan/data/pki/authorities/local/root.crt ./inkspire-lan-root.crt
openssl x509 -in inkspire-lan-root.crt -noout -fingerprint -sha256
```

File export root dikecualikan dari Git. Bandingkan fingerprint melalui kanal lokal yang tepercaya sebelum memasang trust CA **manual** pada device/browser. Jangan menyalin `root.key`, folder PKI, atau environment. Docker tidak membuat sertifikat internal otomatis dipercaya browser. Panduan trust device ada pada [mode LAN](network-access.md).

Verifikasi chain dan hostname tanpa bypass (ganti origin contoh dengan origin operator). Jika origin IP literal, client TLS biasanya tidak mengirim SNI; `default_sni` Caddyfile menangani pemilihan sertifikat tanpa melemahkan Host/Origin guard:

```sh
curl --cacert inkspire-lan-root.crt https://nama-host.local:8445/
```

Browser device harus membuka origin yang sama tanpa warning dan memiliki secure context. Jangan memakai `curl -k` sebagai sign-off. Sertifikat/domain publik, tunnel, dan internet hosting belum termasuk mode ini.

## Data pengguna dan acceptance

Volume menyimpan konfigurasi proxy, CA/PKI, dan XDG state; **canvas tidak disimpan pada server**. Draft tetap IndexedDB per browser/profile/origin. Prompt, referensi, dan preview yang belum ditambahkan tetap memori halaman. Gambar yang sudah ditambahkan ikut draft dan file workspace.

Pindahkan workspace dari origin lokal dengan export `.excalidraw`, kemudian import pada origin HTTPS server. Perubahan hostname/IP/port mengubah origin storage. Semua device berbagi satu slot generation pada companion, bukan satu workspace bersama.

Acceptance perangkat nyata: trusted HTTPS/secure context, canvas load, draft setelah reload, export/import dengan aset gambar, Flowchart editable dan undo, bahasa/tema, serta AI dengan mock. Image Generation nyata hanya diuji setelah instruksi eksplisit; mock tidak membuktikan token operator valid. Verifikasi host Windows (20 Des 2026) membuktikan container start, TLS + CA validation, dan gate `test:docker`; trust CA belum dipasang otomatis dan acceptance browser/perangkat LAN eksternal tetap manual.

## Gate Docker terisolasi

Harness memerlukan Node 24, dependency development, Docker/Compose yang dapat menjalankan Linux container, serta image hasil build. Test membutuhkan IP privat host yang benar-benar ada pada interface dan dapat dijangkau dari device tes:

```sh
npm ci
docker build --pull --tag inkspire:docker-local .
INKSPIRE_DOCKER_TEST_IP=192.168.50.20 INKSPIRE_DOCKER_TEST_IMAGE=inkspire:docker-local npm run test:docker
```

Harness memakai mock HTTP yang di-bind ke `0.0.0.0` dan diakses container `app` melalui `host.docker.internal`, port bebas, env fixture private, nama project unik, dan volume tes sendiri. Tidak membaca `.env`/`.env.docker` operator, memasang trust OS, atau memanggil GPU. Gate membuktikan TLS (termasuk origin IP literal tanpa SNI), guard Host/Origin, jalur privat, mock T2I/I2I, slot tunggal, isolasi token, stop, dan CA retention. Docker Desktop/rootless boleh dipakai selama container Linux berjalan; host networking tidak digunakan. `test:docker` opt-in dan tidak menjadi dependency `npm test`. Gate ini sudah lulus pada Docker Desktop Windows (lihat [verification.md](verification.md)); host Linux native belum menjadi gate terpisah.

Cleanup normal menghapus project/volume fixture sendiri. Jika cleanup gagal, harness melaporkan project dan lokasi fixture yang dipertahankan; periksa lalu bersihkan **project tes tersebut saja**. Jangan menghentikan semua container atau menghapus volume production. Hindari memutus proses harness secara paksa; pastikan project tes tidak tertinggal setelah interupsi.

## Update, stop dan rollback

Sebelum update, catat commit, tag/image ID yang aktif, dan simpan salinan konfigurasi secara privat. Build dengan tag unik, ubah `INKSPIRE_IMAGE`, validasi lalu recreate semua service agar penulis config berjalan lagi:

```sh
docker compose -p inkspire --env-file .env.docker build lan-config
docker compose -p inkspire --env-file .env.docker config --quiet
docker compose -p inkspire --env-file .env.docker up -d --force-recreate
docker compose -p inkspire --env-file .env.docker ps --all
```

Restart saja tidak memuat ulang `env_file`. Recreate config writer juga diperlukan ketika origin/port berubah. Pertahankan tag image sebelumnya dan jangan overwrite PKI untuk memperbaiki config. Rollback: restore image tag dan konfigurasi sebelumnya, recreate, kemudian verifikasi health dan HTTPS lagi. Draft browser tetap pada origin masing-masing; origin yang berubah memerlukan export/import.

Stop hanya project ini, tanpa menghapus volume:

```sh
docker compose -p inkspire --env-file .env.docker down
```

Jangan menambahkan `--volumes` pada stop production. Volume retained mempertahankan CA, sehingga recreate normal tidak memerlukan trust ulang. Stop selama generation dapat meninggalkan outcome unknown dan tidak membatalkan GPU; jangan replay otomatis. Periksa status/log yang disanitasi ketika startup gagal, terutama konflik port, permissions volume, dan companion readiness.

Semua perintah shell kontributor/agent memakai prefix `rtk`; contoh operator tetap berupa perintah aplikasi standar.
