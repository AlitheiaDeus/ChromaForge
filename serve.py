#!/usr/bin/env python3
"""
ChromaForge Local Server (Ephemeral Port 0 + ES Pack Support + Local Prefs)
Binds to port 0 to avoid port conflicts, sets explicit ES module MIME types on
Windows, disables HTTP caching, and persists UI Lab prefs to chromaforge_prefs.json.
"""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import threading
from urllib.parse import urlparse
import webbrowser

ROOT_DIR = Path(__file__).resolve().parent
PREFS_FILE = ROOT_DIR / "chromaforge_prefs.json"
KIT_FILE = ROOT_DIR / "chromaforge_kit.json"
MAX_PREFS_BYTES = 65536
MAX_KIT_BYTES = 2 * 1024 * 1024


class ChromaForgeHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".svg": "image/svg+xml",
        ".json": "application/json; charset=utf-8",
    }

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _send_json(self, status: int, payload: object) -> None:
        body = (json.dumps(payload, indent=2) + "\n").encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        req_path = urlparse(self.path).path
        if req_path == "/":
            self.path = "/chromaforge_skeleton_studio.html"
            super().do_GET()
            return
        if req_path == "/web_ui_skeleton_studio.html":
            self.send_response(302)
            self.send_header("Location", "/chromaforge_skeleton_studio.html")
            self.end_headers()
            return
        if req_path == "/favicon.ico":
            svg = (
                b'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">'
                b'<rect width="32" height="32" rx="6" fill="#120E0D"/>'
                b'<polygon points="16,4 27,13 22,27 10,27 5,13" fill="#EA580C"/>'
                b'<polygon points="16,7 23,14 19,24 13,24 9,14" fill="#FEF08A"/>'
                b"</svg>"
            )
            self.send_response(200)
            self.send_header("Content-Type", "image/svg+xml")
            self.send_header("Content-Length", str(len(svg)))
            self.end_headers()
            self.wfile.write(svg)
            return
        if req_path == "/api/health":
            self._send_json(200, {"ok": True, "app": "ChromaForge"})
            return
        if req_path == "/api/prefs":
            if not PREFS_FILE.is_file():
                self._send_json(200, {})
                return
            try:
                data = json.loads(PREFS_FILE.read_text(encoding="utf-8"))
                self._send_json(200, data if isinstance(data, dict) else {})
            except (OSError, ValueError):
                self._send_json(200, {})
            return
        if req_path == "/api/kit":
            if not KIT_FILE.is_file():
                self._send_json(200, {})
                return
            try:
                data = json.loads(KIT_FILE.read_text(encoding="utf-8"))
                self._send_json(200, data if isinstance(data, dict) else {})
            except (OSError, ValueError):
                self._send_json(200, {})
            return
        super().do_GET()

    def do_POST(self) -> None:
        req_path = urlparse(self.path).path
        if req_path == "/api/quit":
            self._send_json(200, {"ok": True, "stopping": True})
            threading.Thread(target=self.server.shutdown, daemon=True).start()
            return
        if req_path not in ("/api/prefs", "/api/kit"):
            self._send_json(404, {"error": "not found"})
            return
        target_file = KIT_FILE if req_path == "/api/kit" else PREFS_FILE
        max_bytes = MAX_KIT_BYTES if req_path == "/api/kit" else MAX_PREFS_BYTES
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self._send_json(400, {"error": "invalid content-length"})
            return
        if length < 0 or length > max_bytes:
            self._send_json(400, {"error": "payload too large"})
            return
        raw = self.rfile.read(length)
        try:
            parsed = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, ValueError):
            self._send_json(400, {"error": "invalid json"})
            return
        if not isinstance(parsed, dict):
            self._send_json(400, {"error": "json object required"})
            return
        try:
            target_file.write_text(
                json.dumps(parsed, indent=2) + "\n", encoding="utf-8"
            )
        except OSError as exc:
            self._send_json(500, {"error": str(exc)})
            return
        self._send_json(200, {"ok": True})

    def log_message(self, format: str, *args: object) -> None:
        # Keep console clean unless CHROMAFORGE_DEBUG=1
        if os.environ.get("CHROMAFORGE_DEBUG") == "1":
            super().log_message(format, *args)


def main() -> None:
    parser = argparse.ArgumentParser(description="ChromaForge local ES module server")
    parser.add_argument("--port", type=int, default=0, help="Port to bind (default: 0 ephemeral)")
    parser.add_argument("--no-open", action="store_true", help="Do not auto-open browser")
    args = parser.parse_args()

    handler = partial(ChromaForgeHandler, directory=str(ROOT_DIR))
    server = ThreadingHTTPServer(("127.0.0.1", args.port), handler)
    actual_port = server.server_address[1]
    url = f"http://127.0.0.1:{actual_port}/"
    print(f"ChromaForge serving at {url}", flush=True)

    if not args.no_open:
        threading.Timer(0.25, lambda: webbrowser.open(url)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
