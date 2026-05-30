# 0042 — Codegen Optional Truthiness Source Shape

- **Status**: Accepted
- **Date**: 2026-05-31
- **Phase**: 1.5-6h-14

## Context

[0041](./0041-codegen-block-arrow-callback-return-types.md) advanced codegen
self-emission to byte `140797`, `src/codegen.ts:3154:13`, where
`typeFromAnnotationCore` used `if (dunion)` for a
`TopazType | undefined` result. Topaz conditions intentionally require
`boolean`, and optional values must be narrowed with explicit
`!== undefined` / `=== undefined` checks.

## Decision

Rewrite the reached compiler-source optional/reference truthiness checks in
`src/codegen.ts` to explicit undefined comparisons, using local temporaries
where property narrowing is not preserved.

Rejected options: adding truthiness for `T | undefined` was rejected because it
would weaken the strict-boolean subset; non-null assertions were rejected
because they hide the intended narrowing; broad parser/runtime rewrites were
rejected because this is only a compiler-source shape cleanup.

## Implementation

- `src/codegen.ts:3153` now checks the `tryMakeDiscriminatedUnion` result with
  `!== undefined`, and `src/codegen.ts:3160` / `src/codegen.ts:3224` /
  `src/codegen.ts:3239` / `src/codegen.ts:3252` use `=== undefined` for
  missing Array / Map / Set monomorphs.
- `src/codegen.ts:3182` copies `this.typeParamScope` into a local before
  checking and reading it, because property narrowing does not carry through
  the later `Map` access.
- `src/codegen.ts:3196` handles alias lookup and cached alias resolution with
  explicit undefined checks and locals.
- `src/codegen.ts:3464` and `src/codegen.ts:3615` replace contextual arrow
  expected-function truthiness with explicit `FnTopazType | undefined` locals.

## Consequences

- **受理**: Compiler source no longer relies on optional/reference truthiness
  along the reached self-emission path.
- **reject**: This phase does not add truthy/falsy semantics, change generated
  user-program behavior, or touch runtime/header, parser, loader, or CLI code.
- **回帰**: No examples were added because the language surface is unchanged;
  existing strict-boolean fail coverage remains in `tests/smoke.sh`, which
  currently has 257 listed smoke cases.
- **14 acceptance**: `npm run build` and `npm test` pass. Both
  `node dist/cli.js src/codegen.ts --emit-c-only` and
  `node dist/cli.js src/cli.ts --emit-c-only` progress past the old `140797` /
  `src/codegen.ts:3154:13` optional-truthiness blocker and stop at the later
  unrelated blocker byte `157006`, `src/codegen.ts:3478:7`:
  `variable declaration must have an initializer`.
- **scope 外 / 将来課題**: Full codegen and CLI self-emission still need a
  follow-up source-shape pass for uninitialized locals in arrow typing.
