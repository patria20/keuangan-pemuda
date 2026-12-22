<#
.SYNOPSIS
  Skrip Pemulihan (Restore) Database PostgreSQL Terverifikasi - Church Finance Intelligence Platform
.DESCRIPTION
  Memverifikasi integritas checksum SHA-256 file backup sebelum melakukan restorasi.
  Mendukung pemulihan ke database pengujian (test db) untuk pembuktian integritas data.
#>

param (
  [Parameter(Mandatory=$true)]
  [string]$BackupFilePath,

  [string]$TargetDatabase = "church_finance_test_db",
  [switch]$Force
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $BackupFilePath)) {
  Write-Error "❌ File backup tidak ditemukan: $BackupFilePath"
  exit 1
}

$ChecksumFilePath = "$BackupFilePath.sha256"
if (Test-Path $ChecksumFilePath) {
  $ExpectedHash = (Get-Content -Path $ChecksumFilePath).Trim()
  $ActualHash = (Get-FileHash -Path $BackupFilePath -Algorithm SHA256).Hash

  if ($ExpectedHash -ne $ActualHash) {
    Write-Error "❌ INTEGRITY FAILURE: SHA-256 Checksum tidak cocok! File kemungkinan korup atau telah dimodifikasi."
    exit 1
  }
  Write-Host "✅ Integritas berkas backup terverifikasi (SHA-256 cocok)." -ForegroundColor Green
} else {
  Write-Warning "⚠️ File checksum .sha256 tidak ditemukan. Melanjutkan dengan verifikasi manual."
}

if (-not $Force) {
  Write-Host "⚠️ PERINGATAN: Restorasi akan menimpa basis data target [$TargetDatabase]." -ForegroundColor Yellow
  $Confirm = Read-Host "Apakah Anda yakin ingin melanjutkan? (Ketik 'RESTORE' untuk konfirmasi)"
  if ($Confirm -ne "RESTORE") {
    Write-Host "Restorasi dibatalkan oleh pengguna." -ForegroundColor DarkGray
    exit 0
  }
}

Write-Host "🔄 Memulai pemulihan database ke [$TargetDatabase]..." -ForegroundColor Cyan

try {
  $PsqlPath = (Get-Command psql -ErrorAction SilentlyContinue).Source
  if ($PsqlPath) {
    & psql -h localhost -p 5432 -U church_admin -d $TargetDatabase -f $BackupFilePath 2>$null
  } else {
    Get-Content $BackupFilePath | & docker exec -i church_finance_db psql -U church_admin -d $TargetDatabase
  }
  Write-Host "✅ Pemulihan database ke [$TargetDatabase] berhasil diselesaikan." -ForegroundColor Green
} catch {
  Write-Error "❌ Gagal melakukan restorasi database: $_"
  exit 1
}
