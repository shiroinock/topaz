# 0043 — Codegen Arrow Typing Initialized Locals

- **Status**: Accepted
- **Date**: 2026-05-31
- **Phase**: 1.5-6h-15

## Context

[0042](./0042-codegen-optional-truthiness-source-shape.md) advanced
`src/codegen.ts` and `src/cli.ts` self-emission past optional/reference
truthiness, then both probes stopped at byte `157006`,
`src/codegen.ts:3478:7`, because `inferArrowType` declared
`let pt: TopazType;` without an initializer. Topaz intentionally requires
`let` / `const` declarations to have initializers, so compiler source must not
depend on TypeScript-style branch definite assignment.

## Decision

Rewrite the reached arrow typing helpers so branch-selected parameter and
return types are produced by initialized `const`s or helper returns with
explicit throwing failure arms.

Rejected options: allowing uninitialized `let` was rejected because it weakens
the strict subset and needs runtime defaulting rules; dummy sentinel
`TopazType` initializers were rejected because they obscure control-flow
intent; broader flow-sensitive definite-assignment or callback inference was
rejected because this phase only cleans compiler source shape.

## Implementation

- `src/codegen.ts:3476` now initializes inferred arrow parameter types through
  `resolveArrowParamType`, and `src/codegen.ts:3482` initializes the arrow
  return type through `resolveArrowReturnType`.
- `src/codegen.ts:3489` / `src/codegen.ts:3499` centralize the existing
  annotation, contextual-type, and diagnostic arms without changing messages.
- `src/codegen.ts:3534` uses an explicit `!== undefined` check for callback
  parameter annotations after self-emission exposed the same reached helper.
- `src/codegen.ts:3546` initializes callback return type with an annotated
  IIFE, keeping expression-body scope push / infer / pop behavior local and
  preserving the block-bodied-arrow diagnostic.
- `src/codegen.ts:3643` and `src/codegen.ts:3657` reuse the same initialized
  arrow parameter and return helpers in `emitArrowFunction`.

## Consequences

- **受理**: Compiler source no longer uses uninitialized `TopazType` locals in
  the reached arrow typing and emission helpers.
- **reject**: This phase does not add uninitialized declaration support, change
  arrow semantics, alter runtime/header/parser/loader/CLI behavior, or broaden
  callback return inference.
- **回帰**: No examples were added because the language surface is unchanged;
  existing uninitialized-declaration fail coverage remains in `tests/smoke.sh`,
  which still lists 257 smoke cases.
- **15 acceptance**: `npm run build` and `npm test` pass. Both
  `node dist/cli.js src/codegen.ts --emit-c-only` and
  `node dist/cli.js src/cli.ts --emit-c-only` progress past the old `157006` /
  `src/codegen.ts:3478:7` uninitialized-local blocker and stop at the later
  unrelated blocker byte `161666`, `src/codegen.ts:3587:12`:
  `type mismatch: expected topaz_class_anon_121, got topaz_class_anon_64`.
- **scope 外 / 将来課題**: Full codegen and CLI self-emission still need a
  follow-up for the non-arrow callback `fn` return exact-anonymous-type
  mismatch in `inferCallbackFn`.
