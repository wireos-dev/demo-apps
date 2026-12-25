#!/bin/sh
# Removes what building and checking generated in this repository.
set -eu

cd "$(dirname "$0")/.."
. scripts/typescript.sh
for app in $typescript_apps; do
    rm -rf "$app/node_modules"
done
