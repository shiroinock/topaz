#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { CodegenError, codegen } from "./codegen.js";
import { computeLineStarts, LexError } from "./lexer.js";
import { LoaderError, loadModuleGraph } from "./loader.js";
import { ParseError } from "./topaz_parser.js";

function usageText(): string {
  return `usage: topaz <input.ts> [-o <output>] [--emit-c-only]

options:
  -o, --output <path>   output binary path (default: <input> with .ts stripped)
  --emit-c-only         emit the generated .c next to output and exit (skip cc)
  -h, --help            show this help`;
}

function die(msg: string): void {
  console.error(`topaz: ${msg}`);
  process.exit(1);
}

class CliOptions {
  input: string | undefined = undefined;
  output: string | undefined = undefined;
  emitCOnly: boolean = false;
  help: boolean = false;
}

function firstUserArgIndex(argv: Array<string>): number {
  if (argv.length >= 2) {
    const script = argv[1];
    if (script.endsWith(".js")) return 2;
  }
  if (argv.length >= 1) return 1;
  return 0;
}

function parseCliArgs(argv: Array<string>): CliOptions {
  const out = new CliOptions();
  let i = firstUserArgIndex(argv);
  while (i < argv.length) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      out.help = true;
      i = i + 1;
      continue;
    }
    if (arg === "--emit-c-only") {
      out.emitCOnly = true;
      i = i + 1;
      continue;
    }
    if (arg === "-o" || arg === "--output") {
      if (i + 1 >= argv.length) {
        die(`${arg} requires a value`);
      }
      const value = argv[i + 1];
      if (value.startsWith("-")) {
        die(`${arg} requires a value`);
      }
      out.output = value;
      i = i + 2;
      continue;
    }
    if (arg.startsWith("-")) {
      die(`unknown option '${arg}'`);
    }
    if (out.input !== undefined) {
      die(`expected one input file, got duplicate '${arg}'`);
    }
    out.input = arg;
    i = i + 1;
  }
  return out;
}

function main(): void {
  const parsed = parseCliArgs(process.argv);

  if (parsed.help) {
    console.log(usageText());
    return;
  }
  if (parsed.input === undefined) {
    console.error(usageText());
    process.exit(2);
  }

  const inputArg = parsed.input;
  if (inputArg === undefined) {
    die("expected an input file");
    return;
  }
  const input = resolve(inputArg);
  if (extname(input) !== ".ts") {
    die(`expected a .ts file, got ${input}`);
  }

  let output: string = join(dirname(input), basename(input, ".ts"));
  if (parsed.output !== undefined) {
    const outputArg = parsed.output;
    if (outputArg !== undefined) {
      output = resolve(outputArg);
    }
  }

  const cPath = `${output}.c`;
  mkdirSync(dirname(output), { recursive: true });

  const graph = loadModuleGraph(input);
  // Phase 1.5-6g-1: loader returns Topaz `SourceModule[]`; normal compile no
  // longer uses the tsc bridge.
  const cSource = codegen(graph.files);
  writeFileSync(cPath, cSource);

  if (parsed.emitCOnly) {
    console.log(cPath);
    return;
  }

  const here = dirname(fileURLToPath(import.meta.url));
  const runtimeDir = resolve(here, "..", "runtime");

  execFileSync(
    "cc",
    ["-O2", `-I${runtimeDir}`, "-Wall", "-Wextra", cPath, "-o", output],
    { stdio: "inherit" },
  );
}

function formatSourceError(file: string, pos: number, message: string): string {
  const source = readFileSync(file, "utf8");
  const lineStarts = computeLineStarts(source);
  let lineIndex = 0;
  for (let i = 0; i < lineStarts.length; i++) {
    if (lineStarts[i] > pos) break;
    lineIndex = i;
  }
  return `${file}:${lineIndex + 1}:${pos - lineStarts[lineIndex] + 1}: ${message}`;
}

try {
  main();
} catch (err) {
  if (err instanceof ParseError) die(formatSourceError(err.file, err.pos, err.message));
  if (err instanceof LexError) die(formatSourceError(err.file, err.pos, err.message));
  if (err instanceof LoaderError) die(err.message);
  if (err instanceof CodegenError) die(err.message);
  if (err instanceof Error) die(err.message);
  throw err;
}
