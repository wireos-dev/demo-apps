# 示範 app

[English](../../../README.md) · [简体中文](../zh-CN/README.md)

> 本文譯自英文版 README（commit `a8cfeab`）。內容以英文版為準，譯文可能落後於英文版。

用來展示 [ViewWire](https://github.com/wireos-dev/viewwire) 能做到什麼的 app。
每一個都各自以獨立的行程（process）執行：由
[WireOS](https://github.com/wireos-dev/wireos) 的 launcher（啟動器）啟動它，並把它
顯示在使用者的顯示端（display）上。

| App | 展示的內容 |
|---|---|
| [`cards`](../../../cards) | 在光源下以 3D 翻轉的卡片，帶有透視和陰影，動畫在顯示端上播放 |
| [`controls`](../../../controls) | 滑桿、開關和按鈕，直接在顯示端上回應，不必往返伺服器一趟 |
| [`list`](../../../list) | 可捲動的清單，帶有慣性和橡皮筋回彈效果；新增或移除一列時，其他列會滑動讓位 |

## 建置與測試

這些 app 以 TypeScript 撰寫，並由 WireOS 來建置和檢查，ViewWire 和 Bun 也由 WireOS
一併帶來：

```sh
./scripts/make-world.sh --local    # 在 wireos 裡
./scripts/check-world.sh
```

App 不是用手動方式執行的：它在自己的標準輸入上講 ViewWire 協定，而這個標準輸入是
它的宿主（host）以 Unix domain socket 的形式交給它的。想看這些 app，請執行 WireOS，
或是開啟 [demo](https://demo.wireos.dev)。

## 授權

[MIT](../../../LICENSE)
