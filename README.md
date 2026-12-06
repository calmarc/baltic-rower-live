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
| **Puls** | Heart Rate — nur mit Brustgurt. Zonen: feste Grenzen 120/150, oder 70 %/85 % von Max-Puls (siehe *Pulszonen*) |
| **Zeit** | Elapsed Time der Konsole, sonst App-Uhr ab dem ersten Zug; darunter die aktive Zeit (Pausen über 4 s ohne Zug fallen raus). Im Intervall oder Zeit-Ziel zeigt sie stattdessen Phase bzw. Restzeit |
| **Distanz-Ziel** | siehe *Modi* |
| Diagramm | Split (grün, oben = schneller) und Schlagzahl (gelb) der letzten 3 min, Lücken bei Pausen |

Die Leistung (Watt) wird **nicht** mehr angezeigt: die Konsole rechnet sie nur aus dem Tempo
und berücksichtigt den Widerstand nicht. Sie wird aber im Verlauf mitgespeichert.
Der Widerstand wird nicht mehr angezeigt, weil die Konsole keinen verlässlichen Wert liefert.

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

Repo pushen, Pages auf den Branch stellen — fertig. Aktuelle Adresse:
`https://calmarc.github.io/baltic-rower-live/`.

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
2. Seite öffnen. Auf dem Startbildschirm stellst du den **Modus** ein (siehe unten), optional
   **Max-Puls** oder **Alter** für die Pulszonen und einen **Ziel-Split** für den Pacer.
3. **Verbinden** tippen. Ist die Konsole schon bekannt, verbindet die App direkt, ohne
   Gerätedialog. Sonst erscheint die Auswahl einmalig (`ICONSOLE+…`). Ist die Konsole gerade
   nicht erreichbar, sucht die App im Hintergrund weiter.
4. Losrudern.
5. **Modi umschalten, ohne zu trennen:** ☰ oben links auf der Werteseite öffnet die Modi-Seite. Auswahl wirkt sofort; „Fertig“ (unten, immer sichtbar) bringt dich zurück
   zu den Werten, „Verbindung trennen“ beendet die Verbindung.
6. Zahnrad ⚙ oben rechts (links neben „Status“): Diagnose, Vollbild, Verlauf, Signalton testen.

![Modi-Seite mit Tabata, Ziel-Split und Pulszonen](docs/modi.png)

### Modi

Die **Hauptmodi** Distanz-Ziel, Intervall, Zeit-Ziel und Schlagzahl-Ziel schließen sich gegenseitig
aus: Es ist immer höchstens einer aktiv, „Aus“ ist dann rot. Die **Zusatzoptionen** Pacer und
Pulszonen lassen sich mit jedem Hauptmodus kombinieren.

Der aktive Modus steht oben links neben ☰, z. B. „500 m“ oder „Tabata 20/10 ×8“.
Zeit-Ziel und Intervall starten mit dem ersten Zug, nicht schon beim Auswählen.

| Modus | Was passiert |
|---|---|
| **Distanz-Ziel** | Schnellwahl 100, 200, 400, 500, 1000, 2000, 3000, 5000 m oder „Aus“. Im Distanz-Fenster (Tippen auf die Distanz-Kachel) feinstufig in 50-m-Schritten. Restmeter, Prognose („Ziel in ca. m:ss“), Fortschrittsbalken. Beim Erreichen: Signalton, und die Distanz-Kachel blinkt rot. |
| **Zeit-Ziel** | 10, 20, 30 oder 60 min. Die Zeit-Kachel zeigt die Restzeit, Ticks bei 3-2-1, Signalton am Ende. |
| **Schlagzahl-Ziel** | 18–28 spm oder „Aus“. Die Schlagzahl-Anzeige ist grün im Bereich ±2 spm um das Ziel, rot außerhalb. Beim Verlassen des Bereichs ein Signalton (höchstens alle 8 s). |
| **Intervall** | Voreinstellungen: Tabata 20/10 ×8, 30/30 ×10, 15/15 ×12, Sprint 10/50 ×6, 1/1 min ×8, 4/2 min ×4. Oder **Eigen**: Arbeit und Pause in Sekunden, Runden, Warm-up und Cool-down in Minuten. Vor dem ersten Intervall 10 s „Bereit“. Die letzte Pause entfällt, der Timer endet nach der letzten Arbeitsphase. Ticks bei 3-2-1 vor jedem Phasenwechsel, Signalton beim Wechsel. Der Countdown startet beim ersten Zug. |
| **Pacer** (Zusatz) | Ziel-Split eingeben (z. B. `2:00`). Der Split wird grün, wenn du schneller bist, sonst rot. Darunter steht der Abstand zum Ziel-Tempo, z. B. „+12 m voraus“. |
| **500-m-Splits** | Automatisch bei jedem 500-m-Stück: kurzer Hinweis mit Split. Im Verlauf steht die Liste mit Split und Schlagzahl. |

Die Intervall-Farben in der Zeit-Kachel: Arbeit rot, Pause blau, Bereit und Warm-up gelb.

![Live-Anzeige mit Intervall (Demo-Werte)](docs/anzeige.png)

### Zeit-Reset

Ein Tipp auf die Zeit-Kachel setzt Zeit, Distanz, Züge, Split, Ø-Split, Diagramme und das
Intervall zurück. Das Distanz-Ziel bleibt eingestellt. Die bisherige Fahrt wird im Verlauf
gespeichert. Ist sie kürzer als 60 s, wird sie verworfen.

### Pulszonen

Ohne Eingabe gelten feste Grenzen: unter 120 grün, 120–150 gelb, darüber rot. Mit **Max-Puls**
(oder **Alter**, dann Max-Puls = 220 − Alter) liegen die Grenzen bei 70 % und 85 % von Max-Puls.
Die Zonenzeiten stehen in der Zusammenfassung im Verlauf.

### Verlauf

- Jede Fahrt wird automatisch gespeichert: alle 2 s Split, Schlagzahl, Watt, Puls und Distanz,
  die letzten 30 Fahrten.
- Das Diagramm zeigt Min und Max jeder Linie am Rand und eine Zeitachse.
- Zusammenfassung: Ø-Split, Ø-Watt, Ø-Puls, Zeit in den Pulszonen und die 500-m-Splits.
- **Export:** **TCX** für Strava und Garmin Connect, **CSV** für Tabellen.
- Die Daten liegen nur im Browser dieses Geräts.

### Weiteres

- **Nach Update suchen** (Diagnose): holt die aktuelle Version ohne Cache und fragt, ob sie
  geladen werden soll. Die Versionsnummer steht auf dem Startbildschirm (`v.xx`).
- **Vorschau** (in der Diagnose) und `?demo=1` in der URL zeigen die Anzeige mit Fantasiewerten.
- Der Ton wird beim ersten Tippen entsperrt (Android verlangt eine Nutzer-Geste). Mit
  **Piep testen** in der Diagnose prüfst du ihn.
- Der Bildschirm bleibt via *Wake Lock* an (wenn der Browser es erlaubt).
- **alle Geräte**: falls die Konsole nicht in der Liste auftaucht. **anderes Gerät**: Dialog
  erzwingen, auch wenn eine Konsole bekannt ist.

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
docs/                 Screenshots für dieses README
```

## Grenzen

- Web Bluetooth gibt es nur in Chromium-Browsern (Android/Desktop), **nicht** in Safari/iOS.
- iOS bräuchte eine native App (Swift + CoreBluetooth).
- Die Watt-Werte der Konsole sind eine Schätzung aus dem Tempo, keine Messung der Zugkraft.
- Die Distanz beruht auf einem festen Umrechnungsfaktor der Konsole und ist nicht gegen eine Referenzstrecke geeicht.
- TCX enthält Zeit, Distanz, Puls, Schlagzahl und Watt, aber keine GPS-Daten. Ein Import in Strava oder Garmin Connect ist noch nicht gegengeprüft.
