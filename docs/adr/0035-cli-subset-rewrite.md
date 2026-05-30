# 0035. CLI subset rewrite (6h-10a)

- **Status**: Accepted
- **Date**: 2026-05-31
- **Phase**: 1.5-6h-10a

## Context

After [0034](./0034-loader-subset-rewrite.md), the loader was no longer the
first self-host source-shape blocker, but `src/cli.ts` still imported
`node:util.parseArgs` and carried stage1-only `--lex-only` / `--parse-only`
debug modes. [0026](./0026-process-console-builtins.md) explicitly deferred
`parseArgs` rather than making a one-use builtin, so the next CLI step is a
source rewrite that keeps the stage2 binary surface small.

## Decision

Replace `parseArgs` with a hand-written parser over `process.argv` and keep only
the stage2 critical-path options: positional input, `-o` / `--output`,
`--emit-c-only`, and help. The parser accepts the Node stage1 argv shape by
skipping `[node, dist/cli.js]`, while still accepting the native shape where the
first user argument follows the executable path.

Rejected alternatives: adding a `node:util.parseArgs` builtin was rejected
because the CLI only needs a tiny fixed option grammar; keeping `--lex-only` /
`--parse-only` was rejected because they depend on token/AST debug formatting
and `JSON.stringify`; pulling in the failed broad 10 codegen edits was rejected
because `src/codegen.ts` source-shape work is a separate design gate.

## Implementation

- `src/cli.ts:12` removes the debug-only options from usage text.
- `src/cli.ts:24` adds `CliOptions` with explicit field initializers for the
  subset-visible CLI state.
- `src/cli.ts:31` adds `firstUserArgIndex`, which handles Node's two-entry
  launcher prefix and the native one-entry executable prefix.
- `src/cli.ts:40` adds `parseCliArgs`, including diagnostics for unknown
  options, missing output values, and multiple positional inputs.
- `src/cli.ts:79` now calls `parseCliArgs(process.argv)` directly and leaves the
  existing input validation, output defaulting, C emission, and `cc` invocation
  path unchanged.
- `src/cli.ts:2` through `src/cli.ts:10` drops the now-unused `node:util`,
  lexer token dump, parser dump, and `Token` imports.

## Consequences

- **Accepted**: `topaz <input.ts>`, `topaz <input.ts> -o <output>`,
  `topaz <input.ts> --output <output>`, `topaz <input.ts> --emit-c-only`,
  `topaz -h`, and `topaz --help`.
- **Rejected**: unknown options now report `topaz: unknown option '<flag>'`;
  missing `-o` / `--output` values report `topaz: <flag> requires a value`;
  multiple positional inputs are rejected with a single-input diagnostic.
- **Regression**: no new examples were needed because the changed surface is the
  CLI wrapper; existing smoke remains 272 invocations.
- **Scope out**: full `node dist/cli.js src/cli.ts --emit-c-only` remains
  blocked on a later `src/codegen.ts` source-shape / representation decision.
