# 0039 — Codegen Anchor Source Shape

- **Status**: Accepted
- **Date**: 2026-05-31
- **Phase**: 1.5-6h-11

## Context

[0038](./0038-codegen-state-restoration-source-shape.md) removed
`try`/`finally` restoration from `src/codegen.ts`, but self-emission then
stopped at a later compiler-source shape blocker:
`src/codegen.ts:2965` / byte `132481`, where `emitMethodDefinition` passed a
rich `ClassMethodMember` node into `Scope.declare` only to satisfy an unused
`{ pos: number }` parameter. Topaz exact structural object typing rejects that
implicit widening, and the affected helper anchors are an implementation
convenience rather than a user-language feature.

## Decision

Represent diagnostic anchors inside codegen helper boundaries as scalar source
byte positions. Remove anchor parameters that are not read, and pass
`node.pos` / `expr.pos` where a helper still needs to report a diagnostic.

Rejected options: adding structural subtyping or a reusable `PosAnchor`
interface was rejected because it changes the subset to solve compiler-source
ergonomics; wrapping every call as `{ pos: node.pos }` was rejected because it
keeps the exact-anonymous-object trap in place and adds meaningless temporary
objects; adding user-language `finally` or cleanup support remains outside this
phase, as decided in [0038](./0038-codegen-state-restoration-source-shape.md).

## Implementation

- `src/codegen.ts:646` removes the unused anchor from `Scope.declare`; callers
  such as constructor and method parameter declaration now pass only
  `(name, type, isConst)` at `src/codegen.ts:2891` and `src/codegen.ts:2960`.
- `src/codegen.ts:1180`, `src/codegen.ts:3758`,
  `src/codegen.ts:4052`, and `src/codegen.ts:4117` scalarize anchors for
  discriminated-union construction, closure capture diagnostics, generic class
  instantiation, and generic type-parameter unification.
- `src/codegen.ts:6172`, `src/codegen.ts:7540`, and
  `src/codegen.ts:8667` scalarize string-literal, optional-chain, and call-arg
  diagnostic anchors.
- `src/codegen.ts:8690` and `src/codegen.ts:8724` scalarize the central
  undefined-literal and coercion diagnostics used by `emitWithExpected`.

## Consequences

- **受理**: No user-language behavior change is intended. Diagnostics keep
  their existing source locations where a helper already reported one.
- **reject**: Exact object assignability remains unchanged; this phase does not
  add structural widening, new syntax, lowering support, or runtime behavior.
- **回帰**: No examples were added because the language surface is unchanged.
  Existing smoke coverage remains the regression suite.
- **11 acceptance**: `npm run build` and `npm test` pass. Both
  `node dist/cli.js src/codegen.ts --emit-c-only` and
  `node dist/cli.js src/cli.ts --emit-c-only` now progress past the old
  `132481` / `emitMethodDefinition` / `Scope.declare(method.decl)` mismatch
  and stop at the later source-shape blocker byte `133525`,
  `src/codegen.ts:2991:24`: a string value used as a ternary condition in
  `const params = tail ? ...`.
- **scope 外 / 将来課題**: Full codegen self-emission still needs follow-up
  source-shape cleanups for strict boolean conditions and any later blockers
  that appear after that point.
