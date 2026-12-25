# Demo apps

Apps that show what ViewWire can do: 3D cards, controls, and a list. Apps
that come with [WireOS](https://github.com/wireos-dev/wireos) as part of
the system belong in
[builtin-apps](https://github.com/wireos-dev/builtin-apps) instead.

## Structure

- A Cargo workspace with one crate per app. A repository may hold several
  apps; only a large app needs a repository of its own.
- An app is a library with the app itself and its tests, and a `main.rs`
  that only calls `viewwire_sdk::serve::serve_on_stdin`. The WireOS
  launcher starts the program with a Unix domain socket as its standard
  input; see
  [Processes and sandboxes](https://github.com/wireos-dev/wireos/blob/main/docs/multiprocess-sandbox.md).
- ViewWire is a git dependency that follows its main branch.
  `Cargo.lock` records the commit this repository is checked with;
  `cargo update viewwire-sdk viewwire-display` moves it to the newest.
- This repository does not decide which ViewWire its apps run with. The
  `wireos` repository builds the system from the commits its `world.lock`
  names: one of this repository and one of ViewWire, which every app is
  compiled with.
- The place to work on this repository is the checkout that `wireos`
  keeps of it, under `world/apps/` there. `scripts/make-world.sh --local`
  in `wireos` builds it as it is, with the ViewWire in `world/viewwire`,
  and `scripts/check-apps.sh` runs this repository's checks with that
  ViewWire. After pushing a change here, run `scripts/bump-world.sh` in
  `wireos`. Inside `wireos`, Cargo's output is in `out/target` there.
- `wireos` builds, checks, and cleans every repository through three
  scripts: `scripts/build.sh DIR`, which puts each app's program in
  `DIR/bin` under the name the launcher's registry has for it;
  `scripts/check.sh`; and `scripts/clean.sh`. Keep their names and
  arguments, and add a new app to the list in `build.sh`. With
  `VIEWWIRE_DIR` set they use the ViewWire in that directory
  (`scripts/viewwire.sh`).
- This repository has no version of its own: all repositories carry the
  version of the system
  ([WireOS's design decision 13](https://github.com/wireos-dev/wireos/blob/main/docs/design-decisions.md#13-all-repositories-carry-the-version-of-the-system)).
  Never change the version or make a tag here by hand:
  `scripts/release-world.sh VERSION` in `wireos` does both, in every
  repository at once, by calling `scripts/set-version.sh VERSION` here.
- The files' history before this repository existed was taken from the
  `viewwire` repository, where the apps were part of its demo server.

## Rules

- All documentation, code comments, commit messages, identifiers, and log
  and error messages are in English.
- Use ViewWire's
  [terms](https://github.com/wireos-dev/viewwire/blob/main/docs/philosophy.md#terms):
  **app**, **display**, **server**, **scene graph**, **screen**.
- Write apps with widgets and views, not with layers.
- New code needs tests. Apps are tested against a real
  `viewwire_display::Scene`.
- `./scripts/check.sh` must pass before committing. The main CI is in the
  `wireos` repository, which builds and tests every app.
- Keep commits small and self-contained: most 100 to 300 lines.
