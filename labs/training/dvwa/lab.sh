#!/usr/bin/env bash
# Starts DVWA and its database in containers of their own, open to this computer only.
# Usage: ./lab.sh up      then open http://127.0.0.1:5480
#        ./lab.sh down    stops both and removes everything they stored
set -euo pipefail
engine=$(command -v podman || command -v docker) || { echo "Install podman or docker first." >&2; exit 1; }
port=${PORT:-5480} net=web-dvwa-net

down() {
  "$engine" rm -f -v web-dvwa web-dvwa-db >/dev/null 2>&1 || true
  "$engine" network rm "$net" >/dev/null 2>&1 || true
}

case ${1:-} in
  up)
    down
    "$engine" network create --internal "$net" >/dev/null      # no way out to the internet
    "$engine" run -d --name web-dvwa-db --network "$net" --memory 320m --security-opt no-new-privileges \
      -e MARIADB_RANDOM_ROOT_PASSWORD=1 -e MARIADB_DATABASE=dvwa -e MARIADB_USER=dvwa -e MARIADB_PASSWORD=lab-only \
      docker.io/library/mariadb:10.11 --innodb-buffer-pool-size=32M --performance-schema=OFF >/dev/null
    "$engine" run -d --name web-dvwa --network "$net" --memory 384m --security-opt no-new-privileges \
      -p "127.0.0.1:$port:80" --sysctl net.ipv4.ping_group_range="0 65535" -e DB_SERVER=web-dvwa-db -e DB_PASSWORD=lab-only \
      ghcr.io/digininja/dvwa:latest >/dev/null
    printf 'Waiting for the database'
    for _ in $(seq 60); do
      if "$engine" exec web-dvwa php -r 'try { new mysqli("web-dvwa-db", "dvwa", "lab-only", "dvwa"); } catch (Throwable $e) { exit(1); }' 2>/dev/null &&
         curl -s -o /dev/null "http://127.0.0.1:$port/login.php"; then
        echo; echo "DVWA is on http://127.0.0.1:$port. Now run: python3 reset.py"; exit 0
      fi
      printf .; sleep 1
    done
    echo; echo "It did not start. See: $engine logs web-dvwa-db" >&2; exit 1 ;;
  down) down ;;
  *) echo "Usage: ./lab.sh up | down" >&2; exit 1 ;;
esac
