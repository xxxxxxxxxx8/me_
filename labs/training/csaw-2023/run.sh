#!/bin/sh
# CSAW CTF 2023 quals, four intro challenges: downloads them from the public archive and solves them in a container.
#   labs/training/csaw-2023/run.sh /tmp/lab          needs curl and podman (or docker)
set -eu
here=$(cd "$(dirname "$0")" && pwd)
lab=${1:?"give me a folder, for example /tmp/lab"}
run=$(command -v podman || command -v docker)
mkdir -p "$lab" && lab=$(cd "$lab" && pwd)

archive=https://raw.githubusercontent.com/osirislab/CSAW-CTF-2023-Quals/main
for file in "rev/baby's%20first/babysfirst.py" "rev/baby's%20third/babysthird" \
            "pwn/my_first_pwnie/my_first_pwnie.py" "pwn/target%20practice/target_practice"; do
  curl -sf -o "$lab/${file##*/}" "$archive/$file"
done
chmod +x "$lab/babysthird" "$lab/target_practice" "$lab/my_first_pwnie.py"
echo "this is the flag file" > "$lab/flag.txt"          # the event's server had the real one
cp "$here/solve.py" "$lab"
"$run" run --rm --network none --cap-drop all --security-opt no-new-privileges -v "$lab:/lab:ro" -v "$lab/flag.txt:/flag.txt:ro" \
  -w /lab docker.io/library/python:3.14-slim python3 solve.py
