# Baltic Rower — Live

Grosse Live-Anzeige für die **cardiostrong Baltic Rower Pro** (Konsole `ICONSOLE+…`).
Läuft im Browser auf Android (Chrome) über Bluetooth LE — keine App, kein App-Store.

![Vorschau der Live-Anzeige](preview.png)

*(Vorschau mit Fantasiewerten — `?demo=1`)*

## Was es anzeigt

| Feld | Quelle |
|---|---|
| **Split /500 m** | FTMS *Instantaneous Pace*, sonst aus Speed berechnet |
| **Schlagfrequenz (spm)** | FTMS *Stroke Rate* (bzw. Cadence) |
| **Zeit, Distanz, Schläge** | FTMS |
| **Leistung (W)**, **Puls**, **Kalorien**, **Widerstand** | FTMS, falls die Konsole sie sendet |
| Split-/spm-Verlauf | aus den Live-Werten mitgeschnitten (letzte 3 min) |

Technik: **Web Bluetooth** + Standard **FTMS** (`0x1826`), Characteristic **Rower Data `0x2AD1`**
(fallback: *Indoor Bike Data* `0x2AD2`). Zusätzlich ist das Hersteller-Protokoll im Service
`0xFFF0` (iConsole+) als Diagnose-Werkzeug eingebaut.

Deine Konsole (`ICONSOLE+0211`) stellt im FTMS nur `2ACC`, `2AD1`, `2AD3`, `2AD4`, `2AD5`
und `2AD6` bereit — **keinen** Control Point (`2AD9`). Deshalb wird nichts gesteuert; die
Anzeige hört nur passiv zu. Ein Programm an der Konsole starten genügt.

## Starten

Web Bluetooth braucht **HTTPS** (oder `localhost`). Drei Wege:

### 1. GitHub Pages (empfohlen, echtes HTTPS)

Repo pushen, Pages auf den Branch stellen — fertig. Adresse dann
`https://<user>.github.io/<repo>/`.

### 2. Lokal mit HTTPS

```bash
python3 serve.py
# → https://<LAN-IP>:8443/
```

Am Natel die Zertifikatswarnung einmal bestätigen (*Erweitert → Weiter*).
Das Zertifikat ist selbstsigniert und liegt in `.cert/`.

### 3. Lokal ohne HTTPS (Chrome-Flag)

```bash
python3 serve.py --http          # http://<LAN-IP>:8000
```

Dann in Chrome am Natel `chrome://flags/#unsafely-treat-insecure-origin-as-secure`
öffnen, `http://<LAN-IP>:8000` eintragen, Chrome neu starten.

Variante ohne WLAN: Natel per USB, `adb reverse tcp:8000 tcp:8000`,
dann `http://localhost:8000` öffnen.

## Bedienung

1. Konsole einschalten.
2. Seite öffnen → **Verbinden** → `ICONSOLE+…` wählen.
3. Losrudern. Die Anzeige startet mit dem ersten Datenpaket.
4. Zahnrad unten rechts: Diagnose, Vollbild, trennen.

- **Vorschau** auf dem Startbildschirm zeigt die Anzeige mit Fantasiewerten.
- `?demo=1` in der URL macht dasselbe direkt.
- Der Bildschirm bleibt via *Wake Lock* an (wenn der Browser es erlaubt).
- **alle Geräte anzeigen**: falls die Konsole nicht in der Liste auftaucht.

## Wenn keine Daten kommen

Zahnrad → **Diagnose**. Dort steht:

- ob der FTMS-Service gefunden wurde,
- welche Characteristics existieren (inkl. Properties),
- die Roh-Frames als Hex.

Typische Fälle:

| Symptom | Ursache / Lösung |
|---|---|
| Gerät erscheint nicht | Konsole an? Bluetooth an? Standort-Berechtigung für Chrome? „alle Geräte anzeigen“ |
| Verbindung schlägt fehl | nRF Connect o. ä. **vollständig trennen/schliessen** — die Konsole erlaubt nur **eine** Verbindung gleichzeitig |
| Verbindung bricht nach 1–2 s ab | Bluetooth am Natel einmal **aus- und wieder einschalten**, dann erneut verbinden. Nach einem abgebrochenen Versuch liefert Android sonst kurzzeitig eine leere Service-Liste aus dem Cache. |
| „Kein FTMS-Service gefunden“ | Prüfe in der Diagnose die Zeile **Build**. Bei `2026-12-03 · UUID-Fix` ist der 16-Bit-UUID-Bug behoben (vorher wurden `0x1826` usw. als Dezimalzahl verglichen). |
| verbunden, aber alles `--` | Konsole sendet nur `0xFFF0` → Abschnitt *Hersteller-Protokoll* → **Notify abonnieren** |
| Split fehlt, Rest da | Konsole liefert kein Pace-Feld; wird aus Distanz/Speed geschätzt |
| Werte frieren ein | Konsole sendet nur während eines Programms → an der Konsole ein Programm starten bzw. losrudern |
| Log wird gebraucht | Diagnose → **Log kopieren** |

## Hersteller-Protokoll (Reverse Engineering)

Der Service `0xFFF0` gehört zur iConsole+-Familie. Bekannt aus
[haraldh/iconsole](https://github.com/haraldh/iconsole) und
[gissleh/iconsole-bike-client](https://github.com/gissleh/iconsole-bike-client):

```
Request:  f0  a0..a6  01 01  [params…]  checksum(sum)
Response: f0  b0..b6  01 01  [data…]
```

`f0 a0 01 01 92` = Ping. Antwort `b2` enthält Zeit, Speed, RPM, Distanz, kcal,
Puls, **Watt** und Widerstandsstufe. Die Diagnose hat einen Ping-Button und ein
Notify-Abo, um die Characteristics der eigenen Konsole zu ermitteln.

## Dateien

```
index.html            die ganze App (HTML/CSS/JS, keine Abhängigkeiten)
manifest.webmanifest  Homescreen-Eintrag, Querformat
icon-192/512.png      Icons
serve.py              lokaler HTTPS-Server mit selbstsigniertem Zertifikat
```

## Grenzen

- Web Bluetooth gibt es nur in Chromium-Browsern (Android/Desktop), **nicht** in Safari/iOS.
- iOS bräuchte eine native App (Swift + CoreBluetooth).
- Die Kalorien-/Watt-Werte der Konsole sind Schätzungen des Geräts, keine Messung.
