#!/usr/bin/env python3
"""
Lokaler Server für die Rower-Live-Anzeige.

Web Bluetooth braucht einen "secure context". Deshalb startet dieses Script
standardmässig HTTPS mit einem selbst erzeugten Zertifikat. Das Zertifikat ist
nicht vertrauenswürdig -> Chrome zeigt eine Warnung, die man einmal bestätigt.

    python3 serve.py                 # https://<LAN-IP>:8443
    python3 serve.py --http          # http://<LAN-IP>:8000  (nur mit Chrome-Flag)
    python3 serve.py --port 9443

Alternativen ohne Zertifikatswarnung:
  * GitHub Pages (empfohlen, echtes HTTPS)
  * adb reverse tcp:8000 tcp:8000 + http://localhost:8000 am Natel
"""

import argparse
import http.server
import pathlib
import socket
import ssl
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent
CERT_DIR = ROOT / ".cert"


def lan_ip() -> str:
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("8.8.8.8", 80))
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


def ensure_cert(ip: str) -> tuple[pathlib.Path, pathlib.Path]:
    CERT_DIR.mkdir(exist_ok=True)
    cert, key = CERT_DIR / "cert.pem", CERT_DIR / "key.pem"
    if cert.exists() and key.exists():
        return cert, key
    print("→ erzeuge selbstsigniertes Zertifikat …")
    subprocess.run(
        [
            "openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes",
            "-keyout", str(key), "-out", str(cert), "-days", "3650",
            "-subj", "/CN=rower.local",
            "-addext",
            f"subjectAltName=DNS:localhost,IP:127.0.0.1,IP:{ip}",
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    return cert, key


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT), **kw)

    def end_headers(self):
        # beim Entwickeln nie cachen
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt, *args):
        sys.stderr.write("  %s\n" % (fmt % args))


class Server(http.server.ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=None)
    ap.add_argument("--http", action="store_true", help="unverschlüsselt (nur mit Chrome-Flag)")
    args = ap.parse_args()

    ip = lan_ip()
    port = args.port or (8000 if args.http else 8443)

    httpd = Server(("0.0.0.0", port), Handler)
    scheme = "http"

    if not args.http:
        scheme = "https"
        cert, key = ensure_cert(ip)
        ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        ctx.load_cert_chain(certfile=str(cert), keyfile=str(key))
        httpd.socket = ctx.wrap_socket(httpd.socket, server_side=True)
        print()
        print("  Zertifikat ist selbstsigniert. Am Natel:")
        print("  „Erweitert“ → „Weiter zu …“ (einmalig).")
        print()

    print(f"  Rower-App:  {scheme}://{ip}:{port}/")
    print(f"  lokal:      {scheme}://localhost:{port}/")
    print("  Beenden mit Ctrl+C")
    print()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n  tschüss")


if __name__ == "__main__":
    main()
