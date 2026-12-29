# Demo apps

Apps that show what ViewWire can do: 3D cards, controls, and a list. Apps
that come with [WireOS](https://github.com/wireos-dev/wireos) as part of
the system belong in
[builtin-apps](https://github.com/wireos-dev/builtin-apps) instead.

## Structure

- One directory per app, each a package in TypeScript. A repository may
  hold several apps; only a large app needs a repository of its own.
- An app is its modules under `src`, its tests under `test`, and a
  `src/main.ts` that only calls `serveOnStdin` of ViewWire's library.
  `scripts/build.sh` makes it one executable that holds
  [Bun](https://bun.sh) and the app
  ([WireOS's design decision 14](https://github.com/wireos-dev/wireos/blob/main/docs/design-decisions.md)).
  The WireOS launcher starts the program with a Unix domain socket as
  its standard input; see
  [Processes and sandboxes](https://github.com/wireos-dev/wireos/blob/main/docs/multiprocess-sandbox.md).
- An app runs with no package but ViewWire's library, `viewwire`, which
  it reaches through a link, `node_modules/viewwire`, that
  `scripts/typescript.sh` makes to the `ts` directory of the ViewWire in
  `VIEWWIRE_DIR`. The packages in an app's `package.json` only check it:
  the compiler and Bun's types. Do not add a package an app runs with.
- This repository does not decide which ViewWire its apps run with. The
  `wireos` repository builds the system from the commits its `world.lock`
  names: one of this repository and one of ViewWire, which every app is
  compiled with.
- The place to work on this repository is the checkout that `wireos`
  keeps of it, under `world/apps/` there. `scripts/make-world.sh --local`
  in `wireos` builds it as it is, with the ViewWire in `world/viewwire`,
  and `scripts/check-world.sh` runs this repository's checks with that
  ViewWire and the Bun that `wireos` pins. After pushing a change here,
  run `scripts/bump-world.sh` in `wireos`.
- `wireos` builds, checks, and cleans every repository through three
  scripts: `scripts/build.sh DIR`, which puts each app's program in
  `DIR/bin` under the name the launcher's registry has for it;
  `scripts/check.sh`; and `scripts/clean.sh`. Keep their names and
  arguments, and add a new app to the list in `scripts/typescript.sh`.
  They use the ViewWire in `VIEWWIRE_DIR`, and need Bun.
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
- The one exception is the README's translations, in
  `docs/translations/zh-TW` (Traditional Chinese, Taiwan) and
  `docs/translations/zh-CN` (Simplified Chinese, mainland China). The
  English `README.md` is the source of truth: carry a change to it to
  both translations in the same commit or the next.
- Use ViewWire's
  [terms](https://github.com/wireos-dev/viewwire/blob/main/docs/philosophy.md#terms):
  **app**, **display**, **server**, **scene graph**, **screen**.
- Write apps with widgets and views, not with layers.
- New code needs tests. Apps are tested against the display's real
  scene, with the `Bench` of `viewwire/testing`.
- A `switch` over the kinds of a message ends in `default:
  unreachable(message)` where it returns nothing, so that a kind without
  a case is an error.
- `./scripts/check.sh` must pass before committing. The main CI is in the
  `wireos` repository, which builds and tests every app.
- Keep commits small and self-contained: most 100 to 300 lines.
- Never commit what a tool generates, such as `node_modules`, nor a
  file over 512 KiB: a mistaken commit stays in the history for good,
  since history is never rewritten with a force push. Look at
  `git status` before committing. `scripts/check-tracked.sh`, which
  `scripts/check.sh` runs first, refuses such files in git's index.
