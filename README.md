# Baltic Rower — Live

Grosse Live-Anzeige für die **cardiostrong Baltic Rower Pro** (Konsole `ICONSOLE+…`).
Läuft im Browser auf Android (Chrome) über Bluetooth LE — keine App, kein App-Store.

![Vorschau der Live-Anzeige](preview.png)

*(Vorschau mit Fantasiewerten — `?demo=1`)*

## Was es anzeigt

Layout: oben **drei Blöcke** — Split, Schlagzahl, Distanz — darunter **Zeit** und **Puls** gross,
ganz unten das Diagramm.

| Feld | Quelle (FTMS Rower Data) |
|---|---|
| **Split /500 m** | Instantaneous Pace, über die letzten 6 s gemittelt (Geschwindigkeit gemittelt); Ø-Split darunter |
| **Schlagzahl (spm)** | Stroke Rate (Rohwert ÷ 2); darunter Meter pro Zug |
| **Distanz** | Total Distance, mit Ziel als „x / Ziel“, Fortschrittsbalken, Restmeter und Prognose („ca. m:ss“) |
| **Zeit** | Elapsed Time; darunter die aktive Zeit (Pausen über 4 s ohne Zug fallen raus) |
| **Puls** | Heart Rate — nur mit Brustgurt. Farbe nach Zone: unter 120 grün, 120–150 gelb, darüber rot |
| **Distanz-Ziel** | frei einstellbar (50 m Schritte, 50–5000 m, oder „Aus“); Signalton beim Erreichen |
| Diagramm | Split (grün) und Schlagzahl (gelb) der letzten 3 min, Lücken bei Pausen |

Die Leistung (Watt) wird **nicht** mehr angezeigt: die Konsole rechnet sie nur aus dem Tempo
und berücksichtigt den Widerstand nicht. Sie wird aber im Verlauf mitgespeichert.
Der Widerstand wird nicht mehr angezeigt, weil die Konsole keinen verlässlichen Wert liefert.

Technik: **Web Bluetooth** + Standard **FTMS** (`0x1826`), Characteristic **Rower Data `0x2AD1`**
(fallback: *Indoor Bike Data* `0x2AD2`). Zusätzlich ist das Hersteller-Protokoll im Service
`0xFFF0` (iConsole+) als Diagnose-Werkzeug eingebaut.

Technik: **Web Bluetooth** + Standard **FTMS** (`0x1826`), Characteristic **Rower Data `0x2AD1`**
(fallback: *Indoor Bike Data* `0x2AD2`). Zusätzlich ist das Hersteller-Protokoll im Service
`0xFFF0` (iConsole+) als Diagnose-Werkzeug eingebaut.

Die Konsole (`ICONSOLE+0211`) liefert einen vollständigen FTMS-Rower-Datenstrom inklusive
Control Point (`2AD9`). Die App fordert beim Verbinden automatisch *Request Control* +
*Start/Resume* an. Ein Programm an der Konsole starten genügt aber auch.

### Frame-Format (verifiziert an echten Daten)

Ein `2AD1`-Frame ist 27 Bytes lang, Flags `FE 0B` (= `0x0BFE`). Beispiel:

```
fe 0b 2c 10 00 00 45 00 00 d5 00 00 00 25 00 00 00 01 00 05 00 00 00 00 00 56 00
      │  └──┬─┘       └──┬─┘    └──┬─┘    └──┬─┘ └──┬─┘    │  └──┬─┘
      │     │            │         │         │      │      │     └ elapsed = 86 s
      │     │            │         │         │      │      └ HR = 0
      │     │            │         │         │      └ total kcal = 5
      │     │            │         │         └ resistance = 1
      │     │            │         └ power = 37 W
      │     │            └ pace = 213 s/500 m  (= 3:33)
      │     └ distance = 69 m
      └ stroke rate = 0x2c/2 = 22 spm, danach Stroke Count = 16
```

Gegenprobe: Pace 213 s/500 m → 2,35 m/s → `2,8 · v³ ≈ 36 W`, gemessen wurden 37 W.
Pace, Power und Distanz passen also ungefähr zusammen (Faustregel, keine Kalibrierung).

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
2. Seite öffnen → optional **Distanz-Ziel** mit −/+ einstellen (halten = schneller;
   Schnellwahl 100, 200, 400, 500, 1000, 2000 m). Die Auswahl bleibt gespeichert.
3. **Verbinden** tippen. Ist die Konsole schon bekannt, verbindet die App direkt,
   ohne Gerätedialog. Sonst erscheint die Auswahl einmalig (`ICONSOLE+…`).
   Wenn die Konsole gerade nicht erreichbar ist, sucht die App im Hintergrund weiter.
4. Losrudern. Beim Erreichen des Ziels ertönt ein Signalton und das Handy vibriert kurz.
5. Ziel während der Fahrt: auf die Distanz-Kachel tippen.
6. Zahnrad oben links: Diagnose, Vollbild, Verlauf, Signalton testen, trennen.

- **Verlauf:** Jede Fahrt wird automatisch gespeichert (alle 2 s Split, Schlagzahl, Watt,
  Puls, Distanz; die letzten 30 Fahrten). Im Verlauf siehst du Übersicht und Diagramm.
  Die Daten liegen nur im Browser dieses Geräts.
- **Nach Update suchen** (Diagnose): holt die aktuelle Version ohne Cache und fragt, ob sie
  geladen werden soll. Die Versionsnummer steht auf dem Startbildschirm (`v.xx`).
- **Vorschau** (in der Diagnose) zeigt die Anzeige mit Fantasiewerten.
- `?demo=1` in der URL macht dasselbe direkt.
- Der Bildschirm bleibt via *Wake Lock* an (wenn der Browser es erlaubt).
- **alle Geräte**: falls die Konsole nicht in der Liste auftaucht. **anderes Gerät**: Dialog
  erzwingen, auch wenn eine Konsole bekannt ist.

### Distanz-Ziel & Signalton

- Das Ziel wird nur in der App gesetzt; die Konsole muss **kein** Programm kennen.
- Der Ton wird beim ersten Tippen entsperrt (Android verlangt eine Nutzer-Geste).
  Mit **Piep testen** in der Diagnose prüfst du ihn.
- Nach einem Reset der Distanz (neues Programm) ist das Ziel wieder scharf.
- Das Ziel lässt sich auch während der Fahrt ändern: auf die Distanz-Kachel tippen.

### Vollbild

Die Seite fordert Vollbild an, außer sie läuft schon als installierte App. Chrome zeigt dabei
immer den Hinweis „zum Beenden ziehen“. Als Home-Bildschirm-App (Chrome-Menü → „App installieren“)
erscheint er nicht.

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
| „Kein FTMS-Service gefunden“ | Der 16-Bit-UUID-Fehler ist behoben (vorher wurden `0x1826` usw. als Dezimalzahl verglichen). Aktuelle Version steht auf dem Startbildschirm (`v.xx`). |
| verbunden, aber alles `--` | Konsole sendet nur `0xFFF0` → Abschnitt *Hersteller-Protokoll* → **Notify abonnieren** |
| Split fehlt, Rest da | Pace ist 0 (Stillstand). Sobald du ziehst, kommt der Wert. |
| Werte frieren ein | Konsole sendet nur während eines Programms → an der Konsole ein Programm starten bzw. losrudern |
| Kein Signalton | Handy nicht stumm? Medien-Lautstärke oben? Einmal **Piep testen** tippen (entsperrt den Ton). |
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
Puls, **Watt** und Widerstandsstufe. Die App liest die Stufe aus dem `f0 b2`-Telegramm
(Byte 18 minus 1) und fragt sie laufend ab, zeigt sie aber nicht mehr an, weil der Wert
nicht verlässlich ist. Die Diagnose hat zusätzlich Ping-Button und Notify-Abo.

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
- Die Watt-Werte der Konsole sind eine Schätzung aus dem Tempo, keine Messung der Zugkraft.
- Die Distanz beruht auf einem festen Umrechnungsfaktor der Konsole und ist nicht gegen eine Referenzstrecke geeicht.
