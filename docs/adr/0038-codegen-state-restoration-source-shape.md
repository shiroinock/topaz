# 0038 — Codegen State-Restoration Source Shape

- **Status**: Accepted
- **Date**: 2026-05-31
- **Phase**: 1.5-6h-10c-2

## Context

After [0037](./0037-codegen-source-shape-foundation.md), the first
`src/codegen.ts --emit-c-only` blocker was no longer parser/import/container
shape. It was compiler-internal `try`/`finally` used to restore transient
`Emitter` state such as `currentTypeModule`, `currentClass`,
`currentReturnType`, scope frames, `loopCtx`, and `liveTryFrames`. This is not
user-language `finally` support; it is only the compiler source using a syntax
outside the self-host subset.

## Decision

Represent state restoration as concrete codegen methods and straight-line
save/body/restore sequences on the normal path. Do not add user-language
`finally`, do not add a broad exception-cleanup protocol, and do not introduce a
generic cleanup stack. Diagnostics that throw still abort compilation, so this
phase keeps restoration equivalent for successful emission/inference paths and
lets later phases decide whether diagnostic-path restoration needs a separate
mechanism.

Rejected options: language `finally` support was rejected because it changes
the user subset; a generic guard/cleanup stack was rejected because the
restoration sites are concrete and already typed; replaying the old failed 10c
patch was rejected because 10c-1 changed the source-shape foundation.

## Implementation

- `src/codegen.ts:1478` moves recursive-anon field filling into
  `fillPreAllocatedAnonFieldsFor`, with explicit `currentTypeModule`
  save/restore and subset-safe sorting/copy loops.
- `src/codegen.ts:2046` drains monomorph worklists with cursors instead of
  `Array.shift`, while restoring `typeParamScope` with straight-line code.
- `src/codegen.ts:2877`, `src/codegen.ts:2953`, `src/codegen.ts:3400`, and
  `src/codegen.ts:3433` rewrite constructor, method, function, and monomorph
  body emission so return values are assembled before state is restored.
- `src/codegen.ts:3061`, `src/codegen.ts:3071`, and
  `src/codegen.ts:3117` keep diagnostics and source-module boundaries concrete
  by passing `pos: number` anchors and splitting `typeFromAnnotationCore`.
- `src/codegen.ts:4492`, `src/codegen.ts:4916`,
  `src/codegen.ts:4984`, `src/codegen.ts:5326`, and
  `src/codegen.ts:5900` remove restoration `try`/`finally` clusters from
  try/catch, loop, for-of, switch, and narrowing emission.
- While probing self-emission, small source-shape cleanups were kept local:
  no call-argument spread at `src/codegen.ts:2168`, no `charAt` diagnostic
  formatting at `src/codegen.ts:2609`, strict undefined checks around class
  metadata at `src/codegen.ts:2623`, and no `|| "void"` fallback in signatures
  at `src/codegen.ts:2867`.

## Consequences

- **受理**: No user-language behavior change is intended; this is a compiler
  source rewrite for normal-path state restoration.
- **reject**: Source-level `try`/`finally` restoration clusters are gone from
  `src/codegen.ts`. User-language `finally` remains rejected by
  `emitTryStatement`.
- **回帰**: No examples were added because the language surface did not change.
  Existing smoke tests remain the regression coverage, plus compiler-source
  `--emit-c-only` probes.
- **10c-2 acceptance**: `src/loader.ts --emit-c-only` and
  `src/topaz_parser.ts --emit-c-only` pass. `src/codegen.ts --emit-c-only` no
  longer stops on `` `finally` is unsupported `` and now reaches a later
  source-shape cleanup around `Scope.declare`'s structural diagnostic-anchor
  parameter during method body emission; `src/cli.ts` reaches the same imported
  `codegen.ts` blocker.
- **scope 外 / 将来課題**: Full `src/codegen.ts` self-emission still needs
  additional source-shape rewrites, especially strict optional checks,
  unsupported callback helpers, and remaining expression forms that are outside
  the current subset. No C compile probe is expected until `src/codegen.ts`
  emits successfully.
