# Schnürt aus dem fertigen Programm das MSIX-Paket für den Microsoft Store. Unterschreiben muss es niemand: Das macht der Store.
#   ./windows-store/paket.ps1 -Version 2.28.0
param([Parameter(Mandatory)][string]$Version, [string]$Exe = 'src-tauri/target/release/servicemappe.exe', [string]$Ziel = 'ausgabe')
$ErrorActionPreference = 'Stop'; $PSNativeCommandUseErrorActionPreference = $true
$hier = $PSScriptRoot
$a = Get-Content "$hier/angaben.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$sdk = (Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin\10.*\x64\makeappx.exe" | Sort-Object { [version]$_.Directory.Parent.Name } | Select-Object -Last 1).DirectoryName
Write-Host "Windows SDK: $sdk"
# Vier Stellen, die letzte ist immer 0 (sie gehört dem Store)
$v = (($Version -split '\.') + '0', '0', '0')[0..2] -join '.'; $v = "$v.0"
$p = Join-Path ([IO.Path]::GetTempPath()) 'store-paket'; if (Test-Path $p) { Remove-Item $p -Recurse -Force }
New-Item $p -ItemType Directory | Out-Null; New-Item $Ziel -ItemType Directory -Force | Out-Null
Copy-Item $Exe "$p/DavidsAPP.exe"; Copy-Item "$hier/Bilder" "$p/Bilder" -Recurse
$spr = 'de-CH','de','en-US','en-GB','fr','it','es','nl','fi','hr','tr','ru','ar','hi','ha-Latn-NG','yo-NG','ig-NG','pl','fil-PH','zh-Hant','fa','sv','nb','is','cs','sk','sl','mk','ja','th','af','zu','xh'
$w = @{ NAME = $a.name; PUBLISHER = $a.publisher; HERAUSGEBER = $a.herausgeber; ANZEIGENAME = $a.anzeigename; VERSION = $v }
$m = Get-Content "$hier/AppxManifest.xml" -Raw -Encoding UTF8
foreach ($k in $w.Keys) { $m = $m.Replace("@$k@", [Security.SecurityElement]::Escape($w[$k])) }
$m = $m.Replace('@SPRACHEN@', (($spr | ForEach-Object { "    <Resource Language=`"$_`"/>" }) -join "`r`n"))
[IO.File]::WriteAllText("$p/AppxManifest.xml", $m, (New-Object Text.UTF8Encoding $false))
# resources.pri: sagt Windows, welches Bild zu welcher Grösse gehört (ein Paket für alles, darum ohne <packaging>)
Push-Location $p
& "$sdk\makepri.exe" createconfig /cf priconfig.xml /dq de-CH /o | Out-Null
$c = [IO.File]::ReadAllText("$p\priconfig.xml"); $c = [regex]::Replace($c, '(?s)<packaging>.*?</packaging>', ''); [IO.File]::WriteAllText("$p\priconfig.xml", $c)
& "$sdk\makepri.exe" new /pr $p /cf priconfig.xml /mn AppxManifest.xml /of resources.pri /o | Out-Null
Remove-Item priconfig.xml; Pop-Location
$datei = Join-Path (Resolve-Path $Ziel) "Davids-APP-$Version-Store.msix"
& "$sdk\makeappx.exe" pack /o /h SHA256 /d $p /p $datei
Get-Item $datei | Format-Table Name, @{ n = 'MB'; e = { [math]::Round($_.Length / 1MB, 1) } }
if ($a.name -like 'TEST.*') { Write-Host '::notice::Testpaket: In windows-store/angaben.json stehen noch keine Angaben aus dem Partner Center.' }
