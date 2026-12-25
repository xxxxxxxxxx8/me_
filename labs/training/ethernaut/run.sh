#!/usr/bin/env bash
# Plays Ethernaut levels on a chain that exists only inside a container. Only the first run uses the network.
# Usage: labs/training/ethernaut/run.sh                    all twelve levels
#        labs/training/ethernaut/run.sh fallback token     only these
set -euo pipefail
cd "$(dirname "$0")"
engine=$(command -v podman || command -v docker) || { echo "Install podman or docker first." >&2; exit 1; }
image=ghcr.io/foundry-rs/foundry:v1.11.0
store=chain-ethernaut # a volume for the downloads and the build, so nothing lands in this folder
box=("$engine" run --rm --name "$store" --cap-drop all --security-opt no-new-privileges --memory 512m --cpus 2
  -v "$PWD:/lab:ro" -v "$store:/home/foundry")
copy='mkdir -p ~/lab && cd ~/lab && rm -rf src && cp -r /lab/foundry.toml /lab/src /lab/solve.sh .'

if ! "$engine" volume inspect "$store" >/dev/null 2>&1; then
  echo "First run: fetching the levels and two compilers."
  "${box[@]}" "$image" "$copy && bash /lab/fetch.sh && forge build --quiet" || { "$engine" volume rm "$store" >/dev/null; exit 1; }
fi
exec "${box[@]}" --network none "$image" "$copy && exec bash solve.sh \"\$@\"" solve "$@"
