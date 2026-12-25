//! Befehle kp_…: zweite Kopie der Daten (kopie_kern.rs) im Datenordner der App
//! (Windows: %LOCALAPPDATA%\io.github.seededshee.servicemappe\zweitkopie, Mac: ~/Library/Application Support/…).
//! Jeder Befehl läuft auf einem eigenen Faden, damit das Fenster nie wartet.
use crate::kopie_kern as kern;
use std::collections::HashMap;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

async fn faden<T: Send + 'static>(
    app: AppHandle,
    f: impl FnOnce(PathBuf) -> Result<T, String> + Send + 'static,
) -> Result<T, String> {
    let basis = app.path().app_local_data_dir().map_err(|e| e.to_string())?.join("zweitkopie");
    tauri::async_runtime::spawn_blocking(move || f(basis))
        .await
        .map_err(|e| format!("Abgebrochen: {e}"))?
}

#[tauri::command]
pub fn kp_version() -> u32 {
    1
}

#[tauri::command]
pub async fn kp_schreib(app: AppHandle, pfad: String, daten: String, an: bool) -> Result<(), String> {
    faden(app, move |b| kern::schreib(&b, &pfad, &daten, an)).await
}

#[tauri::command]
pub async fn kp_lies(app: AppHandle, pfad: String, ab: u64, n: u64) -> Result<Option<String>, String> {
    faden(app, move |b| kern::lies(&b, &pfad, ab, n)).await
}

#[tauri::command]
pub async fn kp_liste(app: AppHandle, ordner: String) -> Result<HashMap<String, u64>, String> {
    faden(app, move |b| kern::liste(&b, &ordner)).await
}

#[tauri::command]
pub async fn kp_weg(app: AppHandle, pfad: String) -> Result<(), String> {
    faden(app, move |b| kern::weg(&b, &pfad)).await
}

#[tauri::command]
pub async fn kp_leeren(app: AppHandle) -> Result<(), String> {
    faden(app, move |b| kern::leeren(&b)).await
}
