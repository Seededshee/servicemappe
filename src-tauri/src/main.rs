// Servicemappe für Windows: zeigt www/index.html in einem eigenen Fenster (Microsoft Edge WebView2).
// Links mit target="_blank" (Route, Postfach) öffnet das Opener-Plugin im Standardbrowser.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;
use tauri::{Manager, WindowEvent};

static SCHLIESST: AtomicBool = AtomicBool::new(false);

fn main() {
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
        .on_window_event(|window, event| {
            // Vor dem Schliessen offene Änderungen speichern: Die App schreibt sonst erst nach 350 ms.
            if let WindowEvent::CloseRequested { api, .. } = event {
                if !SCHLIESST.swap(true, Ordering::SeqCst) {
                    api.prevent_close();
                    if let Some(w) = window.get_webview_window("main") {
                        let _ = w.eval("try{Local.flushAll()}catch(e){}");
                    }
                    let fenster = window.clone();
                    std::thread::spawn(move || {
                        std::thread::sleep(Duration::from_millis(800));
                        let _ = fenster.close();
                    });
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("Die Servicemappe konnte nicht starten");
}
