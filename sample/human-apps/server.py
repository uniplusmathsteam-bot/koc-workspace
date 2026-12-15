#!/usr/bin/env python3
"""Serve this project and proxy the Oxford 3D models.

The Oxford pages send X-Frame-Options: SAMEORIGIN, so a page on this
machine cannot frame them directly. /oup-model/ and /oup-flower/ are
fetched from Oxford and returned without that header.
"""
import os
import shutil
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
# shell is a local page when set; None means pass the Oxford page through.
PROXIES = (
    ("/oup-model", "https://eresources.oupchina.com.hk/NSSBIO3E/3DModel/ReproductiveSystemE/", "oup-shell.html"),
    ("/oup-flower", "https://eresources.oupchina.com.hk/NSSBIO3E/3DModel/Flower_e/", "flower-shell.html"),
)


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        path = self.path.split("?", 1)[0]
        for prefix, upstream, shell in PROXIES:
            if path == prefix or path.startswith(prefix + "/"):
                rel = self.path[len(prefix):].lstrip("/")
                self.proxy(rel, upstream, shell)
                return
        super().do_GET()

    def proxy(self, rel, upstream, shell):
        clean = rel.split("?", 1)[0]
        if ".." in clean or clean.startswith("//"):
            self.send_error(400, "Bad path")
            return
        if shell and clean in ("", "index.html"):
            shell_path = os.path.join(os.path.dirname(__file__), shell)
            try:
                with open(shell_path, "rb") as handle:
                    body = handle.read()
            except OSError:
                self.send_error(500, "Missing model shell")
                return
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        req = Request(upstream + rel, headers={"User-Agent": "Mozilla/5.0"})
        try:
            with urlopen(req, timeout=120) as resp:
                self.send_response(resp.status)
                for key in ("Content-Type", "Content-Encoding", "Content-Length"):
                    value = resp.headers.get(key)
                    if value:
                        self.send_header(key, value)
                self.end_headers()
                shutil.copyfileobj(resp, self.wfile)
        except HTTPError as err:
            self.send_error(err.code, err.reason)
        except URLError as err:
            self.send_error(502, str(err.reason))


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8777"))
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
