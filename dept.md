# dept: 347

依存ライブラリが最新版からどれだけ遅れているか。最新版までに出たリリースを major / minor / patch に分けて数え、重みを掛けて足したもの([スコアの定義](https://github.com/shiroinock/dept#スコアの定義))。

- 合計 **347** = major 5 × 30 + minor 29 × 3 + patch 110 × 1
- 2 / 2 パッケージが遅れている、0.8 libyears
- ロックファイル:`./pnpm-lock.yaml`

| SCORE | PACKAGE | CURRENT | LATEST | MAJ | MIN | PAT | LIBYEAR | KIND |
| ---: | --- | --- | --- | ---: | ---: | ---: | ---: | --- |
| 286 | `@types/node` | 22.20.7 | 26.6.11 | 3 | 29 | 109 | 0.0 | dev |
| 61 | `typescript` | 5.9.3 | 7.0.2 | 2 | 0 | 1 | 0.8 | prod |

---

[dept](https://github.com/shiroinock/dept) で作成
