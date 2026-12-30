# dept: 353

依存ライブラリが最新版からどれだけ遅れているか。最新版までに出たリリースを major / minor / patch に分けて数え、重みを掛けて足したもの([スコアの定義](https://github.com/shiroinock/dept#スコアの定義))。

- 合計 **353** = major 5 × 30 + minor 30 × 3 + patch 113 × 1
- 2 / 2 パッケージが遅れている、1.2 libyears
- ロックファイル:`./pnpm-lock.yaml`

| SCORE | PACKAGE | CURRENT | LATEST | MAJ | MIN | PAT | LIBYEAR | KIND |
| ---: | --- | --- | --- | ---: | ---: | ---: | ---: | --- |
| 289 | `@types/node` | 22.20.8 | 26.6.12 | 3 | 29 | 112 | 0.0 | dev |
| 64 | `typescript` | 5.9.3 | 7.1.2 | 2 | 1 | 1 | 1.2 | prod |

---

[dept](https://github.com/shiroinock/dept) で作成
