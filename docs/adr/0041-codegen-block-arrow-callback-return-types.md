# 0041 — Codegen Block Arrow Callback Return Types

- **Status**: Accepted
- **Date**: 2026-05-31
- **Phase**: 1.5-6h-13

## Context

[0040](./0040-codegen-strict-boolean-source-shape.md) advanced codegen
self-emission past the strict-boolean source-shape blockers. The next reached
blocker was byte `140528`, `src/codegen.ts:3148:44`, where a block-bodied
`Array.map` callback inside `typeFromAnnotationCore` lacked an explicit return
type annotation. Topaz intentionally requires block-bodied arrow callbacks to
declare return types, so the compiler source must follow that subset rather
than expanding callback inference.

## Decision

Annotate the reached compiler-source block-bodied callback with its existing
return type, `TopazType`, and leave language behavior unchanged.

Rejected options: inferring block-bodied callback return types was rejected
because it is broader type-system work and weakens the explicit-annotation
subset; rewriting callback-heavy code into loops was rejected because a local
annotation expresses the existing intent; adding array-callback-only inference
was rejected because it would be an ad hoc language exception for compiler
source convenience.

## Implementation

- `src/codegen.ts:3148` annotates the `node.variants.map` callback as
  returning `TopazType`.
- No runtime, parser, loader, CLI, or generated C behavior changes are part of
  this decision.

## Consequences

- **受理**: Compiler source now satisfies the block-bodied arrow callback
  return-annotation requirement at the reached union-variant mapping site.
- **reject**: This phase does not add callback return inference, rewrite
  callbacks into loops, change runtime/header code, or alter user-language
  semantics.
- **回帰**: No examples were added because the language surface is unchanged;
  existing callback annotation fail coverage remains in `tests/smoke.sh`,
  which currently has 257 listed smoke cases.
- **13 acceptance**: `npm run build` and `npm test` pass. Both
  `node dist/cli.js src/codegen.ts --emit-c-only` and
  `node dist/cli.js src/cli.ts --emit-c-only` progress past the old `140528` /
  `src/codegen.ts:3148:44` callback-annotation blocker and stop at the later
  unrelated blocker byte `140797`, `src/codegen.ts:3154:13`:
  `type mismatch: expected topaz_boolean, got topaz_union_dunion_TopazType_or_undefined`.
- **scope 外 / 将来課題**: Full codegen and CLI self-emission still need a
  follow-up source-shape pass for the optional-value truthiness at
  `if (dunion)`.
