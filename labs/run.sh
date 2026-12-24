#!/usr/bin/env bash
# Starts one web lab in a container of its own, open to this computer only.
# Usage: labs/run.sh rce-export      Ctrl-C stops it and removes everything.
set -euo pipefail
cd "$(dirname "$0")"
node=docker.io/library/node:24-slim
case ${1:-} in
  rce-export)      port=4401; run=("$node" node /lab/server.mjs) ;;
  ssti-preview)    port=4402; run=(docker.io/library/python:3.13-slim sh -c 'pip install -q --disable-pip-version-check --target /tmp/site jinja2==3.1.6 && PYTHONPATH=/tmp/site exec python /lab/app.py') ;;
  sqli-sort)       port=4403; run=("$node" node --no-warnings /lab/server.mjs) ;;
  mass-assignment) port=4404; run=("$node" node /lab/server.mjs) ;;
  xxe-invoice)     port=4405; run=(docker.io/library/php:8.4-cli-alpine php -S 0.0.0.0:4405 /lab/index.php) ;;
  race-giftcard)   port=4406; run=("$node" node --no-warnings /lab/server.mjs) ;;
  *) echo "Usage: labs/run.sh rce-export | ssti-preview | sqli-sort | mass-assignment | xxe-invoice | race-giftcard" >&2; exit 1 ;;
esac
engine=$(command -v podman || command -v docker) || { echo "Install podman or docker first." >&2; exit 1; }
echo "$1 is on http://127.0.0.1:$port"
exec "$engine" run --rm --init --cap-drop all --security-opt no-new-privileges --memory 256m \
  -p "127.0.0.1:$port:$port" -v "$PWD/$1:/lab:ro" -e HOME=/tmp --user www-data "${run[@]}"
