# x-tension, ImaginaryCTF 2025. Usage: python3 x-tension.py chal.pcapng
import subprocess
import sys
from datetime import datetime, timezone

rows = subprocess.run(
    ["tshark", "-r", sys.argv[1], "-Y", 'http.request.method == "GET" and ip.dst == 192.9.137.137',
     "-T", "fields", "-e", "frame.time_epoch", "-e", "http.request.uri"],
    capture_output=True, text=True, check=True).stdout.splitlines()

for row in rows:
    when, uri = row.split("\t")
    key = datetime.fromtimestamp(float(when), timezone.utc).minute + 0x20
    print(chr(int(uri.removeprefix("/?t="), 16) ^ key), end="")
print()
