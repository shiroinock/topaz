# 0650 — Release artifact の最低 macOS を 14.0 に固定する

- **Status**: Accepted
- **Date**: 2026-11-30
- **Phase**: release prep

## Context

[0351](./0351-github-actions-release-artifact.md) は `topaz-darwin-arm64` を
GitHub-hosted の `macos-14` ランナーでビルドする前提で書かれていた。
`macos-14` イメージのサポート終了に伴い、`.github/workflows/release-artifact.yml`
のランナーを `macos-26` に上げる。

`scripts/build-release.sh` はこれまで deployment target を指定しておらず、
Apple clang はビルドホストの SDK / OS から `LC_BUILD_VERSION` の `minos` を決める。
そのままランナーを上げると配布バイナリの `minos` が 26.0 になり、macOS 14 / 15 の
Apple Silicon 機で dyld が起動を拒む。CI の smoke はすべて macos-26 上で走るため、
この退行は検出できない。

## Decision

`scripts/build-release.sh` は Darwin で `MACOSX_DEPLOYMENT_TARGET` を
(未指定なら)`14.0` に export してから self-host ビルドを走らせ、コピー後の
`dist-release/topaz-darwin-arm64` の `minos` を `otool -l` で読み、
`MACOSX_DEPLOYMENT_TARGET` と一致しなければ失敗させる。サポートする最低 macOS は
従来どおり 14.0(`macos-14` でビルドしていた時と同じ)とし、ランナーの版とは切り離す。

却下した案: workflow の job `env` にだけ置く(理由: ローカルの `pnpm run build:release`
でも同じ配布物が出るべきで、検査も build script 側にある方が漏れない)、
最低版を 26.0 に上げる(理由: 既存利用者を切り捨てる決定はランナー更新とは別に行う)。

## Implementation

- `scripts/build-release.sh`: OS 判定直後に `MACOSX_DEPLOYMENT_TARGET` を export、
  `cp build/topaz` の後に `RELEASE [minos ...]` 検査を追加
- `.github/workflows/release-artifact.yml`: `runs-on: macos-26`

## Consequences

- **受理**: 配布バイナリは macOS 14.0 以降の Apple Silicon で起動できる
- **受理**: `MACOSX_DEPLOYMENT_TARGET` を明示すれば別の最低版でビルドでき、検査もその値に追従する
- **reject**: `minos` が狙いと違う artifact は release build の段階で落ちる
- **scope 外 / 将来課題**: macOS 14 実機での起動確認は CI では行えない(ランナーが無い)
