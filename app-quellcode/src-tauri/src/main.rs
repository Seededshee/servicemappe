// David’s APP für Windows und Mac: zeigt www/index.html in einem eigenen Fenster
// (Windows: Microsoft Edge WebView2, Mac: WebKit wie Safari).
// Links mit target="_blank" (Route, Postfach) öffnet das Opener-Plugin im Standardbrowser.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod ablage;
mod kopie;
mod kopie_kern;
mod mailnetz;
mod mailnetz_kern;

use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;
use tauri::{Manager, WindowEvent};

static SCHLIESST: AtomicBool = AtomicBool::new(false);

/// Woher kommt die App? «store» = aus dem Microsoft Store (als MSIX-Paket installiert), sonst leer.
/// Dann hält der Store sie aktuell, und die App nimmt selbst keine neue Version an (bausteine/js/97_…).
#[tauri::command]
fn app_quelle() -> &'static str {
    #[cfg(windows)]
    {
        #[link(name = "kernel32")]
        extern "system" {
            fn GetCurrentPackageFullName(laenge: *mut u32, name: *mut u16) -> i32;
        }
        const KEIN_PAKET: i32 = 15700; // APPMODEL_ERROR_NO_PACKAGE
        let mut laenge: u32 = 0;
        // Ohne Puffer: Die Antwort sagt nur, ob es ein Paket gibt
        if unsafe { GetCurrentPackageFullName(&mut laenge, std::ptr::null_mut()) } != KEIN_PAKET {
            return "store";
        }
    }
    ""
}

/// Windows zeigt die App mit WebView2 an. Das gehört zu Windows 11 und fast jedem Windows 10; die Setup-Datei lädt es sonst nach,
/// der Microsoft Store nicht. Fehlt es, sagt die App verständlich, was zu tun ist, statt ohne ein Wort nicht zu starten.
#[cfg(windows)]
fn webview_fehlt() -> bool {
    if tauri::webview_version().is_ok() {
        return false;
    }
    #[link(name = "user32")]
    extern "system" {
        fn MessageBoxW(fenster: *mut std::ffi::c_void, text: *const u16, titel: *const u16, art: u32) -> i32;
    }
    #[link(name = "shell32")]
    extern "system" {
        fn ShellExecuteW(
            fenster: *mut std::ffi::c_void,
            was: *const u16,
            datei: *const u16,
            angaben: *const u16,
            ordner: *const u16,
            zeigen: i32,
        ) -> *mut std::ffi::c_void;
    }
    let w = |t: &str| t.encode_utf16().chain(std::iter::once(0)).collect::<Vec<u16>>();
    let (text, titel, oeffnen, adresse) = (
        w("Für David’s APP fehlt «Microsoft Edge WebView2». Nach dem Klick auf OK öffnet sich der Download von Microsoft. Bitte installieren und die App neu starten.\n\nDavid’s APP needs “Microsoft Edge WebView2”. Click OK to open the download from Microsoft, install it and start the app again."),
        w("David’s APP"),
        w("open"),
        w("https://go.microsoft.com/fwlink/p/?LinkId=2124703"),
    );
    let leer = std::ptr::null_mut();
    const OK_ABBRECHEN_HINWEIS: u32 = 0x1 | 0x40;
    unsafe {
        if MessageBoxW(leer, text.as_ptr(), titel.as_ptr(), OK_ABBRECHEN_HINWEIS) == 1 {
            ShellExecuteW(leer, oeffnen.as_ptr(), adresse.as_ptr(), std::ptr::null(), std::ptr::null(), 1);
        }
    }
    true
}

fn main() {
    #[cfg(windows)]
    if webview_fehlt() {
        return;
    }
    tauri::Builder::default()
        // Nur einmal offen: Ein zweiter Start öffnet kein zweites Fenster, sondern holt das offene nach vorne
        // (zwei Fenster würden gleichzeitig in dieselben Daten schreiben). Muss das erste Plugin sein.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.unminimize();
                let _ = w.show();
                let _ = w.set_focus();
            }
        }))
        .plugin(tauri_plugin_opener::init())
        // E-Mail ohne Server (2.22): Leitung zum Mailserver für die App
        .invoke_handler(tauri::generate_handler![
            app_quelle,
            mailnetz::mn_version,
            mailnetz::mn_oeffnen,
            mailnetz::mn_senden,
            mailnetz::mn_lesen,
            mailnetz::mn_tls,
            mailnetz::mn_schliessen,
            // Zweite Kopie der Daten im Ordner der App (2.32)
            kopie::kp_version,
            kopie::kp_schreib,
            kopie::kp_lies,
            kopie::kp_liste,
            kopie::kp_weg,
            kopie::kp_leeren,
            // Automatisches Backup in «Downloads/DavidsAPP» (2.33)
            ablage::ab_ort,
            ablage::ab_schreib,
            ablage::ab_fertig,
            ablage::ab_liste,
            ablage::ab_weg,
            // Abgleich-Dateien in «Downloads» (2.46)
            ablage::ab_neue,
            ablage::ab_neue_lies
        ])
        .setup(|_app| {
            // Mac: Das Fenster wird hier gebaut (tauri.macos.conf.json: "create": false), weil WebKit
            // Downloads nur mit eigenem Ablauf speichert. Windows erstellt das Fenster wie bisher selbst.
            #[cfg(target_os = "macos")]
            mac::fenster(_app)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            // Vor dem Schliessen offene Änderungen speichern: Die App schreibt sonst erst nach 350 ms.
            if let WindowEvent::CloseRequested { api, .. } = event {
                if !SCHLIESST.swap(true, Ordering::SeqCst) {
                    api.prevent_close();
                    if let Some(w) = window.get_webview_window("main") {
                        let _ = w.eval("try{Local.flushAll()}catch(e){}");
                    }
                    mailnetz::alle_zu();
                    let fenster = window.clone();
                    std::thread::spawn(move || {
                        std::thread::sleep(Duration::from_millis(800));
                        let _ = fenster.close();
                    });
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("David’s APP konnte nicht starten");
}

#[cfg(target_os = "macos")]
mod mac {
    use std::ffi::OsStr;
    use std::path::{Path, PathBuf};
    use tauri::webview::DownloadEvent;
    use tauri::{App, Manager, WebviewWindowBuilder};

    pub fn fenster(app: &mut App) -> Result<(), Box<dyn std::error::Error>> {
        let cfg = app
            .config()
            .app
            .windows
            .iter()
            .find(|w| w.label == "main")
            .cloned()
            .ok_or("Fensterangaben fehlen")?;
        WebviewWindowBuilder::from_config(app.handle(), &cfg)?
            // PDFs, Exporte und Sicherungen landen im Ordner «Downloads», nie über eine vorhandene Datei.
            .on_download(|webview, event| {
                if let DownloadEvent::Requested { destination, .. } = event {
                    if let Ok(ordner) = webview.app_handle().path().download_dir() {
                        let name = destination
                            .file_name()
                            .map(|n| n.to_os_string())
                            .unwrap_or_else(|| "Download".into());
                        *destination = frei(&ordner, &name);
                    }
                }
                true
            })
            // E-Mail, Telefon und SMS öffnen die Programme des Macs (Mail, FaceTime, Nachrichten).
            .on_navigation(|url| match url.scheme() {
                "mailto" | "tel" | "sms" => {
                    let _ = tauri_plugin_opener::open_url(url.as_str(), None::<&str>);
                    false
                }
                _ => true,
            })
            .build()?;
        Ok(())
    }

    /// Freier Name im Ordner: «Rechnung.pdf», sonst «Rechnung (2).pdf», «Rechnung (3).pdf» …
    fn frei(ordner: &Path, name: &OsStr) -> PathBuf {
        let ziel = ordner.join(name);
        if !ziel.exists() {
            return ziel;
        }
        let p = Path::new(name);
        let stamm = p
            .file_stem()
            .map(|s| s.to_string_lossy().into_owned())
            .unwrap_or_else(|| "Download".into());
        let endung = p
            .extension()
            .map(|e| format!(".{}", e.to_string_lossy()))
            .unwrap_or_default();
        for i in 2..1000 {
            let k = ordner.join(format!("{stamm} ({i}){endung}"));
            if !k.exists() {
                return k;
            }
        }
        ziel
    }
}
