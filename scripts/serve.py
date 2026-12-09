# Local preview server: python scripts/serve.py [port]
# Python's built-in http.server takes file types from the Windows registry,
# which often labels .webp as "application/octet-stream" (a plain download).
# Download managers such as IDM then grab every image instead of letting the
# page show it. This server sets the correct types explicitly.
import http.server
import os
import sys

TYPES = {
    ".webp": "image/webp",
    ".avif": "image/avif",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".ico": "image/x-icon",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".js": "text/javascript",
    ".mjs": "text/javascript",
    ".css": "text/css",
    ".html": "text/html",
    ".json": "application/json",
    ".txt": "text/plain",
    ".woff2": "font/woff2",
}


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, **TYPES}

    # Local preview only: make the browser re-check every file, so edits show up
    # on a normal reload instead of an old cached copy.
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5510
    os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
    print(f"Serving on http://localhost:{port}")
    http.server.ThreadingHTTPServer(("", port), Handler).serve_forever()
