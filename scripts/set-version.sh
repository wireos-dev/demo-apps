#!/bin/sh
# Sets the version of everything in this repository to $1, such as 0.3.0,
# without committing. WireOS's scripts/release-world.sh calls it in every
# repository, so that all of them carry the version of the system.
set -eu

cd "$(dirname "$0")/.."

if [ $# -ne 1 ]; then
    echo "usage: scripts/set-version.sh VERSION" >&2
    exit 2
fi

. scripts/typescript.sh
# The only line of an app's package.json that starts with "version" is
# its own.
for app in $typescript_apps; do
    sed "s/^  \"version\": \".*\",\$/  \"version\": \"$1\",/" "$app/package.json" \
        > "$app/package.json.new"
    mv "$app/package.json.new" "$app/package.json"
done
