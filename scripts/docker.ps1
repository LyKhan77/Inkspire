[CmdletBinding()]
param(
  [Parameter(Position = 0)]
  [string]$Action = 'help',
  [Parameter(ValueFromRemainingArguments = $true)]
  [object[]]$Rest
)

$ErrorActionPreference = 'Stop'

function Fail([string]$Message) {
  [Console]::Error.WriteLine("Inkspire: $Message")
  exit 1
}

function Show-Usage {
  @'
Inkspire Docker LAN
Usage: .\scripts\docker.ps1 [init|up|status|down|export-ca|help]

  init       Buat .env.docker private dengan origin hostname .local otomatis.
  up         Validasi, build, recreate services, lalu tampilkan status.
  status     Tampilkan service project inkspire.
  down       Stop project inkspire; volume PKI dipertahankan.
  export-ca  Export root certificate publik; trust device tetap manual.
  help       Tampilkan bantuan tanpa menjalankan Docker.

Quickstart: init -> edit .env.docker -> up (Windows PowerShell, Docker Desktop/Engine).
Linux/macOS Bash: gunakan scripts/docker.sh.
'@ | Write-Output
}

if ($Rest -and $Rest.Count -gt 0) { Fail 'Gunakan satu subcommand saja; lihat help.' }
switch ($Action.ToLowerInvariant()) {
  'help' { Show-Usage; exit 0 }
  { $_ -in @('-h', '--help') } { Show-Usage; exit 0 }
  { $_ -in @('init', 'up', 'status', 'down', 'export-ca') } { }
  default { Fail 'Subcommand tidak dikenal; lihat help.' }
}
$Action = $Action.ToLowerInvariant()

$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$envFile = Join-Path $root '.env.docker'
$template = Join-Path $root 'deploy/docker.env.example'

function Get-HostLabel {
  $raw = $env:COMPUTERNAME
  if (-not $raw) {
    try { $raw = [System.Net.Dns]::GetHostName() } catch { $raw = '' }
  }
  if (-not $raw) { return $null }
  $raw = $raw.ToLowerInvariant()
  if ($raw.EndsWith('.local')) { $raw = $raw.Substring(0, $raw.Length - 6) }
  if ($raw -match '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$') { return $raw }
  return $null
}

if ($Action -eq 'init') {
  if (Test-Path -LiteralPath $envFile) {
    Write-Output "Konfigurasi existing dipertahankan: $envFile"
    exit 0
  }
  if (-not (Test-Path -LiteralPath $template)) { Fail 'Template env Docker tidak ditemukan.' }
  $lines = [System.IO.File]::ReadAllLines($template)
  $httpsPort = '8445'
  foreach ($line in $lines) {
    if ($line -match '^INKSPIRE_HTTPS_PORT=([1-9][0-9]{3,4})$') { $httpsPort = $Matches[1]; break }
  }
  $label = Get-HostLabel
  $origin = if ($label) { "https://$label.local:$httpsPort" } else { '' }
  $output = New-Object System.Collections.Generic.List[string]
  foreach ($line in $lines) {
    if ($line.StartsWith('INKSPIRE_PUBLIC_ORIGIN=')) {
      if ($origin) { $output.Add("INKSPIRE_PUBLIC_ORIGIN=$origin") } else { $output.Add($line) }
    } else {
      $output.Add($line)
    }
  }
  $text = ($output -join "`n") + "`n"
  [System.IO.File]::WriteAllText($envFile, $text, [System.Text.UTF8Encoding]::new($false))
  Write-Output "Dibuat: $envFile"
  if ($origin) {
    Write-Output "Origin LAN terdeteksi: $origin"
    Write-Output 'Isi IMAGE_GENERATION_BASE_URL dan IMAGE_GENERATION_SERVICE_TOKEN bila perlu, lalu jalankan up.'
  } else {
    Write-Output 'Hostname lokal tidak valid untuk mDNS; isi INKSPIRE_PUBLIC_ORIGIN manual lalu jalankan up.'
  }
  exit 0
}

if (-not (Test-Path -LiteralPath $envFile)) { Fail '.env.docker belum tersedia; jalankan init lalu isi konfigurasi.' }
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { Fail 'Docker CLI belum tersedia.' }
& docker compose version *> $null
if ($LASTEXITCODE -ne 0) { Fail 'Docker Compose v2 belum tersedia.' }
& docker info *> $null
if ($LASTEXITCODE -ne 0) { Fail 'Docker daemon tidak dapat diakses.' }

# Configuration is parsed by Compose only; never source or evaluate the env file.
foreach ($name in @('INKSPIRE_PORT', 'INKSPIRE_PUBLIC_ORIGIN', 'INKSPIRE_IMAGE', 'INKSPIRE_HTTPS_PORT')) {
  Remove-Item -Path "Env:$name" -ErrorAction SilentlyContinue
}
$env:INKSPIRE_ENV_FILE = $envFile
$compose = @('compose', '--project-directory', $root, '--project-name', 'inkspire',
  '--env-file', $envFile, '--file', (Join-Path $root 'compose.yaml'))

& docker @compose config --quiet *> $null
if ($LASTEXITCODE -ne 0) {
  Fail 'Konfigurasi Compose tidak valid; periksa .env.docker dan compose.yaml tanpa mencetak kredensial.'
}

switch ($Action) {
  'up' {
    & docker @compose build lan-config
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    & docker @compose up -d --force-recreate
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    & docker @compose ps --all
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    Write-Output 'HTTPS LAN siap. Jalankan export-ca, verifikasi fingerprint, lalu pasang trust CA manual pada device.'
  }
  'status' {
    & docker @compose ps --all
    exit $LASTEXITCODE
  }
  'down' {
    & docker @compose down
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    Write-Output 'Project dihentikan; volume PKI dipertahankan.'
  }
  'export-ca' {
    $out = Join-Path $root 'inkspire-lan-root.crt'
    & docker @compose cp 'proxy:/app/.inkspire-lan/data/pki/authorities/local/root.crt' $out
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    Write-Output "Root certificate: $out"
    Write-Output 'Verifikasi fingerprint dan pasang trust device secara manual.'
  }
}
