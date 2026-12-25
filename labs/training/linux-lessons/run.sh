#!/bin/sh
# Ten small Linux lessons with files of my own, in a container without network.
#   labs/training/linux-lessons/run.sh     needs podman (or docker), and up to a minute for the cron job
set -eu
here=$(cd "$(dirname "$0")" && pwd)
run=$(command -v podman || command -v docker)
"$run" build -q -t training-lessons -f "$here/Containerfile" "$here" >/dev/null
exec "$run" run --rm --network none --cap-drop all --cap-add SETUID --cap-add SETGID --memory 256m -v "$here/lessons.sh:/lessons.sh:ro" training-lessons \
  sh -c 'cron; exec setpriv --reuid=1000 --regid=1000 --clear-groups env HOME=/home/guest bash /lessons.sh'
