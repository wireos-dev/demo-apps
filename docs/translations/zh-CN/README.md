# 演示 app

[English](../../../README.md) · [繁體中文](../zh-TW/README.md)

> 本文译自英文版 README（commit `a8cfeab`）。内容以英文版为准，译文可能落后于英文版。

用来展示 [ViewWire](https://github.com/wireos-dev/viewwire) 能做什么的 app。
每一个都作为独立的进程运行：由
[WireOS](https://github.com/wireos-dev/wireos) 的 launcher（启动器）启动它，并把它
显示在用户的显示端（display）上。

| App | 展示的内容 |
|---|---|
| [`cards`](../../../cards) | 在光照下做 3D 翻转的卡片，带有透视和阴影，动画在显示端上播放 |
| [`controls`](../../../controls) | 滑块、开关和按钮，直接在显示端上响应，无需与服务器往返一次 |
| [`list`](../../../list) | 可滚动的列表，带有惯性和橡皮筋回弹效果；添加或删除一行时，其余各行会滑动到位 |

## 构建与测试

这些 app 用 TypeScript 编写，由 WireOS 来构建和检查，ViewWire 和 Bun 也由 WireOS
一并提供：

```sh
./scripts/make-world.sh --local    # 在 wireos 中
./scripts/check-world.sh
```

App 不是手动运行的：它在自己的标准输入上使用 ViewWire 协议通信，而这个标准输入是
它的宿主（host）以 Unix 域套接字（Unix domain socket）的形式交给它的。想看这些
app，请运行 WireOS，或者打开[演示](https://demo.wireos.dev)。

## 许可证

[MIT](../../../LICENSE)
