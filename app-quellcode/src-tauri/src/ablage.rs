//! Befehle ab_…: der Ordner «Downloads/DavidsAPP» für das automatische Backup (ab 2.33).
//! Die App schreibt, sieht und löscht hier nur ihre eigenen Dateien «Backup-Auto_….json»; alles andere im Ordner rührt sie nicht an.
//! Geschrieben wird zuerst «….json.teil». Erst wenn die Grösse stimmt, bekommt die Datei ihren richtigen Namen.
use crate::kopie_kern as kern;
use std::collections::HashMap;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

const TEIL: &str = ".teil";

fn erlaubt(name: &str) -> Result<(), String> {
    if name.starts_with("Backup-Auto_") && name.ends_with(".json") {
        Ok(())
    } else {
        Err("Name nicht erlaubt".into())
    }
}

async fn faden<T: Send + 'static>(
    app: AppHandle,
    f: impl FnOnce(PathBuf) -> Result<T, String> + Send + 'static,
) -> Result<T, String> {
    let basis = app.path().download_dir().map_err(|e| e.to_string())?.join("DavidsAPP");
    tauri::async_runtime::spawn_blocking(move || f(basis))
        .await
        .map_err(|e| format!("Abgebrochen: {e}"))?
}

#[tauri::command]
pub async fn ab_ort(app: AppHandle) -> Result<String, String> {
    faden(app, |b| Ok(b.to_string_lossy().into_owned())).await
}

#[tauri::command]
pub async fn ab_schreib(app: AppHandle, name: String, daten: String, an: bool) -> Result<(), String> {
    erlaubt(&name)?;
    faden(app, move |b| kern::schreib(&b, &format!("{name}{TEIL}"), &daten, an)).await
}

/// Grösse prüfen, dann umbenennen
#[tauri::command]
pub async fn ab_fertig(app: AppHandle, name: String, n: u64) -> Result<(), String> {
    erlaubt(&name)?;
    faden(app, move |b| {
        let teil = kern::ort(&b, &format!("{name}{TEIL}"))?;
        let ist = std::fs::metadata(&teil).map_err(|e| e.to_string())?.len();
        if ist != n {
            let _ = std::fs::remove_file(&teil);
            return Err(format!("Unvollständig: {ist} von {n}"));
        }
        std::fs::rename(&teil, kern::ort(&b, &name)?).map_err(|e| e.to_string())
    })
    .await
}

#[tauri::command]
pub async fn ab_liste(app: AppHandle) -> Result<HashMap<String, u64>, String> {
    faden(app, |b| {
        let mut l = kern::liste(&b, "")?;
        l.retain(|n, _| erlaubt(n).is_ok());
        Ok(l)
    })
    .await
}

#[tauri::command]
pub async fn ab_weg(app: AppHandle, name: String) -> Result<(), String> {
    erlaubt(&name)?;
    faden(app, move |b| kern::weg(&b, &name)).await
}

/// Abgleich ohne Server (2.46): Dateien anderer Geräte, die in «Downloads» liegen. Die App liest nur «Abgleich….txt» und ändert nichts.
async fn unten<T: Send + 'static>(
    app: AppHandle,
    f: impl FnOnce(PathBuf) -> Result<T, String> + Send + 'static,
) -> Result<T, String> {
    let ordner = app.path().download_dir().map_err(|e| e.to_string())?;
    tauri::async_runtime::spawn_blocking(move || f(ordner))
        .await
        .map_err(|e| format!("Abgebrochen: {e}"))?
}

#[tauri::command]
pub async fn ab_neue(app: AppHandle) -> Result<HashMap<String, (u64, u64)>, String> {
    unten(app, |o| kern::abgleich_liste(&o, 14)).await
}

#[tauri::command]
pub async fn ab_neue_lies(app: AppHandle, name: String, ab: u64, n: u64) -> Result<Option<String>, String> {
    unten(app, move |o| kern::abgleich_lies(&o, &name, ab, n)).await
}
