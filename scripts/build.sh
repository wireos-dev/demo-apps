#!/bin/sh
# Builds every app of this repository and puts its program in DIR/bin.
#
#   scripts/build.sh DIR
#
# The apps are built with the ViewWire in VIEWWIRE_DIR; see
# scripts/typescript.sh.
set -eu

if [ $# != 1 ]; then
    echo "usage: $0 DIR" >&2
    exit 2
fi
mkdir -p "$1/bin"
bin=$(cd "$1/bin" && pwd)

cd "$(dirname "$0")/.."
. scripts/typescript.sh

# Each app becomes one executable that holds Bun and the app's code, so
# that nothing but the program needs to be in its sandbox.
link_viewwire
for app in $typescript_apps; do
    (cd "$app" && bun build --compile --minify src/main.ts --outfile "$bin/$app") > /dev/null
done
echo "Built $typescript_apps into $bin"
