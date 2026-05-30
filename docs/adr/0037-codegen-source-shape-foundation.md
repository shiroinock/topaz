# 0037 — Codegen Source-Shape Foundation

- **Status**: Accepted
- **Date**: 2026-05-31
- **Phase**: 1.5-6h-10c-1

## Context

The broad 10c attempt showed that `src/codegen.ts` can move past the clean-base
regex-literal blocker in `isAnonClassName` and the next import, cast,
container, callback, and error-class source shapes. It also showed that the
remaining blocker is not another narrow syntax cleanup: `codegen.ts` still uses
many `try`/`finally` regions to restore emitter state after nested emit/infer
calls. Rewriting those regions systematically needs its own state-restoration
decision, so this phase separates the behavior-preserving foundation from that
later 10c-2 design.

## Decision

Land only the subset-safe source-shape foundation needed to isolate
state-restoration as the first remaining blocker. Do not add regex literal
support, general `try`/`finally` support, or a new state-stack/RAII abstraction
in this phase. Keep recursive alias behavior conservative but semantically
unchanged: only aliases that actually reach themselves through alias/type
references use the pre-allocated anonymous-class path.

## Implementation

- `src/codegen.ts:67` uses `Array<T>` in tagged-union payloads and singleton
  factory helpers such as `tNumber()`/`tString()` instead of shared top-level
  type objects, keeping the source shape usable from non-root compiler modules.
- `src/codegen.ts:594` makes `CodegenError` a subset-safe class with a
  `message` field, and `src/cli.ts` catches it explicitly.
- `src/codegen.ts:613` introduces `ScopeFrame`, avoiding nested container
  literal source declarations for scope bindings and narrowings.
- `src/codegen.ts:1101` replaces the anonymous-class regex with
  `startsWith("anon_")` plus a digit loop; numeric text checks use a small
  decimal-marker helper instead of regex literals.
- `src/codegen.ts:1351` keeps recursive alias marking precise with a direct DFS
  over alias references, so non-recursive object type aliases keep their old
  structural dedupe and named recursive alias dunion tests keep their expected C
  shape.
- `src/codegen.ts:3033` and `src/codegen.ts:5926` specialize generic helper
  shapes (`withSf*`, `underNarrowing*`) for the concrete return types used by
  codegen.
- The first remaining self-emission blocker is now the state-restoration
  cluster at `src/codegen.ts:1476`/`src/codegen.ts:1508`; additional clusters
  are reported by `rg -n "try \\{|finally" src/codegen.ts`.

## Consequences

- **受理**: No user-language behavior change is intended; this is a compiler
  source rewrite.
- **回帰**: `npm run build` passed. `npm test` passed with all smoke cases.
  `src/loader.ts --emit-c-only` and `src/topaz_parser.ts --emit-c-only` passed.
- **10c-1 acceptance**: `src/codegen.ts --emit-c-only` stops first on
  `` `finally` is unsupported (Phase 1.5-1) `` at the isolated
  state-restoration source shape. `src/cli.ts --emit-c-only` reaches the same
  imported `codegen.ts` blocker because the CLI statically imports codegen; no
  separate CLI source-shape blocker appears before that point.
- **scope 外 / 将来課題**: 10c-2 should decide how emitter state restoration is
  represented in the source subset before removing the remaining
  `try`/`finally` clusters. Full bootstrap remains a later phase.
