# Demo apps

[繁體中文](docs/translations/zh-TW/README.md) · [简体中文](docs/translations/zh-CN/README.md)

Apps that show what [ViewWire](https://github.com/wireos-dev/viewwire) can
do. Each runs as a process of its own: the launcher service of
[WireOS](https://github.com/wireos-dev/wireos) starts it and
shows it on the user's display.

| App | What it shows |
|---|---|
| [`cards`](cards) | Cards that turn in 3D under a light, with perspective, shadows, and animation on the display |
| [`controls`](controls) | Sliders, toggles, and buttons that respond on the display without a round trip |
| [`list`](list) | A scrolling list with momentum and rubber banding, whose rows slide when one is added or removed |

## Build and test

The apps are written in TypeScript, and are built and checked from
WireOS, which provides ViewWire and Bun:

```sh
./scripts/make-world.sh --local    # in wireos
./scripts/check-world.sh
```

An app is not run by hand: it speaks the ViewWire protocol on its standard
input, which the launcher service passes to it as a Unix domain socket. To see the
apps, run WireOS or open the [demo](https://demo.wireos.dev).

## License

[MIT](LICENSE)
