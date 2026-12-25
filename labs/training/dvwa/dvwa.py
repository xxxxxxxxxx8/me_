# Signs in to DVWA and talks to it. The other scripts in this folder import this one.
# On its own it prints the cookies for curl:  curl -b "$(python3 dvwa.py low)" http://127.0.0.1:5480/...
# Set DVWA_PASSWORD first. The password of the practice user "admin" is in DVWA's own README.
import http.client
import os
import re
import sys
from urllib.parse import urlencode

HOST = os.environ.get("DVWA", "127.0.0.1:5480")
LEVELS = ("low", "medium", "high", "impossible")


class Session:
    """One visitor, signed in. get() and post() return the status and the text of the answer."""

    def __init__(self, level, user="admin", password=None, sign_in=True):
        self.cookies, self.token, self.sent = {"security": level}, "", 0
        if not sign_in:
            return
        password = password or os.environ.get("DVWA_PASSWORD") or sys.exit("Set DVWA_PASSWORD first.")
        self.get("/login.php")                                    # this page carries the token
        self.post("/login.php", username=user, password=password, Login="Login", user_token=self.token)
        if self.headers.get("Location") != "index.php":
            sys.exit("DVWA did not let me in. Is it running, and did you run reset.py?")
        self.sent = 0

    def ask(self, method, where, fields, **headers):
        query = urlencode(fields)
        if method == "GET" and query:
            where += "?" + query
        headers = {"Cookie": "; ".join(f"{k}={v}" for k, v in self.cookies.items()), **headers}
        if method == "POST":
            headers["Content-Type"] = "application/x-www-form-urlencoded"
        link = http.client.HTTPConnection(HOST, timeout=120)
        link.request(method, where, query if method == "POST" else None, headers)
        answer = link.getresponse()
        text = answer.read().decode("utf-8", "replace")
        link.close()
        self.sent, self.headers = self.sent + 1, answer.headers
        for line in answer.headers.get_all("Set-Cookie") or []:
            name, _, value = line.split(";")[0].partition("=")
            self.cookies[name] = value
        found = re.search(r"name='user_token' value='(\w+)'", text)
        if found:
            self.token = found[1]                                 # a new one on every page
        return answer.status, text

    def get(self, where, **fields):
        return self.ask("GET", where, fields)

    def post(self, where, **fields):
        return self.ask("POST", where, fields)


if __name__ == "__main__":
    me = Session(sys.argv[1] if len(sys.argv) > 1 else "low")
    print("; ".join(f"{k}={v}" for k, v in me.cookies.items()))
