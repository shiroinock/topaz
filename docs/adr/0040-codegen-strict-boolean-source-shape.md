# 0040 — Codegen Strict Boolean Source Shape

- **Status**: Accepted
- **Date**: 2026-05-31
- **Phase**: 1.5-6h-12

## Context

[0039](./0039-codegen-anchor-source-shape.md) advanced codegen
self-emission past the scalarized diagnostic-anchor blocker, then both
`src/codegen.ts` and `src/cli.ts` self-emission stopped at byte `133525`:
`src/codegen.ts:2991:24`, where interface vtable parameter formatting used a
string as a ternary condition. Topaz conditions are intentionally strict
`boolean`, so compiler source must use explicit checks instead of relying on
JavaScript truthiness.

## Decision

Rewrite compiler-source truthiness reached by the self-emission probe into
explicit boolean conditions: strings and arrays use `.length` comparisons, and
optional/reference values use `=== undefined` / `!== undefined`. Keep the
language semantics unchanged.

Rejected options: adding truthy/falsy support was rejected because it reverses
the documented strict-boolean subset; special-casing string ternary conditions
was rejected because it is the same semantic expansion under a narrower shape;
rewriting unrelated codegen control flow was rejected because this phase only
unblocks the source-shape probe.

## Implementation

- `src/codegen.ts:2991` changes the interface vtable parameter ternary from a
  string truthiness test to `tail.length > 0`.
- `src/codegen.ts:3063` changes the ambient module guard from optional
  truthiness to `module === undefined`.
- `src/codegen.ts:3128` changes the optional type-annotation guard from
  truthiness to `node === undefined`.

## Consequences

- **受理**: Compiler source now respects strict boolean checks for the reached
  string and optional-value conditions. No user-language behavior changes.
- **reject**: This phase does not add truthy/falsy semantics, runtime/header
  changes, parser changes, loader changes, or broad source rewrites.
- **回帰**: No examples were added because the language surface is unchanged
  and existing strict-boolean fail cases remain the regression suite.
- **12 acceptance**: `npm run build` and `npm test` pass. Both
  `node dist/cli.js src/codegen.ts --emit-c-only` and
  `node dist/cli.js src/cli.ts --emit-c-only` progress past the old `133525` /
  `src/codegen.ts:2991:24` string-truthiness mismatch and stop at the later
  unrelated blocker byte `140528`, `src/codegen.ts:3148:44`:
  `block-bodied arrow callback requires an explicit return type annotation`.
- **scope 外 / 将来課題**: Full codegen self-emission still needs a follow-up
  source-shape pass for block-bodied arrow callback return annotations.
