# Lässt das Prüfprogramm von Microsoft über das Paket laufen (Windows App Certification Kit) und zeigt, was es bemängelt.
param([Parameter(Mandatory)][string]$Paket)
$ErrorActionPreference = 'Stop'
$kit = "${env:ProgramFiles(x86)}\Windows Kits\10\App Certification Kit\appcert.exe"
if (-not (Test-Path $kit)) { Write-Host '::warning::Das Prüfprogramm von Microsoft fehlt auf diesem Rechner.'; exit 0 }
$bericht = Join-Path (Resolve-Path 'ausgabe') 'pruefbericht.xml'; if (Test-Path $bericht) { Remove-Item $bericht }
$kopie = Join-Path ([IO.Path]::GetTempPath()) 'store-test.msix'; if (-not (Test-Path $kopie)) { Copy-Item $Paket $kopie }
& $kit reset | Out-Null
& $kit test -appxpackagepath $kopie -reportoutputpath $bericht | Select-Object -Last 5
[xml]$b = Get-Content $bericht -Raw -Encoding UTF8
Write-Host "Gesamt: $($b.REPORT.OVERALL_RESULT)"
$b.SelectNodes('//TEST') | ForEach-Object {
  $r = $_.RESULT.InnerText; $n = $_.NAME
  if ($r -eq 'PASS') { Write-Host "  ✓ $n" } else { Write-Host "  $r  $n (freiwillig: $($_.OPTIONAL))"; $_.SelectNodes('.//MESSAGE') | ForEach-Object { Write-Host "       $($_.TEXT)" } }
}
