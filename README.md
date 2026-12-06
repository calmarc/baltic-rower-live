# Baltic Rower — Live

**Install on your phone:** scan the code, or open
**[calmarc.github.io/baltic-rower-live/install/](https://calmarc.github.io/baltic-rower-live/install/)**

<p align="center"><a href="https://calmarc.github.io/baltic-rower-live/install/"><img src="install/qr.png" alt="QR code to the install page" width="220"></a></p>

Large live display for the **cardiostrong Baltic Rower Pro** (console `ICONSOLE+…`).
Runs in the browser on Android (Chrome) over Bluetooth LE — no app, no app store.

![Live display preview](preview.png)

*(Preview with dummy values — `?demo=1`)*

## What it shows

Layout: at the top **three blocks** — split, stroke rate, distance — below them **time** and **heart rate** in large type,
and the chart at the very bottom.

| Field | Source (FTMS Rower Data) |
|---|---|
| **Split /500 m** | Instantaneous pace, averaged over the last 6 s (speed averaged); average split below |
| **Stroke rate (spm)** | Stroke rate (raw value ÷ 2); meters per stroke below |
| **Distance** | Total distance, with the goal as “x / goal”, progress bar, remaining meters and forecast (“approx. m:ss”) |
| **Time** | Elapsed time from the first stroke (app clock); active time below (pauses over 4 s without a stroke are excluded). In an interval or time goal it shows the phase or time left instead |
| **Heart rate** | Heart rate — only with a chest strap. Zones: fixed limits 120/150, or 70 %/85 % of max HR (see *HR zones*) |
| **Distance goal** | see *Modes* |
| Chart | Split (green, top = faster) and stroke rate (yellow) of the last 3 min, gaps during pauses |

Power (watts) is **no longer** shown: the console only calculates it from the pace
and does not take the resistance into account. It is still saved in the history.
Resistance is no longer shown either, because the console does not provide a reliable value.

Technology: **Web Bluetooth** + standard **FTMS** (`0x1826`), characteristic **Rower Data `0x2AD1`**
(fallback: *Indoor Bike Data* `0x2AD2`). The manufacturer protocol on service
`0xFFF0` (iConsole+) is also built in as a diagnostic tool.

The console (`ICONSOLE+0211`) provides a complete FTMS rower data stream including the
control point (`2AD9`). When connecting, the app automatically requests *Request Control* +
*Start/Resume*. Starting a program on the console is also enough.

### Frame format (verified against real data)

A `2AD1` frame is 27 bytes long, flags `FE 0B` (= `0x0BFE`). Example:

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
      └ stroke rate = 0x2c/2 = 22 spm, followed by stroke count = 16
```

Cross-check: pace 213 s/500 m → 2.35 m/s → `2.8 · v³ ≈ 36 W`, measured was 37 W.
Pace, power and distance therefore roughly agree (rule of thumb, no calibration).

## Getting started

Easiest way to install (Android or desktop Chrome): the install page, [install/](install/), with the install steps. The app itself is at the same address without `install/`.

Web Bluetooth needs **HTTPS** (or `localhost`). Three ways:

### 1. GitHub Pages (recommended, real HTTPS)

Push the repo, set Pages to the branch — done. Current address:
`https://calmarc.github.io/baltic-rower-live/`.

### 2. Locally with HTTPS

```bash
python3 serve.py
# → https://<LAN-IP>:8443/
```

On the phone, confirm the certificate warning once (*Advanced → Proceed*).
The certificate is self-signed and lives in `.cert/`.

### 3. Locally without HTTPS (Chrome flag)

```bash
python3 serve.py --http          # http://<LAN-IP>:8000
```

Then open `chrome://flags/#unsafely-treat-insecure-origin-as-secure` in Chrome on the phone,
enter `http://<LAN-IP>:8000`, and restart Chrome.

Variant without Wi-Fi: phone via USB, `adb reverse tcp:8000 tcp:8000`,
then open `http://localhost:8000`.

## Usage

1. Switch on the console.
2. Open the page. On the start screen, set the **mode** (see below), optionally
   **max HR** or **age** for the HR zones and a **target split** for the pacer.
3. Tap **Connect**. If the console is already known, the app connects directly, without the
   device dialog. Otherwise the selection appears once (`ICONSOLE+…`). If the console is
   currently out of reach, the app keeps searching in the background.
4. Start rowing.
5. **Switch modes without disconnecting:** ☰ at the top left of the values page opens the modes page. Changes apply immediately; “Done” (at the bottom, always visible) takes you back
   to the values, “Disconnect” ends the connection.
6. Gear ⚙ at the top right (next to “Status”): diagnostics, full screen, history, test the beep.

![Modes page with Tabata, target split and HR zones](docs/modi.png)

### Modes

The **main modes** distance goal, interval, time goal and ghost are mutually exclusive: at most one is active
at a time, and “Off” is then red. The **add-ons** stroke-rate target, pacer and HR zones can be
combined with any main mode and with each other.

The active mode is shown at the top left next to ☰, e.g. “500 m” or “Tabata 20/10 ×8”.
Time goal and interval start with the first stroke, not when you select them.

| Mode | What happens |
|---|---|
| **Distance goal** | Quick picks 100, 200, 400, 500, 1000, 2000, 3000, 5000 m, or “Off”. Tapping the distance tile opens the modes page. Remaining meters, forecast (“finish in ~ m:ss”), progress bar. On reaching it: beep, the distance tile flashes red, and the display freezes on the final values. |
| **Time goal** | 10, 20, 30 or 60 min. The time tile shows the time left, ticks at 3-2-1, beep at the end; then the display freezes at the goal time. |
| **Interval** | Presets: Tabata 20/10 ×8, 30/30 ×10, 15/15 ×12, Sprint 10/50 ×6, 1/1 min ×8, 4/2 min ×4. Or **Custom**: work and rest in seconds, rounds, warm-up and cool-down in minutes. 10 s “Ready” before the first interval. The last rest is skipped, the timer ends after the last work phase. Ticks at 3-2-1 before each phase change, beep at each change. The countdown starts with the first stroke. When the interval is done, the display freezes. |
| **Ghost** (main mode) | Race a *finished* effort from the history. Two rankings: **distance** (fastest time over 250, 500, 1000, 2000 or 5000 m) and **time** (most metres in 1, 3, 5, 10, 20, 30 or 60 min). A stretch counts only if the ride actually covered it. Pick the target in the dropdown, then the effort. While you row, the ghost runs along over the same stretch: a large “+14” (green, you are ahead) or “−9” (red, behind) next to the distance. The ghost is interpolated between the points saved every 2 s. The ride in progress is not listed until it is saved (tap the time tile). |
| **Stroke-rate target** (add-on) | 18–28 spm, or “Off”. The stroke-rate display is green within ±2 spm of the target, red outside it. When leaving the range, a beep (at most every 8 s). |
| **Pacer** (add-on) | Enter a target split (e.g. `2:00`, or just `2` for 2:00, `205` for 2:05). The split turns green when you are faster, otherwise red. Below it is the distance to the target pace, e.g. “+12 m ahead”. |
| **HR zone alarm** (add-on) | Choose zone 1, 2 or 3 (limits as under *HR zones*). When the heart rate leaves that zone, a beep (at most every 8 s) and a red frame around the heart-rate tile. Off by default. |
| **500 m splits** | Automatic at every 500 m: a short notice with the split. The history lists the splits and stroke rates. |

The interval colours in the time tile: work red, rest blue, ready and warm-up yellow.

### Time reset

A tap on the time tile resets time, distance, strokes, split, average split, charts and the
interval. The distance goal stays set. The ride so far is saved in the history.
If it is shorter than 60 s, it is discarded.

When a goal is reached (distance, time or interval), the display freezes on the final values
and recording goes on. Tapping the time tile or choosing a new mode unfreezes it.

### HR zones

Without input, fixed limits apply: below 120 green, 120–150 yellow, above that red. With **max HR**
(or **age**, then max HR = 220 − age) the limits are at 70 % and 85 % of max HR.
The time in each zone is shown in the summary in the history.

### History

- Every ride is saved automatically: every 2 s split, stroke rate, watts, heart rate and distance,
  the last 30 rides.
- The chart shows min and max of each line at the edge, and a time axis.
- Summary: average split, average watts, average heart rate, time in the HR zones and the 500 m splits.
- **Export:** **TCX** for Strava and Garmin Connect, **CSV** for spreadsheets.
- The data stays only in the browser on this device.

### More

- **Check for update** (diagnostics): fetches the current version without cache and asks whether
  to load it. The version number is on the start screen (`v.xx`).
- **Preview** (in diagnostics) and `?demo=1` in the URL show the display with dummy values.
- Sound is unlocked on the first tap (Android requires a user gesture). Check it with
  **Test beep** in diagnostics.
- The screen stays on via *Wake Lock* (if the browser allows it).
- **all devices**: if the console does not appear in the list. **other device**: forces the dialog,
  even if a console is known.

### Full screen

The page requests full screen, unless it already runs as an installed app. Chrome then always
shows the hint “swipe to exit”. As a home-screen app (Chrome menu → “Install app”)
the hint does not appear.

## If no data arrives

Gear → **Diagnostics**. It shows:

- whether the FTMS service was found,
- which characteristics exist (including properties),
- the raw frames as hex.

Typical cases:

| Symptom | Cause / fix |
|---|---|
| Device does not appear | Console on? Bluetooth on? Location permission for Chrome? “show all devices” |
| Connection fails | Fully close nRF Connect or similar — the console allows only **one** connection at a time |
| Connection drops after 1–2 s | Switch Bluetooth on the phone **off and on again**, then reconnect. After a failed attempt, Android otherwise briefly returns an empty service list from the cache. |
| “No FTMS service found” | The 16-bit UUID bug is fixed (previously `0x1826` etc. were compared as decimal numbers). The current version is on the start screen (`v.xx`). |
| Connected, but everything `--` | Console only sends `0xFFF0` → section *Manufacturer protocol* → **Subscribe to notify** |
| Split missing, rest present | Pace is 0 (standing still). It appears as soon as you pull. |
| Values freeze | Console only sends during a program → start a program on the console or start rowing |
| No beep | Phone not muted? Media volume up? Tap **Test beep** once (unlocks the sound). |
| Log needed | Diagnostics → **Copy log** |

## Manufacturer protocol (reverse engineering)

The service `0xFFF0` belongs to the iConsole+ family. Known from
[haraldh/iconsole](https://github.com/haraldh/iconsole) and
[gissleh/iconsole-bike-client](https://github.com/gissleh/iconsole-bike-client):

```
Request:  f0  a0..a6  01 01  [params…]  checksum(sum)
Response: f0  b0..b6  01 01  [data…]
```

`f0 a0 01 01 92` = ping. Response `b2` contains time, speed, RPM, distance, kcal,
heart rate, **watts** and the resistance level. The app reads the level from the `f0 b2` message
(byte 18 minus 1) and polls it continuously, but no longer shows it, because the value
is not reliable. Diagnostics also has a ping button and a notify subscription.

## Files

```
index.html            the whole app (HTML/CSS/JS, no dependencies)
manifest.webmanifest  home-screen entry, landscape
icon-192/512.png      icons
serve.py              local HTTPS server with a self-signed certificate
docs/                 screenshots for this README (modes page)
package.json           only defines the test script
tests/modes.test.js   tests for the mode logic (run: npm test, needs Node 18+)
```

## Limits

- Web Bluetooth only exists in Chromium browsers (Android/desktop), **not** in Safari/iOS.
- iOS would need a native app (Swift + CoreBluetooth).
- The console's watt values are an estimate from the pace, not a measurement of the pulling force.
- The distance is based on a fixed conversion factor of the console and is not calibrated against a reference course.
- TCX contains time, distance, heart rate, stroke rate and watts, but no GPS data. Import into Strava or Garmin Connect has not been verified yet.
