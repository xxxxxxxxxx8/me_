#!/usr/bin/env bash
# Starts bWAPP in a container of its own, open to this computer only.
# Usage: ./lab.sh up      then open http://127.0.0.1:5580
#        ./lab.sh down    stops it and removes everything it stored
set -euo pipefail
engine=$(command -v podman || command -v docker) || { echo "Install podman or docker first." >&2; exit 1; }
port=${PORT:-5580} net=web-bwapp-net

down() {
  "$engine" rm -f -v web-bwapp >/dev/null 2>&1 || true
  "$engine" network rm "$net" >/dev/null 2>&1 || true
}

case ${1:-} in
  up)
    down
    "$engine" network create --internal "$net" >/dev/null      # an image from 2016 has no business on the internet
    "$engine" run -d --name web-bwapp --network "$net" --memory 512m --security-opt no-new-privileges \
      -p "127.0.0.1:$port:80" docker.io/raesene/bwapp:latest >/dev/null
    printf 'Waiting for the database'
    for _ in $(seq 60); do
      if curl -s "http://127.0.0.1:$port/install.php?install=yes" | grep -q 'installed successfully'; then
        echo; echo "bWAPP is on http://127.0.0.1:$port"; exit 0
      fi
      printf .; sleep 1
    done
    echo; echo "The database did not start. See: $engine logs web-bwapp" >&2; exit 1 ;;
  down) down ;;
  *) echo "Usage: ./lab.sh up | down" >&2; exit 1 ;;
esac
