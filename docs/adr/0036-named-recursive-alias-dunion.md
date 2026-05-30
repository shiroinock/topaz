# 0036. Named recursive alias dunion

- **Status**: Accepted
- **Date**: 2026-05-31
- **Phase**: 1.5-6h-10b

## Context

Broad phase 10 showed that `src/codegen.ts` self-hosting exposes recursive AST
aliases in method signatures. Existing recursive alias support can pre-allocate
anonymous class variants and collapse a union of those variants into a
discriminated union, but its C typedef name is structural: it expands to the
anonymous class list and loses the source alias identity. That is unstable and
hard to read for signatures such as `Expr`, `Stmt`, and related AST shapes.

## Decision

For a recursive type alias whose resolved RHS is a discriminated union, preserve
the alias as the C representation identity. The runtime shape remains the
existing dunion fat value `{ kind, data }`, but `type Expr = Lit | Add | Group`
now emits `topaz_dunion_Expr` and memoizes later references through the same
`alias.resolved` value.

Rejected alternatives: rewriting `src/codegen.ts` APIs to hide AST aliases was
rejected because it is source-shape work rather than the representation fix;
rewriting the AST aliases into nominal classes was too broad for this phase;
adding an arbitrary union representation was rejected because the existing
discriminated-union shape is enough for recursive AST aliases.

## Implementation

- `src/codegen.ts:82` adds optional alias identity to the `dunion` `TopazType`.
- `src/codegen.ts:242` keeps named dunions distinct in `typeEq`; an unnamed
  structural dunion is no longer equal to a named alias dunion.
- `src/codegen.ts:404` spells named dunion typedefs as `topaz_dunion_<Alias>`.
- `src/codegen.ts:1165` lets discriminated-union construction record either the
  structural name or the alias name in `dunionMonomorphs`.
- `src/codegen.ts:3040` and `src/codegen.ts:3127` thread the alias name only
  while resolving recursive alias bodies, so non-recursive aliases keep the
  existing structural behavior.
- `examples/named_recursive_alias_dunion.ts:1` adds an AST-like recursive alias
  example with nested object literals, function signatures, and switch
  narrowing over `Expr`.
- `tests/smoke.sh:247` runs the example and checks generated C for
  `topaz_dunion_Expr` before compiling that C.

## Consequences

- **Accepted**: recursive AST-style alias unions now have stable, readable C
  signatures while preserving existing narrowing, common-field, and coercion
  behavior over the underlying variants.
- **Rejected**: named and unnamed dunions with the same variants are not the
  same type identity; conversions still go through the existing dunion
  assignment/coercion path.
- **Regression**: smoke now includes 269 `run_*` invocations plus parser_check
  and the focused generated-C alias spelling check.
- **Scope out**: full `src/codegen.ts --emit-c-only` remains a later
  source-shape cleanup phase.
