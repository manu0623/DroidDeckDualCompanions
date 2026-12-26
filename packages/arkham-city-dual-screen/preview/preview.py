#!/usr/bin/env python3
"""Serves a package folder the way DroidDeck does, with a stand-in bridge, for working on a page in a desktop browser.

    python preview/preview.py .      # then open http://127.0.0.1:8765/

Fixed copy of the template tool: the template's preview.py redirects to "/page/" + page, which gave
/page/page/index.html, and stripped "/page/" so it looked in the package root instead of page/.

"""
import argparse
import http.server
import json
import pathlib

HERE = pathlib.Path(__file__).resolve().parent


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("package")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    root = pathlib.Path(args.package).resolve()
    manifest = json.loads((root / "companion.json").read_text(encoding="utf-8"))

    class Handler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw):
            super().__init__(*a, directory=str(root), **kw)

        def end_headers(self):
            self.send_header("Cache-Control", "no-store")
            super().end_headers()

        def do_GET(self):
            if self.path in ("/", "/index.html"):
                self.send_response(302)
                self.send_header("Location", "/" + manifest["page"])
                self.end_headers()
                return
            if self.path == "/droiddeck/bridge.js":
                body = (HERE / "preview-bridge.js").read_bytes()
                self.send_response(200)
                self.send_header("Content-Type", "text/javascript")
                self.end_headers()
                self.wfile.write(body)
                return
            super().do_GET()

    print("http://127.0.0.1:%d/" % args.port)
    http.server.ThreadingHTTPServer(("127.0.0.1", args.port), Handler).serve_forever()


if __name__ == "__main__":
    main()
