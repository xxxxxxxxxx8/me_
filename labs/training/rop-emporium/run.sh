#!/bin/sh
# ROP Emporium, ret2win and split (x86_64): downloads both files and solves them in a container without network.
#   labs/training/rop-emporium/run.sh /tmp/lab       needs curl, unzip and podman (or docker)
set -eu
here=$(cd "$(dirname "$0")" && pwd)
lab=${1:?"give me a folder, for example /tmp/lab"}
run=$(command -v podman || command -v docker)
mkdir -p "$lab" && lab=$(cd "$lab" && pwd)

for name in ret2win split; do
  curl -sfo "$lab/$name.zip" "https://ropemporium.com/binary/$name.zip"
  unzip -qo "$lab/$name.zip" -d "$lab/$name"
done
cp "$here/solve.py" "$lab"
"$run" run --rm --network none --cap-drop all --security-opt no-new-privileges -v "$lab:/lab:ro,Z" -w /lab \
  docker.io/library/python:3.14-slim python3 solve.py
