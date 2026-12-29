#!/bin/sh
# Runs every check: formatting, lints, types, all tests, and known
# vulnerabilities in the packages the checks themselves use.
#
# The apps are checked with the ViewWire in VIEWWIRE_DIR; see
# scripts/typescript.sh.
set -eu

cd "$(dirname "$0")/.."
echo "==> files in the index"
scripts/check-tracked.sh
. scripts/typescript.sh

link_viewwire --testing
for app in $typescript_apps; do
    echo "==> $app"
    (
        cd "$app"
        # Exactly what bun.lock names, without running any package's
        # install script: only what checks the app, nothing it runs
        # with.
        bun install --frozen-lockfile --ignore-scripts --silent
        bun fmt --check src test
        bun lint src test
        bun run tsc
        bun test
        bun audit
    )
done
echo "All checks passed."
