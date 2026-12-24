# Installiert das Paket auf diesem Rechner (mit einem Wegwerf-Zertifikat unterschrieben), startet die App, bedient sie und entfernt alles wieder.
#   ./windows-store/pruefen.ps1 -Paket ausgabe/Davids-APP-2.28.0-Store.msix
param([Parameter(Mandatory)][string]$Paket, [string]$Bilder = 'ausgabe/bilder')
$ErrorActionPreference = 'Stop'
$a = Get-Content "$PSScriptRoot/angaben.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$sdk = (Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin\10.*\x64\signtool.exe" | Sort-Object { [version]$_.Directory.Parent.Name } | Select-Object -Last 1).DirectoryName
New-Item $Bilder -ItemType Directory -Force | Out-Null
$kopie = Join-Path ([IO.Path]::GetTempPath()) 'store-test.msix'; Copy-Item $Paket $kopie -Force
$z = New-SelfSignedCertificate -Type Custom -Subject $a.publisher -KeyUsage DigitalSignature -FriendlyName 'Nur zum Testen' -CertStoreLocation Cert:\CurrentUser\My -TextExtension @('2.5.29.37={text}1.3.6.1.5.5.7.3.3', '2.5.29.19={text}')
$cer = Join-Path ([IO.Path]::GetTempPath()) 'store-test.cer'; Export-Certificate -Cert $z -FilePath $cer | Out-Null
Import-Certificate -FilePath $cer -CertStoreLocation Cert:\LocalMachine\TrustedPeople | Out-Null
& "$sdk\signtool.exe" sign /fd SHA256 /sha1 $z.Thumbprint $kopie; if ($LASTEXITCODE) { throw 'Unterschreiben hat nicht geklappt' }
# Eine offene Tür für das Prüfprogramm (nur auf diesem Testrechner): die Fernsteuerung von WebView2, eingeschaltet über die Registrierung,
# weil eine App aus einem Paket die Umgebungsvariablen dieses Fensters nicht sieht
$tuer = 'HKCU:\Software\Policies\Microsoft\Edge\WebView2\AdditionalBrowserArguments', 'HKLM:\Software\Policies\Microsoft\Edge\WebView2\AdditionalBrowserArguments'
foreach ($t in $tuer) { New-Item $t -Force | Out-Null; Set-ItemProperty $t -Name 'DavidsAPP.exe' -Value '--remote-debugging-port=9333 --remote-allow-origins=*' }
Import-Module Appx -UseWindowsPowerShell -ErrorAction SilentlyContinue -WarningAction SilentlyContinue
# WebView2 gehört zu Windows 10 und 11; fehlt es auf dem Testrechner, kommt es von Microsoft
if (-not (Get-ItemProperty 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}' -ErrorAction SilentlyContinue).pv) {
  $wv = Join-Path ([IO.Path]::GetTempPath()) 'webview2.exe'; Invoke-WebRequest 'https://go.microsoft.com/fwlink/p/?LinkId=2124703' -OutFile $wv; Start-Process $wv '/silent /install' -Wait
}
$pk = $null
try {
  Add-AppxPackage -Path $kopie
  $pk = Get-AppxPackage -Name $a.name; if (-not $pk) { throw 'Das Paket ist nicht installiert' }
  Write-Host "Installiert: $($pk.PackageFullName)"
  Start-Process "shell:AppsFolder\$($pk.PackageFamilyName)!App"; Start-Sleep 25
  $pr = Get-Process DavidsAPP -ErrorAction SilentlyContinue; if (-not $pr) { throw 'Die App läuft nicht' }
  Write-Host "Die App läuft (Prozess $($pr.Id))"
  Add-Type -AssemblyName System.Windows.Forms, System.Drawing
  $g = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $b = New-Object Drawing.Bitmap $g.Width, $g.Height
  [Drawing.Graphics]::FromImage($b).CopyFromScreen($g.Location, [Drawing.Point]::Empty, $g.Size); $b.Save((Join-Path (Resolve-Path $Bilder) 'bildschirm.png'))
  node "$PSScriptRoot/bedienen.mjs" $Bilder 1; if ($LASTEXITCODE) { throw 'Die Bedienung im Paket hat nicht geklappt' }
  # Schliessen wie mit dem Kreuz oben rechts, neu starten: Die Daten müssen noch da sein
  (Get-Process DavidsAPP).CloseMainWindow() | Out-Null; Start-Sleep 6; Get-Process DavidsAPP -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 3
  Start-Process "shell:AppsFolder\$($pk.PackageFamilyName)!App"; Start-Sleep 15
  node "$PSScriptRoot/bedienen.mjs" $Bilder 2; if ($LASTEXITCODE) { throw 'Nach dem Neustart fehlt etwas' }
  Get-Process DavidsAPP -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 3
} finally {
  if ($pk) { Remove-AppxPackage -Package $pk.PackageFullName -ErrorAction SilentlyContinue }
  foreach ($t in $tuer) { Remove-Item $t -Recurse -Force -ErrorAction SilentlyContinue }
  Remove-Item "Cert:\CurrentUser\My\$($z.Thumbprint)" -ErrorAction SilentlyContinue
}
Write-Host 'Installieren, starten, bedienen, entfernen: in Ordnung.'
