#!/usr/bin/env bash
set -euo pipefail

fail() {
  printf 'Inkspire: %s\n' "$1" >&2
  exit 1
}

usage() {
  cat <<'USAGE'
Inkspire Docker LAN
Usage: ./scripts/docker.sh [init|up|status|down|export-ca|help]

  init       Buat .env.docker private dengan origin hostname .local otomatis.
  up         Validasi, build, recreate services, lalu tampilkan status.
  status     Tampilkan service project inkspire.
  down       Stop project inkspire; volume PKI dipertahankan.
  export-ca  Export root certificate publik; trust device tetap manual.
  help       Tampilkan bantuan tanpa menjalankan Docker.

Quickstart: init -> edit .env.docker -> up (Linux/macOS Bash, Docker Engine/Desktop).
Windows PowerShell: gunakan scripts/docker.ps1.
USAGE
}

[[ $# -le 1 ]] || fail 'Gunakan satu subcommand saja; lihat help.'
action="${1:-help}"
case "$action" in
  help|-h|--help) usage; exit 0 ;;
  init|up|status|down|export-ca) ;;
  *) fail 'Subcommand tidak dikenal; lihat help.' ;;
esac

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
env_file="$root/.env.docker"
template="$root/deploy/docker.env.example"

detect_host_label() {
  local raw=''
  if command -v scutil >/dev/null 2>&1; then
    raw="$(scutil --get LocalHostName 2>/dev/null || true)"
  fi
  if [[ -z "$raw" && -n "${COMPUTERNAME:-}" ]]; then
    raw="$COMPUTERNAME"
  fi
  if [[ -z "$raw" ]]; then
    raw="$(hostname -s 2>/dev/null || hostname 2>/dev/null || true)"
  fi
  raw="$(printf '%s' "$raw" | tr '[:upper:]' '[:lower:]')"
  raw="${raw%.local}"
  if [[ "$raw" =~ ^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$ ]]; then
    printf '%s' "$raw"
    return 0
  fi
  return 1
}

if [[ "$action" == init ]]; then
  if [[ -e "$env_file" || -L "$env_file" ]]; then
    printf 'Konfigurasi existing dipertahankan: %s\n' "$env_file"
    exit 0
  fi
  [[ -f "$template" ]] || fail 'Template env Docker tidak ditemukan.'
  https_port="$(awk -F= '/^INKSPIRE_HTTPS_PORT=[0-9]+$/{print $2; exit}' "$template" || true)"
  https_port="${https_port:-8445}"
  if [[ ! "$https_port" =~ ^[1-9][0-9]{3,4}$ ]]; then
    fail 'INKSPIRE_HTTPS_PORT pada template tidak valid.'
  fi
  origin=''
  if label="$(detect_host_label)"; then
    origin="https://${label}.local:${https_port}"
  fi
  if ! (
    umask 077
    set -o noclobber
    while IFS= read -r line || [[ -n "$line" ]]; do
      line="${line%$'\r'}"
      if [[ "$line" == INKSPIRE_PUBLIC_ORIGIN=* ]]; then
        if [[ -n "$origin" ]]; then
          printf 'INKSPIRE_PUBLIC_ORIGIN=%s\n' "$origin"
        else
          printf '%s\n' "$line"
        fi
      else
        printf '%s\n' "$line"
      fi
    done < "$template" > "$env_file"
  ); then
    fail 'Template tidak dapat disalin; periksa izin folder.'
  fi
  chmod 600 "$env_file"
  printf 'Dibuat: %s\n' "$env_file"
  if [[ -n "$origin" ]]; then
    printf 'Origin LAN terdeteksi: %s\n' "$origin"
    printf 'Isi IMAGE_GENERATION_BASE_URL dan IMAGE_GENERATION_SERVICE_TOKEN bila perlu, lalu jalankan up.\n'
  else
    printf 'Hostname lokal tidak valid untuk mDNS; isi INKSPIRE_PUBLIC_ORIGIN manual lalu jalankan up.\n'
  fi
  exit 0
fi

[[ -f "$env_file" ]] || fail '.env.docker belum tersedia; jalankan init lalu isi konfigurasi.'
command -v docker >/dev/null 2>&1 || fail 'Docker CLI belum tersedia.'
docker compose version >/dev/null 2>&1 || fail 'Docker Compose v2 belum tersedia.'
docker info >/dev/null 2>&1 || fail 'Docker daemon tidak dapat diakses.'

# Configuration is parsed by Compose only; never source or evaluate the env file.
unset INKSPIRE_PORT INKSPIRE_PUBLIC_ORIGIN INKSPIRE_IMAGE INKSPIRE_HTTPS_PORT
export INKSPIRE_ENV_FILE="$env_file"
compose=(docker compose --project-directory "$root" --project-name inkspire
  --env-file "$env_file" --file "$root/compose.yaml")

if ! "${compose[@]}" config --quiet >/dev/null 2>&1; then
  fail 'Konfigurasi Compose tidak valid; periksa .env.docker dan compose.yaml tanpa mencetak kredensial.'
fi

case "$action" in
  up)
    "${compose[@]}" build lan-config
    "${compose[@]}" up -d --force-recreate
    "${compose[@]}" ps --all
    printf 'HTTPS LAN siap. Jalankan export-ca, verifikasi fingerprint, lalu pasang trust CA manual pada device.\n'
    ;;
  status) "${compose[@]}" ps --all ;;
  down)
    "${compose[@]}" down
    printf 'Project dihentikan; volume PKI dipertahankan.\n'
    ;;
  export-ca)
    "${compose[@]}" cp proxy:/app/.inkspire-lan/data/pki/authorities/local/root.crt "$root/inkspire-lan-root.crt"
    printf 'Root certificate: %s\nVerifikasi fingerprint dan pasang trust device secara manual.\n' "$root/inkspire-lan-root.crt"
    ;;
esac
