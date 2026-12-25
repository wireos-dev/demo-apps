#!/bin/sh
# Builds every app of this repository and puts its program in DIR/bin.
#
#   scripts/build.sh DIR
#
# With VIEWWIRE_DIR set, the apps are built with the ViewWire there; see
# scripts/viewwire.sh.
set -eu

if [ $# != 1 ]; then
    echo "usage: $0 DIR" >&2
    exit 2
fi
mkdir -p "$1/bin"
bin=$(cd "$1/bin" && pwd)

cd "$(dirname "$0")/.."
. scripts/viewwire.sh

apps="cards controls list"
for app in $apps; do
    cargo build -p "$app"
done
# Cargo's output is not always in ./target: a configuration file above
# this repository, or CARGO_TARGET_DIR, can put it elsewhere.
target=$(cargo metadata --format-version 1 --no-deps |
    sed -n 's/.*"target_directory":"\([^"]*\)".*/\1/p')
test -n "$target"
for app in $apps; do
    cp "$target/debug/$app" "$bin/"
done
echo "Built $apps into $bin"
