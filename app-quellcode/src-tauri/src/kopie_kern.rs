//! Zweite Kopie der Daten im Ordner der App: Dateien schreiben, lesen, auflisten, löschen (ohne Tauri, damit es sich allein prüfen lässt).
//! Räumt WebView2 bei fast vollem Laufwerk seine Datenbank weg, holt die App von hier alles zurück
//! (bausteine/js/…_zweite-kopie-der-daten-im-geschuetzten.js). Der Inhalt ist schon verschlüsselt.
use base64::{engine::general_purpose::STANDARD, Engine};
use std::collections::HashMap;
use std::fs::{self, File, OpenOptions};
use std::io::{ErrorKind, Read, Seek, SeekFrom, Write};
use std::path::{Path, PathBuf};

fn text<E: std::fmt::Display>(e: E) -> String {
    e.to_string()
}

/// Nur einfache Namen, höchstens in einem Unterordner: So bleibt alles in diesem Ordner.
pub fn ort(basis: &Path, pfad: &str) -> Result<PathBuf, String> {
    let mut p = basis.to_path_buf();
    if pfad.is_empty() {
        return Ok(p);
    }
    let teile: Vec<&str> = pfad.split('/').collect();
    let gut = |t: &str| {
        !t.is_empty()
            && t.len() < 80
            && !t.starts_with('.')
            && t.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_' | '.'))
    };
    if teile.len() > 2 || !teile.iter().all(|t| gut(t)) {
        return Err("Pfad nicht erlaubt".into());
    }
    for t in teile {
        p.push(t);
    }
    Ok(p)
}

/// Schreibt neu oder hängt an und wartet, bis es wirklich auf dem Laufwerk ist.
pub fn schreib(basis: &Path, pfad: &str, daten: &str, an: bool) -> Result<(), String> {
    let p = ort(basis, pfad)?;
    let b = STANDARD.decode(daten).map_err(text)?;
    if let Some(o) = p.parent() {
        fs::create_dir_all(o).map_err(text)?;
    }
    let mut f = if an {
        OpenOptions::new().create(true).append(true).open(&p)
    } else {
        File::create(&p)
    }
    .map_err(text)?;
    f.write_all(&b).map_err(text)?;
    f.sync_all().map_err(text)
}

/// Höchstens n Bytes ab Stelle ab; None, wenn es die Datei nicht gibt.
pub fn lies(basis: &Path, pfad: &str, ab: u64, n: u64) -> Result<Option<String>, String> {
    let mut f = match File::open(ort(basis, pfad)?) {
        Ok(f) => f,
        Err(e) if e.kind() == ErrorKind::NotFound => return Ok(None),
        Err(e) => return Err(text(e)),
    };
    f.seek(SeekFrom::Start(ab)).map_err(text)?;
    let mut b = Vec::new();
    f.take(n.min(16 << 20)).read_to_end(&mut b).map_err(text)?;
    Ok(Some(STANDARD.encode(b)))
}

/// Dateien eines Ordners mit ihrer Grösse
pub fn liste(basis: &Path, ordner: &str) -> Result<HashMap<String, u64>, String> {
    let mut l = HashMap::new();
    let d = match fs::read_dir(ort(basis, ordner)?) {
        Ok(d) => d,
        Err(e) if e.kind() == ErrorKind::NotFound => return Ok(l),
        Err(e) => return Err(text(e)),
    };
    for e in d.flatten() {
        if let Ok(m) = e.metadata() {
            if m.is_file() {
                l.insert(e.file_name().to_string_lossy().into_owned(), m.len());
            }
        }
    }
    Ok(l)
}

pub fn weg(basis: &Path, pfad: &str) -> Result<(), String> {
    if pfad.is_empty() {
        return Err("Pfad nicht erlaubt".into());
    }
    match fs::remove_file(ort(basis, pfad)?) {
        Err(e) if e.kind() != ErrorKind::NotFound => Err(text(e)),
        _ => Ok(()),
    }
}

/// Gerät zurücksetzen: den ganzen Ordner löschen
pub fn leeren(basis: &Path) -> Result<(), String> {
    match fs::remove_dir_all(basis) {
        Err(e) if e.kind() != ErrorKind::NotFound => Err(text(e)),
        _ => Ok(()),
    }
}

/// Abgleich-Dateien anderer Geräte im Ordner «Downloads» (2.46): nur «Abgleich….txt», kein Unterordner.
pub fn abgleich_name(name: &str) -> bool {
    name.starts_with("Abgleich")
        && name.to_ascii_lowercase().ends_with(".txt")
        && name.len() < 160
        && !name.contains(['/', '\\', ':'])
        && !name.contains("..")
}

/// Name → (Grösse, Zeitpunkt in Millisekunden); nur Dateien, die höchstens «tage» Tage alt sind
pub fn abgleich_liste(ordner: &Path, tage: u64) -> Result<HashMap<String, (u64, u64)>, String> {
    let mut l = HashMap::new();
    let jetzt = std::time::SystemTime::now();
    for e in match fs::read_dir(ordner) {
        Ok(r) => r,
        Err(e) if e.kind() == ErrorKind::NotFound => return Ok(l),
        Err(e) => return Err(text(e)),
    }
    .flatten()
    {
        let name = e.file_name().to_string_lossy().into_owned();
        if !abgleich_name(&name) {
            continue;
        }
        if let Ok(m) = e.metadata() {
            let wann = m.modified().unwrap_or(jetzt);
            let alt = jetzt.duration_since(wann).map(|d| d.as_secs()).unwrap_or(0);
            if m.is_file() && m.len() > 0 && alt <= tage * 86400 {
                let ms = wann.duration_since(std::time::UNIX_EPOCH).map(|d| d.as_millis() as u64).unwrap_or(0);
                l.insert(name, (m.len(), ms));
            }
        }
    }
    Ok(l)
}

/// Höchstens n Bytes einer solchen Datei ab Stelle ab; None, wenn es sie nicht gibt.
pub fn abgleich_lies(ordner: &Path, name: &str, ab: u64, n: u64) -> Result<Option<String>, String> {
    if !abgleich_name(name) {
        return Err("Name nicht erlaubt".into());
    }
    let mut f = match File::open(ordner.join(name)) {
        Ok(f) => f,
        Err(e) if e.kind() == ErrorKind::NotFound => return Ok(None),
        Err(e) => return Err(text(e)),
    };
    f.seek(SeekFrom::Start(ab)).map_err(text)?;
    let mut b = Vec::new();
    f.take(n.min(8 * 1024 * 1024)).read_to_end(&mut b).map_err(text)?;
    Ok(Some(STANDARD.encode(b)))
}

#[cfg(test)]
mod pruefung {
    use super::*;

    #[test]
    fn hin_und_zurueck() {
        let b = std::env::temp_dir().join(format!("kopie-{}", std::process::id()));
        let _ = leeren(&b);
        let e = |t: &str| STANDARD.encode(t);
        assert_eq!(lies(&b, "k1.txt", 0, 9).unwrap(), None);
        assert!(liste(&b, "").unwrap().is_empty());
        schreib(&b, "k1.txt", &e("eins\n"), false).unwrap();
        schreib(&b, "k1.txt", &e("zwei\n"), true).unwrap();
        assert_eq!(lies(&b, "k1.txt", 5, 99).unwrap(), Some(e("zwei\n")));
        assert_eq!(lies(&b, "k1.txt", 2, 3).unwrap(), Some(e("ns\n")));
        assert_eq!(lies(&b, "k1.txt", 50, 3).unwrap(), Some(String::new()));
        schreib(&b, "dat/aB-_9", &e("foto"), false).unwrap();
        assert_eq!(liste(&b, "dat").unwrap().get("aB-_9"), Some(&4));
        assert_eq!(liste(&b, "").unwrap().len(), 1);
        for p in ["../x", "a/../x", "/x", "a/b/c", "C:\\x", ".x", "a//b"] {
            assert!(schreib(&b, p, "", false).is_err(), "{p}");
        }
        schreib(&b, "k1.txt", &e("neu"), false).unwrap();
        assert_eq!(liste(&b, "").unwrap()["k1.txt"], 3);
        weg(&b, "k1.txt").unwrap();
        weg(&b, "k1.txt").unwrap();
        assert!(weg(&b, "").is_err());
        leeren(&b).unwrap();
        leeren(&b).unwrap();
        assert!(!b.exists());
    }
}
