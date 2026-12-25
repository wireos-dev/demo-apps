#!/bin/sh
# Runs every check: formatting, lints with warnings treated as errors, all
# tests, and known vulnerabilities in the dependencies.
#
# With VIEWWIRE_DIR set, the checks use the ViewWire there; see
# scripts/viewwire.sh.
set -eu

cd "$(dirname "$0")/.."
. scripts/viewwire.sh

echo "==> rustfmt"
cargo fmt --all --check
echo "==> clippy"
cargo clippy --workspace --all-targets -- -D warnings
echo "==> tests"
cargo test --workspace
echo "==> cargo-deny"
if command -v cargo-deny >/dev/null; then
    cargo deny check advisories sources
elif [ -n "${CI:-}" ]; then
    echo "cargo-deny is not installed" >&2
    exit 1
else
    echo "skipped: install it with cargo install --locked cargo-deny"
fi
echo "==> TypeScript"
. scripts/typescript.sh
if [ -n "${VIEWWIRE_DIR:-}" ] && command -v bun >/dev/null; then
    link_viewwire --testing
    for app in $typescript_apps; do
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
elif [ -n "${CI:-}" ]; then
    echo "the apps in TypeScript need VIEWWIRE_DIR and bun" >&2
    exit 1
else
    echo "skipped: run scripts/check-world.sh in wireos, which sets VIEWWIRE_DIR and brings Bun"
fi
echo "All checks passed."
