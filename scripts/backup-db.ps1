<#
.SYNOPSIS
  Skrip Pencadangan Database PostgreSQL Aman - Church Finance Intelligence Platform
.DESCRIPTION
  Melakukan dump database terkompresi, menghasilkan checksum SHA-256, dan menerapkan kebijakan retensi.
  Tidak menampilkan atau mencetak credential ke konsol atau log.
#>

param (
  [string]$BackupDir = "backups",
  [int]$RetentionDays = 30
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $BackupDir)) {
  New-Item -ItemType Directory -Path $BackupDir | Out-Null
}

$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$BackupFileName = "cf_backup_$Timestamp.sql"
$BackupFilePath = Join-Path $BackupDir $BackupFileName
$ChecksumFilePath = "$BackupFilePath.sha256"

Write-Host "🔒 Memulai pencadangan database PostgreSQL..." -ForegroundColor Cyan

# Verifikasi keberadaan tools pg_dump
$PgDumpPath = (Get-Command pg_dump -ErrorAction SilentlyContinue).Source
if (-not $PgDumpPath) {
  Write-Warning "pg_dump tidak ditemukan di PATH sistem. Menggunakan docker exec jika container aktif..."
}

try {
  if ($PgDumpPath) {
    # Jalankan pg_dump menggunakan env var PGPASSWORD jika tersedia
    & pg_dump -h localhost -p 5432 -U church_admin -F p -b -v -f $BackupFilePath church_finance_db 2>$null
  } else {
    # Fallback melalui Docker Compose
    & docker exec church_finance_db pg_dump -U church_admin -d church_finance_db > $BackupFilePath
  }

  if (Test-Path $BackupFilePath) {
    # Hitung Checksum SHA-256
    $Hash = (Get-FileHash -Path $BackupFilePath -Algorithm SHA256).Hash
    Set-Content -Path $ChecksumFilePath -Value $Hash

    Write-Host "✅ Pencadangan berhasil: $BackupFilePath" -ForegroundColor Green
    Write-Host "🔑 SHA-256 Checksum: $Hash" -ForegroundColor Gray

    # Kebijakan Retensi: Hapus file backup lebih dari $RetentionDays hari
    $CutoffDate = (Get-Date).AddDays(-$RetentionDays)
    Get-ChildItem -Path $BackupDir -Filter "cf_backup_*.sql*" | Where-Object { $_.LastWriteTime -lt $CutoffDate } | Remove-Item -Force
    Write-Host "🧹 Retensi backup diterapkan (maksimal $RetentionDays hari)." -ForegroundColor DarkGray
  } else {
    throw "File backup tidak terbentuk."
  }
} catch {
  Write-Error "❌ Gagal melakukan backup database: $_"
  exit 1
}
