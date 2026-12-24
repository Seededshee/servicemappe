//! E-Mail ohne Server (2.22), Kern ohne Tauri: Leitungen zum Mailserver für die App.
//! Öffnet TCP oder TLS, liest und schreibt Bytes und schaltet auf Wunsch auf TLS um (STARTTLS).
//! IMAP, POP3 und SMTP spricht die App selbst (mailnetz.js). Zertifikat und Servername prüft immer das System
//! (Windows: SChannel, Mac: Security.framework). Unverschlüsselt nur zu den Mail-Ports 25/110/143/587/2525
//! (für STARTTLS), zum Gerät selbst und (2.28) zu einem Rechner im eigenen Netz, etwa 192.168.1.20 (eigene KI mit Ollama).

use native_tls::{Certificate, TlsConnector, TlsStream};
use std::collections::HashMap;
use std::io::{ErrorKind, Read, Write};
use std::net::{Shutdown, TcpStream, ToSocketAddrs};
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::{Arc, Mutex, OnceLock};
use std::time::{Duration, Instant};

pub const VERSION: u32 = 1;
const MAX_LEITUNGEN: usize = 24;
const LEERLAUF: Duration = Duration::from_secs(600);

/// Nur für Tests: zusätzliche Stammzertifikate (PEM). In der App leer.
pub static TEST_WURZEL: OnceLock<Vec<u8>> = OnceLock::new();

enum Strom {
    Roh(TcpStream),
    Tls(Box<TlsStream<TcpStream>>),
    Leer,
}

struct Leitung {
    strom: Strom,
    host: String,
}

struct Eintrag {
    leitung: Arc<Mutex<Leitung>>,
    /// Zweiter Griff auf den Socket: schliesst auch, während ein Lesen wartet.
    stopper: TcpStream,
    zuletzt: Instant,
}

pub struct Gelesen {
    pub daten: Vec<u8>,
    pub zu: bool,
    pub zeit: bool,
}

static NAECHSTE: AtomicU32 = AtomicU32::new(1);

fn alle() -> &'static Mutex<HashMap<u32, Eintrag>> {
    static L: OnceLock<Mutex<HashMap<u32, Eintrag>>> = OnceLock::new();
    L.get_or_init(|| Mutex::new(HashMap::new()))
}

fn lokal(h: &str) -> bool {
    h.eq_ignore_ascii_case("localhost") || h == "127.0.0.1" || h == "::1"
}

/// Eigenes Netz (10.x, 172.16–31.x, 192.168.x) als Zahlenadresse: für eine eigene KI auf einem Rechner im Haus
fn hausnetz(h: &str) -> bool {
    h.parse::<std::net::Ipv4Addr>().map(|a| a.is_private()).unwrap_or(false)
}

fn port_erlaubt(host: &str, port: u32, tls: bool) -> bool {
    tls || lokal(host) || (port >= 1024 && hausnetz(host)) || matches!(port, 25 | 110 | 143 | 587 | 2525)
}

fn host_ok(h: &str) -> bool {
    !h.is_empty() && h.len() <= 253 && h.chars().all(|c| c.is_ascii_alphanumeric() || c == '.' || c == '-' || c == ':')
}

fn verbinder() -> Result<TlsConnector, String> {
    let mut b = TlsConnector::builder();
    if let Some(pem) = TEST_WURZEL.get() {
        let c = Certificate::from_pem(pem).map_err(|e| format!("Testzertifikat: {e}"))?;
        b.add_root_certificate(c);
    }
    b.build().map_err(|e| format!("TLS nicht verfügbar: {e}"))
}

fn tls_auf(tcp: TcpStream, host: &str) -> Result<TlsStream<TcpStream>, String> {
    let _ = tcp.set_read_timeout(Some(Duration::from_secs(30)));
    let _ = tcp.set_write_timeout(Some(Duration::from_secs(30)));
    verbinder()?.connect(host, tcp).map_err(|e| match e {
        native_tls::HandshakeError::Failure(f) => format!("TLS-Fehler: {f}"),
        native_tls::HandshakeError::WouldBlock(_) => "TLS-Fehler: Zeitüberschreitung".to_string(),
    })
}

fn hole(id: u32) -> Result<Arc<Mutex<Leitung>>, String> {
    let mut l = alle().lock().map_err(|_| "Leitungen gesperrt".to_string())?;
    let e = l.get_mut(&id).ok_or_else(|| format!("Leitung {id} ist geschlossen"))?;
    e.zuletzt = Instant::now();
    Ok(e.leitung.clone())
}

fn aufraeumen() {
    let alt: Vec<u32> = match alle().lock() {
        Ok(l) => l.iter().filter(|(_, e)| e.zuletzt.elapsed() > LEERLAUF).map(|(k, _)| *k).collect(),
        Err(_) => return,
    };
    for id in alt {
        schliessen(id);
    }
}

/// Öffnet eine Leitung. Gibt (id, eigene Adresse) zurück.
pub fn oeffnen(host: &str, port: u32, tls: bool, warte_ms: u64) -> Result<(u32, String), String> {
    let host = host.trim().to_string();
    if !host_ok(&host) {
        return Err("Ungültiger Servername".into());
    }
    if port == 0 || port > 65535 {
        return Err("Ungültiger Port".into());
    }
    if !port_erlaubt(&host, port, tls) {
        return Err(format!("Port {port} geht nur verschlüsselt (SSL/TLS)"));
    }
    aufraeumen();
    if alle().lock().map(|l| l.len()).unwrap_or(0) >= MAX_LEITUNGEN {
        return Err("Zu viele offene Leitungen".into());
    }
    let warte = Duration::from_millis(warte_ms.clamp(1000, 60000));
    let adressen: Vec<_> = (host.as_str(), port as u16)
        .to_socket_addrs()
        .map_err(|e| format!("Server nicht gefunden: {e}"))?
        .collect();
    let mut letzter = String::from("keine Adresse");
    let mut tcp = None;
    for a in adressen {
        match TcpStream::connect_timeout(&a, warte) {
            Ok(s) => {
                tcp = Some(s);
                break;
            }
            Err(e) => letzter = e.to_string(),
        }
    }
    let tcp = tcp.ok_or(letzter)?;
    let _ = tcp.set_nodelay(true);
    let eigen = tcp.local_addr().map(|a| a.ip().to_string()).unwrap_or_default();
    let stopper = tcp.try_clone().map_err(|e| e.to_string())?;
    let strom = if tls { Strom::Tls(Box::new(tls_auf(tcp, &host)?)) } else { Strom::Roh(tcp) };
    let id = NAECHSTE.fetch_add(1, Ordering::SeqCst);
    let e = Eintrag { leitung: Arc::new(Mutex::new(Leitung { strom, host })), stopper, zuletzt: Instant::now() };
    alle().lock().map_err(|_| "Leitungen gesperrt".to_string())?.insert(id, e);
    Ok((id, eigen))
}

pub fn senden(id: u32, daten: &[u8]) -> Result<(), String> {
    let l = hole(id)?;
    let mut l = l.lock().map_err(|_| "Leitung gesperrt".to_string())?;
    let r = match &mut l.strom {
        Strom::Roh(s) => s.write_all(daten).and_then(|_| s.flush()),
        Strom::Tls(s) => s.write_all(daten).and_then(|_| s.flush()),
        Strom::Leer => return Err("Leitung ist geschlossen".into()),
    };
    r.map_err(|e| format!("Senden: {e}"))
}

pub fn lesen(id: u32, max: usize, warte_ms: u64) -> Result<Gelesen, String> {
    let l = hole(id)?;
    let mut l = l.lock().map_err(|_| "Leitung gesperrt".to_string())?;
    let n = max.clamp(1, 1_048_576);
    let mut puf = vec![0u8; n];
    let warte = Some(Duration::from_millis(warte_ms.clamp(100, 120_000)));
    let r = match &mut l.strom {
        Strom::Roh(s) => {
            let _ = s.set_read_timeout(warte);
            s.read(&mut puf)
        }
        Strom::Tls(s) => {
            let _ = s.get_ref().set_read_timeout(warte);
            s.read(&mut puf)
        }
        Strom::Leer => return Err("Leitung ist geschlossen".into()),
    };
    match r {
        Ok(0) => Ok(Gelesen { daten: Vec::new(), zu: true, zeit: false }),
        Ok(k) => {
            puf.truncate(k);
            Ok(Gelesen { daten: puf, zu: false, zeit: false })
        }
        Err(e) if e.kind() == ErrorKind::WouldBlock || e.kind() == ErrorKind::TimedOut => {
            Ok(Gelesen { daten: Vec::new(), zu: false, zeit: true })
        }
        Err(e) if e.kind() == ErrorKind::ConnectionReset || e.kind() == ErrorKind::ConnectionAborted || e.kind() == ErrorKind::UnexpectedEof => {
            Ok(Gelesen { daten: Vec::new(), zu: true, zeit: false })
        }
        Err(e) => Err(format!("Lesen: {e}")),
    }
}

/// STARTTLS: schaltet die offene Leitung auf TLS um (nur zum selben Server).
pub fn tls(id: u32, host: &str) -> Result<(), String> {
    let l = hole(id)?;
    let mut l = l.lock().map_err(|_| "Leitung gesperrt".to_string())?;
    if !host.eq_ignore_ascii_case(&l.host) {
        return Err("STARTTLS nur zum selben Server".into());
    }
    let alt = std::mem::replace(&mut l.strom, Strom::Leer);
    let tcp = match alt {
        Strom::Roh(s) => s,
        anders => {
            l.strom = anders;
            return Err("Schon verschlüsselt".into());
        }
    };
    let h = l.host.clone();
    l.strom = Strom::Tls(Box::new(tls_auf(tcp, &h)?));
    Ok(())
}

pub fn schliessen(id: u32) {
    let e = match alle().lock() {
        Ok(mut l) => l.remove(&id),
        Err(_) => None,
    };
    if let Some(e) = e {
        let _ = e.stopper.shutdown(Shutdown::Both);
    }
}

pub fn alle_zu() {
    let ids: Vec<u32> = match alle().lock() {
        Ok(l) => l.keys().copied().collect(),
        Err(_) => return,
    };
    for id in ids {
        schliessen(id);
    }
}

#[allow(dead_code)]
pub fn offen() -> usize {
    alle().lock().map(|l| l.len()).unwrap_or(0)
}
