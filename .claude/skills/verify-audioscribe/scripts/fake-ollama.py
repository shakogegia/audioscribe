#!/usr/bin/env python3
"""Stand-in for Ollama's model list only: GET /api/tags. Enough to pass AudioScribe's
"an AI provider is enabled and a model is chosen" gate. It cannot generate text.
Usage: fake-ollama.py PORT"""
import json
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer

TAGS = {"models": [{"name": "verify-model:latest", "model": "verify-model:latest"}]}


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/api/tags":
            body = json.dumps(TAGS).encode()
            self.send_response(200)
            self.send_header("content-type", "application/json")
            self.end_headers()
            self.wfile.write(body)
        else:
            self.send_error(404, "fake-ollama serves only /api/tags")


HTTPServer(("127.0.0.1", int(sys.argv[1])), Handler).serve_forever()
