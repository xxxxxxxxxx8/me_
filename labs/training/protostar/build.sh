#!/bin/sh
# Protostar without the virtual machine from 2011: downloads the C source of the levels and compiles it with the protections off.
#   labs/training/protostar/build.sh /tmp/lab        needs curl, python3 and podman (or docker)
set -eu
here=$(cd "$(dirname "$0")" && pwd)
lab=${1:?"give me a folder, for example /tmp/lab"}
run=$(command -v podman || command -v docker)
mkdir -p "$lab" && lab=$(cd "$lab" && pwd)

for level in stack:zero:0 stack:one:1 stack:two:2 stack:three:3 stack:four:4 format:zero:0 format:one:1 format:two:2 format:three:3 format:four:4; do
  kind=${level%%:*} number=${level##*:}; word=${level#*:}; word=${word%:*}
  curl -sf "https://exploit.education/protostar/$kind-$word/" | python3 -I "$here/source.py" > "$lab/$kind$number.c"
done

# gnu89: the language as it was when gets() still existed.   no-pie: functions stay at fixed addresses.
# stack-boundary=2: main() ends with a plain "leave, ret", as it did in 2011.
cat > "$lab/compile.sh" <<'C'
for c in stack?.c format?.c; do
  gcc -m32 -std=gnu89 -O0 -w -fno-pie -no-pie -fno-stack-protector -fcf-protection=none -mpreferred-stack-boundary=2 -o "${c%.c}" "$c" 2>/dev/null
done
C
echo "Building a small image with a compiler. The first time takes a few minutes."
"$run" build -q -t training-gcc32 -f "$here/Containerfile" "$here" >/dev/null
"$run" run --rm --network none -v "$lab:/lab:Z" training-gcc32 sh compile.sh
rm "$lab/compile.sh"
ls "$lab"
