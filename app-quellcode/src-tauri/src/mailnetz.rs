//! E-Mail ohne Server (2.22): Befehle mn_* für die App (siehe mailnetz_kern.rs).
//! Jeder Befehl läuft auf einem eigenen Faden (spawn_blocking), damit das Fenster nie wartet.

use crate::mailnetz_kern as kern;
use base64::engine::general_purpose::STANDARD as B64;
use base64::Engine;
use serde::Serialize;

#[derive(Serialize)]
pub struct Offen {
    id: u32,
    lokal: String,
}

#[derive(Serialize)]
pub struct Gelesen {
    daten: String,
    zu: bool,
    zeit: bool,
}

async fn faden<T: Send + 'static>(f: impl FnOnce() -> Result<T, String> + Send + 'static) -> Result<T, String> {
    tauri::async_runtime::spawn_blocking(f).await.map_err(|e| format!("Abgebrochen: {e}"))?
}

#[tauri::command]
pub fn mn_version() -> u32 {
    kern::VERSION
}

#[tauri::command]
pub async fn mn_oeffnen(host: String, port: u32, tls: bool, warte: Option<u64>) -> Result<Offen, String> {
    faden(move || kern::oeffnen(&host, port, tls, warte.unwrap_or(20000)).map(|(id, lokal)| Offen { id, lokal })).await
}

#[tauri::command]
pub async fn mn_senden(id: u32, daten: String) -> Result<(), String> {
    let d = B64.decode(daten.as_bytes()).map_err(|e| format!("Daten: {e}"))?;
    faden(move || kern::senden(id, &d)).await
}

#[tauri::command]
pub async fn mn_lesen(id: u32, max: Option<usize>, warte: Option<u64>) -> Result<Gelesen, String> {
    faden(move || {
        kern::lesen(id, max.unwrap_or(262_144), warte.unwrap_or(45_000))
            .map(|g| Gelesen { daten: B64.encode(&g.daten), zu: g.zu, zeit: g.zeit })
    })
    .await
}

#[tauri::command]
pub async fn mn_tls(id: u32, host: String) -> Result<(), String> {
    faden(move || kern::tls(id, &host)).await
}

#[tauri::command]
pub fn mn_schliessen(id: u32) {
    kern::schliessen(id)
}

pub fn alle_zu() {
    kern::alle_zu()
}
