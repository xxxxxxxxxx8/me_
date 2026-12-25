#!/bin/sh
# Google CTF 2018, Beginner's Quest: Moar, Media DB, Floppy and Floppy 2, rebuilt from the public archive.
#   labs/training/google-ctf-2018/run.sh /tmp/lab    needs curl, python3 and podman (or docker)
set -eu
here=$(cd "$(dirname "$0")" && pwd)
lab=${1:?"give me a folder, for example /tmp/lab"}
run=$(command -v podman || command -v docker)
mkdir -p "$lab" && lab=$(cd "$lab" && pwd)

archive=https://raw.githubusercontent.com/google/google-ctf/main/2018/beginners
curl -sf "$archive/pwn-moar/src/disable_dmz.sh" > "$lab/disable_dmz.sh"
curl -sf "$archive/misc-floppy/attachments/foo.ico" > "$lab/foo.ico"
curl -sf "$archive/misc-media-db/media-db.py" | sed 's/raw_input/input/' > "$lab/media-db.py"     # Python 2 to Python 3
printf 'my-own-token-1234' > "$lab/oauth_token"                                                   # the event had another one
cp "$here/moar.sh" "$here/media_db.py" "$lab"
short() { sed 's/\(CTF{...\)[^}]*}/\1…/g'; }                                                       # take this away to see the flags

"$run" build -q -t training-moar -f "$here/Containerfile" "$here" >/dev/null
echo "Moar:";     "$run" run --rm --network none --user moar -v "$lab/moar.sh:/moar.sh:ro" \
                         -v "$lab/disable_dmz.sh:/home/moar/disable_dmz.sh:ro" training-moar bash /moar.sh | short
echo "Media DB:"; "$run" run --rm --network none -v "$lab:/lab:ro" -w /lab docker.io/library/python:3.14-slim python3 media_db.py
echo "Floppy:";   python3 -c 'import sys, zipfile; print(zipfile.ZipFile(sys.argv[1]).read("driver.txt").decode())' "$lab/foo.ico" | grep CTF | short
echo "Floppy 2:"; python3 "$here/floppy.py" "$lab/foo.ico" | cat -v | short
