# A newsletter tool that previews the text you wrote. /v1 is broken, /v2 treats the text as text.
import json
import re
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from jinja2 import Environment

CUSTOMER = {"name": "Sana", "city": "Rabat"}

def v1(text):
    return Environment().from_string(text).render(**CUSTOMER)      # the visitor writes the program

def v2(text):
    return re.sub(r"\{\{ *(name|city) *\}\}", lambda m: CUSTOMER[m[1]], text)  # two known words, nothing else

class App(BaseHTTPRequestHandler):
    def do_POST(self):
        text = json.loads(self.rfile.read(int(self.headers["content-length"])))["text"]
        try:
            status, body = 200, {"preview": {"/v1/preview": v1, "/v2/preview": v2}[self.path](text)}
        except Exception as error:
            status, body = 500, {"error": type(error).__name__}
        data = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *_): pass

ThreadingHTTPServer(("0.0.0.0", 4402), App).serve_forever()
