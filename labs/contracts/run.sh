#!/usr/bin/env bash
# Runs the attacks in a container of their own. Only the first run uses the network, to fetch the compiler and the test library.
# Usage: labs/contracts/run.sh                       every attack
#        labs/contracts/run.sh trace broken_proxy    one attack, with every call and every change in storage
#        labs/contracts/run.sh lint src              what Foundry's own linter finds
set -euo pipefail
cd "$(dirname "$0")"
engine=$(command -v podman || command -v docker) || { echo "Install podman or docker first." >&2; exit 1; }
image=ghcr.io/foundry-rs/foundry:v1.11.0
store=chain-contracts # a volume for the downloads and the build, so nothing lands in this folder
box=("$engine" run --rm --name "$store" --cap-drop all --security-opt no-new-privileges --memory 512m --cpus 2
  -v "$PWD:/lab:ro" -v "$store:/home/foundry")
copy='mkdir -p ~/lab && cd ~/lab && rm -rf src test && cp -r /lab/foundry.toml /lab/src /lab/test .'
std='git -c advice.detachedHead=false clone -q --depth 1 --branch v1.18.0 https://github.com/foundry-rs/forge-std lib/forge-std'

if ! "$engine" volume inspect "$store" >/dev/null 2>&1; then
  echo "First run: fetching the compiler and the test library."
  "${box[@]}" "$image" "$copy && $std && forge build" || { "$engine" volume rm "$store" >/dev/null; exit 1; }
fi
forge() { "${box[@]}" --network none "$image" "$copy && exec forge \"\$@\" --offline" forge "$@"; }

if [ "${1:-}" = trace ]; then
  forge test --match-test "$2" -vvvvv | sed -E 's/0x(0{24})?([0-9a-fA-F]{6})[0-9a-fA-F]{34}/0x\2…/g' # short addresses fit on a line
else
  [ $# -gt 0 ] || set -- test -j 1 # one after the other keeps the list in order
  forge "$@"
fi
