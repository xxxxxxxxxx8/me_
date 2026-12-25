#!/bin/sh
# Command Challenge without the website: downloads the public tasks and checks my answers in two containers without network.
#   labs/training/cmdchallenge/run.sh /tmp/lab    needs git, podman (or docker) and python3 with PyYAML
set -eu
here=$(cd "$(dirname "$0")" && pwd)
lab=${1:?"give me a folder, for example /tmp/lab"}
run=$(command -v podman || command -v docker)
mkdir -p "$lab" && lab=$(cd "$lab" && pwd)

if [ ! -d "$lab/source" ]; then
  git clone -q --depth 1 --filter=blob:none --sparse https://github.com/jarv/cmdchallenge "$lab/source"
  git -C "$lab/source" sparse-checkout set --no-cone /cmdchallenge/var/ /cmdchallenge/internal/challenge/challenges.yaml
fi
python3 -I -c 'import json, sys, yaml; json.dump(yaml.safe_load(open(sys.argv[1])), open(sys.argv[2], "w"))' \
  "$lab/source/cmdchallenge/internal/challenge/challenges.yaml" "$lab/tasks.json"
cp "$here/answers.txt" "$here/check.py" "$here/oops.sh" "$lab"

"$run" run --rm --network none --memory 512m --tmpfs /var/challenges -v "$lab:/lab:ro" docker.io/library/python:3.14-slim python3 /lab/check.py "${2:-}"
"$run" build -q -t training-no-bin -f "$here/Containerfile" "$here" >/dev/null
mkdir -p "$lab/oops" && cp -r "$lab"/source/cmdchallenge/var/challenges/oops_* "$lab/oops"
"$run" run --rm --network none --memory 128m -v "$lab:/lab:ro" -v "$lab/oops:/var/challenges" training-no-bin bash /lab/oops.sh
