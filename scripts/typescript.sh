# Sourced by this repository's scripts, with its root as the current
# directory, for the apps written in TypeScript.
#
# An app uses no packages but ViewWire's library, which it reaches
# through a link, node_modules/viewwire, to the ts directory of the
# ViewWire in VIEWWIRE_DIR. The wireos repository sets VIEWWIRE_DIR to
# build and check the whole system with one ViewWire.

# The apps in TypeScript: each a directory with a package.json.
typescript_apps="cards controls list"

# Makes ViewWire's library ready and links every app to it. With
# --testing, what the apps' tests need of it is built too.
link_viewwire() {
    if [ -z "${VIEWWIRE_DIR:-}" ]; then
        echo "set VIEWWIRE_DIR to a checkout of ViewWire, or use the scripts of wireos" >&2
        exit 1
    fi
    if ! command -v bun >/dev/null; then
        echo "bun is not installed; the scripts of wireos bring it" >&2
        exit 1
    fi
    viewwire_ts=$(cd "$VIEWWIRE_DIR/ts" && pwd)
    "$viewwire_ts/scripts/prepare.sh" "$@"
    for app in $typescript_apps; do
        mkdir -p "$app/node_modules"
        ln -sfn "$viewwire_ts" "$app/node_modules/viewwire"
    done
}
