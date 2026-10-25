<#
  Regenerate cv/Irkham-Daffa-Fahrezi-CV.pdf from cv/cv.html.
  Usage: powershell -ExecutionPolicy Bypass -File tools/build_cv.ps1
#>
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$src = Join-Path $root 'cv\cv.html'
$out = Join-Path $root 'cv\Irkham-Daffa-Fahrezi-CV.pdf'
$chrome = @(
  'C:\Program Files\Google\Chrome\Application\chrome.exe',
  'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
) | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $chrome) { throw 'Chrome/Edge tidak ditemukan. Pasang Chrome atau ubah path di script ini.' }
$profile = Join-Path $env:TEMP ('cv-build-' + [guid]::NewGuid().ToString('N'))
$fileUrl = 'file:///' + ($src -replace '\\', '/')

& $chrome --headless=new --disable-gpu --no-first-run --no-default-browser-check `
  "--user-data-dir=$profile" --no-pdf-header-footer --virtual-time-budget=4000 `
  "--print-to-pdf=$out" $fileUrl | Out-Null

Remove-Item $profile -Recurse -Force -ErrorAction SilentlyContinue
if (-not (Test-Path $out)) { throw 'PDF gagal dibuat.' }
$pages = ([regex]::Matches((Get-Content $out -Raw), '/Type\s*/Page[^s]')).Count
Write-Host "CV dibuat: $out ($([math]::Round((Get-Item $out).Length / 1KB)) KB, $pages halaman)"
